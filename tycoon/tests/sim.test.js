import { deepEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { PRODUCTS } from '../src/products.js';
import { FINISHES, filamentCost, finishOdds, rollFinish } from '../src/economy.js';
import {
  act, ECONOMY, getCollectionSets, getOrderPrintPlan, getRoomOffer, getWorkshopIntro, initialState, INTRO_ORDERS, isUnlocked, MATERIALS, migrate, offline,
  orderEligible, PRINTERS, printProgress, resumeAfterPause, STAFF, tick, warehouseCapacity,
} from '../src/sim.js';

const origin = 1_700_000_000_000;
const allProducts = new Map(PRODUCTS.map((product) => [product.id, product]));

function player() {
  let now = origin;
  const s = initialState(now);
  function run(type, data) {
    const result = act(s, type, data, now);
    ok(result.ok, `${type} ${JSON.stringify(data || {})} -> ${result.code}`);
    return result;
  }
  function advance(ms) {
    now += ms;
    tick(s, now);
  }
  function away(ms) {
    now += ms;
    return offline(s, now);
  }
  function print(model, mode, color) {
    if (model) run('selectModel', { id: model });
    if (mode) run('setQualityMode', { id: mode });
    if (color != null) run('selectColor', { color });
    const design = allProducts.get(s.model);
    if ((s.stock[s.material] || 0) < Math.ceil(design.grams * 1.08)) run('buyMaterial', { id: s.material });
    const { job } = run('print');
    advance(job.ends - now);
    ok(s.completed);
    return s.completed;
  }
  return { s, run, advance, away, print, time: () => now };
}

test('starter loop reserves filament, persists the job, completes one item and pays once', () => {
  const p = player();
  equal(p.s.money, ECONOMY.startingCash);
  equal(act(p.s, 'print', {}, p.time()).code, 'locked');
  p.run('buyPrinter', { tier: 1 });
  equal(p.s.money, ECONOMY.startingCash - PRINTERS[0].cost);
  const { job } = p.run('print');
  equal(p.s.stock.pla, ECONOMY.startingPla - allProducts.get('cat').grams);
  equal(act(p.s, 'print', {}, p.time()).code, 'busy');
  const restored = migrate(JSON.stringify(p.s), p.time() + 3000);
  equal(restored.job.ends, job.ends);
  ok(printProgress(restored, p.time() + 3000) > 0);
  ok(tick(restored, job.ends));
  equal(restored.stats.printed, 1);
  equal(restored.completed.model, 'cat');
  const price = restored.completed.price;
  act(restored, 'sell', {}, job.ends);
  equal(restored.money, ECONOMY.startingCash - PRINTERS[0].cost + price + ECONOMY.firstSaleBonus);
  equal(act(restored, 'sell', {}, job.ends).code, 'missing');
  equal(restored.stats.printed, 1);
});

test('the first sale adds one persistent cat order and completing it clears the tutorial offer', () => {
  const p = player();
  const { first } = INTRO_ORDERS;
  p.run('buyPrinter', { tier: 1 });
  ok(!p.s.orders.some((order) => order.id === first.id));
  p.print('cat');
  p.run('sell');
  equal(p.s.orders[0].id, first.id);
  equal(p.s.orders[0].qty, 1);
  const reload = migrate(JSON.stringify(p.s), p.time() + 12 * 86400000);
  tick(reload, reload.lastSeen + 12 * 86400000);
  equal(reload.orders.filter((order) => order.id === first.id).length, 1);
  p.print('cat');
  const before = p.s.money;
  p.run('shipOrder', { id: first.id });
  equal(p.s.money, before + first.pay);
  equal(p.s.completed, null);
  equal(act(p.s, 'shipOrder', { id: first.id }, p.time()).code, 'missing');
  ok(!p.s.orders.some((order) => order.id === first.id));
});

test('the starter set rewards the shelf and the first shipment funds the second printer', () => {
  const gallery = player();
  gallery.run('buyPrinter', { tier: 1 });
  gallery.print('cat');
  equal(gallery.run('collect').setReward, 250);
  gallery.run('claimAchievement', { id: 'first-print' });
  ok(gallery.s.money < PRINTERS[1].cost);

  const trader = player();
  trader.run('buyPrinter', { tier: 1 });
  trader.print('cat');
  trader.run('sell');
  trader.s.orders.find(order => order.id === INTRO_ORDERS.first.id).pay = 225;
  const restored = migrate(trader.s, trader.time());
  equal(restored.orders.find(order => order.id === INTRO_ORDERS.first.id).pay, 500);
  trader.s.orders.find(order => order.id === INTRO_ORDERS.first.id).pay = 500;
  trader.print('cat');
  trader.run('shipOrder', { id: INTRO_ORDERS.first.id });
  trader.run('buyPrinter', { tier: 2 });
  equal(trader.s.tier, 2);
});

test('selecting an available blueprint uses a compatible owned printer', () => {
  const p = player();
  p.s.money = 5000;
  p.run('buyPrinter', { tier: 1 });
  equal(act(p.s, 'selectBlueprint', { id: 'puppy' }, p.time()).code, 'locked');
  p.run('buyPrinter', { tier: 2 });
  p.run('usePrinter', { tier: 1 });
  p.run('selectBlueprint', { id: 'puppy' });
  equal(p.s.activeTier, 2);
  equal(p.s.model, 'puppy');
});

test('print modes, new filaments and the emergency PLA spool change material and quality correctly', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  const fast = p.print('cat', 'fast');
  p.run('sell');
  const fine = p.print('cat', 'fine');
  p.run('sell');
  ok(fine.quality > fast.quality);
  ok(fine.price > fast.price);
  equal(act(p.s, 'selectMaterial', { id: 'petg' }, p.time()).code, 'locked');
  p.s.money = 2000;
  p.run('buyPrinter', { tier: 2 });
  p.run('buyMaterial', { id: 'petg' });
  p.run('selectMaterial', { id: 'petg' });
  const before = p.s.stock.petg;
  const petg = p.print('puppy', 'standard');
  equal(petg.material, 'petg');
  ok(p.s.stock.petg < before);
  p.run('sell');

  p.s.money = 2;
  p.s.stock.pla = 0;
  p.run('selectMaterial', { id: 'pla' });
  const supply = p.run('buyMaterial', { id: 'pla' });
  ok(supply.emergency);
  p.print('cat', 'standard');
  ok(p.run('sell').earned > 100);
});

