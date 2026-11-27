import * as T from 'three';
import { aluminum, ball, batchStatic, box, brass, contact, cyanLED, dark, graphite, group, ivory, jade, lumens, metal, orange, pigment, ring, sign, teal, tube, violetLED, warmLED, wire } from './scene-assets.js';
import { createSpool } from './scene-room.js';

const presets = [
  { name: 'TINY / 01', width: 2.93, depth: 2.34, height: 3.12, trim: teal, stripe: jade, bedWidth: 2.42, bedDepth: 1.87 },
  { name: 'ADVANCED / 02', width: 3.39, depth: 2.53, height: 3.30, trim: pigment(0x526fc4, .37, .34), stripe: pigment(0x92a6ef), bedWidth: 2.64, bedDepth: 2.05 },
  { name: 'PROFESSIONAL / 03', width: 3.62, depth: 2.68, height: 3.58, trim: pigment(0x40587a, .34, .37), stripe: pigment(0x829bbb), bedWidth: 2.86, bedDepth: 2.19 },
  { name: 'MULTICOLOR / 04', width: 3.90, depth: 2.80, height: 3.60, trim: pigment(0x8161b4, .36, .28), stripe: pigment(0xbd9ae7), bedWidth: 3.07, bedDepth: 2.28 },
  { name: 'INDUSTRIAL / 05', width: 4.12, depth: 2.98, height: 4.01, trim: pigment(0xbd7348, .37, .35), stripe: pigment(0xf5b969), bedWidth: 3.24, bedDepth: 2.42 },
];
const plate = pigment(0x45425e, .7, .28);
const glass = new T.MeshStandardMaterial({ color: 0x8ad5db, roughness: .27, metalness: .14, transparent: true, opacity: .135, side: T.DoubleSide, depthWrite: false });
const equipmentBlue = pigment(0x2f546e, .54, .34);
const grid = new T.LineBasicMaterial({ color: 0x927c9d, transparent: true, opacity: .38 });
const warning = new T.MeshBasicMaterial({ color: 0xf2a65b });
const cap = pigment(0x829baf, .54, .31);

function rail(parent, length, x, y, z, axis, trim) {
  const beam = group(parent, x, y, z);
  if (axis === 'x') beam.rotation.z = Math.PI / 2;
  if (axis === 'z') beam.rotation.x = Math.PI / 2;
  box(beam, .205, length, .205, 0, 0, 0, trim, .024);
  for (const side of [-1, 1]) {
    box(beam, .073, length - .08, .015, 0, 0, side * .106, metal, .004);
    box(beam, .015, length - .08, .071, side * .106, 0, 0, metal, .004);
    box(beam, .027, length - .17, .016, 0, 0, side * .118, aluminum, .004);
  }
}

function fastener(parent, x, y, z, radius = .055) {
  tube(parent, radius, radius, .028, x, y, z, aluminum, 'z', 8);
  box(parent, radius, .012, .007, x, y, z + .017, dark, 0, false).rotation.z = .50;
}

function fan(parent, x, y, z, size, trim) {
  box(parent, size * 2.31, size * 2.30, .057, x, y, z, graphite, .029);
  tube(parent, size, size, .032, x, y, z + .032, dark, 'z', 18);
  const blades = group(parent, x, y, z + .051);
  for (let i = 0; i < 6; i++) {
    const theta = i * Math.PI / 3;
    const blade = box(blades, size * .37, size * .88, .019, Math.sin(theta) * size * .52, Math.cos(theta) * size * .52, 0, trim, .009, false);
    blade.rotation.z = -theta - .43;
  }
  ring(parent, x, y, z + .065, size * 1.01, .012, trim, false, 20);
  tube(parent, size * .31, size * .31, .048, x, y, z + .057, metal, 'z', 12);
  return blades;
}

