import * as T from 'three';
import { ball, batchStatic, box, brass, contact, cyanLED, dark, graphite, group, ivory, jade, lumens, metal, orange, pigment, releaseBatch, ring, sign, teal, tube, violetLED, warmLED, wire } from './scene-assets.js';
import { parcel } from './scene-room.js';

const gridColor = pigment(0x536677);
const floor = pigment(0x415169);
const deck = pigment(0x2b3c53);
const rim = pigment(0x70849a);
const glass = new T.MeshStandardMaterial({ color: 0x78cfde, metalness: .15, roughness: .4, transparent: true, opacity: .22, depthWrite: false });
const metalFloor = pigment(0x364d5e);
const slate = pigment(0x677497);
const mold = pigment(0xb5d2db);
const lilac = pigment(0x987ade, .54, .07);
const bone = pigment(0xede4d5);
const red = pigment(0xcd6966);
const colorTrim = [teal, pigment(0x798fd3), slate, lilac, orange];
const frame = pigment(0x728689, .63, .20);
const floorLights = lumens(0x8fcae2, .50);
const bay = pigment(0x2d586b);
const jacket = [teal, pigment(0xdb9861), lilac, pigment(0x6495d5)];
const skin = [pigment(0xffbc92), pigment(0xc28561), pigment(0x87585a), pigment(0xd45837)];
const gridSize = [[1, 1], [4, 3], [5, 4], [7, 5], [9, 6]];
const cell = 1.46;
const transferPhases = new Set(['processing', 'inspection', 'packaging', 'warehouse', 'shipping']);

export function readFactoryFrame(view) {
  const equipment = view.equipment ?? [];
  const equipmentKey = JSON.stringify(equipment);
  const staff = view.staff ?? {};
  const staffCount = Array.isArray(staff) ? staff.length : Object.values(staff).reduce((count, value) => count + (Number(value) || 0), 0);
  const prints = new Map();
  const transfers = [];
  const lineKeys = [];
  let moving = false;
  for (const line of view.lines ?? []) {
    const printing = line.phase === 'printing';
    if (!printing && !transferPhases.has(line.phase)) continue;
    const active = !view.paused && line.running && !line.blocked;
    moving ||= Boolean(active);
    const progress = line.progress ?? 0;
    const color = line.product?.color ?? 0xeb9ae6;
    if (printing) {
      prints.set(line.printer, { progress, color, active });
      lineKeys.push(`p/${line.printer}/${progress}/${color}/${Boolean(active)}`);
    } else {
      transfers.push(progress);
      lineKeys.push(`t/${progress}`);
    }
  }
  const key = `${equipmentKey}/${staffCount}/${moving}/${lineKeys.join('|')}`;
  return { equipment, equipmentKey, staffCount, prints, transfers, moving, key };
}

function crate(parent, x, y, z, height, wide) {
  return parcel(parent, x, y, z, wide, wide * .88, height, false);
}

function rack(parent, x, y, z, width = 1.17) {
  const holder = group(parent, x, y, z);
  for (const px of [-width * .485, width * .485]) for (const pz of [-.40, .40]) box(holder, .055, 1.26, .055, px, .63, pz, graphite, .012);
  for (let i = 0; i < 3; i++) {
    box(holder, width, .062, .85, 0, .15 + i * .48, 0, teal, .015);
    for (const px of [-width * .24, width * .21]) crate(holder, px, .185 + i * .48, 0, .26 + .04 * (i % 2), width * .34);
  }
  return holder;
}