test('collection tracks distinct 3D items and preserves a reassigned or hidden shelf slot', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  const item = p.print('cat');
  p.run('collect');
  equal(p.s.collection.length, 1);
  equal(p.s.collection[0].model, item.model);
  p.run('setShelfSlot', { id: item.id, slot: 3 });
  equal(p.s.collection[0].slot, 3);
  p.run('setShelfSlot', { id: item.id, slot: -1 });
  equal(migrate(p.s, p.time()).collection[0].slot, -1);
  p.print('cat');
  equal(act(p.s, 'collect', {}, p.time()).code, 'duplicateEdition');
  p.run('take');
  p.print('duck');
  p.run('collect');
  ok(isUnlocked(p.s, allProducts.get('star')));
  ok(getCollectionSets(p.s).some((category) => category.id === 'cats' && category.count === 1));
});

test('finish odds match the displayed weights and more precise modes raise the gilded chance', () => {
  for (const mode of ['fast', 'standard', 'fine']) {
    const counts = new Map(FINISHES.map(finish => [finish.id, 0]));
    for (let index = 0; index < 1000; index++) {
      const id = rollFinish(mode, (index + 0.5) / 1000);
      counts.set(id, counts.get(id) + 1);
    }
    deepEqual([...counts.values()], finishOdds(mode).map(finish => finish.chance * 10));
  }
  deepEqual(['fast', 'standard', 'fine'].map(mode => finishOdds(mode).at(-1).chance), [1, 3, 5]);
});

