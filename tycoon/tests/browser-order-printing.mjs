import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { act, initialState, MATERIALS, orderEligible } from '../src/sim.js';
import { LOCAL_SAVE_KEY } from '../src/progress.js';

const baseURL = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});

function playFixture() {
  let now = Date.now() - 120_000;
  const state = initialState(now);
  const run = (action, payload = {}) => {
    const result = act(state, action, payload, now);
    assert.ok(result.ok, `${action} failed: ${result.code}`);
    return result;
  };
  const print = () => {
    now = run('print').job.ends;
  };
  const order = (id, params = {}) => {
    const target = {
      id, model: 'duck', qty: 1, pay: 200, minQuality: 84, kind: 'personal',
      expires: Date.now() + 15 * 60_000, ...params,
    };
    state.orders.unshift(target);
    return target;
  };
  run('buyPrinter', { tier: 1 });
  print();
  run('sell');
  run('settings', { quality: 'low', sound: false, music: false });
  return { state, run, print, order };
}

async function open(game, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.addInitScript(({ key, game }) => {
    if (sessionStorage.getItem('order-test-fixture')) return;
    localStorage.setItem(key, JSON.stringify(game));
    sessionStorage.setItem('order-test-fixture', '1');
  }, { key: LOCAL_SAVE_KEY, game });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  return { page, errors, context };
}

const orders = page => page.locator('.nav-button[data-nav="orders"]:visible').first();
const savedState = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), LOCAL_SAVE_KEY);
const cardFor = (page, order) => page.locator(`[data-order-id="${order.id}"]`);

async function reload(page) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  await orders(page).waitFor();
  const continueGame = page.locator('#dialog-layer .modal-expansion button[data-ui="close"]');
  if (await continueGame.isVisible()) await continueGame.click();
}