function miniPrinter(parent, tier) {
  const trim = colorTrim[Math.max(0, Math.min(4, (tier || 1) - 1))];
  const bench = group(parent, 0, .02, 0);
  box(bench, 1.16, .10, 1.07, 0, .58, 0, mold, .037);
  for (const x of [-.49, .49]) for (const z of [-.45, .45]) box(bench, .08, .57, .08, x, .285, z, metal, .021);
  box(bench, 1.09, .09, .76, 0, .196, 0, metal, .022);
  crate(bench, -.26, .246, .06, .22, .35);
  const h = .69 + .1 * (tier || 1);
  const machine = group(bench, 0, .63, 0);
  box(machine, .91, .12, .79, 0, .06, 0, graphite, .034);
  box(machine, .77, .033, .64, 0, .139, .025, slate, .019);
  for (const x of [-.386, .386]) box(machine, .083, h, .095, x, h / 2 + .09, -.229, trim, .018);
  box(machine, .865, .10, .121, 0, h + .068, -.229, trim, .023);
  box(machine, .658, .016, .018, 0, h + .066, -.163, cyanLED, .004, false);
  for (const x of [-.386, .386]) if (tier > 2) {
    box(machine, .063, h, .063, x, h / 2 + .09, .358, trim, .012);
    box(machine, .014, h * .87, .61, x, h / 2 + .08, .06, glass, .006, false);
  }
  if (tier > 2) box(machine, .87, .086, .70, 0, h + .082, .071, trim, .025);
  for (let i = 0; i < (tier === 4 ? 3 : 1); i++) {
    const x = tier === 4 ? (i - 1) * .227 : .42;
    const y = tier === 4 ? h + .22 : h * .78;
    tube(machine, .098, .098, .08, x, y, -.206, [lilac, ivory, red][i], 'z', 12);
    ring(machine, x, y, -.157, .093, .016, graphite, false, 14);
  }
  box(machine, .166, .04, .026, .265, .08, .407, cyanLED, .007, false);
  const gantry = group(machine, 0, h * .69, -.204);
  box(gantry, .73, .044, .042, 0, 0, 0, metal, .008);
  const head = group(gantry, 0, -.025, .17);
  box(head, .14, .18, .16, 0, 0, 0, teal, .022);
  tube(head, .035, .013, .058, 0, -.102, .025, brass, 'y', 8);
  const product = group(machine, 0, .153, .072);
  return { gantry, head, product, h };
}

function belt(parent, x, y, z, length, direction = 'x') {
  const conveyor = group(parent, x, y, z);
  if (direction === 'z') conveyor.rotation.y = -Math.PI / 2;
  box(conveyor, length, .13, .54, 0, .16, 0, graphite, .037);
  for (const side of [-1, 1]) box(conveyor, length, .093, .057, 0, .245, side * .27, brass, .019);
  for (let i = 0; i < Math.floor(length / .14); i++) {
    tube(conveyor, .045, .045, .47, i * .14 - length / 2 + .07, .227, 0, metal, 'z', 8);
  }
  return conveyor;
}

function workStation(parent, type) {
  const title = type.toLowerCase();
  const packing = /pack/.test(title);
  const storage = /rack|stock|warehouse|storage|shelf/.test(title);
  if (storage) {
    rack(parent, 0, 0, 0, 1.12);
    return {};
  }
  const processing = /finish|process|polish/.test(title);
  const inspection = /qa|inspect|quality/.test(title);
  const shipping = /ship|deliver|logist|dispatch/.test(title);
  if (shipping) {
    belt(parent, 0, 0, .06, 1.25);
    crate(parent, -.34, .27, .06, .29, .38);
    crate(parent, .33, .27, .06, .22, .32);
    return {};
  }
  const trim = packing ? orange : processing ? jade : inspection ? lilac : slate;
  box(parent, 1.19, .11, .89, 0, .59, 0, frame, .031);
  for (const x of [-.49, .49]) for (const z of [-.35, .35]) box(parent, .086, .55, .084, x, .279, z, metal, .014);
  box(parent, 1.12, .08, .90, 0, .23, 0, graphite, .021);
  box(parent, .91, .036, .039, 0, .595, .458, trim, .01, false);
  crate(parent, -.29, .27, .042, .21, .39);
  if (packing) {
    crate(parent, -.28, .653, -0.12, .25, .32);
    crate(parent, .22, .653, .06, .36, .43);
    tube(parent, .082, .087, .10, -.30, .697, .25, orange, 'z', 12);
  } else if (processing || inspection) {
    box(parent, .49, .17, .50, .18, .727, -.09, trim, .028);
    box(parent, .34, .16, .08, .18, .853, -.29, metal, .018);
    box(parent, .28, .08, .11, .18, .94, -.257, trim, .018);
    box(parent, .13, .014, .16, .16, .812, .01, cyanLED, .008, false);
    if (inspection) {
      box(parent, .071, .44, .087, -.30, .86, -.27, graphite, .012);
      box(parent, .51, .069, .072, -.058, 1.081, -.268, trim, .01);
      box(parent, .25, .075, .15, .12, 1.045, -.22, violetLED, .015, false);
    }
  }
  if (/lab/.test(title)) {
    for (let i = 0; i < 3; i++) {
      tube(parent, .091, .090, .077, -.32 + i * .20, .677, .15, dark, 'y', 12);
      tube(parent, .063, .047, .21, -.32 + i * .20, .81, .15, [cyanLED, violetLED, warmLED][i], 'y', 12);
    }
    box(parent, .335, .219, .064, .312, .787, -.21, graphite, .029);
    box(parent, .276, .167, .016, .312, .790, -.169, violetLED, .013, false);
  }
  if (/robot/.test(title)) {
    const robot = group(parent, 0, .675, -.055);
    tube(robot, .233, .255, .101, 0, .025, 0, dark, 'y', 18);
    tube(robot, .115, .124, .21, 0, .158, 0, orange, 'y', 14);
    ball(robot, 0, .26, 0, .095, .099, .099, graphite, 12);
    wire(robot, [[0,.259,0], [.12,.381,0], [.25,.464,.07], [.38,.404,.18]], .058, orange);
    box(robot, .16, .092, .14, .39, .39, .19, brass, .019);
    for (const x of [.34, .43]) box(robot, .036, .11, .041, x, .303, .21, graphite, .009);
    return { robot };
  }
  return {};
}

