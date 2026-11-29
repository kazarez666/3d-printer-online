import { PRODUCTS } from './products.js';
import { ACHIEVEMENTS, ECONOMY, EQUIPMENT, FINISHES, MATERIALS, PRINTERS, PRINT_MODES, RESEARCH, STAFF, STAGES, filamentCost, finishFor, rollFinish, salePrice } from './economy.js';

export { ACHIEVEMENTS, ECONOMY, EQUIPMENT, MATERIALS, PRINTERS, PRINT_MODES, RESEARCH, STAFF, STAGES };

const VERSION = 4;
const products = new Map(PRODUCTS.map((item) => [item.id, item]));
const materials = new Map(MATERIALS.map((material) => [material.id, material]));
const staff = new Map(STAFF.map((worker) => [worker.id, worker]));
const stations = new Map(EQUIPMENT.map((station) => [station.id, station]));
const research = new Map(RESEARCH.map((tech) => [tech.id, tech]));
const phaseOrder = ['printing', 'processing', 'inspection', 'packaging', 'warehouse', 'shipping'];
const stockLimit = 1000000;
const ore = 'pla';
const defaultColor = MATERIALS[0].colors[0];
export const INTRO_ORDERS = {
  first: { id: 'first-customer', model: 'cat', kind: 'personal', qty: 1, pay: 500, minQuality: 60 },
  workshop: { id: 'workshop-batch', model: 'duck', kind: 'wholesale', qty: 3, pay: 750, minQuality: 65 },
};
const guideOrderIds = new Set(Object.values(INTRO_ORDERS).map((order) => order.id));
const guideDeadline = Number.MAX_SAFE_INTEGER;

const pass = (extra = {}) => ({ ok: true, ...extra });
const fail = (code, extra = {}) => ({ ok: false, code, ...extra });
const numeric = (value, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const bounded = (value, lower, upper, fallback = lower) => Math.max(lower, Math.min(upper, numeric(value, fallback)));
const integer = (value, lower, upper, fallback = lower) => Math.floor(bounded(value, lower, upper, fallback));
const array = (value) => Array.isArray(value) ? value : [];
const record = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const sameId = (left, right) => left != null && right != null && String(left) === String(right);
const named = (list, id) => list.find((item) => sameId(item.id, id));
const assigned = (s, id) => Object.values(s.assignments).filter((assignedId) => assignedId === id).length;
const count = (s, type) => s.equipment.filter((item) => item.type === type).length;
const has = (s, id) => s.research.includes(id);
const workerCount = (s, role) => s.staff[role] || 0;
const collectionModels = s => new Set(s.collection.map(item => item.model));
const editionKey = item => `${item.model}/${finishFor(item.finish).id}`;

export function initialState(now = Date.now()) {
  return {
    version: VERSION,
    money: ECONOMY.startingCash,
    reputation: 0,
    stage: 0,
    tier: 0,
    activeTier: 0,
    ownedPrinters: [],
    model: 'cat',
    material: ore,
    color: defaultColor,
    qualityMode: 'standard',
    stock: { [ore]: ECONOMY.startingPla },
    inventory: [],
    collection: [],
    job: null,
    completed: null,
    orders: [],
    staff: {},
    assignments: {},
    research: [],
    equipment: [],
    lines: [],
    stats: {
      printed: 0, earned: 0, orders: 0, collected: 0, auto: 0, shipped: 0,
      record: 0, materialUsed: 0, autoRevenue: 0, autoCosts: 0,
    },
    settings: { locale: null, localeManual: false, sound: true, music: true, quality: 'auto', soundVolume: 0.7, musicVolume: 0.45 },
    achievements: [],
    setRewards: [],
    rewardIds: [],
    recentOrderBonus: null,
    recentOfflineBonus: null,
    boosts: { speedUntil: 0 },
    tutorial: 0,
    workshopIntroDone: false,
    nextId: 1,
    lastSeen: now,
  };
}

function itemFrom(raw) {
  if (!raw || !products.has(raw.model) || raw.id == null) return null;
  const product = products.get(raw.model);
  const material = materials.get(raw.material) ?? materials.get(ore);
  const quality = integer(raw.quality, 1, 100, 76);
  const finish = finishFor(raw.finish);
  return {
    id: String(raw.id),
    model: product.id,
    material: material.id,
    color: integer(raw.color, 0, 0xffffff, defaultColor),
    quality,
    rarity: product.rarity,
    finish: finish.id,
    price: salePrice(product, material, quality, finish.id),
    ...(typeof raw.orderId === 'string' ? { orderId: raw.orderId } : {}),
    ...(Number.isInteger(raw.slot) && raw.slot >= -1 ? { slot: Math.min(raw.slot, 71) } : {}),
  };
}

function jobFrom(raw, now) {
  if (!raw || !products.has(raw.model) || !materials.has(raw.material)) return null;
  const started = bounded(raw.started, 0, now, now);
  const { orderId, ...fields } = raw;
  return {
    ...fields,
    started,
    ends: bounded(raw.ends, started, Math.max(now, started) + 3600000, now),
    color: integer(raw.color, 0, 0xffffff, defaultColor),
    tier: integer(raw.tier, 1, 5),
    mode: Object.hasOwn(PRINT_MODES, raw.mode) ? raw.mode : 'standard',
    finish: finishFor(raw.finish).id,
    ...(typeof orderId === 'string' ? { orderId } : {}),
  };
}

function lineFrom(raw, s, now) {
  if (!raw || raw.id == null || !s.equipment.some((device) => device.type === 'printer' && sameId(device.id, raw.printer))) return null;
  if (!products.has(raw.model)) return null;
  const phase = phaseOrder.includes(raw.phase) ? raw.phase : 'idle';
  const product = itemFrom(raw.product);
  return {
    id: String(raw.id),
    printer: String(raw.printer),
    model: raw.model,
    material: materials.has(raw.material) ? raw.material : ore,
    color: integer(raw.color, 0, 0xffffff, defaultColor),
    running: Boolean(raw.running),
    phase: product ? phase : 'idle',
    progress: bounded(raw.progress, 0, 1),
    produced: integer(raw.produced, 0, 1000000000),
    queue: array(raw.queue)
      .filter((entry) => entry && products.has(entry.model) && materials.has(entry.material))
      .slice(0, ECONOMY.lineQueueLimit)
      .map((entry) => ({
        model: entry.model,
        material: entry.material,
        color: integer(entry.color, 0, 0xffffff, defaultColor),
        qty: integer(entry.qty, 1, ECONOMY.lineQueueLimit),
        ...(Object.hasOwn(PRINT_MODES, entry.mode) ? { mode: entry.mode } : {}),
      })),
    repeat: raw.repeat !== false,
    autoBuy: raw.autoBuy !== false,
    autoSell: raw.autoSell !== false,
    blocked: typeof raw.blocked === 'string' ? raw.blocked : '',
    product,
    started: bounded(raw.started, 0, now, now),
    ends: bounded(raw.ends, 0, now + 3600000, now),
    pausedAt: bounded(raw.pausedAt, 0, now, 0),
    orderId: typeof raw.orderId === 'string' ? raw.orderId : null,
    manualShip: raw.manualShip === true,
    quickBatch: raw.quickBatch && products.has(raw.quickBatch.model) ? {
      model: raw.quickBatch.model,
      qty: integer(raw.quickBatch.qty, 1, 10, 1),
      before: integer(raw.quickBatch.before, 0, 100000000, 0),
    } : null,
    counted: Boolean(raw.counted),
  };
}

export function migrate(raw, now = Date.now()) {
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return initialState(now); }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return initialState(now);
  const s = initialState(now);
  s.money = integer(raw.money ?? raw.balance, 0, Number.MAX_SAFE_INTEGER, s.money);
  s.reputation = integer(raw.reputation, 0, Number.MAX_SAFE_INTEGER);
  s.stage = integer(raw.stage, 0, STAGES.length - 1);
  s.tier = integer(raw.tier ?? raw.printerTier, 0, PRINTERS.length);
  s.ownedPrinters = Array.from({ length: s.tier }, (_, index) => index + 1);
  s.activeTier = integer(raw.activeTier, s.tier > 0 ? 1 : 0, s.tier, s.tier);
  s.model = products.has(raw.model) ? raw.model : s.model;
  s.material = materials.has(raw.material) ? raw.material : ore;
  s.color = integer(raw.color, 0, 0xffffff, defaultColor);
  s.qualityMode = Object.hasOwn(PRINT_MODES, raw.qualityMode) ? raw.qualityMode : s.qualityMode;
  const stock = record(raw.stock ?? raw.materials);
  for (const material of MATERIALS) {
    s.stock[material.id] = integer(stock[material.id], 0, stockLimit, s.stock[material.id] ?? 0);
  }
  s.inventory = array(raw.inventory).slice(0, 1500).map(itemFrom).filter(Boolean);
  const collection = array(raw.collection).slice(0, PRODUCTS.length * FINISHES.length).map(itemFrom).filter(Boolean);
  s.inventory = s.inventory.filter((item, index, entries) => entries.findIndex((entry) => entry.id === item.id) === index);
  const editions = new Set();
  for (const item of collection) {
    const key = editionKey(item);
    if (editions.has(key)) continue;
    editions.add(key);
    s.collection.push(item);
  }
  s.completed = itemFrom(raw.completed);
  s.job = s.completed ? null : jobFrom(raw.job, now);
  s.orders = array(raw.orders).slice(0, 10).filter((entry) => entry && products.has(entry.model) && entry.id != null)
    .map((entry) => ({
      id: String(entry.id),
      model: entry.model,
      kind: ['personal', 'wholesale', 'corporate'].includes(entry.kind) ? entry.kind : 'personal',
      qty: integer(entry.qty, 1, 100),
      pay: entry.id === INTRO_ORDERS.first.id ? INTRO_ORDERS.first.pay : integer(entry.pay, 1, 10000000),
      minQuality: integer(entry.minQuality, 1, 100, 60),
      ...(entry.color != null ? { color: integer(entry.color, 0, 0xffffff, defaultColor) } : {}),
      expires: guideOrderIds.has(String(entry.id)) ? guideDeadline : bounded(entry.expires, 0, now + 86400000, now),
    }));
  const savedStaff = record(raw.staff);
  s.staff = Object.fromEntries(STAFF.filter((worker) => worker.stage <= s.stage).map((worker) => [worker.id, integer(savedStaff[worker.id], 0, 30)]));
  s.research = [...new Set(array(raw.research).filter((id) => research.get(id)?.stage <= s.stage))];
  const [width, height] = STAGES[s.stage].dimensions;
  for (const device of array(raw.equipment).slice(0, width * height)) {
    if (!device || device.id == null || !(stations.get(device.type)?.stage <= s.stage)) continue;
    const x = integer(device.x, 0, width - 1);
    const y = integer(device.y, 0, height - 1);
    if (s.equipment.some((item) => (item.x === x && item.y === y) || sameId(item.id, device.id))) continue;
    s.equipment.push({
      id: String(device.id),
      type: device.type,
      x,
      y,
      ...(device.type === 'printer' ? { tier: integer(device.tier, 1, PRINTERS.length) } : {}),
    });
  }
  for (const device of s.equipment) {
    const role = record(raw.assignments)[device.id];
    if (staff.has(role) && assigned(s, role) < workerCount(s, role)) s.assignments[device.id] = role;
  }
  s.lines = array(raw.lines).slice(0, s.equipment.length).map((line) => lineFrom(line, s, now)).filter(Boolean);
  s.lines = s.lines.filter((line, index, lines) => lines.findIndex((other) => other.printer === line.printer || other.id === line.id) === index);
  const savedStats = record(raw.stats);
  for (const key of Object.keys(s.stats)) s.stats[key] = integer(savedStats[key], 0, Number.MAX_SAFE_INTEGER);
  s.stats.collected = Math.max(s.stats.collected, collectionModels(s).size);
  setSettings(s, record(raw.settings));
  s.achievements = [...new Set(array(raw.achievements).filter((id) => named(ACHIEVEMENTS, id)))];
  s.setRewards = [...new Set(array(raw.setRewards).filter((category) => PRODUCTS.some((product) => product.category === category)))];
  s.rewardIds = [...new Set(array(raw.rewardIds).filter((id) => typeof id === 'string'))].slice(-512);
  s.recentOrderBonus = rewardFrom(raw.recentOrderBonus);
  s.recentOfflineBonus = rewardFrom(raw.recentOfflineBonus);
  s.boosts.speedUntil = bounded(record(raw.boosts).speedUntil, 0, now + 3600000);
  s.tutorial = integer(raw.tutorial, 0, 4, s.stats.earned > 0 ? 4 : s.tier ? 1 : 0);
  s.workshopIntroDone = Boolean(raw.workshopIntroDone ?? (s.stats.auto > 0));
  const existingIds = [s.completed, ...s.inventory, ...s.collection, ...s.equipment, ...s.lines, ...s.orders, ...s.lines.map((line) => line.product)]
    .filter(Boolean)
    .map((item) => Number(item.id.match(/-(\d+)$/)?.[1]) || 0);
  s.nextId = Math.max(1, ...existingIds.map((id) => id + 1), integer(raw.nextId, 1, Number.MAX_SAFE_INTEGER));
  s.lastSeen = bounded(raw.lastSeen ?? raw.savedAt, 0, now, now);
  return s;
}

