const SAVE_KEY = 'printerTycoon';
const SAVE_INTERVAL = 4000;
const MAX_SAVE_BYTES = 200_000;

function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

function loadScript(document) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = '/sdk.js';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('Yandex Games SDK failed to load'));
    };
    document.head.append(script);
  });
}

function isYandexHost(hostname) {
  return /(^|\.)yandex\.(ru|com|net|kz|uz|by|com\.tr)$/i.test(hostname ?? '');
}

export function createPlatform({
  onPause = () => {},
  onResume = () => {},
  onError = () => {},
  browser = globalThis,
} = {}) {
  const document = browser.document;
  const location = browser.location;
  const forceSdk = new URLSearchParams(location?.search).get('yandex-sdk') === '1';
  const hostedSdk = Boolean(document && (forceSdk || isYandexHost(location?.hostname)));
  const expectsSDK = Boolean(browser.YaGames?.init || hostedSdk);
  let sdk;
  let player;
  let initPromise;
  let gameReady = false;
  let reportedReady = false;
  let wantedPlaying = false;
  let reportedPlaying = false;
  let disposed = false;
  let pauseHandler;
  let resumeHandler;
  let waitingSave;
  let finishActiveAd;
  let saveTimer;
  let writeInProgress = false;
  let lastWrite = -Infinity;
  let lastWritten;
  const pauses = new Set();
  if (document?.hidden) pauses.add('hidden');

  function sdkCall(name, fn) {
    try {
      return fn();
    } catch (error) {
      onError(error, name);
    }
  }

  function updateGameplay() {
    const api = sdk?.features?.GameplayAPI;
    if (!api) return;
    const active = gameReady && wantedPlaying && pauses.size === 0;
    if (active === reportedPlaying) return;
    reportedPlaying = active;
    sdkCall('gameplay', () => active ? api.start() : api.stop());
  }

  function pause(reason, active) {
    if (disposed) return;
    const wasPaused = pauses.size > 0;
    if (active) pauses.add(reason);
    else pauses.delete(reason);
    const paused = pauses.size > 0;
    if (wasPaused === paused) return;
    updateGameplay();
    if (paused) onPause(reason);
    else onResume(reason);
  }

  const visibility = () => pause('hidden', document.hidden);
  const blur = () => pause('focus', true);
  const focus = () => pause('focus', false);
  document?.addEventListener('visibilitychange', visibility);
  browser.addEventListener?.('blur', blur);
  browser.addEventListener?.('focus', focus);

  function ready() {
    gameReady = true;
    const api = sdk?.features?.LoadingAPI;
    if (api && !reportedReady) {
      reportedReady = true;
      sdkCall('ready', () => api.ready());
    }
    updateGameplay();
  }

  async function initSdk() {
    if (!browser.YaGames?.init) {
      if (!hostedSdk) return {};
      try {
        await withTimeout(loadScript(document), 3500, 'Yandex Games SDK load timed out');
      } catch (error) {
        onError(error, 'sdk');
        return {};
      }
    }

    try {
      const initialized = await withTimeout(browser.YaGames.init(), 3500, 'Yandex Games SDK initialization timed out');
      if (disposed) return {};
      sdk = initialized;
    } catch (error) {
      onError(error, 'sdk');
      return {};
    }

    pauseHandler = () => pause('sdk', true);
    resumeHandler = () => pause('sdk', false);
    sdkCall('sdk-events', () => {
      sdk.on?.('game_api_pause', pauseHandler);
      sdk.on?.('game_api_resume', resumeHandler);
    });
    if (gameReady) ready();
    const locale = sdk.environment?.i18n?.lang;
    try {
      const candidate = await withTimeout(sdk.getPlayer(), 2200, 'Yandex Games player initialization timed out');
      if (!candidate.isAuthorized()) return { locale, cloudState: null };
      const data = await withTimeout(candidate.getData([SAVE_KEY]), 2200, 'Yandex Games cloud save read timed out');
      if (disposed) return {};
      // Enable writes only after reading this account's last save successfully.
      player = candidate;
      const cloudState = data?.[SAVE_KEY];
      if (cloudState && typeof cloudState === 'object' && !Array.isArray(cloudState) && Object.keys(cloudState).length) {
        lastWritten = JSON.stringify({ [SAVE_KEY]: cloudState });
        return { locale, cloudState };
      }
    } catch (error) {
      onError(error, 'cloud-read');
    }
    return { locale, cloudState: null };
  }

  function scheduleWrite() {
    if (disposed || !player || writeInProgress || saveTimer || !waitingSave) return;
    const delay = Math.max(0, lastWrite + SAVE_INTERVAL - Date.now());
    if (delay > 0) {
      saveTimer = setTimeout(() => {
        saveTimer = null;
        scheduleWrite();
      }, delay);
      return;
    }
    const snapshot = waitingSave;
    waitingSave = null;
    if (snapshot === lastWritten) return;
    lastWrite = Date.now();
    writeInProgress = true;
    Promise.resolve()
      .then(() => player.setData(JSON.parse(snapshot), true))
      .then(() => { lastWritten = snapshot; })
      .catch(error => onError(error, 'cloud-write'))
      .finally(() => {
        writeInProgress = false;
        scheduleWrite();
      });
  }

  function save(state) {
    if (disposed || !player || !state || typeof state !== 'object' || !Object.keys(state).length) return false;
    try {
      const snapshot = JSON.stringify({ [SAVE_KEY]: state });
      if (new TextEncoder().encode(snapshot).length > MAX_SAVE_BYTES) {
        onError(new Error('Yandex Games cloud save size limit exceeded'), 'cloud-write');
        return false;
      }
      waitingSave = snapshot;
      scheduleWrite();
      return true;
    } catch (error) {
      onError(error, 'cloud-write');
      return false;
    }
  }

  function showAd(method) {
    const adv = sdk?.adv;
    if (disposed || !gameReady || pauses.size > 0 || typeof adv?.[method] !== 'function') {
      return Promise.resolve(false);
    }
    const isRewarded = method === 'showRewardedVideo';
    return new Promise(resolve => {
      let settled = false;
      let earned = false;
      let timer;
      const finish = (shown) => {
        if (settled) return;
        settled = true;
        finishActiveAd = undefined;
        clearTimeout(timer);
        pause('ad', false);
        resolve(isRewarded ? earned : shown);
      };
      const onErrorCallback = error => {
        if (settled) return;
        onError(error, 'ad');
        finish(false);
      };
      finishActiveAd = finish;
      pause('ad', true);
      timer = setTimeout(() => finish(false), 20_000);
      const callbacks = {
        onOpen: () => {
          if (settled) return;
          clearTimeout(timer);
          // The SDK and visibility events keep the game paused if a background tab delays callbacks.
          timer = setTimeout(() => finish(false), 180_000);
        },
        onClose: shown => finish(Boolean(shown)),
        onError: onErrorCallback,
      };
      if (isRewarded) callbacks.onRewarded = () => { if (!settled) earned = true; };
      try {
        adv[method]({ callbacks });
      } catch (error) {
        onErrorCallback(error);
      }
    });
  }

  return {
    expectsSDK,
    init() {
      initPromise ??= initSdk();
      return initPromise;
    },
    ready,
    setPlaying(active) {
      wantedPlaying = Boolean(active);
      updateGameplay();
    },
    save,
    rewarded: () => showAd('showRewardedVideo'),
    interstitial: () => showAd('showFullscreenAdv'),
    available: () => Boolean(sdk),
    rewardedAvailable: () => typeof sdk?.adv?.showRewardedVideo === 'function',
    cloudAvailable: () => Boolean(player),
    isPaused: () => pauses.size > 0,
    dispose() {
      wantedPlaying = false;
      updateGameplay();
      disposed = true;
      finishActiveAd?.(false);
      clearTimeout(saveTimer);
      document?.removeEventListener('visibilitychange', visibility);
      browser.removeEventListener?.('blur', blur);
      browser.removeEventListener?.('focus', focus);
      if (pauseHandler) sdkCall('sdk-events', () => sdk.off?.('game_api_pause', pauseHandler));
      if (resumeHandler) sdkCall('sdk-events', () => sdk.off?.('game_api_resume', resumeHandler));
    },
  };
}