function bedGrid(parent, width, depth, y) {
  const segments = [];
  const halfWidth = width * .46;
  const halfDepth = depth * .44;
  for (let x = -halfWidth; x < halfWidth + .01; x += halfWidth / 8) segments.push(x, y, -halfDepth, x, y, halfDepth);
  for (let z = -halfDepth; z < halfDepth + .01; z += halfDepth / 6) segments.push(-halfWidth, y, z, halfWidth, y, z);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(segments, 3));
  const line = new T.LineSegments(geometry, grid);
  line.userData.privateGeometry = true;
  parent.add(line);
  for (const x of [-halfWidth, halfWidth]) for (const z of [-halfDepth, halfDepth]) {
    box(parent, .19, .006, .019, x, y + .002, z, warmLED, 0, false);
    box(parent, .019, .006, .17, x, y + .002, z, warmLED, 0, false);
  }
}

function panel(parent, x, y, z, width, height, tier) {
  const control = group(parent, x, y, z);
  control.rotation.x = tier < 3 ? -.24 : -.05;
  box(control, width + .09, height + .09, .155, 0, 0, 0, graphite, .049);
  box(control, width, height, .025, 0, 0, .087, metal, .031);
  sign(control, -.068, .025, .103, width * .66, height * .69, '205°', { sub: 'BED 60°', background: '#1b3541', color: '#a3f3de', glow: true });
  tube(control, .067, .067, .048, width * .38, -.004, .12, aluminum, 'z', 16);
  tube(control, .019, .019, .014, width * .38, .014, .146, cyanLED, 'z', 12);
  return control;
}

function sideVents(parent, width, height, x, y, z, axis = 'z') {
  const vent = group(parent, x, y, z);
  if (axis === 'x') vent.rotation.y = Math.PI / 2;
  for (let i = 0; i < 8; i++) box(vent, width, height / 13, .012, 0, (i - 3.5) * height / 9, 0, dark, .006, false);
}

function foot(parent, x, z, height) {
  box(parent, .35, height, .34, x, height / 2, z, dark, .048);
  box(parent, .239, .03, .22, x, height + .007, z, aluminum, .014);
}

