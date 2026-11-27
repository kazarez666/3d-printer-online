import * as T from 'three';
import { aluminum, ball, box, brass, contact, cyanLED, dark, graphite, grain, group, ivory, jade, lumens, metal, orange, pigment, pink, ring, sign, teal, tube, violetLED, warmLED, wire } from './scene-assets.js';

const wood = grain('#ac7669', '#805755');
const edgeWood = grain('#976259', '#633e51');
const darkWood = grain('#6c4a61', '#4d3b55');
const walnut = pigment(0x5f3b49);
const wall = pigment(0x514666);
const paleWall = pigment(0x6c5883);
const floor = pigment(0x4b3e5a);
const paper = pigment(0xc39461);
const tape = pigment(0xe3ba84);
const clay = pigment(0xb15a48);
const leafColors = [pigment(0x5b9c77), pigment(0x83ac76), pigment(0x3f785a), pigment(0xa5b780)];

export function parcel(parent, x, y, z, width = .74, depth = .62, height = .48, marked = true) {
  const crate = group(parent, x, y, z);
  box(crate, width, height, depth, 0, height / 2, 0, paper, .022);
  box(crate, width * .25, .008, depth + .005, 0, height, 0, tape, 0, false);
  box(crate, width * .25, height * .34, .009, 0, height * .84, depth / 2, tape, 0, false);
  if (marked) {
    sign(crate, 0, height * .37, depth / 2 + .007, width * .63, height * .27, 'FRAGILE', { background: '#bc8a57', color: '#593b43' });
    box(crate, width * .09, height * .2, .01, -width * .28, height * .76, depth / 2, orange, .006, false);
  }
  return crate;
}

function plant(parent, x, y, z, scale = 1) {
  const pot = group(parent, x, y, z);
  pot.scale.setScalar(scale);
  tube(pot, .26, .18, .39, 0, .195, 0, clay, 'y', 14);
  tube(pot, .271, .266, .066, 0, .384, 0, pigment(0xcf8066), 'y', 14);
  tube(pot, .23, .23, .018, 0, .426, 0, pigment(0x382834));
  for (let i = 0; i < 10; i++) {
    const theta = i * 2.3999;
    const radius = .14 + i % 3 * .075;
    const stem = .46 + .028 * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    wire(pot, [[0, .42, 0], [x * .45, .52, z * .45], [x, stem + .14, z]], .017, leafColors[i % 4]);
    const leaf = ball(pot, x, stem + .16, z, .075, .23 + .012 * (i % 3), .045, leafColors[i % 4], 12);
    leaf.rotation.set(Math.sin(theta) * .85, -theta, -Math.cos(theta) * .9);
  }
  return pot;
}

