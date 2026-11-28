import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { act, initialState } from '../src/sim.js';
import { LOCAL_SAVE_KEY as saveKey } from '../src/progress.js';

const baseURL = process.argv[2] ?? 'http://localhost:4192';
const captureDirectory = process.argv[3];

const browser = await chromium.launch({
  executablePath: process.env.TYCOON_CHROMIUM || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});

const viewport = captureDirectory ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
const page = await browser.newPage({ viewport, locale: 'en-US' });
page.setDefaultTimeout(30000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (event) => {
  if (event.type() === 'error') errors.push(event.text());
});

const saveTime = Date.now();
const game = initialState(saveTime - 10000);
game.money = 160000;
game.reputation = 105;
for (let tier = 1; tier <= 5; tier++) assert.ok(act(game, 'buyPrinter', { tier }, saveTime - 10000).ok);
assert.ok(act(game, 'print', {}, saveTime - 10000).ok);
assert.ok(act(game, 'sell', {}, saveTime).ok);
assert.ok(act(game, 'settings', { locale: 'en', sound: false, music: false, quality: captureDirectory ? 'auto' : 'low' }, saveTime).ok);

const find = (selector) => page.locator(selector + ':visible').first();
const click = (selector) => find(selector).click();
const actButton = (type, id) => `[data-action="${type}"]${id ? `[data-id="${id}"]` : ''}`;
const section = (name) => click(`[data-nav="${name}"]`);
const readSave = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), saveKey);
const waitState = (checks) => page.waitForFunction(([key, checks]) => {
  const state = JSON.parse(localStorage.getItem(key));
  return state && checks.every(({ key, value, min }) => {
    const part = key.split('.').reduce((object, name) => object?.[name], state);
    return min == null ? part === value : part >= min;
  });
}, [saveKey, checks]);

try {
  if (captureDirectory) await mkdir(captureDirectory, { recursive: true });
  await page.addInitScript(([key, saved]) => {
    if (!sessionStorage.getItem('preloaded-test-save')) {
      localStorage.setItem(key, JSON.stringify(saved));
      sessionStorage.setItem('preloaded-test-save', '1');
    }
  }, [saveKey, game]);
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await find(actButton('print')).waitFor();
  await click(actButton('upgradeRoom'));
  await waitState([{ key: 'stage', value: 1 }]);
  assert.equal((await readSave()).equipment.filter((item) => item.type === 'printer').length, 4);

  await section('staff');
  await click(actButton('hire', 'operator'));
  const starter = (await readSave()).equipment.find((item) => item.type === 'printer');
  await find(`[data-manage-field="assignStaff"][data-id="${starter.id}"]`).selectOption('operator');
  await waitState([{ key: `assignments.${starter.id}`, value: 'operator' }]);

  await section('factory');
  await click('[data-manage="factoryTab"][data-tab="floor"]');
  await click('[data-manage="buildPick"][data-id="rack"]');
  await click('[data-manage="tile"][data-x="3"][data-y="2"]');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.equipment.some(device => device.x === 3 && device.y === 2), saveKey);
  const rack = (await readSave()).equipment.find((device) => device.x === 3 && device.y === 2);
  assert.equal(rack.type, 'rack');
  await click(`[data-manage="tile"][data-id="${rack.id}"]`);
  await click('[data-manage="tile"][data-x="2"][data-y="2"]');
  await page.waitForFunction(([key, id]) => JSON.parse(localStorage.getItem(key))?.equipment.some(device => device.id === id && device.x === 2), [saveKey, rack.id]);
  assert.ok((await readSave()).equipment.some((device) => device.id === rack.id && device.x === 2));

  await click('[data-manage="factoryTab"][data-tab="lines"]');
  await click(`[data-manage="createLine"][data-id="${starter.id}"]`);
  await waitState([{ key: 'lines.0.printer', value: starter.id }]);
  const line = (await readSave()).lines.find((entry) => entry.printer === starter.id);
  await find(`[data-manage-field="repeat"][data-id="${line.id}"]`).uncheck();
  await find(`[data-manage-field="lineModel"][data-id="${line.id}"]`).selectOption('duck');
  await click(`[data-manage="queueLine"][data-id="${line.id}"]`);
  await click(actButton('toggleLine', line.id));
  await waitState([{ key: 'lines.0.phase', value: 'printing' }]);

  if (captureDirectory) {
    await click('[data-manage="factoryTab"][data-tab="floor"]');
    await page.screenshot({ path: join(captureDirectory, 'workshop-production.png'), animations: 'disabled' });
  }
  await waitState([{ key: 'lines.0.produced', value: 1 }]);
  await section('warehouse');
  await page.getByText('Rubber duck', { exact: true }).first().waitFor();
  const good = (await readSave()).inventory.find((item) => item.model === 'duck');
  assert.ok(good);

  await section('factory');
  await click(actButton('upgradeRoom'));
  await waitState([{ key: 'stage', value: 2 }]);
  await section('staff');
  await click(actButton('hire', 'manager'));
  await waitState([{ key: 'staff.manager', value: 1 }]);
  await section('research');
  await click(actButton('research', 'speed'));
  await waitState([{ key: 'research.0', value: 'speed' }]);
  assert.ok((await readSave()).research.includes('speed'));

  await section('factory');
  await click(actButton('upgradeRoom'));
  await waitState([{ key: 'stage', value: 3 }]);
  assert.ok((await readSave()).orders.some((order) => order.kind === 'corporate'));
  if (captureDirectory) {
    await section('factory');
    await page.screenshot({ path: join(captureDirectory, 'factory-management.png'), animations: 'disabled' });
  }

  await page.reload({ waitUntil: 'domcontentloaded' });
  await find(actButton('print')).waitFor();
  const persisted = await readSave();
  assert.equal(persisted.stage, 3);
  assert.equal(persisted.staff.manager, 1);
  assert.ok(persisted.research.includes('speed'));
  assert.ok(persisted.inventory.some((item) => item.id === good.id));
  assert.deepEqual(errors, []);
  console.log('PASS management browser: moved into workshop, hired and assigned operator, built and moved equipment, queued an item through all production phases, received it in warehouse, hired manager, researched technology, opened factory and corporate contract, restored state after reload.');
} finally {
  await browser.close();
}