export function createPrinter(parent, tier) {
  const config = presets[Math.max(0, Math.min(4, tier - 1))];
  const { width, depth, height, trim, stripe, bedWidth, bedDepth } = config;
  const machine = group(parent, .05, 0, 0);
  const ui = tier >= 5 ? .75 : .36;
  const bedY = tier >= 5 ? .77 : .49;
  const back = tier === 1 ? -.60 : -depth * .37;
  const frameX = width * .435;
  const front = depth * .484;
  const baseHeight = tier === 5 ? .48 : .29;
  const chassisY = .14 + baseHeight / 2;
  for (const x of [-width * .385, width * .385]) for (const z of [-depth * .36, depth * .36]) foot(machine, x, z, .165);
  box(machine, width, baseHeight, depth, 0, chassisY, 0, graphite, .083);
  box(machine, width * .995, .12, depth * .99, 0, chassisY + baseHeight * .49, 0, trim, .046);
  box(machine, width * .98, .032, .028, 0, chassisY + baseHeight * .57, depth * .495, stripe, .012, false);
  box(machine, width * .81, .019, .027, -.08, chassisY - .026, depth * .499, cyanLED, .009, false);
  const tag = group(machine, -width * .30, chassisY - .08, depth / 2 + .006);
  const brand = tier >= 5 ? 'FORGE INDUSTRIAL' : config.name;
  sign(tag, 0, .003, .006, .62 + (tier >= 3 ? .18 : 0), .093, brand, { background: '#222539', color: '#a7afc9', font: 'bold 24px monospace' });
  sideVents(machine, depth * .33, baseHeight * .66, width / 2 + .012, chassisY, -.33, 'x');
  for (const x of [-width * .441, width * .441]) fastener(machine, x, chassisY - .022, depth / 2 + .003, .035);
  if (tier <= 2) {
    const length = height - .45;
    for (const x of [-frameX, frameX]) {
      rail(machine, length, x, .46 + length / 2, back, 'y', trim);
      box(machine, .31, .32, .27, x, .54, back + .026, metal, .035);
      box(machine, .272, .22, .303, x, height - .09, back, trim, .036);
      fastener(machine, x, height - .07, back + .164);
      fastener(machine, x, .549, back + .171);
      tube(machine, .028, .028, length - .2, x * .887, .51 + (length - .2) / 2, back + .044, aluminum);
      for (let i = 0; i < 15; i++) tube(machine, .043, .043, .02, x * .887, .61 + i * ((length - .2) / 15), back + .044, metal, 'y', 10);
    }
    rail(machine, width - .07, 0, height - .05, back, 'x', trim);
    box(machine, width - .26, .08, .047, 0, height - .05, back + .139, stripe, .008, false);
    box(machine, width * .62, .03, .038, 0, height - .16, back + .08, cyanLED, .009, false);
    box(machine, 1.0, .247, .248, -.06, height - .045, back + .042, trim, .039);
    sign(machine, -.06, height - .05, back + .173, .80, .119, config.name, { background: '#194552', color: '#c0f9f0' });
    if (tier === 2) {
      for (const x of [-frameX, frameX]) {
        const brace = box(machine, .09, 1.55, .107, x, .97, -.25, stripe, .031);
        brace.rotation.x = Math.PI * .27;
        box(machine, .39, .27, .32, x, height - .09, back, trim, .05);
      }
      box(machine, width * .84, .07, .08, 0, .45, back, aluminum);
    }
    panel(machine, width * .323, ui, front, tier === 2 ? .64 : .54, .309, tier);
  } else {
    const roofY = height - .15;
    const tall = height - .49;
    const skin = tier >= 5 ? .285 : .18;
    box(machine, width, tier === 5 ? .30 : .17, depth, 0, roofY, 0, trim, .059);
    box(machine, width * .95, .099, .047, 0, roofY - .029, front + .06, stripe, .015, false);
    sign(machine, -width * .26, roofY - .009, front + .09, width * .35, .081, config.name, { background: '#302945', color: '#e8dbff', font: 'bold 25px monospace' });
    box(machine, width * .79, tall, .065, 0, .44 + tall / 2, -depth * .466, equipmentBlue, .028);
    for (const x of [-frameX, frameX]) {
      for (const z of [-front + .095, front - .08]) box(machine, skin, tall, skin, x, .30 + tall / 2, z, trim, .034);
      box(machine, .038, tall * .95, depth * .895, x, .417 + tall / 2, -.013, glass, .012, false);
      box(machine, .047, tall * .91, .033, x * .93, .47 + tall / 2, -front + .02, cyanLED, .013, false);
      box(machine, .10, .068, depth * .89, x, .36 + baseHeight, 0, stripe, .012);
      box(machine, .093, .062, depth * .89, x, roofY - .15, 0, cyanLED, .013, false);
      rail(machine, tall * .77, x * .83, tall * .57, -depth * .403, 'y', metal);
    }
    const door = group(machine, -frameX, .30 + tall / 2, front - .025);
    door.rotation.y = 1.36;
    const doorW = width * .35;
    box(door, doorW, tall * .95, .034, doorW / 2, 0, 0, glass, .011, false);
    for (const y of [-tall * .47, tall * .47]) box(door, doorW, .075, .063, doorW / 2, y, .012, trim, .017);
    box(door, .065, tall * .95, .063, doorW, 0, .01, trim, .014);
    box(door, .105, .30, .075, doorW - .06, 0, .066, graphite, .015);
    if (tier === 3) {
      panel(machine, width * .32, .45, front + .048, .69, .36, tier);
    } else if (tier === 4) {
      box(machine, width * .77, .16, depth * .62, 0, roofY + .17, -.145, graphite, .046);
      box(machine, width * .80, .10, depth * .66, 0, roofY + .73, -.153, graphite, .046);
      box(machine, width * .77, .51, .039, 0, roofY + .445, .64, glass, .012, false);
      for (const x of [-width * .374, width * .374]) box(machine, .061, .51, depth * .65, x, roofY + .445, -.145, glass, .01, false);
      sign(machine, 0, roofY + .738, .78, 1.34, .083, 'MATERIAL STATION', { background: '#27253c', color: '#dfd1fc', font: 'bold 23px monospace' });
      panel(machine, width * .32, .45, front + .048, .71, .38, tier);
    } else {
      box(machine, width * .106, tall * .76, .25, width * .382, 1.92, front + .056, graphite, .063);
      panel(machine, width * .38, 2.04, front + .22, .48, .81, tier);
      tube(machine, .104, .12, .063, width * .38, 1.43, front + .253, orange, 'z', 16);
      box(machine, width * .97, .06, .044, 0, .275, front + .055, warmLED, .012, false);
      for (const x of [-frameX, frameX]) {
        box(machine, .33, 1.23, .341, x, 1.03, -front, trim, .054);
        sideVents(machine, .15, .64, x, 1.08, -front + .2);
      }
      const chimney = group(machine, width * .31, roofY + .19, -.53);
      tube(chimney, .087, .093, .31, 0, .14, 0, graphite);
      for (let i = 0; i < 3; i++) tube(chimney, .083, .083, .075, 0, .30 + i * .08, 0, [warmLED, orange, cyanLED][i], 'y', 16);
    }
  }
  const bed = group(machine, 0, bedY, .245);
  box(bed, bedWidth * .89, .08, bedDepth * .93, 0, -.178, 0, metal, .036);
  for (const x of [-bedWidth * .31, bedWidth * .31]) {
    tube(bed, .038, .038, depth * .80, x, -.129, -.11, aluminum, 'z', 16);
    for (const z of [-bedDepth * .34, bedDepth * .36]) tube(bed, .035, .04, .085, x, -.057, z, brass, 'y', 12);
    tube(bed, .109, .109, .047, x, -.096, bedDepth * .34, graphite, 'y', 12);
  }
  box(bed, bedWidth * 1.008, .097, bedDepth * 1.012, 0, -.042, 0, graphite, .045);
  box(bed, bedWidth, .033, bedDepth, 0, .008, 0, plate, .023);
  box(bed, bedWidth * .64, .024, .012, 0, -.032, bedDepth / 2 + .013, teal, .008, false);
  bedGrid(bed, bedWidth, bedDepth, .0275);
  const printStage = group(bed, 0, .031, 0);
  const shadow = contact(printStage, 0, .001, 0, 2.31, 1.96, .52);
  const gantry = group(machine, 0, 2.43, back + .015);
  for (const x of [-frameX, frameX]) {
    box(gantry, .26, .239, .261, x, 0, -.018, graphite, .038);
    fastener(gantry, x, 0, .125, .041);
  }
  rail(gantry, width * .88, 0, .04, 0, 'x', metal);
  box(gantry, width * .82, .039, .029, 0, .059, .117, aluminum, .008, false);
  box(gantry, width * .79, .025, .036, 0, -.021, .118, dark, .006, false);
  const carriage = group(gantry, .42, 0, .114);
  const extension = box(carriage, .239, .23, .93, 0, .014, .32, graphite, .033);
  const head = group(carriage, 0, 0, .73);
  box(head, .478, .418, .376, 0, .029, .007, trim, .062);
  box(head, .431, .081, .384, 0, .216, .008, stripe, .026);
  box(head, .356, .056, .33, 0, -.189, .026, graphite, .022);
  box(head, .278, .023, .023, 0, .201, .204, cyanLED, .008, false);
  const rotor = fan(head, 0, .022, .213, .124, stripe);
  for (const x of [-.159, .159]) fastener(head, x, -.084, .235, .028);
  tube(head, .057, .082, .092, 0, -.239, .032, aluminum, 'y', 8);
  tube(head, .077, .032, .103, 0, -.308, .032, brass, 'y', 8);
  tube(head, .027, .013, .043, 0, -.378, .032, brass, 'y', 10);
  const headLight = new T.PointLight(0x69f8da, .67, 1.43, 2);
  headLight.position.set(0, -.29, .19);
  head.add(headLight);
  const spools = [];
  const colorSpool = group(machine);
  if (tier === 4) {
    for (let i = 0; i < 4; i++) {
      const receiver = group(machine, (i - 1.5) * .69, height + .242, .04);
      const spool = createSpool(receiver, [0x42c2a7, 0xd683ca, 0xe2bd7f, 0x859ae8][i], .237, .21);
      spools.push(spool);
      box(receiver, .47, .09, .046, 0, -.242, .19, metal, .02);
    }
    colorSpool.position.set(width * .45, 1.44, -depth * .363);
    colorSpool.rotation.y = Math.PI / 2;
  } else if (tier === 5) {
    colorSpool.position.set(width * .38, height - .81, .13);
    colorSpool.rotation.y = Math.PI / 2;
  } else if (tier === 3) {
    colorSpool.position.set(-width * .43, height + .12, -.46);
    colorSpool.rotation.y = -.35;
  } else {
    colorSpool.position.set(width * .627, height * .69, back - .04);
    box(machine, .65, .071, .12, width * .53, height * .68, back - .16, metal, .018);
    box(machine, .091, .42, .11, width * .46, height * .63, back - .16, graphite, .028);
  }
  tube(colorSpool, .086, .086, .345, 0, 0, 0, aluminum, 'z', 16);
  const filamentAnchor = new T.Vector3(colorSpool.position.x - .28, colorSpool.position.y + .28, colorSpool.position.z + .015);
  const filamentPath = new T.BufferGeometry();
  filamentPath.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(24 * 3), 3));
  const filamentMaterial = new T.LineBasicMaterial({ color: 0xd583ba });
  const filament = new T.Line(filamentPath, filamentMaterial);
  filament.frustumCulled = false;
  filament.userData.privateGeometry = true;
  filament.userData.privateMaterial = true;
  machine.add(filament);
  batchStatic(bed, [printStage]);
  batchStatic(head, [rotor]);
  batchStatic(gantry, [carriage]);
  batchStatic(machine, [bed, gantry, colorSpool, ...spools]);
  const nozzle = { head, carriage, gantry, extension, rotor, headLight, back };
  return { machine, bed, printStage, shadow, nozzle, colorSpool, spools, filament, filamentAnchor, bedY, tier, height, width, depth, bedWidth, bedDepth };
}

