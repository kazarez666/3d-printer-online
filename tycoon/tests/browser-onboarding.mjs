import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { act, initialState, INTRO_ORDERS } from '../src/sim.js';

const baseURL = process.argv[2] ?? 'http://localhost:4173';
import { LEGACY_SAVE_KEY, LOCAL_SAVE_KEY as key } from '../src/progress.js';
const fallback = process.env.TYCOON_NO_WEBGL === '1';
const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM,
  args: fallback ? ['--disable-webgl'] : ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});

async function open(options, fixture) {
  const context = await browser.newContext(options);
  if (fixture) {
    await context.addInitScript(({ key, fixture }) => {
      if (sessionStorage.getItem('fixture')) return;
      localStorage.setItem(key, JSON.stringify(fixture));
      sessionStorage.setItem('fixture', '1');
    }, { key: LEGACY_SAVE_KEY, fixture });
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => {
    if (event.type() === 'error' && !(fallback && event.text().startsWith('THREE.WebGLRenderer:'))) errors.push(event.text());
  });
  await page.clock.install();
  await page.goto(baseURL);
  await page.locator(fallback ? '#renderer-fallback' : '#workshop-canvas').waitFor();
  assert.equal(await page.locator('#renderer-fallback').isVisible(), fallback);
  return { page, context, errors };
}

const action = (page, name) => page.locator(`[data-action="${name}"]:visible`).first();
const read = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

try {
  const mobile = await open({ viewport: { width: 360, height: 640 }, locale: 'ru-RU', isMobile: true, hasTouch: true });
  const phone = mobile.page;
  await action(phone, 'buyPrinter').press('Enter');
  await action(phone, 'print').press('Enter');
  await phone.clock.fastForward(10_000);
  await action(phone, 'sell').press('Enter');
  await phone.locator('.first-order-link').press('Enter');
  await phone.locator(`[data-manage="printOrder"][data-id="${INTRO_ORDERS.first.id}"]`).press('Enter');
  await action(phone, 'print').press('Enter');
  await phone.clock.fastForward(10_000);
  await action(phone, 'shipOrder').press('Enter');
  await phone.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.stats.orders === 1, key);
  assert.equal((await read(phone)).stats.orders, 1);
  assert.equal(await phone.locator('.first-order-link').count(), 0);
  await phone.reload();
  await action(phone, 'print').waitFor();
  assert.ok(!(await read(phone)).orders.some(order => order.id === INTRO_ORDERS.first.id));
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360);
  assert.deepEqual(mobile.errors, []);
  await mobile.context.close();
  console.log('PASS phone: sale → first order → print → ship → restore save');

  const now = Date.now();
  const fixture = initialState(now);
  fixture.money = 60_000;
  fixture.reputation = 20;
  fixture.stock.pla = 0;
  fixture.settings.quality = 'low';
  for (let tier = 1; tier <= 5; tier++) assert.ok(act(fixture, 'buyPrinter', { tier }, now).ok);
  fixture.version = 2;
  delete fixture.workshopIntroDone;
  const workshop = await open({ viewport: { width: 360, height: 640 }, locale: 'ru-RU', isMobile: true, hasTouch: true }, fixture);
  const page = workshop.page;
  const guide = page.locator('[data-workshop-guide]');
  await page.locator('.mobile-nav-open').press('Enter');
  await action(page, 'upgradeRoom').press('Enter');
  assert.equal(await page.locator('.side-panel').isVisible(), false);
  const launch = guide.getByRole('button', { name: /Нанять и запустить.*840/ });
  await launch.waitFor();
  const launchBox = await launch.boundingBox();
  const sceneBox = await page.locator('#scene-stage').boundingBox();
  const navBox = await page.locator('.mobile-nav').boundingBox();
  assert.ok(launchBox.y + launchBox.height <= Math.min(sceneBox.y, navBox.y));
  assert.equal(await page.locator('.mg-floor').count(), 0);
  if (process.env.TYCOON_PRODUCTION_CAPTURE) await page.screenshot({ path: process.env.TYCOON_PRODUCTION_CAPTURE });
  await launch.press('Enter');
  await guide.getByRole('button', { name: 'Купить PLA' }).press('Enter');
  await page.clock.fastForward(60_000);
  await guide.getByRole('button', { name: 'Отправить партию' }).press('Enter');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.workshopIntroDone, key);
  const saved = await read(page);
  assert.equal(saved.stage, 1);
  assert.equal(saved.stats.auto, 3);
  assert.equal(saved.stats.shipped, 3);
  assert.equal(saved.staff.operator, 1);
  assert.equal(saved.workshopIntroDone, true);
  assert.equal(await guide.count(), 0);
  const batch = page.locator('[data-production-batch]');
  await batch.locator('[data-manage-field="batchModel"]').selectOption('cat');
  await batch.locator('[data-manage-field="batchQty"]').selectOption('5');
  await batch.locator('[data-action="launchQuickBatch"][data-qty="5"]').press('Enter');
  await page.locator('[data-production-job]').waitFor();
  await page.clock.fastForward(120_000);
  await page.getByRole('button', { name: 'Продать со склада' }).waitFor();
  assert.equal((await read(page)).inventory.filter(item => item.model === 'cat').length, 5);
  await page.getByRole('button', { name: 'Настроить линии' }).waitFor();
  await page.locator('[data-workshop-next-order]').getByRole('button', { name: 'Открыть заказы' }).press('Enter');
  await page.locator('[data-management="orders"] [data-order-id]').first().waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
  assert.deepEqual(workshop.errors, []);
  await workshop.context.close();
  console.log('PASS phone: migrate old save → first workshop batch → ship → browse ordinary orders');
} finally {
  await browser.close();
}