function rewardFrom(value) {
  return value && typeof value.id === 'string' && Number.isFinite(value.value)
    ? { id: value.id, value: integer(value.value, 0, Number.MAX_SAFE_INTEGER), claimed: Boolean(value.claimed) }
    : null;
}

function nextId(s, prefix) {
  return `${prefix}-${s.nextId++}`;
}

export function printProgress(s, now = Date.now()) {
  if (s.completed) return 1;
  if (!s.job) return 0;
  return Math.max(0, Math.min(1, (now - s.job.started) / Math.max(1, s.job.ends - s.job.started)));
}

export function isUnlocked(s, product) {
  if (!product || s.tier < product.tier) return false;
  const requirements = product.unlock || {};
  const rareUnlock = product.rarity === 'legendary' ? 2 + product.tier : product.rarity === 'epic' ? 1 + product.tier : product.rarity === 'rare' ? Math.max(0, product.tier - 1) : 0;
  return s.stats.orders >= (requirements.orders ?? rareUnlock)
    && (!requirements.collection || collectionModels(s).size >= requirements.collection)
    && (!requirements.research || has(s, requirements.research));
}

function availableMaterial(product, material, tier) {
  return Boolean(material && material.minTier <= tier && (!product.materials?.length || product.materials.includes(material.id)));
}

function printGrams(s, product, mode) {
  const efficiency = (has(s, 'efficiency') ? 0.86 : 1) * (workerCount(s, 'engineer') ? 0.96 : 1);
  const density = mode === 'fine' ? 1.08 : mode === 'fast' ? 0.94 : 1;
  return Math.max(1, Math.ceil(product.grams * efficiency * density));
}

export function estimatePrint(s, id = s.model, mat = s.material, tier = s.activeTier, mode = s.qualityMode, now = Date.now(), automated = false) {
  const product = products.get(id);
  const material = materials.get(mat);
  if (!product || !availableMaterial(product, material, tier)) return null;
  const printer = PRINTERS[tier - 1];
  const setting = PRINT_MODES[mode] || PRINT_MODES.standard;
  const speed = printer.speed * (has(s, 'speed') ? 1 / 0.82 : 1) * (s.boosts.speedUntil > now ? 1.5 : 1);
  return {
    grams: printGrams(s, product, mode),
    seconds: Math.max(3.8, product.seconds * setting.time / speed),
    quality: getQuality(s, product, material, tier, setting, automated),
  };
}

export function warehouseCapacity(s) {
  return STAGES[s.stage].capacity + count(s, 'rack') * 30 + workerCount(s, 'warehouse') * 20 + (has(s, 'logistics') ? 120 : 0);
}

export function getRoomOffer(s) {
  const offer = STAGES[s.stage + 1];
  if (!offer) return null;
  const eligible = s.tier >= offer.minTier && s.reputation >= offer.minRep;
  const affordable = s.money >= offer.cost;
  return { ...offer, eligible, affordable, available: eligible && affordable };
}