function architecture(parent, stage, width, depth) {
  const wallHeight = stage === 1 ? 1.72 : stage === 2 ? 2.1 : 2.45;
  const back = -depth / 2 - .45;
  const left = -width / 2 - .55;
  box(parent, width + 1.26, wallHeight, .18, 0, wallHeight / 2, back, stage < 3 ? pigment(0x626584) : pigment(0x405c74), .02);
  box(parent, .18, wallHeight, depth + .83, left, wallHeight / 2, -.038, stage < 3 ? pigment(0x575f7a) : pigment(0x3f657a), .02);
  for (const [span, axis] of [[width + 1, 'x'], [depth + .53, 'z']]) {
    const beam = axis === 'x'
      ? box(parent, span, .082, .07, 0, .236, back + .121, teal, .015)
      : box(parent, .07, .082, span, left + .123, .236, -.05, teal, .015);
    beam.castShadow = false;
  }
  for (let i = 0; i < stage + 1; i++) {
    const x = (i - stage / 2) * (width / (stage + 1));
    const window = group(parent, x, wallHeight * .66, back + .12);
    box(window, 1.22, .78, .065, 0, 0, 0, deck, .022);
    box(window, 1.105, .68, .044, 0, 0, .041, stage > 2 ? floorLights : pigment(0x8793aa), .018, false);
    box(window, .05, .724, .05, 0, 0, .075, rim, .012);
    box(window, 1.16, .047, .063, 0, -.02, .075, rim, .012);
  }
  rack(parent, left + .65, 0, back + .67, 1.13);
  rack(parent, left + .65, 0, back + 1.68, 1.13);
  if (stage < 3) {
    const desk = group(parent, width / 2 - .42, 0, back + .52);
    box(desk, 1.34, .092, .64, 0, .64, 0, mold, .016);
    for (const x of [-.59, .59]) box(desk, .076, .635, .57, x, .317, 0, metal, .011);
    box(desk, .36, .22, .059, .26, .815, -.05, graphite, .02);
    box(desk, .30, .17, .011, .26, .829, -.015, stage === 2 ? violetLED : cyanLED, .014, false);
    crate(desk, -.35, .68, .031, .22, .39);
  }
  if (stage >= 2) {
    const pipeY = wallHeight - .13;
    wire(parent, [[left + .36, .25, back + .23], [left + .36, pipeY, back + .23], [-.28, pipeY, back + .23], [width / 2 - .37, pipeY, back + .23], [width / 2 - .37, .7, back + .23]], .048, brass);
    for (let i = 0; i < 4; i++) box(parent, .082, .132, .115, (i - 1.5) * (width / 5), pipeY, back + .214, graphite, .017);
    box(parent, .061, .869, depth * .34, left + .46, .515, -.16, glass, .015, false);
  }
  if (stage >= 3) {
    const loading = group(parent, width / 2 + 1.02, 0, -.18);
    box(loading, 1.24, .15, depth * .76, -.20, .073, .04, metalFloor, .036);
    belt(loading, -.23, .116, -.05, depth * .67, 'z');
    for (let i = 0; i < 5; i++) crate(loading, -.22, .385, (i - 2) * .81, .22 + .07 * (i % 3), .37 + .025 * (i % 2));
    for (const z of [-depth * .38, depth * .38]) {
      box(loading, .085, .243, .085, .39, .231, z, brass, .018);
      box(loading, .085, .243, .085, -.824, .231, z, brass, .018);
    }
  }
  if (stage >= 4) {
    const lab = group(parent, left - .61, 0, .45);
    box(lab, 1.17, .131, depth * .82, 0, .062, -.04, metalFloor, .04);
    box(lab, .064, 1.17, depth * .81, -.55, .663, -.03, glass, .022, false);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * depth * .19;
      box(lab, 1.02, .085, .36, 0, .28, z, mold, .025);
      box(lab, .30, .365, .28, -.04, .48, z, slate, .033);
      tube(lab, .082, .082, .094, 0, .727, z, [violetLED, cyanLED, warmLED][i % 3], 'y', 12);
    }
    const truck = group(parent, width / 2 + 1.87, .01, 1.28);
    box(truck, .94, .10, 2.23, 0, .268, 0, graphite, .024);
    box(truck, .84, .73, 1.43, 0, .684, -.31, bone, .044);
    box(truck, .83, .49, .668, 0, .536, .762, teal, .061);
    box(truck, .67, .24, .03, 0, .694, 1.085, alloy(), .016);
    for (const x of [-.446, .446]) for (const z of [-.80, .79]) tube(truck, .21, .21, .13, x, .22, z, dark, 'x', 14);
    for (const x of [-.31, .31]) box(truck, .14, .08, .028, x, .386, 1.101, warmLED, .01, false);
  }
}

