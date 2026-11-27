import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlatform } from '../src/platform.js';

function testBrowser() {
  const browser = new EventTarget();
  browser.document = new EventTarget();
  browser.document.hidden = false;
  browser.location = { hostname: 'localhost', search: '' };
  return browser;
}

function fixture({
  authorized = true, cloudState = { version: 1, cash: 30 }, getDataFails = false,
} = {}) {
  const browser = testBrowser();
  const calls = [];
  const events = new Map();
  let rewardCallbacks;
  let fullscreenCallbacks;
  browser.YaGames = {
    async init() {
      return {
        environment: { i18n: { lang: 'en' } },
        features: {
          LoadingAPI: { ready: () => calls.push('ready') },
          GameplayAPI: {
            start: () => calls.push('start'),
            stop: () => calls.push('stop'),
          },
        },
        on(name, callback) { events.set(name, callback); },
        off(name, callback) { if (events.get(name) === callback) events.delete(name); },
        adv: {
          showRewardedVideo({ callbacks }) { rewardCallbacks = callbacks; },
          showFullscreenAdv({ callbacks }) { fullscreenCallbacks = callbacks; },
        },
        async getPlayer() {
          return {
            isAuthorized: () => authorized,
            async getData() {
              if (getDataFails) throw new Error('unavailable');
              return { printerTycoon: cloudState };
            },
            async setData(data, flush) { calls.push({ data, flush }); },
          };
        },
      };
    },
  };
  const platform = createPlatform({
    browser,
    onPause: reason => calls.push(`pause:${reason}`),
    onResume: reason => calls.push(`resume:${reason}`),
    onError: (_, name) => calls.push(`error:${name}`),
  });
  return {
    browser, platform, calls, events,
    rewarded: () => rewardCallbacks,
    fullscreen: () => fullscreenCallbacks,
  };
}

test('browser play and persistence fallback do not require SDK', async () => {
  const platform = createPlatform({ browser: testBrowser() });
  assert.deepEqual(await platform.init(), {});
  platform.ready();
  platform.setPlaying(true);
  assert.equal(platform.available(), false);
  assert.equal(platform.save({ cash: 2 }), false);
  assert.equal(await platform.rewarded(), false);
  assert.equal(await platform.interstitial(), false);
  platform.dispose();
});

test('loading is reported once and combined pause sources preserve gameplay state', async () => {
  const { browser, platform, calls, events } = fixture();
  platform.setPlaying(true);
  assert.deepEqual(await platform.init(), { locale: 'en', cloudState: { version: 1, cash: 30 } });
  platform.ready();
  platform.ready();
  events.get('game_api_pause')();
  browser.document.hidden = true;
  browser.document.dispatchEvent(new Event('visibilitychange'));
  events.get('game_api_resume')();
  assert.equal(platform.isPaused(), true);
  browser.document.hidden = false;
  browser.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(platform.isPaused(), false);
  assert.deepEqual(calls, ['ready', 'start', 'stop', 'pause:sdk', 'start', 'resume:hidden']);
  platform.setPlaying(false);
  browser.dispatchEvent(new Event('blur'));
  browser.dispatchEvent(new Event('focus'));
  assert.deepEqual(calls.slice(-3), ['stop', 'pause:focus', 'resume:focus']);
  platform.dispose();
  assert.equal(events.size, 0);
});

test('reward is confirmed once across duplicated SDK callbacks and ad pause nesting', async () => {
  const { platform, calls, events, rewarded } = fixture();
  await platform.init();
  platform.ready();
  platform.setPlaying(true);
  const pending = platform.rewarded();
  assert.equal(await platform.rewarded(), false);
  rewarded().onOpen();
  events.get('game_api_pause')();
  rewarded().onRewarded();
  rewarded().onRewarded();
  rewarded().onClose(true);
  rewarded().onClose(true);
  assert.equal(await pending, true);
  assert.equal(platform.isPaused(), true);
  events.get('game_api_resume')();
  assert.deepEqual(calls, ['ready', 'start', 'stop', 'pause:ad', 'start', 'resume:sdk']);
  platform.dispose();
});

test('closing or failing a video before confirmation gives no reward', async () => {
  const { platform, calls, rewarded, fullscreen } = fixture();
  await platform.init();
  platform.ready();
  const closed = platform.rewarded();
  rewarded().onClose(true);
  rewarded().onRewarded();
  assert.equal(await closed, false);
  const failed = platform.rewarded();
  rewarded().onError(new Error('advertising unavailable'));
  assert.equal(await failed, false);
  const interstitial = platform.interstitial();
  fullscreen().onOpen();
  fullscreen().onClose(false);
  assert.equal(await interstitial, false);
  assert.equal(platform.isPaused(), false);
  assert.ok(calls.includes('error:ad'));
  platform.dispose();
});

test('cloud saves stay disabled for guest or unread cloud state', async () => {
  for (const options of [{ authorized: false }, { getDataFails: true }]) {
    const { platform } = fixture(options);
    assert.deepEqual(await platform.init(), { locale: 'en', cloudState: null });
    assert.equal(platform.cloudAvailable(), false);
    assert.equal(platform.save({ version: 1 }), false);
    platform.dispose();
  }
});

test('authorized player save sends an immutable snapshot and empty cloud state stays null', async () => {
  const { platform, calls } = fixture({ cloudState: {} });
  assert.deepEqual(await platform.init(), { locale: 'en', cloudState: null });
  assert.equal(platform.cloudAvailable(), true);
  const state = { cash: 45 };
  assert.equal(platform.save(state), true);
  state.cash = 0;
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(calls, [{ data: { printerTycoon: { cash: 45 } }, flush: true }]);
  assert.equal(platform.save({ inventory: 'A'.repeat(200_000) }), false);
  assert.ok(calls.includes('error:cloud-write'));
  platform.dispose();
});