export function getAchievements(s) {
  return ACHIEVEMENTS.map((entry) => {
    const value = entry.stat === 'stage' ? s.stage : s.stats[entry.stat] || 0;
    return { ...entry, value, claimed: s.achievements.includes(entry.id), eligible: value >= entry.target };
  });
}

export function getEquipmentCost(s, type, tier = s.tier) {
  const item = stations.get(type);
  if (!item) return 0;
  return type === 'printer' ? Math.max(item.cost, Math.round((PRINTERS[tier - 1]?.cost || 0) * 0.72)) : item.cost;
}

export function getResearchCost(s, id) {
  const item = research.get(id);
  return item ? Math.round(item.cost * Math.max(0.72, 1 - workerCount(s, 'engineer') * 0.08 - count(s, 'lab') * 0.07)) : 0;
}

export function orderEligible(s, order, includeBench = true) {
  if (!order) return [];
  const items = includeBench && s.completed ? [...s.inventory, s.completed] : s.inventory;
  return items.filter((item) => matchesOrder(item, order));
}

function matchesOrder(item, order) {
  return item?.model === order.model && item.quality >= order.minQuality
    && (order.color == null || item.color === order.color);
}

function queuedOrderQuantity(s, line, order, now) {
  const tier = named(s.equipment, line.printer)?.tier;
  const qualifies = (entry) => entry.model === order.model
    && (order.color == null || entry.color === order.color)
    && estimatePrint(s, entry.model, entry.material, tier, entry.mode || 'standard', now, true)?.quality >= order.minQuality;
  if (line.running && line.repeat && qualifies(line)) return order.qty;
  return line.queue.reduce((qty, entry) => qty + (qualifies(entry) ? entry.qty : 0), Number(matchesOrder(line.product, order)));
}

function batchPrinters(s, order, now) {
  if (s.stage < 1 || !phaseCapacity(s, 'processing') || !phaseCapacity(s, 'packaging')) return [];
  const capacity = operatorCapacity(s);
  const running = s.lines.filter((line) => line.running).length;
  return s.equipment.filter((printer) => printer.type === 'printer').flatMap((printer) => {
    const line = s.lines.find((entry) => entry.printer === printer.id);
    const existingOrder = named(s.orders, line?.orderId);
    if (line?.product || line?.queue.length || line?.repeat || line?.autoBuy || line?.autoSell) return [];
    if (existingOrder?.expires > now && !sameId(existingOrder.id, order.id)) return [];
    if (running + Number(!line?.running) > capacity) return [];
    return [{ tier: printer.tier, printer: printer.id, line }];
  });
}

function quoteOrderPrint(s, order, missing, devices, kind, now) {
  const product = products.get(order.model);
  const automatic = kind === 'batch';
  const qty = automatic ? missing : 1;
  const stages = automatic ? phaseOrder.slice(1).reduce((ms, phase) => ms + phaseDuration(s, phase), 0) / 1000 : 0;
  let best;
  for (const device of devices) {
    const { tier, printer, line } = device;
    if (tier < product.tier) continue;
    const payroll = automatic ? lineCosts(s, Number(!line?.running)) : 0;
    const speed = printer && s.assignments[printer] === 'operator' ? 0.9 : 1;
    for (const material of MATERIALS) {
      if (order.color != null && !material.colors.includes(order.color)) continue;
      for (const mode of Object.keys(PRINT_MODES)) {
        const estimate = estimatePrint(s, order.model, material.id, tier, mode, now, automatic);
        if (!estimate || estimate.quality < order.minQuality) continue;
        const grams = estimate.grams * qty;
        const shortage = Math.max(0, grams - (s.stock[material.id] || 0));
        const seconds = (estimate.seconds * speed + stages) * qty;
        const materialCost = filamentCost(material, grams);
        const payrollCost = payroll * qty;
        const profit = order.pay - filamentCost(material, estimate.grams * missing) - payroll * missing;
        const cost = materialCost + payrollCost;
        if (best) {
          const bestCost = best.materialCost + best.payrollCost;
          const sameAvailability = Boolean(shortage) === Boolean(best.shortage);
          if ((shortage && !best.shortage) || (sameAvailability && (cost > bestCost || (cost === bestCost && seconds >= best.seconds)))) continue;
        }
        best = {
          kind, qty, tier, printer: printer ?? null, line: line ?? null, mode,
          material: material.id, color: order.color ?? material.colors[0], quality: estimate.quality,
          grams, shortage, seconds, materialCost, payrollCost, profit,
        };
      }
    }
  }
  return best;
}

export const QUICK_BATCH_SIZES = [1, 3, 5, 10];

export function getQuickBatchStatus(s) {
  const line = s.lines.find((entry) => entry.quickBatch);
  if (!line) return null;
  const { model, qty, before } = line.quickBatch;
  const produced = Math.max(0, Math.min(qty, line.produced - before));
  return { line, model, qty, produced, remaining: qty - produced, running: line.running, blocked: line.blocked };
}

export function getQuickBatchPlan(s, { model, qty } = {}, now = Date.now()) {
  const product = products.get(model);
  if (s.stage < 1) return { code: 'locked' };
  if (!QUICK_BATCH_SIZES.includes(qty) || !isUnlocked(s, product)) return { code: 'invalid' };
  const current = getQuickBatchStatus(s);
  if (current?.remaining && (current.line.product || current.line.queue.length)) return { code: 'busy' };
  if (warehouseCapacity(s) - s.inventory.length < qty) return { code: 'full' };
  if (s.lines.filter((line) => line.running).length >= operatorCapacity(s)) return { code: 'staff' };
  const target = { model, minQuality: 0, pay: 0 };
  const devices = batchPrinters(s, target, now).filter(({ line }) => !line || line.quickBatch);
  const plan = quoteOrderPrint(s, target, qty, devices, 'batch', now);
  if (!plan) return { code: 'printer' };
  const revenue = salePrice(product, materials.get(plan.material), plan.quality, 'standard') * qty;
  return { ...plan, model, revenue, profit: revenue - plan.materialCost - plan.payrollCost, code: plan.shortage ? 'materials' : '' };
}

export function getOrderPrintPlan(s, orderOrId, now = Date.now()) {
  const order = named(s.orders, typeof orderOrId === 'object' ? orderOrId?.id : orderOrId);
  const available = order ? Math.min(order.qty, orderEligible(s, order).length) : 0;
  const missing = order ? order.qty - available : 0;
  const summary = { order, available, missing, pending: 0, kind: null, qty: 0, profit: null };
  if (!order || order.expires <= now) return { ...summary, code: 'expired' };
  if (!missing) return { ...summary, code: 'ready' };
  if (!isUnlocked(s, products.get(order.model))) return { ...summary, code: 'locked' };
  let pendingLine = null;
  for (const line of s.lines) {
    if (!sameId(line.orderId, order.id)) continue;
    const qty = queuedOrderQuantity(s, line, order, now);
    if (qty) {
      pendingLine ||= line;
      summary.pending += qty;
    }
  }
  const job = s.job;
  if (job?.model === order.model && (!job.orderId || sameId(job.orderId, order.id))) {
    const quality = estimatePrint(s, job.model, job.material, job.tier, job.mode, now)?.quality;
    if (matchesOrder({ ...job, quality }, order)) summary.pending++;
  }
  if (summary.pending) return { ...summary, pending: Math.min(summary.pending, missing), code: 'queued', line: pendingLine };

  const free = warehouseCapacity(s) - s.inventory.length;
  const batch = quoteOrderPrint(s, order, missing, batchPrinters(s, order, now), 'batch', now);
  if (batch && free >= missing) return { ...summary, ...batch, code: batch.shortage ? 'materials' : '' };
  const manual = quoteOrderPrint(s, order, missing, s.ownedPrinters.map((tier) => ({ tier })), 'manual', now);
  if (manual && free >= missing - 1) {
    const code = s.job || s.completed ? 'busy' : manual.shortage ? 'materials' : '';
    return { ...summary, ...manual, code };
  }
  const quote = batch ?? manual;
  if (quote) return { ...summary, ...quote, code: 'full' };
  return { ...summary, code: 'quality' };
}