test('a rolled finish survives reload and upgrades the print without duplicating model progress', (t) => {
  let sample = 0.9999;
  t.mock.method(Math, 'random', () => sample);
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  const usual = p.print('cat');
  equal(usual.finish, 'standard');
  p.run('collect');
  const { job } = p.run('print');
  equal(job.finish, 'gilded');
  sample = 0;
  const save = migrate(JSON.stringify(p.s), p.time());
  tick(save, job.ends);
  equal(save.completed.finish, 'gilded');
  equal(save.completed.quality, usual.quality);
  equal(save.completed.color, usual.color);
  equal(save.completed.price, 3 * usual.price);
  const previousReputation = save.reputation;
  ok(act(save, 'collect', {}, job.ends).ok);
  equal(save.reputation, previousReputation);
  equal(save.stats.collected, 1);
  equal(getCollectionSets(save).find(set => set.id === 'cats').count, 1);
  const oldSave = JSON.parse(JSON.stringify(save));
  oldSave.collection[1].price = Math.round(1.24 * usual.price);
  const reloaded = migrate(oldSave, job.ends);
  deepEqual(reloaded.collection.map(item => item.finish), ['standard', 'gilded']);
  deepEqual(reloaded.collection.map(item => item.price), [usual.price, 3 * usual.price]);
});

test('orders with several qualifying prints keep the rarest finish for the player', (t) => {
  let sample = 0;
  t.mock.method(Math, 'random', () => sample);
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  p.print('cat');
  p.run('sell');
  sample = 0.999;
  const gilded = p.print('cat');
  p.run('take');
  sample = 0;
  p.print('cat');
  p.run('shipOrder', { id: INTRO_ORDERS.first.id });
  equal(p.s.completed, null);
  deepEqual(p.s.inventory.map(item => item.id), [gilded.id]);
});

test('orders reserve only appropriate stock, pay once, unlock blueprints, and deduplicate rewards', () => {
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  const order = p.s.orders[0];
  for (let index = 0; index < order.qty; index++) {
    p.print(order.model, 'fine', order.color);
    if (index < order.qty - 1) p.run('take');
  }
  equal(orderEligible(p.s, order).length, order.qty);
  const { earned } = p.run('shipOrder', { id: order.id });
  equal(earned, order.pay + ECONOMY.firstSaleBonus);
  equal(p.s.stats.orders, 1);
  equal(p.s.inventory.length, 0);
  equal(p.s.completed, null);
  ok(isUnlocked(p.s, allProducts.get('whale')));
  equal(act(p.s, 'shipOrder', { id: order.id }, p.time()).code, 'missing');
  p.run('reward', { id: 'ad-one', kind: 'order', target: order.id });
  const after = migrate(JSON.stringify(p.s), p.time());
  equal(act(after, 'reward', { id: 'ad-one', kind: 'order', target: order.id }, p.time()).code, 'duplicate');
  equal(act(after, 'reward', { id: 'ad-two', kind: 'order', target: order.id }, p.time()).code, 'duplicate');
});

function enterWorkshop(p) {
  p.run('buyPrinter', { tier: 1 });
  p.s.money = 100000;
  p.s.reputation = 100;
  for (let tier = 2; tier <= 5; tier++) p.run('buyPrinter', { tier });
  const room = getRoomOffer(p.s);
  ok(room.available);
  p.run('upgradeRoom');
  const starter = p.s.equipment.find((equipment) => equipment.type === 'printer');
  return starter;
}

