import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { act, initialState, tick } from '../src/sim.js';
import { LEGACY_SAVE_KEY, LOCAL_SAVE_KEY } from '../src/progress.js';

const baseURL = process.argv[2] ?? 'http://localhost:4173';
const captures = process.argv[3];
const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const viewport = { width: 1152, height: 768 };
const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), LOCAL_SAVE_KEY);
const action = (page, name) => page.locator(`[data-action="${name}"]:visible`).first();

async function open(context) {
  const page = await context.newPage();
  await page.goto(baseURL);
  await page.locator('#workshop-canvas').waitFor();
  return page;
}

async function waitForOwnedPrinter(page) {
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.tier === 1, LOCAL_SAVE_KEY);
}

async function tabsAndStartup() {
  const context = await browser.newContext({ viewport, locale: 'ru-RU' });
  try {
    const first = await open(context);
    assert.equal(await first.locator('[data-action="selectColor"]:enabled').count(), 0);
    if (captures) {
      await first.waitForTimeout(250);
      await first.locator('#scene-stage').screenshot({ path: `${captures}/desk-before.png` });
    }
    const stale = await open(context);
    await first.bringToFront();
    await action(first, 'buyPrinter').click();
    await waitForOwnedPrinter(first);
    await action(first, 'print').waitFor();
    if (captures) {
      await first.waitForTimeout(800);
      await first.locator('#scene-stage').screenshot({ path: `${captures}/desk-after.png` });
    }
    await first.close();
    await stale.bringToFront();
    await action(stale, 'print').waitFor();
    await stale.locator('[data-ui="sound"]').click();
    await stale.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.settings.sound === false, LOCAL_SAVE_KEY);
    await stale.evaluate(key => localStorage.setItem(key, JSON.stringify({ money: 1250, tier: 0 })), LEGACY_SAVE_KEY);
    await stale.reload();
    await action(stale, 'print').waitFor();
    const saved = await readSave(stale);
    assert.equal(saved.tier, 1);
    assert.equal(saved.money, 850);
    assert.equal(saved.settings.sound, false);
    console.log('PASS startup and two tabs: purchase survived a stale tab and a legacy client save');
  } finally {
    await context.close();
  }
}

function warehouseFixture() {
  let now = Date.now() - 18_000;
  const game = initialState(now);
  game.money = 5000;
  game.settings.locale = 'ru';
  game.settings.quality = 'low';
  const apply = (type, payload = {}) => {
    const result = act(game, type, payload, now);
    assert.ok(result.ok, `${type}: ${result.code}`);
    return result;
  };
  apply('buyPrinter', { tier: 1 });
  const random = Math.random;
  try {
    Math.random = () => 0;
    for (const id of ['fast', 'fine']) {
      apply('setQualityMode', { id });
      now = apply('print').job.ends;
      tick(game, now);
      apply('take');
    }
  } finally {
    Math.random = random;
  }
  apply('buyPrinter', { tier: 2 });
  return game;
}

async function warehouseAndCatalog() {
  const context = await browser.newContext({ viewport, locale: 'ru-RU' });
  try {
    await context.addInitScript(({ key, fixture }) => localStorage.setItem(key, JSON.stringify(fixture)), {
      key: LEGACY_SAVE_KEY, fixture: warehouseFixture(),
    });
    const page = await open(context);
    const section = name => page.locator(`.side-panel [data-nav="${name}"]`).click();
    await section('warehouse');
    const cards = page.locator('.mg-product');
    assert.equal(await cards.count(), 2);
    assert.match(await cards.nth(0).innerText(), /67%[\s\S]*\$125/);
    assert.match(await cards.nth(1).innerText(), /86%[\s\S]*\$142/);
    await cards.nth(0).locator('[data-action="collect"]').click();
    await action(page, 'collect').click();
    await page.locator('#toast').getByText('Этот вариант уже в коллекции').waitFor();
    await section('printers');
    await page.locator('[data-action="usePrinter"][data-tier="1"]').click();
    await section('catalog');
    await page.locator('[data-ui="choose-model"][data-id="puppy"]').click();
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.model === 'puppy', LOCAL_SAVE_KEY);
    assert.equal((await readSave(page)).activeTier, 2);
    console.log('PASS warehouse and catalog: separate grades, accurate duplicate message, compatible printer');
  } finally {
    await context.close();
  }
}

try {
  await tabsAndStartup();
  await warehouseAndCatalog();
} finally {
  await browser.close();
}