export function getWorkshopIntro(s) {
  const order = named(s.orders, INTRO_ORDERS.workshop.id);
  if (!order) return null;
  const line = s.lines.find((entry) => entry.orderId === order.id);
  const openPrinters = s.equipment.filter((device) => device.type === 'printer'
    && !s.lines.some((entry) => entry.printer === device.id));
  const assignedPrinter = openPrinters.find((device) => s.assignments[device.id] === 'operator');
  const unassignedPrinter = openPrinters.find((device) => !s.assignments[device.id]);
  const freeOperator = assigned(s, 'operator') < workerCount(s, 'operator');
  const printer = line ? named(s.equipment, line.printer) : assignedPrinter ||
    (freeOperator ? unassignedPrinter : null);
  const launchPrinter = printer || unassignedPrinter;
  const hireCost = !printer && launchPrinter ? staff.get('operator').cost : 0;
  return { order, line, printer, launchPrinter, hireCost, available: orderEligible(s, order).length };
}

function gain(s, amount) {
  s.money += amount;
  s.stats.earned += amount;
}

function getQuality(s, product, material, tier, setting, automated) {
  const base = PRINTERS[tier - 1].quality + material.quality + setting.quality;
  const rarePenalty = { common: 0, uncommon: 2, rare: 4, epic: 6, legendary: 9 }[product.rarity] || 0;
  const inspect = automated ? Math.min(10, workerCount(s, 'quality') * 3 + count(s, 'quality') * 2) : 0;
  return Math.max(40, Math.min(100, base - rarePenalty + inspect + (has(s, 'quality') ? 5 : 0)));
}

function makeItem(s, model, materialId, color, tier, mode, automated = false, finishId) {
  const product = products.get(model);
  const material = materials.get(materialId);
  const quality = getQuality(s, product, material, tier, PRINT_MODES[mode], automated);
  const finish = finishFor(finishId);
  const price = salePrice(product, material, quality, finish.id);
  return { id: nextId(s, 'item'), model, material: materialId, color, quality, rarity: product.rarity, price, finish: finish.id };
}

function storeItem(s, id) {
  if (s.completed && (id == null || sameId(id, s.completed.id))) return [s.completed, true];
  return [named(s.inventory, id), false];
}

function removeItem(s, item, wasCompleted) {
  if (wasCompleted) s.completed = null;
  else s.inventory = s.inventory.filter((entry) => entry.id !== item.id);
}

function noteFirstSale(s) {
  if (s.tutorial < 4) {
    gain(s, ECONOMY.firstSaleBonus);
    s.tutorial = 4;
    return ECONOMY.firstSaleBonus;
  }
  return 0;
}

function addOrders(s, now) {
  if (!s.tier) return false;
  const old = s.orders.length;
  s.orders = s.orders.filter((order) => order.expires > now);
  const corporateTarget = Math.max(0, s.stage - 2);
  const regularTarget = [3, 4, 4, 5, 6][s.stage] - corporateTarget;
  let corporateOpen = s.orders.filter(order => order.kind === 'corporate').length;
  let regularOpen = s.orders.filter(order => order.kind !== 'corporate' && !guideOrderIds.has(order.id)).length;
  const possible = PRODUCTS.filter((product) => isUnlocked(s, product));
  const preferred = possible.filter((product) => product.tier === s.tier && (!product.materials?.length || product.materials.includes(ore)));
  let added = false;
  const guided = s.stage === 0 && s.tutorial === 4 && !s.stats.orders ? INTRO_ORDERS.first
    : s.stage >= 1 && !s.workshopIntroDone ? INTRO_ORDERS.workshop : null;
  if (guided && !named(s.orders, guided.id)) {
    s.orders.unshift({ ...guided, expires: guideDeadline });
    added = true;
  }
  while (possible.length && (corporateOpen < corporateTarget || regularOpen < regularTarget)) {
    const idx = s.nextId + s.stats.orders + s.orders.length;
    const remaining = preferred.filter((product) => !s.orders.some((order) => order.model === product.id));
    const candidates = remaining.length ? remaining : possible.filter((product) => !s.orders.some((order) => order.model === product.id));
    const pool = candidates.length ? candidates : possible;
    const product = pool[idx % pool.length];
    const offerCorporate = corporateOpen < corporateTarget;
    const offerWholesale = s.stage >= 1 && s.orders.filter((order) => order.kind === 'wholesale').length < s.stage + 1;
    const kind = offerCorporate ? 'corporate' : offerWholesale ? 'wholesale' : 'personal';
    const qty = kind === 'corporate' ? 18 + (idx % 4) * 6
      : kind === 'wholesale' ? 6 + (idx % 4) * 3 : 1 + idx % 3;
    const minQuality = kind === 'corporate' ? 81 + idx % 6 : 59 + idx % 9;
    const color = idx % 5 === 0 && kind === 'personal' && availableMaterial(product, materials.get(ore), s.tier)
      ? MATERIALS[0].colors[idx % MATERIALS[0].colors.length] : undefined;
    s.orders.push({
      id: nextId(s, 'order'), model: product.id, qty,
      pay: Math.round(product.price * qty * (kind === 'corporate' ? 1.86 : kind === 'wholesale' ? 1.54 : 1.41)),
      minQuality, kind, ...(color == null ? {} : { color }),
      expires: now + (kind === 'personal' ? 45 : kind === 'wholesale' ? 90 : 150) * 60 * 1000,
    });
    if (offerCorporate) corporateOpen++;
    else regularOpen++;
    added = true;
  }
  return added || old !== s.orders.length;
}

function buyMaterial(s, id, askedGrams, emergency = true) {
  const material = materials.get(id);
  if (!material) return fail('invalid');
  if (material.minTier > s.tier) return fail('locked');
  const grams = askedGrams == null ? material.grams : integer(askedGrams, 1, material.grams * 4, material.grams);
  const cost = filamentCost(material, grams);
  const available = s.stock[id] || 0;
  if (available + grams > stockLimit) return fail('full');
  if (s.money < cost) {
    const rescueGrams = printGrams(s, products.get('cat') || PRODUCTS[0], 'standard');
    if (emergency && id === ore && s.money < Math.ceil(material.cost / material.grams * rescueGrams) && available < rescueGrams) {
      s.stock[id] = rescueGrams;
      return pass({ cost: 0, grams: rescueGrams - available, emergency: true });
    }
    const affordable = Math.min(grams, Math.floor(s.money * material.grams / material.cost));
    if (!emergency || affordable < 1) return fail('funds', { cost });
    return buyMaterial(s, id, affordable, false);
  }
  s.money -= cost;
  s.stock[id] = available + grams;
  return pass({ cost, grams });
}

function advanceRoom(s, now) {
  const offer = getRoomOffer(s);
  if (!offer || !offer.eligible) return fail('locked');
  if (!offer.affordable) return fail('funds', { cost: offer.cost });
  s.money -= offer.cost;
  s.stage = offer.stage;
  if (s.stage === 1) {
    for (const tier of s.ownedPrinters.filter((tier) => tier < s.tier)) {
      s.equipment.push({ id: nextId(s, 'station'), type: 'printer', x: tier - 1, y: 0, tier });
    }
    for (const [x, type] of ['table', 'rack', 'pack'].entries()) {
      s.equipment.push({ id: nextId(s, 'station'), type, x, y: 1 });
    }
  }
  if (s.stage === 2) {
    s.equipment.push({ id: nextId(s, 'station'), type: 'quality', x: 4, y: 0 });
    s.equipment.push({ id: nextId(s, 'station'), type: 'dispatch', x: 4, y: 1 });
  }
  addOrders(s, now);
  return pass({ stage: s.stage });
}

function setSettings(s, options) {
  if (['ru', 'en'].includes(options.locale)) {
    s.settings.locale = options.locale;
    s.settings.localeManual = options.localeManual !== false;
  }
  if (typeof options.sound === 'boolean') s.settings.sound = options.sound;
  if (typeof options.music === 'boolean') s.settings.music = options.music;
  if (['auto', 'low', 'high'].includes(options.quality)) s.settings.quality = options.quality;
  if (typeof options.soundVolume === 'number') s.settings.soundVolume = bounded(options.soundVolume, 0, 1, 0.7);
  if (typeof options.musicVolume === 'number') s.settings.musicVolume = bounded(options.musicVolume, 0, 1, 0.45);
  return pass();
}