test('room transition preserves the personal printer, shelf and grid assets; factory stations build and move', () => {
  const p = player();
  enterWorkshop(p);
  deepEqual(p.s.ownedPrinters, [1, 2, 3, 4, 5]);
  equal(p.s.equipment.filter((equipment) => equipment.type === 'printer').length, 4);
  p.print('cat');
  p.run('collect');
  p.run('upgradeRoom');
  equal(p.s.stage, 2);
  equal(p.s.collection[0].model, 'cat');
  p.run('hire', { id: 'operator' });
  const occupied = p.s.equipment[0];
  equal(act(p.s, 'build', { type: 'rack', x: occupied.x, y: occupied.y }, p.time()).code, 'occupied');
  const before = warehouseCapacity(p.s);
  const { device } = p.run('build', { type: 'rack', x: 1, y: 2 });
  equal(warehouseCapacity(p.s), before + 30);
  p.run('move', { id: device.id, x: 2, y: 2 });
  equal(device.x, 2);
  p.run('usePrinter', { tier: 3 });
  equal(p.s.activeTier, 3);
  equal(p.s.tier, 5);
});

test('factory adds a corporate contract with both guides and older orders still present', () => {
  const p = player();
  p.s.money = 200000;
  p.s.reputation = 105;
  for (let tier = 1; tier <= 5; tier++) p.run('buyPrinter', { tier });
  p.print('cat');
  p.run('sell');
  p.run('upgradeRoom');
  const existing = p.s.orders.map(order => order.id);
  ok(existing.includes(INTRO_ORDERS.first.id) && existing.includes(INTRO_ORDERS.workshop.id));
  p.run('upgradeRoom');
  p.run('upgradeRoom');
  equal(p.s.orders.filter(order => order.kind === 'corporate').length, 1);
  ok(existing.every(id => p.s.orders.some(order => order.id === id)));
  p.run('upgradeRoom');
  equal(migrate(p.s, p.time()).orders.filter(order => order.kind === 'corporate').length, 2);
});

test('production queue waits for an operator and stock, then travels through every stage to inventory', () => {
  const p = player();
  const printer = enterWorkshop(p);
  p.s.stock.pla = 0;
  const { line } = p.run('createLine', { printer: printer.id, model: 'cat' });
  p.run('queue', { id: line.id, model: 'duck', qty: 2 });
  p.run('lineOptions', { id: line.id, repeat: false });
  p.run('toggleLine', { id: line.id });
  p.advance(5);
  equal(line.blocked, 'staff');
  p.run('hire', { id: 'operator' });
  p.run('assignStaff', { id: 'operator', equipment: printer.id });
  p.advance(5);
  equal(line.blocked, 'materials');
  p.run('buyMaterial', { id: 'pla' });
  const phases = new Set();
  for (let time = 0; time < 42000; time += 80) {
    p.advance(80);
    phases.add(line.phase);
  }
  for (const phase of ['printing', 'processing', 'inspection', 'packaging', 'warehouse', 'shipping']) ok(phases.has(phase), phase);
  equal(p.s.stats.auto, 2);
  equal(line.produced, 2);
  equal(line.blocked, 'queue');
  equal(p.s.inventory.length, 2);
  ok(p.s.inventory.every((item) => item.model === 'duck'));
  equal(p.s.stock.pla, MATERIALS[0].grams - 2 * allProducts.get('duck').grams);
});

test('the guided workshop batch uses a real operator, queue, stock and one shipment', () => {
  const p = player();
  enterWorkshop(p);
  const { workshop } = INTRO_ORDERS;
  const original = getWorkshopIntro(p.s);
  equal(original.order.id, workshop.id);
  equal(act(p.s, 'prepareWorkshopLine', {}, p.time()).code, 'staff');
  p.run('hire', { id: 'operator' });
  const { line } = p.run('prepareWorkshopLine');
  equal(line.repeat, false);
  equal(line.queue[0].qty, 3);
  equal(p.s.assignments[line.printer], 'operator');
  equal(act(p.s, 'prepareWorkshopLine', {}, p.time()).code, 'locked');
  p.s.stock.pla = 0;
  p.run('toggleLine', { id: line.id });
  p.advance(1);
  equal(line.blocked, 'materials');
  p.run('buyMaterial', { id: 'pla' });
  p.advance(60_000);
  equal(line.produced, 3);
  equal(getWorkshopIntro(p.s).available, 3);
  const restored = migrate(JSON.stringify(p.s), p.time());
  equal(getWorkshopIntro(restored).line.id, line.id);
  const before = restored.money;
  const result = act(restored, 'shipOrder', { id: workshop.id }, p.time());
  ok(result.ok);
  equal(restored.money, before + workshop.pay + ECONOMY.firstSaleBonus);
  equal(restored.stats.shipped, 3);
  equal(getWorkshopIntro(restored), null);
  equal(getWorkshopIntro(migrate(JSON.stringify(restored), p.time())), null);
});