function alloy() { return pigment(0x5e9eb2, .36, .24); }

function employee(parent, index) {
  const worker = group(parent);
  const shirt = jacket[index % jacket.length];
  const face = skin[index % skin.length];
  box(worker, .23, .31, .14, 0, .40, 0, shirt, .046);
  box(worker, .235, .076, .134, 0, .315, .012, brass, .012);
  ball(worker, 0, .618, .018, .100, .12, .090, face, 12);
  tube(worker, .084, .122, .055, 0, .699, .023, bone, 'y', 14);
  box(worker, .151, .023, .054, 0, .668, .111, bone, .011);
  const legs = [];
  for (const x of [-.066, .066]) {
    const leg = group(worker, x, .275, 0);
    box(leg, .091, .225, .09, 0, -.114, 0, graphite, .023);
    box(leg, .095, .069, .144, 0, -.227, .031, dark, .021);
    legs.push(leg);
  }
  for (const x of [-.146, .146]) {
    box(worker, .074, .193, .071, x, .417, .039, shirt, .019).rotation.x = -.28;
    ball(worker, x, .338, .077, .037, .041, .04, face, 10);
  }
  return { worker, legs };
}

export function createFactory(parent, stage) {
  const area = group(parent, 0, 0, 0);
  const [cols, rows] = gridSize[Math.min(stage, gridSize.length - 1)];
  const width = cols * cell;
  const depth = rows * cell;
  box(area, width + 1.12, .21, depth + 1.13, 0, -.105, 0, deck, .074);
  box(area, width + .87, .08, depth + .91, 0, -.024, 0, floor, .027);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const at = position(x, y);
    box(area, cell - .048, .014, cell - .048, at.x, .019, at.z, (x + y) % 3 ? gridColor : metalFloor, .013, false);
    if ((x + y) % 2 === 0) box(area, .16, .009, .038, at.x - .55, .028, at.z + .59, floorLights, .003, false);
  }
  architecture(area, stage, width, depth);
  batchStatic(area);
  const pieces = group(area);
  const actors = group(area);
  const packets = group(area);
  const clickSurface = new T.MeshBasicMaterial({ visible: false });
  const map = new Map();
  const workers = [];
  const parcels = [];
  let equipmentKey = '';
  let staffCount = 0;
  let activityTime = 0;

  function position(x, y) { return { x: (x - (cols - 1) / 2) * cell, z: (y - (rows - 1) / 2) * cell }; }

  function layout(frame) {
    if (equipmentKey !== frame.equipmentKey) {
      equipmentKey = frame.equipmentKey;
      map.clear();
      releaseBatch(pieces);
      pieces.clear();
      for (const item of frame.equipment) {
        const p = position(item.x, item.y);
        const station = group(pieces, p.x, .024, p.z);
        contact(station, 0, .005, 0, 1.35, 1.19, .57);
        const type = item.type ?? 'printer';
        const detail = /print/.test(type) ? miniPrinter(station, item.tier) : workStation(station, type);
        batchStatic(station, [detail.gantry, detail.product, detail.robot]);
        const selector = new T.Mesh(new T.BoxGeometry(1.28, 1.61, 1.30), clickSurface);
        selector.position.y = .80;
        selector.userData.privateGeometry = true;
        selector.userData.equipmentId = item.id;
        station.add(selector);
        map.set(item.id, { ...item, ...detail, station, selector });
      }
    }
    if (staffCount !== frame.staffCount) {
      staffCount = frame.staffCount;
      workers.length = 0;
      actors.clear();
      for (let i = 0; i < Math.min(14, staffCount); i++) workers.push(employee(actors, i));
    }
  }

  function update(frame, delta) {
    layout(frame);
    if (frame.moving) activityTime += delta;
    const elapsed = activityTime;
    let printerIndex = 0;
    for (const item of map.values()) {
      if (item.robot) item.robot.rotation.y = Math.sin(elapsed * 1.5) * .79;
      if (!item.head) continue;
      const line = frame.prints.get(item.id);
      printerIndex++;
      if (line?.active) item.head.position.x = Math.sin(elapsed * 12 + printerIndex) * .28;
      else if (!line) item.head.position.x = .23;
      item.gantry.position.y = line ? .27 + item.h * line.progress * .30 : item.h * .8;
      if (line && item.miniColor !== line.color) {
        item.product.clear();
        item.outline = tube(item.product, .10, .12, .30, 0, .15, 0, pigment(line.color), 'y', 9);
        item.miniColor = line.color;
      }
      item.product.visible = Boolean(line && line.progress > 0);
      if (item.outline) {
        item.product.scale.y = Math.max(.05, line?.progress ?? 0);
      }
    }
    for (const [index, { worker, legs }] of workers.entries()) {
      const laneX = (index % cols - (cols - 1) / 2) * cell + .67;
      const pace = elapsed * (.36 + (index % 3) * .11) + index * 1.32;
      const z0 = (index % rows - (rows - 1) / 2) * cell + .56;
      const laneDepth = Math.min(depth * .22, 1.36);
      worker.position.set(laneX, .03 + Math.abs(Math.sin(elapsed * 11 + index)) * .014, T.MathUtils.clamp(z0 + Math.sin(pace) * laneDepth, -depth * .5 + .1, depth * .5));
      worker.rotation.y = Math.cos(pace) > 0 ? .0 : Math.PI;
      legs[0].rotation.x = Math.sin(elapsed * 11 + index) * .48;
      legs[1].rotation.x = -legs[0].rotation.x;
    }
    while (parcels.length < Math.min(frame.transfers.length, 8)) parcels.push(crate(packets, 0, 0, 0, .24, .34));
    for (const [index, packet] of parcels.entries()) {
      const progress = frame.transfers[index];
      packet.visible = progress !== undefined;
      if (!packet.visible) continue;
      const base = stage >= 3 ? width / 2 + .79 : width / 2 - .14;
      packet.position.set(base, stage >= 3 ? .39 : .031, (-.31 + ((progress + index * .19) % .63) * depth));
    }
  }
  return { area, width, depth, update, getSelectables: () => Array.from(map.values(), item => item.selector) };
}