function lineSelection(s, config, tier, defaults) {
  const product = products.get(config.model ?? defaults.model);
  const material = materials.get(config.material ?? defaults.material);
  if (!isUnlocked(s, product) || product.tier > tier) return fail('locked');
  if (!availableMaterial(product, material, tier)) return fail('material');
  const color = config.color ?? defaults.color;
  return pass({ model: product.id, material: material.id, color: material.colors.includes(color) ? color : material.colors[0] });
}

function place(s, type, x, y, tier, device) {
  const station = stations.get(type);
  if (!station || s.stage < station.stage) return fail('locked');
  const [width, height] = STAGES[s.stage].dimensions;
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height) return fail('invalid');
  if (s.equipment.some((item) => item.id !== device?.id && item.x === x && item.y === y)) return fail('occupied');
  if (device) {
    Object.assign(device, { x, y });
    return pass({ device });
  }
  if (type === 'printer' && !s.ownedPrinters.includes(tier)) return fail('locked');
  const cost = getEquipmentCost(s, type, tier);
  if (s.money < cost) return fail('funds', { cost });
  s.money -= cost;
  const item = { id: nextId(s, 'station'), type, x, y, ...(type === 'printer' ? { tier } : {}) };
  s.equipment.push(item);
  return pass({ device: item });
}

function claimReward(s, payload, now) {
  const id = typeof payload.id === 'string' && payload.id;
  if (!id) return fail('invalid');
  if (s.rewardIds.includes(id)) return fail('duplicate');
  let reward;
  if (['material', 'materials', 'filament'].includes(payload.kind)) {
    const material = materials.get(payload.material || ore);
    if (!material || material.minTier > s.tier) return fail('locked');
    const grams = Math.min(ECONOMY.rewardMaterialGrams, stockLimit - (s.stock[material.id] || 0));
    if (!grams) return fail('full');
    s.stock[material.id] = (s.stock[material.id] || 0) + grams;
    reward = { grams };
  } else if (['speed', 'boost', 'production'].includes(payload.kind)) {
    s.boosts.speedUntil = Math.max(s.boosts.speedUntil, now) + 180000;
    reward = { until: s.boosts.speedUntil };
  } else if (['order', 'offline'].includes(payload.kind)) {
    const benefit = payload.kind === 'order' ? s.recentOrderBonus : s.recentOfflineBonus;
    if (!benefit || (payload.target != null && !sameId(benefit.id, payload.target))) return fail('missing');
    if (benefit.claimed) return fail('duplicate');
    benefit.claimed = true;
    gain(s, benefit.value);
    reward = { earned: benefit.value };
  } else {
    return fail('invalid');
  }
  s.rewardIds.push(id);
  if (s.rewardIds.length > 512) s.rewardIds.shift();
  return pass(reward);
}

export function shelfCapacity(s) {
  return [6, 12, 24, 42, 72][s.stage];
}

export function getCollectionSets(s) {
  const groups = new Map();
  for (const product of PRODUCTS) {
    const entry = groups.get(product.category) || { id: product.category, count: 0, total: 0 };
    entry.total++;
    groups.set(product.category, entry);
  }
  for (const model of collectionModels(s)) {
    const group = groups.get(products.get(model)?.category);
    if (group) group.count++;
  }
  return [...groups.values()].map((entry) => ({
    ...entry,
    reward: entry.id === 'cats' ? ECONOMY.catCollectionReward : 250 + entry.total * 350,
    claimed: s.setRewards.includes(entry.id),
  }));
}

function shelve(s, item) {
  if (s.collection.some((entry) => editionKey(entry) === editionKey(item))) return fail('duplicateEdition');
  const newModel = !s.collection.some(entry => entry.model === item.model);
  const vacant = Array.from({ length: shelfCapacity(s) }, (_, index) => index)
    .find((slot) => !s.collection.some((entry) => slot === entry.slot));
  item.slot = vacant ?? -1;
  s.collection.push(item);
  s.stats.collected = collectionModels(s).size;
  if (newModel) s.reputation++;
  const category = products.get(item.model).category;
  const set = getCollectionSets(s).find((entry) => entry.id === category);
  if (set && set.count === set.total && !set.claimed) {
    s.setRewards.push(category);
    gain(s, set.reward);
    return pass({ item, setReward: set.reward });
  }
  return pass({ item, setReward: 0 });
}

function finishOrder(s, id, now, includeBench = true) {
  const order = named(s.orders, id);
  if (!order || order.expires <= now) return fail('missing');
  const items = orderEligible(s, order, includeBench)
    .sort((a, b) => finishFor(a.finish).premium - finishFor(b.finish).premium).slice(0, order.qty);
  if (items.length < order.qty) return fail('missing', { needed: order.qty, available: items.length });
  const sent = new Set(items.map((item) => item.id));
  s.inventory = s.inventory.filter((item) => !sent.has(item.id));
  if (s.completed && sent.has(s.completed.id)) s.completed = null;
  s.orders = s.orders.filter((entry) => entry.id !== order.id);
  if (order.id === INTRO_ORDERS.workshop.id) s.workshopIntroDone = true;
  gain(s, order.pay);
  const firstSaleBonus = noteFirstSale(s);
  s.reputation += order.kind === 'corporate' ? 10 : order.kind === 'wholesale' ? 6 : 4;
  s.stats.orders++;
  s.stats.shipped += order.qty;
  s.recentOrderBonus = { id: order.id, value: order.pay, claimed: false };
  addOrders(s, now);
  return pass({ order, earned: order.pay + firstSaleBonus, qty: order.qty });
}

function stopLine(line, now) {
  line.running = false;
  line.pausedAt = now;
}

function startLine(line, now) {
  if (line.pausedAt) {
    const extension = Math.max(0, now - line.pausedAt);
    line.started += extension;
    line.ends += extension;
  }
  line.pausedAt = 0;
  line.running = true;
  if (line.blocked || line.phase === 'idle') line.ends = now;
}

function startManualPrint(s, { model, material, color, tier, mode }, estimate, now, orderId) {
  s.stock[material] -= estimate.grams;
  s.stats.materialUsed += estimate.grams;
  s.job = {
    model, material, color, tier, mode,
    finish: s.stats.printed > 0 ? rollFinish(mode, Math.random()) : 'standard',
    started: now, ends: now + Math.round(estimate.seconds * 1000),
    ...(orderId ? { orderId } : {}),
  };
  s.tutorial = Math.max(2, s.tutorial);
  return pass({ job: s.job });
}

export function act(s, type, payload = {}, now = Date.now()) {
  tick(s, now);
  const result = applyAction(s, type, payload, now);
  if (result.ok) wakeBlocked(s, now);
  return result;
}