function wallWindow(parent) {
  const frame = group(parent, -2.54, 2.85, -3.64);
  box(frame, 2.28, 2.94, .15, 0, 0, 0, walnut, .045);
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 354;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 354);
  gradient.addColorStop(0, '#272946');
  gradient.addColorStop(.48, '#684c7b');
  gradient.addColorStop(1, '#dc8b91');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 280, 354);
  ctx.fillStyle = '#ffdfc8';
  ctx.beginPath();
  ctx.arc(51, 82, 14, .35, 5.15);
  ctx.arc(60, 78, 14, 4.9, 1.08, true);
  ctx.fill();
  for (let i = 0; i < 37; i++) {
    const x = (i * 73.93 + 17) % 272;
    const y = (i * 41.12 + 30) % 221;
    ctx.fillStyle = i % 4 ? '#c4adda' : '#f1cadd';
    ctx.fillRect(x, y, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
  }
  for (let i = 0; i < 25; i++) {
    const x = 12 * i - 5;
    const y = Math.floor(267 + 23 * Math.sin(i * 3) - 14 * Math.cos(i));
    ctx.fillStyle = i % 2 ? '#332a50' : '#423457';
    ctx.fillRect(x, y, 13, 355 - y);
    for (let row = y + 10; row < 350; row += 15) {
      if ((i + row) % 13 < 6) {
        ctx.fillStyle = (i + row) % 2 ? '#a87d83' : '#d7a585';
        ctx.fillRect(x + 4, row, 2, 3);
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const window = new T.Mesh(new T.PlaneGeometry(2.04, 2.68), new T.MeshBasicMaterial({ map }));
  window.position.z = .084;
  frame.add(window);
  for (const x of [-1.08, 0, 1.08]) box(frame, .085, 2.86, .144, x, 0, .103, pigment(0xad7d77), .018, false);
  for (const y of [-1.39, -.31, 1.39]) box(frame, 2.21, .085, .145, 0, y, .103, pigment(0xad7d77), .017, false);
  box(frame, 2.44, .11, .39, 0, -1.47, .20, edgeWood, .028);
  plant(frame, -.73, -1.40, .18, .62);
}

function pegboard(parent) {
  const board = group(parent, 2.67, 1.69, -3.56);
  box(board, 2.38, 1.74, .145, 0, 0, 0, darkWood, .045);
  box(board, 2.27, 1.62, .055, 0, 0, .08, pigment(0x79566d), .035, false);
  const points = new T.InstancedMesh(new T.CircleGeometry(.025, 8), new T.MeshBasicMaterial({ color: 0x352843 }), 11 * 8);
  const matrix = new T.Matrix4();
  for (let row = 0; row < 8; row++) for (let col = 0; col < 11; col++) {
    matrix.makeTranslation((col - 5) * .196, (row - 3.5) * .19, .109);
    points.setMatrixAt(row * 11 + col, matrix);
  }
  board.add(points);
  for (const [x, y, angle, grip] of [[-.77, .32, .16, jade], [-.46, .12, -.07, orange], [.19, -.03, .35, brass], [.63, .27, -.22, jade]]) {
    const tool = group(board, x, y, .17);
    tool.rotation.z = angle;
    box(tool, .092, .34, .08, 0, -.12, 0, grip, .023);
    box(tool, .042, .32, .047, 0, .17, 0, aluminum, .02);
    ring(tool, 0, .36, 0, .07, .026, metal, false, 12);
  }
  const note = box(board, .35, .36, .018, .75, -.35, .125, ivory, .006, false);
  note.rotation.z = -.14;
  for (let i = 0; i < 3; i++) box(board, .16 - i * .023, .014, .005, .74, -.3 - i * .055, .141, graphite, 0, false).rotation.z = -.14;
}

function wallShelf(parent) {
  const shelf = group(parent, 2.88, 3.21, -3.36);
  box(shelf, 2.78, .145, .56, 0, 0, 0, edgeWood, .028);
  for (const x of [-1.03, .98]) {
    box(shelf, .10, .36, .12, x, -.20, -.20, graphite, .025);
    box(shelf, .10, .33, .12, x, -.13, -.08, graphite, .025).rotation.x = -.76;
  }
  plant(shelf, .95, .073, -.04, .74);
  for (let i = 0; i < 6; i++) {
    const size = .34 + (i * .37 % .40);
    const spine = [teal, graphite, orange, pink, brass, ivory][i];
    const book = group(shelf, -1.10 + i * .20, .07 + size / 2, -.06 + i % 2 * .03);
    book.rotation.z = i === 5 ? -.22 : 0;
    box(book, .181, size, .277, 0, 0, 0, spine, .014);
    box(book, .115, .014, .278, 0, size * .28, 0, ivory, 0, false);
    box(book, .105, .014, .279, 0, -size * .3, 0, ivory, 0, false);
  }
}

function lamp(parent) {
  const lamp = group(parent, -2.59, .01, -.94);
  tube(lamp, .275, .33, .085, 0, .054, 0, graphite);
  wire(lamp, [[0,.07,0], [.02,.56,-.09], [.06,1.23,-.13], [.18,1.63,-.03], [.39,1.72,.12], [.51,1.67,.30]], .048, metal);
  const shade = group(lamp, .59, 1.63, .32);
  shade.rotation.z = -.49;
  tube(shade, .10, .30, .29, 0, 0, 0, orange);
  tube(shade, .279, .274, .035, 0, -.146, 0, ivory);
  tube(shade, .235, .236, .022, 0, -.168, 0, warmLED);
  ball(shade, 0, -.18, 0, .10, .045, .10, warmLED);
  const glow = new T.PointLight(0xffad5f, 7.2, 4, 2);
  glow.position.set(.69, 1.43, .36);
  lamp.add(glow);
  return glow;
}

export function createRoom(parent, stage) {
  const room = group(parent);
  const color = stage >= 2 ? pigment(0x454d66) : wall;
  box(room, 17, .22, 21, 0, -2.19, -1.50, floor, .0, false);
  box(room, 17, 9, .22, 0, 2.52, -3.88, color, .01, false);
  box(room, .22, 9, 17, -6.07, 2.52, .3, paleWall, .01, false);
  box(room, 15, .21, .14, 0, -1.97, -3.713, darkWood, .024);
  box(room, .14, .21, 17, -5.92, -1.97, 3.2, darkWood, .024);
  box(room, 8.95, .20, 3.79, .03, -.13, -.06, wood, .085);
  box(room, 8.92, .059, .06, .03, -.089, 1.86, edgeWood, .025);
  box(room, 8.57, .199, 3.48, .03, -.24, -.065, darkWood, .064);
  for (const x of [-4.01, 4.10]) {
    for (const z of [-1.43, 1.38]) box(room, .22, 1.89, .18, x, -1.21, z, graphite, .034);
    box(room, .21, .1, 2.87, x, -1.61, -.05, graphite, .034);
  }
  contact(room, 0, -.025, .02, 5.2, 3.42, .77);
  contact(room, -2.28, -.023, -.78, 1.65, 1.97, .56);
  pegboard(room);
  wallShelf(room);
  wallWindow(room);
  const lampLight = lamp(room);
  const planter = plant(room, 3.61, -.025, -.82, 1.05);
  planter.rotation.y = -.4;
  const drawer = group(room, 3.36, -2.08, -.02);
  box(drawer, 1.34, 1.57, 1.24, 0, .827, 0, darkWood, .065);
  for (let i = 0; i < 3; i++) {
    box(drawer, 1.23, .43, .09, 0, .4 + i * .455, .639, edgeWood, .025);
    box(drawer, .31, .062, .084, 0, .42 + i * .455, .696, brass, .02);
  }
  for (const [x, y, z, w, d, h] of [[-3.63,-.026,-.90,.79,.64,.44], [-3.64,.42,-.93,.58,.54,.39], [3.03,-.024,1.02,.66,.60,.38]]) {
    parcel(room, x, y, z, w, d, h).rotation.y = x < 0 ? .12 : -.20;
  }
  const caliper = group(room, -1.97, .012, 1.06);
  caliper.rotation.y = -.34;
  box(caliper, .72, .025, .086, 0, .021, 0, aluminum, .013);
  box(caliper, .09, .031, .34, -.31, .026, .13, aluminum, .014);
  box(caliper, .096, .034, .24, -.08, .026, .09, aluminum, .014);
  box(caliper, .24, .034, .16, .06, .03, 0, graphite, .02);
  box(caliper, .126, .003, .073, .06, .049, 0, cyanLED, .008, false);
  const mat = box(room, 1.17, .024, .83, 2.48, -.013, .75, pigment(0x5b537e), .029);
  mat.rotation.y = -.16;
  const notebook = group(room, 2.53, .015, .73);
  notebook.rotation.y = -.23;
  box(notebook, .55, .067, .68, 0, .02, 0, teal, .02);
  box(notebook, .47, .042, .58, .02, .025, .025, ivory, .015);
  box(notebook, .55, .016, .67, 0, .057, 0, jade, .015);
  for (let i = 0; i < 5; i++) box(notebook, .12 + .052 * (i % 3), .004, .013, -.09, .067, -.10 + i * .042, ivory, 0, false);
  tube(notebook, .014, .014, .37, .15, .078, -.007, orange, 'z', 12).rotation.y = -.31;
  const mug = group(room, 2.76, -.021, -.53);
  tube(mug, .142, .12, .235, 0, .117, 0, pink, 'y', 20);
  ring(mug, 0, .238, 0, .126, .017, pink, true);
  ring(mug, .17, .136, 0, .081, .026, pink);
  tube(mug, .113, .113, .007, 0, .233, 0, pigment(0x5d3c53), 'y', 20);
  return { room, lampLight };
}

export function createSpool(parent, color, radius = .42, depth = .25) {
  const spool = group(parent);
  const rim = pigment(0x292034, .48, .26);
  const material = pigment(color, .47, .09);
  tube(spool, radius * .78, radius * .78, depth, 0, 0, 0, material, 'z', 40);
  for (let i = 0; i < 13; i++) ring(spool, 0, 0, (-.47 + .076 * i) * depth, radius * .78, .007, material, false, 40);
  for (const z of [-depth * .52, depth * .52]) {
    ring(spool, 0, 0, z, radius * .92, .036 * radius / .42, rim, false, 36);
    ring(spool, 0, 0, z, radius * .84, .018 * radius / .42, graphite, false, 36);
    tube(spool, radius * .29, radius * .29, .045, 0, 0, z, graphite, 'z', 16);
    tube(spool, radius * .16, radius * .16, .049, 0, 0, z, metal, 'z', 16);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;
      const spoke = box(spool, radius * .13, radius * .66, .031, Math.sin(angle) * radius * .59, Math.cos(angle) * radius * .59, z, rim, .012, false);
      spoke.rotation.z = -angle;
    }
    box(spool, radius * .19, radius * .12, .017, radius * .75, 0, z + .03, ivory, .009, false);
  }
  return spool;
}
