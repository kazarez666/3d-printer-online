import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { LOCAL_SAVE_KEY } from '../src/progress.js';
import { act, initialState } from '../src/sim.js';

const baseURL = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM || undefined,
  args: ['--disable-webgl'],
});

const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), LOCAL_SAVE_KEY);
const action = (page, type) => page.locator(`[data-action="${type}"]:visible`).first();

async function withPage({ sdk, local } = {}, run) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: 'en-US', hasTouch: true, isMobile: true });
  try {
    await context.addInitScript(({ sdk, local, key }) => {
      if (local) localStorage.setItem(key, JSON.stringify(local));
      if (!sdk) return;
      window.cloudProbe = { reads: 0, writes: [], ready: 0 };
      let resolvePlayer;
      let resolveRead;
      const playerReady = new Promise(resolve => { resolvePlayer = resolve; });
      const readReady = new Promise(resolve => { resolveRead = resolve; });
      window.cloudProbe.resolvePlayer = resolvePlayer;
      window.cloudProbe.resolveRead = saved => resolveRead({ printerTycoon: saved });
      window.YaGames = {
        async init() {
          return {
            environment: { i18n: { lang: 'en' } },
            features: { LoadingAPI: { ready: () => { window.cloudProbe.ready++; } } },
            async getPlayer() {
              if (sdk === 'guest') await playerReady;
              return {
                isAuthorized: () => sdk !== 'guest',
                getData: () => {
                  window.cloudProbe.reads++;
                  return readReady;
                },
                async setData(data) { window.cloudProbe.writes.push(data.printerTycoon); },
              };
            },
          };
        },
      };
    }, { sdk, local, key: LOCAL_SAVE_KEY });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function buyStarter(page) {
  await action(page, 'buyPrinter').tap();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.tier === 1, LOCAL_SAVE_KEY);
  await action(page, 'print').waitFor();
}

async function finishCloudRead(page, cloud, expected) {
  await page.evaluate(saved => window.cloudProbe.resolveRead(saved), cloud);
  await page.locator('#startup-status').waitFor({ state: 'hidden' });
  await action(page, 'print').waitFor();
  await page.waitForFunction(() => window.cloudProbe.writes.length > 0);
  assert.equal((await save(page)).money, expected.money);
  assert.deepEqual(await page.evaluate(() => window.cloudProbe.writes.map(write => [write.tier, write.money])), [[1, expected.money]]);
  assert.equal(await page.evaluate(() => window.cloudProbe.ready), 1);
}

try {
  const emptyLocal = initialState(Date.now());
  emptyLocal.savedAt = emptyLocal.lastSeen;
  const savedCloud = initialState(Date.now() - 60_000);
  assert.equal(act(savedCloud, 'buyPrinter', { tier: 1 }, savedCloud.lastSeen).ok, true);
  savedCloud.money = 7345;
  savedCloud.savedAt = savedCloud.lastSeen;

  await withPage({ sdk: 'slow', local: emptyLocal }, async page => {
    const startup = page.locator('#startup-status');
    await startup.waitFor();
    await page.waitForFunction(() => window.cloudProbe.reads === 1);
    assert.equal(await page.locator('.game-body').evaluate(game => game.inert), true);
    await page.evaluate(() => {
      document.querySelector('[data-action="buyPrinter"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    assert.equal((await save(page)).tier, 0, 'the startup click must not overwrite the local backup');
    assert.deepEqual(await page.evaluate(() => window.cloudProbe.writes), [], 'cloud writes wait for the previous save');
    await finishCloudRead(page, savedCloud, savedCloud);
    console.log('PASS delayed cloud read → startup action blocked → actual progress beats a newer empty local save');
  });

  const localBusiness = initialState(Date.now());
  assert.equal(act(localBusiness, 'buyPrinter', { tier: 1 }, localBusiness.lastSeen).ok, true);
  localBusiness.money = 9176;
  localBusiness.savedAt = localBusiness.lastSeen;
  await withPage({ sdk: 'slow', local: localBusiness }, async page => {
    await page.waitForFunction(() => window.cloudProbe.reads === 1);
    await finishCloudRead(page, savedCloud, localBusiness);
    console.log('PASS newer local business survives an older cloud business snapshot');
  });

  for (const sdk of ['guest', 'timeout']) {
    await withPage({ sdk }, async page => {
      const startup = page.locator('#startup-status');
      await startup.waitFor();
      if (sdk === 'guest') await page.evaluate(() => window.cloudProbe.resolvePlayer());
      await startup.waitFor({ state: 'hidden', timeout: 10_000 });
      await buyStarter(page);
      assert.equal((await save(page)).money, 850);
      assert.deepEqual(await page.evaluate(() => window.cloudProbe.writes), []);
      assert.equal(await page.evaluate(() => window.cloudProbe.reads), sdk === 'guest' ? 0 : 1);
      assert.equal(await page.evaluate(() => window.cloudProbe.ready), 1);
      console.log(`PASS ${sdk} → local purchase and save with no cloud write`);
    });
  }

  await withPage(undefined, async page => {
    await page.locator('#renderer-fallback').waitFor();
    assert.match(await page.locator('#renderer-fallback').innerText(), /3D/i);
    assert.equal(await page.locator('#startup-status').isVisible(), false);
    await page.locator('html.has-atlas').waitFor();
    assert.equal(await page.locator('[data-ui="reset-camera"]:visible').count(), 0);
    await page.evaluate(async key => {
      const held = new Promise(resolve => {
        navigator.locks.request(key, () => {
          resolve();
          return new Promise(release => { window.releaseSaveLock = release; });
        });
      });
      await held;
    }, LOCAL_SAVE_KEY);
    await action(page, 'buyPrinter').tap();
    assert.equal(await action(page, 'print').count(), 0, 'the UI waits for the action and its local write');
    await page.evaluate(() => window.releaseSaveLock());
    await action(page, 'print').waitFor();
    assert.equal((await save(page)).tier, 1, 'the purchase is stored before the next action appears');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await action(page, 'print').waitFor();
    assert.equal((await save(page)).tier, 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    console.log('PASS static mobile build with WebGL disabled → catalogue atlas, purchase and local reload');

    const settings = page.locator('#header [data-ui="settings"]');
    await settings.focus();
    await page.keyboard.press('Enter');
    const modal = page.getByRole('dialog', { name: 'Settings' });
    await modal.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('close-modal')), true);
    for (let index = 0; index < 8; index++) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest('#header, .game-body, #mobile-nav, #footer'))), false);
    }
    await page.locator('#sound-toggle').uncheck();
    await page.locator('#language').selectOption('ru');
    await page.waitForFunction(() => document.documentElement.lang === 'ru');
    assert.equal((await save(page)).settings.sound, false);
    assert.equal((await save(page)).settings.locale, 'ru');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(await settings.evaluate(button => button === document.activeElement), true);
    console.log('PASS keyboard settings dialog → background skipped → focus returned to settings');
  });
} finally {
  await browser.close();
}
