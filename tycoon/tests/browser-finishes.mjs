import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { act, initialState, tick } from '../src/sim.js';

import { LEGACY_SAVE_KEY, LOCAL_SAVE_KEY as saveKey } from '../src/progress.js';
const baseURL = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});

try {
  const now = Date.now() - 20_000;
  const saved = initialState(now);
  assert.ok(act(saved, 'buyPrinter', { tier: 1 }, now).ok);
  const { job } = act(saved, 'print', {}, now);
  tick(saved, job.ends);
  assert.ok(act(saved, 'collect', {}, job.ends).ok);
  // 0.2 saves had no finish information.
  saved.version = 3;
  saved.settings.locale = 'ru';
  delete saved.collection[0].finish;

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'ru-RU' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(({ key, fixture }) => {
    if (sessionStorage.getItem('fixture')) return;
    localStorage.setItem(key, JSON.stringify(fixture));
    sessionStorage.setItem('fixture', '1');
  }, { key: LEGACY_SAVE_KEY, fixture: saved });
  await page.clock.install();
  await page.goto(baseURL, { waitUntil: 'load' });
  assert.equal(await page.locator('#renderer-fallback').isVisible(), false);
  await page.getByText('Шансы отделки', { exact: true }).click();
  const gildedOdds = page.locator('.finish-odds tr', { hasText: 'Позолота' });
  await gildedOdds.getByText('3%', { exact: true }).waitFor();
  await gildedOdds.getByText('×3', { exact: true }).waitFor();

  for (const [sample, finish] of [[0.99, 'gilded'], [0.95, 'chameleon'], [0.91, 'crystal']]) {
    await page.locator('[data-action="print"]').evaluate((start, randomSample) => {
      const random = Math.random;
      try {
        Math.random = () => randomSample;
        start.click();
      } finally {
        Math.random = random;
      }
    }, sample);
    await page.clock.fastForward(12_000);
    await page.locator(`[data-print-finish="${finish}"]`).waitFor();
    if (finish === 'gilded') {
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.completed?.finish === 'gilded', saveKey);
      const priced = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
      assert.equal(priced.completed.price, 3 * priced.collection[0].price);
      assert.match(await page.locator('[data-action="sell"]').innerText(), new RegExp(String(priced.completed.price)));
    }
    await page.waitForTimeout(400);
    await page.locator('[data-action="collect"]').click();
  }

  await page.locator('.side-panel [data-nav="collection"]').click();
  assert.equal(await page.locator('.mg-product').count(), 4);
  await page.locator('[data-item-finish="chameleon"]').waitFor();
  await page.locator('.mg-product').filter({ has: page.locator('[data-item-finish="crystal"]') }).locator('[data-manage="inspect"]').click();
  await page.locator('.inspection-label').getByText(/Кристалл/).waitFor();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.collection.length === 4, saveKey);
  await page.waitForTimeout(400);
  await page.reload();
  const reloaded = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
  assert.deepEqual(reloaded.collection.map(item => item.finish), ['standard', 'gilded', 'chameleon', 'crystal']);
  assert.equal(reloaded.stats.collected, 1);
  assert.deepEqual(errors, []);
  console.log('PASS Chromium: odds table, three collectible finishes, 3D inspection, migration and reload');
} finally {
  await browser.close();
}