function applyAction(s, type, payload, now) {
  const { id } = payload;
  const device = () => named(s.equipment, id);
  const lineById = () => named(s.lines, id);
  switch (type) {
    case 'buyPrinter': {
      const { tier } = payload;
      const printer = PRINTERS[tier - 1];
      if (!printer || tier !== s.tier + 1) return fail('locked');
      if (s.money < printer.cost) return fail('funds', { cost: printer.cost });
      if (s.job || s.completed) return fail('busy');
      s.money -= printer.cost;
      s.tier = tier;
      s.activeTier = tier;
      s.ownedPrinters.push(tier);
      if (tier === 1) s.tutorial = Math.max(1, s.tutorial);
      const material = MATERIALS.find((item) => item.minTier === tier);
      if (tier > 1 && material) s.stock[material.id] = Math.max(s.stock[material.id] || 0, Math.round(material.grams * 0.38));
      addOrders(s, now);
      return pass({ tier });
    }
    case 'usePrinter': {
      const { tier } = payload;
      if (s.job || s.completed) return fail('busy');
      if (!s.ownedPrinters.includes(tier)) return fail('locked');
      s.activeTier = tier;
      if (products.get(s.model).tier > tier) s.model = 'cat';
      if (!availableMaterial(products.get(s.model), materials.get(s.material), tier)) {
        s.material = ore;
        s.color = defaultColor;
      }
      return pass({ tier });
    }
    case 'selectBlueprint':
    case 'selectModel': {
      if (s.job || s.completed) return fail('busy');
      const product = products.get(id);
      if (!isUnlocked(s, product)) return fail('locked');
      if (product.tier > s.activeTier) {
        if (type !== 'selectBlueprint') return fail('locked');
        s.activeTier = product.tier;
      }
      s.model = product.id;
      if (!availableMaterial(product, materials.get(s.material), s.activeTier)) {
        const material = MATERIALS.find((entry) => availableMaterial(product, entry, s.activeTier));
        s.material = material?.id || ore;
        s.color = material?.colors[0] || defaultColor;
      }
      return pass({ model: product.id });
    }
    case 'selectMaterial': {
      if (s.job || s.completed) return fail('busy');
      const material = materials.get(id);
      if (!availableMaterial(products.get(s.model), material, s.activeTier)) return fail('locked');
      s.material = material.id;
      s.color = material.colors[0];
      return pass({ material: s.material, color: s.color });
    }
    case 'selectColor': {
      if (s.job || s.completed) return fail('busy');
      if (!materials.get(s.material).colors.includes(payload.color)) return fail('invalid');
      s.color = payload.color;
      return pass();
    }
    case 'setQualityMode':
    case 'setPrintMode':
    case 'quality': {
      if (!Object.hasOwn(PRINT_MODES, id ?? payload.mode)) return fail('invalid');
      s.qualityMode = id ?? payload.mode;
      return pass();
    }
    case 'buyMaterial':
      return buyMaterial(s, id, payload.grams);
    case 'print': {
      if (!s.activeTier) return fail('locked');
      if (s.job || s.completed) return fail('busy');
      const product = products.get(s.model);
      if (!isUnlocked(s, product) || product.tier > s.activeTier) return fail('locked');
      const estimate = estimatePrint(s, s.model, s.material, s.activeTier, s.qualityMode, now);
      if (!estimate) return fail('material');
      if ((s.stock[s.material] || 0) < estimate.grams) return fail('materials', { grams: estimate.grams });
      return startManualPrint(s, {
        model: s.model, material: s.material, color: s.color, tier: s.activeTier, mode: s.qualityMode,
      }, estimate, now);
    }
    case 'take':
    case 'sell':
    case 'collect': {
      const [item, wasCompleted] = storeItem(s, id);
      if (!item) return fail('missing');
      if (type === 'take') {
        if (!wasCompleted) return fail('invalid');
        if (s.inventory.length >= warehouseCapacity(s)) return fail('full');
        s.inventory.push(item);
      }
      if (type === 'collect') {
        const result = shelve(s, item);
        if (!result.ok) return result;
        removeItem(s, item, wasCompleted);
        return result;
      }
      removeItem(s, item, wasCompleted);
      if (type === 'sell') {
        gain(s, item.price);
        s.reputation++;
        const firstSaleBonus = noteFirstSale(s);
        addOrders(s, now);
        return pass({ item, earned: item.price + firstSaleBonus, firstSaleBonus });
      }
      return pass({ item });
    }
    case 'setShelfSlot': {
      const item = named(s.collection, id);
      const slot = payload.slot;
      if (!item || !Number.isInteger(slot) || slot < -1 || slot >= shelfCapacity(s)) return fail('invalid');
      const other = slot >= 0 && s.collection.find((entry) => entry.id !== item.id && entry.slot === slot);
      if (other) other.slot = item.slot ?? -1;
      item.slot = slot;
      return pass({ item });
    }
    case 'shipOrder':
      return finishOrder(s, id, now);
    case 'refreshOrders': {
      if (guideOrderIds.has(id)) return fail('locked');
      s.orders = s.orders.filter((order) => !sameId(order.id, id));
      addOrders(s, now);
      return pass();
    }
    case 'upgradeRoom':
      return advanceRoom(s, now);
    case 'hire': {
      const worker = staff.get(id);
      if (!worker || s.stage < worker.stage) return fail('locked');
      if (s.money < worker.cost) return fail('funds', { cost: worker.cost });
      if (workerCount(s, id) >= 30) return fail('full');
      s.money -= worker.cost;
      s.staff[id] = workerCount(s, id) + 1;
      return pass({ worker });
    }
    case 'assignStaff': {
      const equipment = named(s.equipment, payload.equipment);
      if (!equipment) return fail('missing');
      if (!id) {
        delete s.assignments[equipment.id];
        return pass();
      }
      if (s.assignments[equipment.id] === id) return pass();
      if (assigned(s, id) >= workerCount(s, id)) return fail('staff');
      s.assignments[equipment.id] = id;
      return pass();
    }
    case 'research': {
      const item = research.get(id);
      if (!item || s.stage < item.stage) return fail('locked');
      if (has(s, id)) return fail('duplicate');
      const cost = getResearchCost(s, id);
      if (s.money < cost) return fail('funds', { cost });
      s.money -= cost;
      s.research.push(id);
      return pass({ item, cost });
    }
    case 'build':
      return place(s, payload.type, payload.x, payload.y, payload.tier ?? s.tier);
    case 'move': {
      const item = device();
      if (!item) return fail('missing');
      return place(s, item.type, payload.x, payload.y, item.tier, item);
    }
    case 'createLine': {
      if (s.stage < 1) return fail('locked');
      const printer = named(s.equipment, payload.printer);
      if (!printer || printer.type !== 'printer') return fail('missing');
      if (s.lines.some((line) => line.printer === printer.id)) return fail('duplicate');
      const { ok, code, ...selection } = lineSelection(s, payload, printer.tier, { model: 'cat', material: ore, color: defaultColor });
      if (!ok) return fail(code);
      const line = {
        id: nextId(s, 'line'), printer: printer.id, ...selection,
        running: false, phase: 'idle', progress: 0, produced: 0, queue: [],
        repeat: true, autoBuy: false, autoSell: false, blocked: '', product: null,
        started: now, ends: now, pausedAt: 0, orderId: null, manualShip: false, counted: false,
      };
      s.lines.push(line);
      return pass({ line });
    }
    case 'launchQuickBatch': {
      const plan = getQuickBatchPlan(s, { model: payload.model, qty: Number(payload.qty) }, now);
      if (plan.code) return fail(plan.code);
      const expected = ['tier', 'printer', 'material', 'mode', 'color', 'grams', 'materialCost', 'payrollCost'];
      if (expected.some((key) => payload[key] != null && String(payload[key]) !== String(plan[key]))) return fail('stale');
      const { model, qty, printer, material, color, mode } = plan;
      const result = plan.line ? pass({ line: plan.line }) : applyAction(s, 'createLine', { printer, model, material, color }, now);
      if (!result.ok) return result;
      for (const entry of s.lines) entry.quickBatch = null;
      const { line } = result;
      Object.assign(line, {
        model, material, color, orderId: null, repeat: false, autoBuy: false, autoSell: false, manualShip: true,
        quickBatch: { model, qty, before: line.produced },
      });
      line.queue.push({ model, material, color, mode, qty });
      startLine(line, now);
      return pass({ line, qty });
    }
    case 'launchOrderBatch':
    case 'launchOrderPrint': {
      if (id === INTRO_ORDERS.workshop.id) return fail('locked');
      const plan = getOrderPrintPlan(s, id, now);
      const batch = type === 'launchOrderBatch';
      if (plan.code) return fail(plan.code);
      if (plan.kind !== (batch ? 'batch' : 'manual')) return fail('stale');
      const expected = ['qty', 'tier', 'printer', 'material', 'mode', 'color', 'grams', 'materialCost', 'payrollCost'];
      if (expected.some((key) => payload[key] != null && String(payload[key]) !== String(plan[key]))) return fail('stale');
      const { order, qty, tier, printer, material, color, mode } = plan;
      const model = order.model;
      if (!batch) {
        Object.assign(s, { model, material, color, activeTier: tier, qualityMode: mode });
        const result = startManualPrint(s, { model, material, color, tier, mode }, plan, now, order.id);
        return { ...result, order };
      }
      const result = plan.line ? pass({ line: plan.line }) : applyAction(s, 'createLine', { printer, model, material, color }, now);
      if (!result.ok) return result;
      const { line } = result;
      Object.assign(line, { model, material, color, orderId: order.id, repeat: false, autoBuy: false, autoSell: false, manualShip: true });
      line.quickBatch = null;
      line.queue.push({ model, material, color, mode, qty });
      startLine(line, now);
      return pass({ line, order, qty });
    }
    case 'launchWorkshopBatch':
    case 'prepareWorkshopLine': {
      const intro = getWorkshopIntro(s);
      if (!intro || intro.line) return fail('locked');
      const start = type === 'launchWorkshopBatch';
      const printer = start ? intro.launchPrinter : intro.printer;
      if (!printer) return fail('staff');
      const qty = intro.order.qty - intro.available;
      if (qty <= 0) return fail('invalid');
      const hire = start && intro.hireCost > 0;
      if (hire && s.money < intro.hireCost) return fail('funds', { cost: intro.hireCost });
      if (hire && workerCount(s, 'operator') >= 30) return fail('full');
      const result = applyAction(s, 'createLine', { printer: printer.id, model: intro.order.model, material: ore }, now);
      if (!result.ok) return result;
      if (hire) applyAction(s, 'hire', { id: 'operator' }, now);
      const { line } = result;
      s.assignments[line.printer] = 'operator';
      line.orderId = intro.order.id;
      line.repeat = false;
      line.queue.push({ model: line.model, material: line.material, color: line.color, qty });
      if (start) startLine(line, now);
      return pass({ line });
    }
    case 'topUpWorkshopLine': {
      const intro = getWorkshopIntro(s);
      const line = intro?.line;
      if (!line || line.product || line.queue.length || intro.available >= intro.order.qty) return fail('locked');
      return applyAction(s, 'queue', { id: line.id, model: intro.order.model, material: ore, qty: intro.order.qty - intro.available }, now);
    }
    case 'configureLine':
    case 'queue': {
      const line = lineById();
      if (!line) return fail('missing');
      const printer = named(s.equipment, line.printer);
      const { ok, code, ...selection } = lineSelection(s, payload, printer.tier, line);
      if (!ok) return fail(code);
      if (type === 'queue') {
        if (line.queue.length >= ECONOMY.lineQueueLimit) return fail('full');
        const qty = integer(payload.qty, 1, ECONOMY.lineQueueLimit, 1);
        line.queue.push({ ...selection, qty });
      } else {
        Object.assign(line, selection);
      }
      if (line.blocked) line.ends = now;
      return pass({ line });
    }
    case 'lineOptions': {
      const line = lineById();
      if (!line) return fail('missing');
      if ((payload.autoBuy || payload.autoSell || payload.orderId) && !workerCount(s, 'manager') && !has(s, 'logistics')) return fail('locked');
      for (const key of ['repeat', 'autoBuy', 'autoSell']) {
        if (typeof payload[key] === 'boolean') line[key] = payload[key];
      }
      if (payload.orderId === null || named(s.orders, payload.orderId)) {
        line.orderId = payload.orderId;
        line.manualShip = false;
      }
      if (line.blocked) line.ends = now;
      return pass({ line });
    }
    case 'toggleLine': {
      const line = lineById();
      if (!line) return fail('missing');
      if (line.running) stopLine(line, now);
      else startLine(line, now);
      return pass({ line });
    }
    case 'removeLine': {
      const line = lineById();
      if (!line) return fail('missing');
      if (line.product && line.phase !== 'printing') {
        if (s.inventory.length >= warehouseCapacity(s)) return fail('full');
        s.inventory.push(line.product);
      }
      s.lines = s.lines.filter((entry) => entry.id !== line.id);
      return pass({ line });
    }
    case 'reward':
      return claimReward(s, payload, now);
    case 'settings':
      return setSettings(s, payload);
    case 'claimAchievement': {
      const achievement = named(getAchievements(s), id);
      if (!achievement || !achievement.eligible) return fail('locked');
      if (achievement.claimed) return fail('duplicate');
      s.achievements.push(achievement.id);
      gain(s, achievement.reward);
      return pass({ achievement, earned: achievement.reward });
    }
    default:
      return fail('invalid');
  }
}