export function setupFilament(printer, color) {
  if (printer.spool) printer.colorSpool.remove(printer.spool);
  printer.spool = createSpool(printer.colorSpool, color, printer.tier > 2 ? .32 : .421, .254);
  printer.filament.material.color.set(color).lerp(new T.Color(0xf3cce7), .29);
}

export function moveNozzle(printer, x, y, z, motion, phase = 0) {
  const { gantry, carriage, head, rotor, extension, back } = printer.nozzle;
  const boundedX = T.MathUtils.clamp(x, -printer.bedWidth * .5, printer.bedWidth * .5);
  const worldZ = z - .032;
  if (printer.tier < 3) {
    gantry.position.z = back + .015;
    head.position.z = worldZ - gantry.position.z - .114;
    extension.position.z = head.position.z * .5;
    extension.scale.z = Math.max(.19, head.position.z + .09) / .93;
  } else {
    gantry.position.z = worldZ - .45;
    head.position.z = .336;
    extension.position.z = .12;
    extension.scale.z = .48;
  }
  gantry.position.y = y + .397;
  carriage.position.x = boundedX;
  if (motion) rotor.rotation.z = -phase * 15;
  const end = new T.Vector3(boundedX, y + .65, worldZ);
  const start = printer.filamentAnchor;
  const over = printer.tier === 4 ? printer.height + .33 : Math.max(start.y, end.y) + .48;
  const curve = new T.CubicBezierCurve3(start, new T.Vector3(start.x - .30, over, start.z), new T.Vector3(end.x + .08, over, end.z - .22), end);
  const positions = printer.filament.geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const point = curve.getPoint(i / (positions.count - 1));
    positions.setXYZ(i, point.x, point.y, point.z);
  }
  positions.needsUpdate = true;
}