test('launching the first batch hires once, reuses an available operator, and leaves an unaffordable batch unchanged', () => {
  const operator = STAFF.find(worker => worker.id === 'operator');
  const first = player();
  enterWorkshop(first);
  first.s.money = operator.cost - 1;
  equal(getWorkshopIntro(first.s).hireCost, operator.cost);
  equal(act(first.s, 'launchWorkshopBatch', {}, first.time()).code, 'funds');
  equal(first.s.money, operator.cost - 1);
  equal(first.s.staff.operator ?? 0, 0);
  equal(first.s.lines.length, 0);
  first.s.money = operator.cost;
  first.s.stock.pla = 0;
  const { line } = first.run('launchWorkshopBatch');
  equal(first.s.money, 0);
  equal(first.s.staff.operator, 1);
  equal(first.s.assignments[line.printer], 'operator');
  equal(line.running, true);
  equal(line.queue[0].qty, INTRO_ORDERS.workshop.qty);
  equal(act(first.s, 'launchWorkshopBatch', {}, first.time()).code, 'locked');
  equal(first.s.lines.length, 1);
  equal(first.s.staff.operator, 1);
  equal(line.blocked, 'materials');

  const staffed = player();
  const printer = enterWorkshop(staffed);
  staffed.run('hire', { id: 'operator' });
  staffed.run('assignStaff', { equipment: printer.id, id: 'operator' });
  staffed.s.money = 0;
  equal(getWorkshopIntro(staffed.s).hireCost, 0);
  equal(staffed.run('launchWorkshopBatch').line.printer, printer.id);
  equal(staffed.s.staff.operator, 1);
  equal(staffed.s.money, 0);
});

test('an order batch quotes and prints only the missing items, persists its mode, and waits for manual shipping', () => {
  const p = player();
  enterWorkshop(p);
  p.run('upgradeRoom');
  p.run('hire', { id: 'operator' });
  p.run('hire', { id: 'manager' });
  p.s.stock.pla = 1000;
  const color = MATERIALS[0].colors[1];
  const order = {
    id: 'missing-batch', model: 'cat', color, kind: 'wholesale', minQuality: 100, qty: 10, pay: 1600,
    expires: p.time() + 600_000,
  };
  p.s.orders.unshift(order);
  for (let count = 0; count < 4; count++) {
    p.print('cat', 'fine', color);
    if (count < 3) p.run('take');
  }
  const plan = getOrderPrintPlan(p.s, order, p.time());
  equal(plan.kind, 'batch');
  equal(plan.code, '');
  equal(plan.available, 4);
  equal(plan.qty, 6);
  equal(plan.mode, 'fine');
  equal(plan.quality, 100);
  equal(plan.color, color);
  equal(plan.materialCost, filamentCost(MATERIALS[0], plan.grams));
  equal(plan.profit, order.pay - plan.materialCost - plan.payrollCost);
  equal(act(p.s, 'launchOrderBatch', { id: order.id, qty: 5 }, p.time()).code, 'stale');
  equal(p.s.lines.length, 0);

  const before = p.s.money;
  const { line } = p.run('launchOrderBatch', { id: order.id, qty: 6 });
  equal(p.s.money, before);
  equal(line.orderId, order.id);
  const restored = migrate(JSON.stringify(p.s), p.time());
  const queued = getOrderPrintPlan(restored, order, p.time());
  equal(queued.code, 'queued');
  equal(queued.pending, 6);
  equal(queued.line.queue[0].mode, 'fine');
  equal(act(restored, 'launchOrderBatch', { id: order.id }, p.time()).code, 'queued');
  tick(restored, p.time() + 180_000);
  equal(restored.stats.auto, 6);
  equal(restored.lines.length, 1);
  equal(restored.lines[0].running, false);
  equal(restored.orders.some((entry) => entry.id === order.id), true);
  equal(getOrderPrintPlan(restored, order, p.time() + 180_000).code, 'ready');
  ok(act(restored, 'shipOrder', { id: order.id }, p.time() + 180_000).ok);
  equal(restored.stats.shipped, 10);
});