function operatorCapacity(s) {
  return workerCount(s, 'operator') * 2 + (has(s, 'robotics') ? 2 : 0);
}

function laneSupport(s, line) {
  if (s.assignments[line.printer] === 'operator') return true;
  const reserved = s.lines.filter((entry) => entry.running && s.assignments[entry.printer] === 'operator').length;
  const shared = s.lines.filter((entry) => entry.running && s.assignments[entry.printer] !== 'operator');
  return shared.indexOf(line) < operatorCapacity(s) - reserved;
}

function phaseCapacity(s, phase) {
  switch (phase) {
    case 'processing':
      return count(s, 'table') + workerCount(s, 'technician');
    case 'inspection':
      return 1 + count(s, 'quality') + workerCount(s, 'quality');
    case 'packaging':
      return count(s, 'pack') + workerCount(s, 'packer');
    case 'shipping':
      return 1 + count(s, 'dispatch') + workerCount(s, 'warehouse');
    default:
      return Infinity;
  }
}

function phaseDuration(s, phase) {
  const chief = Math.min(0.38, workerCount(s, 'chief') * 0.09);
  const robot = Math.min(0.44, count(s, 'robot') * 0.1 + (has(s, 'robotics') ? 0.14 : 0));
  switch (phase) {
    case 'processing':
      return Math.ceil(1700 * (1 - chief) / (1 + workerCount(s, 'technician') * 0.17 + count(s, 'table') * 0.1));
    case 'inspection':
      return Math.ceil(1150 * (1 - chief) / (1 + workerCount(s, 'quality') * 0.23));
    case 'packaging':
      return Math.ceil(1500 * (1 - chief) / (1 + workerCount(s, 'packer') * 0.28 + count(s, 'pack') * 0.12));
    case 'warehouse':
      return Math.ceil(380 * (1 - robot));
    case 'shipping':
      return Math.ceil(1450 * (1 - chief) * (1 - robot) / (1 + workerCount(s, 'warehouse') * 0.2 + count(s, 'dispatch') * 0.2 + (has(s, 'logistics') ? 0.3 : 0)));
    default:
      return 0;
  }
}

function block(line, code, until) {
  const changed = line.blocked !== code;
  line.blocked = code;
  line.ends = until;
  return changed;
}

function setPhase(line, phase, timestamp, duration) {
  line.phase = phase;
  line.started = timestamp;
  line.ends = timestamp + duration;
  line.progress = 0;
  line.blocked = '';
  return true;
}

function beginAutomatic(s, line, now) {
  if (!laneSupport(s, line)) return block(line, 'staff', Infinity);
  const selection = line.queue[0] || line;
  if (!line.repeat && !line.queue.length) return block(line, 'queue', Infinity);
  const printer = named(s.equipment, line.printer);
  const mode = selection.mode || 'standard';
  const estimate = estimatePrint(s, selection.model, selection.material, printer?.tier, mode, now, true);
  if (!estimate) return block(line, 'materials', Infinity);
  if ((s.stock[selection.material] || 0) < estimate.grams && line.autoBuy && (workerCount(s, 'manager') || has(s, 'logistics'))) {
    const purchase = buyMaterial(s, selection.material, undefined, false);
    if (purchase.ok) s.stats.autoCosts += purchase.cost;
  }
  if ((s.stock[selection.material] || 0) < estimate.grams) return block(line, 'materials', Infinity);
  if (line.queue.length) {
    selection.qty--;
    if (!selection.qty) line.queue.shift();
  }
  s.stock[selection.material] -= estimate.grams;
  s.stats.materialUsed += estimate.grams;
  line.product = makeItem(s, selection.model, selection.material, selection.color, printer.tier, mode, true);
  line.counted = false;
  const assignedOperator = s.assignments[line.printer] === 'operator' ? 0.9 : 1;
  return setPhase(line, 'printing', now, Math.round(estimate.seconds * 1000 * assignedOperator));
}