try {
  const bulk = playFixture();
  bulk.state.money = 150_000;
  bulk.state.reputation = 40;
  for (let tier = 2; tier <= 5; tier++) bulk.run('buyPrinter', { tier });
  bulk.run('upgradeRoom');
  bulk.state.workshopIntroDone = true;
  bulk.run('hire', { id: 'operator' });
  bulk.run('selectModel', { id: 'duck' });
  bulk.run('selectMaterial', { id: 'pla' });
  bulk.print();
  const wrongColor = bulk.run('take').item;
  const petg = MATERIALS.find(material => material.id === 'petg');
  const { colors: [clientColor] } = petg;
  bulk.run('buyMaterial', { id: petg.id });
  bulk.run('selectMaterial', { id: petg.id });
  bulk.run('selectColor', { color: clientColor });
  for (let index = 0; index < 4; index++) {
    bulk.print();
    bulk.run('take');
  }
  const contract = bulk.order('colored-wholesale', {
    kind: 'wholesale', qty: 10, minQuality: 89, color: clientColor, pay: 2_000,
  });
  assert.equal(orderEligible(bulk.state, contract).length, 4);
  bulk.state.stock.petg = 44;

  const mobile = await open(bulk.state, {
    viewport: { width: 360, height: 640 }, locale: 'ru-RU', isMobile: true, hasTouch: true,
  });
  const phone = mobile.page;
  const sale = phone.locator('[data-sale-estimate]');
  await sale.waitFor();
  assert.equal(await sale.locator('[data-sale-price]').innerText(), '$175');
  assert.match(await sale.locator('[data-sale-cost]').innerText(), /\$12\b/);
  assert.match(await sale.locator('[data-sale-profit]').innerText(), /\$163\b/);
  await phone.locator('[data-action="setQualityMode"][data-id="fine"]').tap();
  assert.match(await sale.locator('[data-sale-cost]').innerText(), /\$13\b/);
  await orders(phone).tap();

  const card = cardFor(phone, contract);
  await card.waitFor();
  assert.match(await card.innerText(), /4\s*\/\s*10/);
  const estimate = card.locator('[data-order-estimate]');
  await estimate.waitFor();
  assert.match(await estimate.innerText(), /PETG/);
  assert.match(await estimate.innerText(), /120\s*г/);
  assert.match(await estimate.locator('[data-order-plan-cost]').innerText(), /\$106\b/);
  assert.match(await estimate.locator('[data-order-plan-profit]').innerText(), /\$1\s?894\b/);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360);
  const topUp = card.locator('[data-action="buyMaterial"][data-id="petg"][data-grams="76"]');
  assert.match(await topUp.innerText(), /76\s*г.*\$45/);
  const beforeTopUp = (await savedState(phone)).money;
  await topUp.tap();
  await phone.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.stock.petg === 120, LOCAL_SAVE_KEY);
  assert.equal((await savedState(phone)).money, beforeTopUp - 45);
  if (process.env.TYCOON_ORDER_CAPTURE) {
    await card.evaluate(element => element.scrollIntoView({ block: 'center' }));
    await card.screenshot({ path: process.env.TYCOON_ORDER_CAPTURE });
  }

  const launch = card.locator('[data-action="launchOrderBatch"]');
  assert.match(await launch.innerText(), /Напечатать ещё 6/);
  await launch.tap();
  await phone.waitForFunction(([key, orderId]) =>
    JSON.parse(localStorage.getItem(key))?.lines.some(line => line.orderId === orderId), [LOCAL_SAVE_KEY, contract.id]);
  const launched = (await savedState(phone)).lines.find(line => line.orderId === contract.id);
  assert.equal(launched.material, petg.id);
  assert.equal(launched.color, clientColor);
  assert.equal(launched.produced + Number(Boolean(launched.product)) + launched.queue.reduce((qty, item) => qty + item.qty, 0), 6);

  await reload(phone);
  await orders(phone).tap();
  await card.waitFor();
  assert.equal(await launch.count(), 0, 'reload still suppresses a duplicate batch for the same order');
  const matching = (await savedState(phone)).lines.filter(line => line.orderId === contract.id);
  assert.deepEqual(matching.map(line => line.id), [launched.id]);

  await phone.clock.fastForward(120_000);
  const ship = card.locator('[data-action="shipOrder"]');
  await ship.tap();
  await phone.waitForFunction(([key, orderId]) =>
    !JSON.parse(localStorage.getItem(key))?.orders.some(order => order.id === orderId), [LOCAL_SAVE_KEY, contract.id]);
  const finished = await savedState(phone);
  assert.equal(finished.stats.shipped, 10);
  assert.equal(finished.stats.auto, 6);
  assert.ok(finished.inventory.some(item => item.id === wrongColor.id));
  assert.deepEqual(mobile.errors, []);
  await mobile.context.close();
  console.log('PASS phone: sale quote → PETG order cost → launch missing 6 of 10 → reload without duplicate → ship 10');

  const manual = playFixture();
  const customer = manual.order('single-quality-print');
  const desktop = await open(manual.state, { viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  const page = desktop.page;
  await orders(page).click();
  const target = cardFor(page, customer);
  await target.locator('[data-order-estimate]').waitFor();
  await target.locator('[data-action="launchOrderPrint"]').click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.job?.model === 'duck', LOCAL_SAVE_KEY);
  const job = (await savedState(page)).job;
  assert.equal(job.orderId, customer.id);
  assert.equal(job.mode, 'fine');
  assert.equal(job.tier, 1);
  await reload(page);
  await page.clock.fastForward(30_000);
  await page.locator(`#controls [data-action="shipOrder"][data-id="${customer.id}"]`).click();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.stats.shipped === 1, LOCAL_SAVE_KEY);
  assert.deepEqual(desktop.errors, []);
  await desktop.context.close();
  console.log('PASS desktop: quote → start a qualifying manual print → ship from the bench');
} finally {
  await browser.close();
}