test('an order can launch a compatible manual print and preserves the order on the bench across reload', () => {
  const p = player();
  p.s.money = 10_000;
  p.run('buyPrinter', { tier: 1 });
  p.run('buyPrinter', { tier: 2 });
  p.run('usePrinter', { tier: 1 });
  const petg = MATERIALS.find((entry) => entry.id === 'petg');
  const order = {
    id: 'manual-quality', model: 'cat', color: petg.colors[0], kind: 'personal', minQuality: 93, qty: 2, pay: 500,
    expires: p.time() + 60_000,
  };
  p.s.orders.unshift(order);
  const plan = getOrderPrintPlan(p.s, order, p.time());
  equal(plan.kind, 'manual');
  equal(plan.qty, 1);
  equal(plan.tier, 2);
  equal(plan.mode, 'fine');
  equal(plan.material, petg.id);
  equal(plan.profit, order.pay - filamentCost(petg, plan.grams * 2));
  const filament = p.s.stock[petg.id];
  const { job } = p.run('launchOrderPrint', { id: order.id });
  equal(p.s.stock[petg.id], filament - plan.grams);
  equal(job.orderId, order.id);
  equal(getOrderPrintPlan(p.s, order, p.time()).code, 'queued');
  let restored = migrate(JSON.stringify(p.s), p.time());
  tick(restored, job.ends);
  restored = migrate(JSON.stringify(restored), job.ends);
  equal(restored.completed.orderId, order.id);
  equal(restored.completed.color, order.color);
  equal(getOrderPrintPlan(restored, order, job.ends).code, 'busy');
  ok(act(restored, 'take', {}, job.ends).ok);
  restored.stock[petg.id] = 0;
  const shortage = getOrderPrintPlan(restored, order, job.ends);
  equal(shortage.code, 'materials');
  equal(shortage.shortage, shortage.grams);
  equal(act(restored, 'launchOrderPrint', { id: order.id }, job.ends).code, 'materials');
  equal(restored.job, null);
});

test('automatic dispatch uses warehoused items and leaves the finished manual print on the bench', () => {
  const p = player();
  const printer = enterWorkshop(p);
  p.run('upgradeRoom');
  p.run('hire', { id: 'operator' });
  p.run('hire', { id: 'manager' });
  const manual = p.print('duck');
  const { workshop } = INTRO_ORDERS;
  const { line } = p.run('createLine', { printer: printer.id, model: workshop.model });
  p.run('lineOptions', { id: line.id, repeat: false, orderId: workshop.id });
  p.run('queue', { id: line.id, qty: 2 });
  p.run('toggleLine', { id: line.id });
  equal(p.away(60_000).orders, 0);
  equal(p.s.completed.id, manual.id);
  equal(p.s.inventory.length, 2);
  p.run('queue', { id: line.id, qty: 1 });
  equal(p.away(60_000).orders, 1);
  equal(p.s.completed.id, manual.id);
  equal(p.s.inventory.length, 0);
});