function lineCosts(s, additionalLines = 0) {
  let payroll = STAFF.reduce((total, worker) => total + workerCount(s, worker.id) * worker.wage, 0);
  payroll /= Math.max(1, s.lines.filter((line) => line.running).length + additionalLines);
  return Math.ceil(payroll * (workerCount(s, 'technician') ? 0.93 : 1));
}

function shipAutomatic(s, line, now) {
  const item = line.product;
  if (!item) return setPhase(line, 'idle', now, 0);
  const candidate = named(s.orders, line.orderId);
  const target = candidate?.expires > now ? candidate : null;
  const payroll = lineCosts(s);
  if (target || !line.autoSell) {
    if (s.inventory.length >= warehouseCapacity(s)) return block(line, 'full', Infinity);
    s.inventory.push(item);
    const paid = Math.min(s.money, payroll);
    s.money -= paid;
    s.stats.autoCosts += paid;
    if (target && !line.manualShip && (workerCount(s, 'manager') || has(s, 'logistics'))) {
      const result = finishOrder(s, target.id, now, false);
      if (result.ok) s.stats.autoRevenue += result.earned;
    }
  } else {
    const negotiation = 1 + Math.min(0.1, workerCount(s, 'manager') * 0.025);
    const gross = Math.round(item.price * negotiation);
    const paid = Math.min(payroll, gross + s.money);
    gain(s, gross);
    s.money -= paid;
    s.stats.autoRevenue += gross;
    s.stats.autoCosts += paid;
    s.stats.shipped++;
    if (s.stats.shipped % 3 === 0) s.reputation++;
  }
  line.product = null;
  line.produced++;
  if (line.manualShip && !line.repeat && !line.queue.length) stopLine(line, now);
  return setPhase(line, 'idle', now, 0);
}

function performPhase(s, line, now) {
  if (line.phase === 'idle') return beginAutomatic(s, line, now);
  if (line.phase === 'shipping') return shipAutomatic(s, line, now);
  if (line.phase === 'printing' && !line.counted) {
    s.stats.printed++;
    s.stats.auto++;
    line.counted = true;
  }
  const next = phaseOrder[phaseOrder.indexOf(line.phase) + 1];
  const occupying = s.lines.filter((candidate) => candidate.running && candidate.phase === next && candidate.ends > now && !candidate.blocked);
  if (occupying.length >= phaseCapacity(s, next)) {
    return block(line, next, Math.max(now + 10, Math.min(...occupying.map((candidate) => candidate.ends))));
  }
  return setPhase(line, next, now, phaseDuration(s, next));
}

const measuredProduction = new WeakMap();

export function getProduction(s) {
  const active = s.lines.filter((line) => line.running);
  const usable = active.filter((line) => laneSupport(s, line) && (!line.blocked || phaseOrder.includes(line.blocked)));
  const cycleRate = usable.reduce((total, line) => {
    const printer = named(s.equipment, line.printer);
    const selection = line.queue[0] || line;
    const estimate = estimatePrint(s, selection.model, selection.material, printer?.tier, selection.mode || 'standard', s.lastSeen, true);
    if (!estimate) return total;
    const movement = phaseOrder.slice(1).reduce((ms, name) => ms + phaseDuration(s, name), 0) / 1000;
    return total + 60 / (estimate.seconds + movement);
  }, 0);
  const rate = phaseOrder.slice(1).reduce((limit, phase) =>
    Math.min(limit, phaseCapacity(s, phase) * 60000 / phaseDuration(s, phase)), cycleRate);
  return {
    running: active.length,
    rate: Math.round(rate * 10) / 10,
    waiting: active.filter((line) => line.blocked).length,
    materialUsed: s.stats.materialUsed,
    profit: measuredProduction.get(s)?.profit || 0,
    capacity: warehouseCapacity(s),
    lanes: s.lines.length,
  };
}

function wakeBlocked(s, timestamp) {
  for (const line of s.lines) {
    if (line.running && !Number.isFinite(line.ends)) line.ends = timestamp;
  }
}

export function tick(s, now = Date.now()) {
  if (!(Number.isFinite(now) && now >= s.lastSeen)) return false;
  let changed = false;
  const from = s.lastSeen;
  const fromNet = s.stats.autoRevenue - s.stats.autoCosts;
  if (s.job && s.job.ends <= now) {
    const { model, material, color, tier, mode, finish, orderId } = s.job;
    s.completed = makeItem(s, model, material, color, tier, mode, false, finish);
    if (orderId) s.completed.orderId = orderId;
    s.job = null;
    s.stats.printed++;
    s.tutorial = Math.max(s.tutorial, 3);
    changed = true;
  }
  const active = s.lines.filter((line) => line.running);
  const remembered = measuredProduction.get(s);
  if (!remembered || remembered.revision !== s.nextId) wakeBlocked(s, from);
  for (let steps = 0; steps < 1250000; steps++) {
    let next = null;
    for (const line of active) {
      if (line.running && line.ends <= now && (!next || line.ends < next.ends)) next = line;
    }
    if (!next) break;
    const at = Math.max(from, next.ends);
    const wasIdle = next.phase === 'idle';
    const stepped = performPhase(s, next, at);
    if (stepped && next.phase === 'idle' && !wasIdle) wakeBlocked(s, at);
    changed = stepped || changed;
  }
  for (const line of active) {
    line.progress = line.phase === 'idle' ? 0 : line.blocked ? 1
      : Math.min(1, Math.max(0, (now - line.started) / Math.max(1, line.ends - line.started)));
  }
  if (changed && active.length) s.stats.record = Math.max(s.stats.record, Math.round(getProduction(s).rate));
  s.lastSeen = now;
  const measured = remembered || { profit: 0, since: from, baseline: fromNet, revision: 0 };
  if (now - measured.since >= 60000) {
    const net = s.stats.autoRevenue - s.stats.autoCosts;
    measured.profit = Math.round((net - measured.baseline) * 60000 / (now - measured.since));
    measured.since = now;
    measured.baseline = net;
  }
  measured.revision = s.nextId;
  measuredProduction.set(s, measured);
  return addOrders(s, now) || changed;
}

export function offline(s, now = Date.now()) {
  const elapsed = Math.max(0, Math.min(now - s.lastSeen, ECONOMY.maxOfflineMilliseconds));
  const from = { money: s.money, auto: s.stats.auto, shipped: s.stats.shipped, materialUsed: s.stats.materialUsed, orders: s.stats.orders };
  if (elapsed) {
    // Advance only the accrued window; shift remaining deadlines with the
    // clock so returning after the cap cannot produce a second payout.
    wakeBlocked(s, s.lastSeen);
    tick(s, s.lastSeen + elapsed);
    if (s.lastSeen < now) resumeAfterPause(s, now - s.lastSeen, now);
  }
  const report = {
    elapsed, produced: s.stats.auto - from.auto, shipped: s.stats.shipped - from.shipped,
    orders: s.stats.orders - from.orders, materialUsed: s.stats.materialUsed - from.materialUsed,
    earned: Math.max(0, s.money - from.money), blocked: [...new Set(s.lines.map((line) => line.blocked).filter(Boolean))],
  };
  if (report.earned > 0) {
    const id = nextId(s, 'offline');
    s.recentOfflineBonus = { id, value: report.earned, claimed: false };
    report.id = id;
  }
  return report;
}

export function resumeAfterPause(s, elapsedMs, now = Date.now()) {
  const elapsed = Math.max(0, numeric(elapsedMs));
  if (s.job) {
    s.job.started += elapsed;
    s.job.ends += elapsed;
  }
  for (const order of s.orders) {
    if (!guideOrderIds.has(order.id)) order.expires += elapsed;
  }
  for (const line of s.lines) {
    line.started += elapsed;
    line.ends += elapsed;
    if (line.pausedAt) line.pausedAt += elapsed;
  }
  if (s.boosts.speedUntil > s.lastSeen) s.boosts.speedUntil += elapsed;
  s.lastSeen = now;
  const measured = measuredProduction.get(s);
  if (measured) measured.since += elapsed;
}
