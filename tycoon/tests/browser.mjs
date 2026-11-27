import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { LOCAL_SAVE_KEY } from '../src/progress.js';

const baseURL = process.argv[2] ?? 'http://localhost:4173';
const captureDirectory = process.argv[3];
const executablePath = process.env.TYCOON_CHROMIUM || undefined;
const viewports = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 1280, height: 720 },
  { width: 390, height: 844, touch: true },
  { width: 844, height: 390, touch: true },
  { width: 360, height: 640, touch: true },
];

const browser = await chromium.launch({
  executablePath,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
  ],
});

function action(page, type) {
  return page.locator(`[data-action="${type}"]:visible`).first();
}

async function attach(viewport, { deviceScaleFactor = 1 } = {}) {
  const { width, height, touch } = viewport;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor,
    hasTouch: !!touch,
    isMobile: !!touch,
    locale: 'ru-RU',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') {
      const { url } = message.location();
      errors.push(url ? `${message.text()} (${url})` : message.text());
    }
  });
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await action(page, 'buyPrinter').waitFor();
  if (captureDirectory) {
    await page.locator('html.has-atlas').waitFor();
    await page.evaluate(() => document.fonts.ready);
  }
  assert.equal(await page.locator('html').getAttribute('lang'), 'ru');
  assert.ok(await page.locator('#workshop-canvas:visible').count(), 'the 3D canvas is visible');
  assert.equal(await page.locator('#renderer-fallback').isVisible(), false, 'WebGL renderer initialized');
  return { context, page, errors };
}

async function fit(page) {
  const dimensions = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  assert.ok(dimensions.content <= dimensions.viewport + 1, JSON.stringify(dimensions));
}

async function setUpPrinter(page) {
  await action(page, 'buyPrinter').click();
  await action(page, 'print').waitFor();
}

async function waitForProgress(page) {
  await page.waitForFunction(() => {
    const progress = document.querySelector('[role="progressbar"]');
    return progress && Number(progress.getAttribute('aria-valuenow')) > 48;
  });
}

async function print(page, screenshot, touch = false) {
  await press(action(page, 'print'), touch);
  await waitForProgress(page);
  if (screenshot) await screenshot();
  await action(page, 'sell').waitFor({ timeout: 25000 });
}

async function settings(page) {
  await page.locator('[data-ui="settings"]:visible').first().click();
  await page.locator('#sound-toggle').uncheck();
  await page.locator('#language').selectOption('en');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await action(page, 'print').waitFor();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert.equal(await page.getByRole('checkbox', { name: 'Sound effects' }).isChecked(), false);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
}

async function saveData(page) {
  const state = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), LOCAL_SAVE_KEY);
  assert.ok(state?.version, 'the game wrote a versioned local save');
  return state;
}

async function mouseCamera(page) {
  const scene = await page.locator('#workshop-canvas').boundingBox();
  assert.ok(scene?.width > 200 && scene?.height > 150);
  const x = scene.x + scene.width / 2;
  const y = scene.y + scene.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 55, y - 24, { steps: 4 });
  await page.mouse.up();
  await page.mouse.wheel(0, -120);
  await page.locator('[data-ui="reset-camera"]').click();
}

async function touchCamera(page) {
  const canvas = page.locator('#workshop-canvas');
  await canvas.scrollIntoViewIfNeeded();
  const scene = await canvas.boundingBox();
  assert.ok(scene?.width > 150 && scene?.height > 120);
  const x = Math.round(scene.x + scene.width / 2);
  const y = Math.round(scene.y + scene.height / 2);
  const client = await page.context().newCDPSession(page);
  const left = offset => ({ id: 1, x: x - offset, y });
  const right = offset => ({ id: 2, x: x + offset, y });
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [left(24), right(24)] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [left(36), right(36)] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
  await page.locator('[data-ui="reset-camera"]').tap();
}

async function press(locator, touch) {
  if (touch) {
    await locator.tap();
  } else {
    await locator.click();
  }
}

async function viewportTest(viewport) {
  const { page, context, errors } = await attach(viewport);
  try {
    await fit(page);
    await press(action(page, 'buyPrinter'), viewport.touch);
    await action(page, 'print').waitFor();
    await fit(page);
    assert.deepEqual(errors, []);
    console.log(`PASS ${viewport.width}×${viewport.height} ${viewport.touch ? 'touch' : 'mouse'}, starter purchase, canvas, layout`);
  } finally {
    await context.close();
  }
}

async function desktopLoop() {
  const { page, context, errors } = await attach(viewports[0]);
  const capture = captureDirectory
    ? file => page.screenshot({ path: join(captureDirectory, file), animations: 'disabled' })
    : null;
  try {
    await setUpPrinter(page);
    const before = await saveData(page);
    assert.equal(before.tier, 1);
    await mouseCamera(page);
    await print(page, capture && (() => capture('desktop-printing.png')));
    if (capture) await capture('desktop-print-complete.png');
    await action(page, 'sell').click();
    await action(page, 'print').waitFor();
    const after = await saveData(page);
    assert.ok(after.money > before.money, 'sale credited cash');
    assert.ok(after.stock.pla < before.stock.pla, 'printing consumed filament');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await action(page, 'print').waitFor();
    assert.equal(await action(page, 'buyPrinter').count(), 0);
    assert.equal(await action(page, 'sell').count(), 0);
    assert.equal((await saveData(page)).money, after.money, 'reloading did not repeat the sale');
    await settings(page);
    assert.match(await action(page, 'print').innerText(), /Start printing/i);
    assert.deepEqual(errors, []);
    console.log('PASS desktop purchase → print → sell → reload, English settings persistence');
  } finally {
    await context.close();
  }
}

async function mobileLoop() {
  const { page, context, errors } = await attach(viewports.at(-1), { deviceScaleFactor: 2 });
  const capture = captureDirectory && (async file => {
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      document.querySelector('.workspace-content')?.scrollTo(0, 0);
    });
    await page.screenshot({ path: join(captureDirectory, file), animations: 'disabled' });
  });
  try {
    await press(action(page, 'buyPrinter'), true);
    await action(page, 'print').waitFor();
    await touchCamera(page);
    await print(page, capture && (() => capture('mobile-printing.png')), true);
    if (capture) await capture('mobile-print-complete.png');
    await press(action(page, 'sell'), true);
    await action(page, 'print').waitFor();
    await print(page, null, true);
    await press(action(page, 'collect'), true);
    await action(page, 'print').waitFor();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await action(page, 'print').waitFor();
    assert.ok((await saveData(page)).collection.some(item => item.model === 'cat'), 'collection survived reload');
    const collection = page.locator('[data-nav="collection"]:visible').first();
    await collection.tap();
    await page.getByText('Котёнок', { exact: true }).first().waitFor();
    assert.deepEqual(errors, []);
    console.log('PASS touch purchase, print, collect and reload at 360×640 CSS px');
  } finally {
    await context.close();
  }
}

try {
  if (captureDirectory) await mkdir(captureDirectory, { recursive: true });
  const cases = [
    ['desktop game loop', desktopLoop],
    ['mobile game loop', mobileLoop],
    ...viewports.map(viewport => [`${viewport.width}×${viewport.height}`, () => viewportTest(viewport)]),
  ];
  const failures = [];
  for (const [name, test] of cases) {
    try {
      await test();
    } catch (error) {
      failures.push(name);
      console.error(`FAIL ${name}`, error);
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