test('managers can resupply lines, offline progress uses real simulation and bonus is idempotent', () => {
  const p = player();
  const printer = enterWorkshop(p);
  p.run('upgradeRoom');
  p.run('hire', { id: 'operator' });
  p.run('hire', { id: 'manager' });
  const { line } = p.run('createLine', { printer: printer.id, model: 'cat' });
  p.run('lineOptions', { id: line.id, autoBuy: true, autoSell: true });
  p.run('toggleLine', { id: line.id });
  p.s.stock.pla = allProducts.get('cat').grams;
  const restored = migrate(JSON.stringify(p.s), p.time());
  const one = offline(restored, p.time() + 120000);
  ok(one.produced >= 5);
  ok(one.shipped >= 4);
  ok(one.earned > 0 && one.materialUsed > allProducts.get('cat').grams);
  const two = offline(restored, p.time() + 120000);
  equal(two.earned, 0);
  equal(two.produced, 0);
  const bonus = act(restored, 'reward', { id: 'offline-video-1', kind: 'offline', target: one.id }, p.time() + 120000);
  ok(bonus.ok);
  equal(bonus.earned, one.earned);
  equal(act(restored, 'reward', { id: 'offline-video-2', kind: 'offline', target: one.id }, p.time() + 120000).code, 'duplicate');
});

test('pause holds both time and work; stale saves cannot claim over the earned interval', () => {
  const p = player();
  p.run('buyPrinter', { tier: 1 });
  const { job } = p.run('print');
  const ends = job.ends;
  resumeAfterPause(p.s, 10000, p.time() + 10000);
  equal(job.ends, ends + 10000);
  equal(printProgress(p.s, p.time() + 10000), 0);
  tick(p.s, p.time() + 10001);
  equal(p.s.completed, null);
  tick(p.s, ends + 10000);
  ok(p.s.completed);
  const later = p.time() + ECONOMY.maxOfflineMilliseconds * 18;
  equal(offline(p.s, later).elapsed, ECONOMY.maxOfflineMilliseconds);
  equal(offline(p.s, later).elapsed, 0);
});

test('malformed saves normalize values and keep valid language, sound and statistics', () => {
  equal(migrate('invalid', origin).money, ECONOMY.startingCash);
  const raw = { balance: 785, printerTier: 2, stock: { pla: -10, petg: 54 }, stage: -1,
    completed: { id: 'item-12', model: 'fake' }, settings: { locale: 'en', localeManual: true, music: false, soundVolume: 0.2 },
    stats: { orders: 2, printed: -1 }, lastSeen: origin + 12, equipment: [{ id: 'a', type: 'bad' }] };
  const result = migrate(raw, origin);
  equal(result.money, 785);
  equal(result.tier, 2);
  equal(result.stage, 0);
  equal(result.stock.pla, 0);
  equal(result.stock.petg, 54);
  equal(result.settings.locale, 'en');
  equal(result.settings.localeManual, true);
  equal(result.settings.music, false);
  equal(result.settings.soundVolume, 0.2);
  equal(result.stats.orders, 2);
  equal(result.stats.printed, 0);
  equal(result.completed, null);
  equal(result.lastSeen, origin);
});

test('economy reaches five printers and a workshop without ads under multiple play styles', (t) => {
  let seed = 72;
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  for (const strategy of ['variety', 'contracts', 'fast']) {
    const p = player();
    p.run('buyPrinter', { tier: 1 });
    let cycles = 0;
    const elapsedAt = {};
    while (p.s.stage === 0 && cycles < 150) {
      const tierCost = PRINTERS[p.s.tier]?.cost ?? 0;
      if (tierCost && p.s.money >= tierCost) {
        p.run('buyPrinter', { tier: p.s.tier + 1 });
        elapsedAt[p.s.tier] = (p.time() - origin) / 1000;
        continue;
      }
      if (!tierCost && getRoomOffer(p.s).available) {
        p.run('upgradeRoom');
        continue;
      }
      const unlocked = PRODUCTS.filter((product) => isUnlocked(p.s, product));
      if (strategy === 'contracts') {
        const order = [...p.s.orders].sort((a, b) => b.pay / b.qty - a.pay / a.qty)[0];
        if (order) {
          for (let index = 0; index < order.qty; index++) {
            p.print(order.model, 'standard', order.color);
            if (index < order.qty - 1) p.run('take');
            cycles++;
          }
          p.run('shipOrder', { id: order.id });
          continue;
        }
      }
      const available = unlocked.filter((product) => product.tier === p.s.tier);
      const models = available.length ? available : unlocked;
      const pick = strategy === 'fast' ? [...models].sort((a, b) => b.price / b.seconds - a.price / a.seconds)[0] : models[cycles % models.length];
      const fuelBudget = p.s.stock.pla + Math.floor(p.s.money * MATERIALS[0].grams / MATERIALS[0].cost);
      const model = fuelBudget < Math.ceil(pick.grams * 1.08) ? allProducts.get('cat') : pick;
      const item = p.print(model.id, strategy === 'fast' ? 'fast' : 'standard');
      if (strategy === 'variety' && p.s.collection.length < 12 && !p.s.collection.some((entry) => entry.model === item.model)) p.run('collect');
      else p.run('sell');
      for (const achievement of ['first-print', 'dozen', 'shelf']) {
        act(p.s, 'claimAchievement', { id: achievement }, p.time());
      }
      cycles++;
    }
    equal(p.s.tier, 5, strategy);
    equal(p.s.stage, 1, strategy);
    equal(p.s.rewardIds.length, 0);
    t.diagnostic(`${strategy}: ${cycles} prints; tier 2 at ${Math.round(elapsedAt[2])}s, tier 5 at ${Math.round(elapsedAt[5])}s, workshop at ${Math.round((p.time() - origin) / 1000)}s game time`);
    if (strategy === 'contracts') playEndgame(p, t);
  }
});

function playEndgame(p, t) {
  function sellDragonsUntil(amount, qualifyForRoom = false) {
    for (let prints = 0; prints < 30; prints++) {
      if (p.s.money >= amount && (!qualifyForRoom || getRoomOffer(p.s).available)) return;
      p.print('dragon', 'standard');
      p.run('sell');
    }
    ok(false, 'room development should continue through natural trading');
  }

  sellDragonsUntil(getRoomOffer(p.s).cost + 4000, true);
  p.run('upgradeRoom');
  p.run('hire', { id: 'operator' });
  p.run('hire', { id: 'manager' });
  const tierFour = p.s.equipment.find((entry) => entry.type === 'printer' && entry.tier === 4);
  const { line } = p.run('createLine', { printer: tierFour.id, model: 'dragon' });
  p.run('lineOptions', { id: line.id, autoSell: true, autoBuy: true });
  p.run('toggleLine', { id: line.id });
  for (let sessions = 0; sessions < 4 && !getRoomOffer(p.s).available; sessions++) {
    p.away(10 * 60 * 1000);
  }
  ok(getRoomOffer(p.s).available);
  p.run('upgradeRoom');
  equal(p.s.stage, 3);
  const contract = p.s.orders.find((entry) => entry.kind === 'corporate');
  ok(contract);
  const model = allProducts.get(contract.model);
  const equipped = model.tier <= 4 ? tierFour : p.run('build', { type: 'printer', tier: 5, x: 5, y: 1 }).device;
  const contractLine = equipped.id === tierFour.id ? line : p.run('createLine', { printer: equipped.id }).line;
  if (contractLine.running) p.run('toggleLine', { id: contractLine.id });
  p.run('queue', { id: contractLine.id, model: contract.model, qty: contract.qty });
  p.run('lineOptions', { id: contractLine.id, autoBuy: true, orderId: contract.id, repeat: false });
  p.run('toggleLine', { id: contractLine.id });
  const report = p.away(18 * 60 * 1000);
  ok(report.orders >= 1);
  ok(!p.s.orders.some((entry) => entry.id === contract.id));
  p.run('lineOptions', { id: line.id, orderId: null, autoSell: true, repeat: true });
  for (let sessions = 0; sessions < 7 && !getRoomOffer(p.s).available; sessions++) {
    p.away(10 * 60 * 1000);
  }
  p.run('upgradeRoom');
  equal(p.s.stage, 4);
  equal(p.s.rewardIds.length, 0);
  t.diagnostic(`continued contract play: corporation with ${p.s.stats.auto} line prints, ${p.s.stats.orders} fulfilled orders, no ads`);
}
