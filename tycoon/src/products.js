import * as THREE from 'three';

const catalog = [
  [1, 'cat', 'Котёнок', 'Kitten', 'cats', 'common', 18, 7, 130, 0xf68fa6],
  [1, 'duck', 'Утёнок', 'Rubber duck', 'ducks', 'common', 20, 8, 144, 0xffc74a],
  [1, 'rocket', 'Ракета', 'Pocket rocket', 'transport', 'common', 27, 10, 180, 0x64cef3],
  [1, 'gear', 'Шестерня', 'Cogwheel', 'mechanical', 'common', 16, 7.5, 136, 0xb69bfe],
  [1, 'bunny', 'Кролик', 'Bunny', 'wildlife', 'common', 19, 8, 147, 0xe7bdff],
  [1, 'cactus', 'Кактус', 'Potted cactus', 'decor', 'common', 22, 9, 154, 0x86d58a],
  [1, 'turtle', 'Черепашка', 'Little turtle', 'wildlife', 'uncommon', 23, 9, 167, 0x72d7b9],
  [1, 'mushroom', 'Грибочек', 'Toadstool', 'decor', 'uncommon', 21, 9.5, 172, 0xf88987],
  [1, 'fox', 'Лисёнок', 'Fox cub', 'wildlife', 'uncommon', 24, 10, 187, 0xfba477],
  [1, 'penguin', 'Пингвин', 'Penguin', 'wildlife', 'uncommon', 22, 10, 193, 0x6576a2],
  [1, 'whale', 'Кит', 'Little whale', 'wildlife', 'rare', 26, 11, 225, 0x90c3fa, { orders: 1 }],
  [1, 'star', 'Звёздочка', 'Lucky star', 'decor', 'rare', 24, 12, 253, 0xf8bf62, { collection: 2 }],

  [2, 'puppy', 'Щенок', 'Puppy', 'dogs', 'common', 28, 10, 350, 0xeab28a],
  [2, 'gecko', 'Геккон', 'Gecko', 'wildlife', 'common', 28, 11, 367, 0x83d79a],
  [2, 'owl', 'Совёнок', 'Owlet', 'wildlife', 'common', 30, 11.5, 385, 0xc897e3],
  [2, 'triceratops', 'Трицератопс', 'Triceratops', 'dinosaurs', 'common', 34, 12, 411, 0x79d8cf],
  [2, 'sailboat', 'Парусник', 'Sailboat', 'transport', 'common', 35, 12.5, 435, 0x8bcfea],
  [2, 'submarine', 'Батискаф', 'Bathyscaphe', 'transport', 'uncommon', 37, 13, 465, 0xeeb65d],
  [2, 'rover', 'Луноход', 'Moon rover', 'transport', 'uncommon', 39, 14, 498, 0xe7d697],
  [2, 'planter', 'Кашпо «Волна»', 'Ripple planter', 'decor', 'uncommon', 34, 13.5, 515, 0x93c5ff],
  [2, 'lantern', 'Фонарь', 'Lantern', 'decor', 'uncommon', 38, 14.5, 539, 0x84dcbd],
  [2, 'teapot', 'Чайник', 'Teapot', 'decor', 'rare', 39, 15, 590, 0xe6a4bc, { orders: 2 }],
  [2, 'windmill', 'Ветряная мельница', 'Windmill', 'architecture', 'rare', 41, 16, 640, 0xeaa576, { collection: 3 }],
  [2, 'robot', 'Робот «Пиксель»', 'Pixel bot', 'robots', 'epic', 46, 17, 695, 0x72d9f1, { orders: 3 }],

  [3, 'diplodocus', 'Диплодок', 'Diplodocus', 'dinosaurs', 'common', 48, 16, 900, 0x93c88b],
  [3, 'redPanda', 'Малая панда', 'Red panda', 'wildlife', 'common', 44, 16.5, 940, 0xd99675],
  [3, 'hedgehog', 'Ёжик', 'Hedgehog', 'wildlife', 'common', 46, 17, 975, 0xb195cb],
  [3, 'manta', 'Манта', 'Manta ray', 'wildlife', 'uncommon', 49, 17.5, 1030, 0x84b9ef],
  [3, 'biplane', 'Биплан', 'Biplane', 'transport', 'uncommon', 52, 18, 1090, 0xef9c89],
  [3, 'locomotive', 'Паровоз', 'Steam locomotive', 'transport', 'uncommon', 54, 19, 1160, 0x89b1b5],
  [3, 'excavator', 'Экскаватор', 'Excavator', 'transport', 'uncommon', 56, 20, 1220, 0xf7bb68],
  [3, 'observatory', 'Обсерватория', 'Observatory', 'architecture', 'rare', 58, 21, 1310, 0x8bc4df, { orders: 4 }],
  [3, 'pagoda', 'Пагода', 'Pagoda', 'architecture', 'rare', 62, 22, 1390, 0xdd947f, { collection: 5 }],
  [3, 'mechanicalClaw', 'Механический захват', 'Mechanical gripper', 'mechanical', 'rare', 61, 22.5, 1490, 0x82d2cb, { orders: 5 }],
  [3, 'gyroscope', 'Гироскоп', 'Gyroscope', 'mechanical', 'epic', 62, 24, 1600, 0xb2a4f3, { collection: 6 }],
  [3, 'lunarLander', 'Лунный модуль', 'Lunar lander', 'premium', 'epic', 68, 26, 1750, 0xe4bf75, { orders: 6 }],

  [4, 'dragon', 'Дракон', 'Dragon', 'fantasy', 'uncommon', 70, 25, 2200, 0xba9aef],
  [4, 'pegasus', 'Пегас', 'Pegasus', 'fantasy', 'uncommon', 73, 26, 2350, 0xf1add4],
  [4, 'elephant', 'Слон', 'Elephant', 'wildlife', 'uncommon', 74, 27, 2480, 0xa8b6de],
  [4, 'trex', 'Тираннозавр', 'Tyrannosaur', 'dinosaurs', 'uncommon', 77, 28, 2640, 0x87ba80],
  [4, 'mech', 'Шагающий мех', 'Walker mech', 'robots', 'rare', 78, 29, 2860, 0x91b1c8, { orders: 7 }],
  [4, 'crawler', 'Вездеход', 'All-terrain crawler', 'transport', 'rare', 82, 30, 3070, 0xdfa76c, { orders: 8 }],
  [4, 'crab', 'Робокраб', 'Mecha crab', 'robots', 'rare', 83, 30.5, 3270, 0xf2888a, { collection: 7 }],
  [4, 'ship', 'Трёхмачтовый фрегат', 'Three-mast frigate', 'transport', 'epic', 86, 32, 3490, 0xa6bea5, { orders: 9 }],
  [4, 'lighthouse', 'Маяк', 'Lighthouse', 'architecture', 'epic', 87, 32.5, 3710, 0xe58e8d, { collection: 8 }],
  [4, 'archedBridge', 'Арочный мост', 'Arched bridge', 'architecture', 'epic', 90, 34, 3910, 0xb4b2c5, { orders: 10 }],
  [4, 'roseVase', 'Розы в вазе', 'Vase of roses', 'decor', 'epic', 92, 35, 4160, 0xe787a9, { collection: 9 }],
  [4, 'orrery', 'Модель Солнечной системы', 'Pocket orrery', 'premium', 'legendary', 96, 36, 4500, 0xeabb72, { research: 'pigments' }],

  [5, 'phoenix', 'Феникс', 'Phoenix', 'fantasy', 'rare', 100, 35, 5000, 0xf0a368, { orders: 9 }],
  [5, 'griffin', 'Грифон', 'Griffin', 'fantasy', 'rare', 103, 37, 5400, 0xdac28d, { collection: 9 }],
  [5, 'mammoth', 'Мамонт', 'Mammoth', 'wildlife', 'rare', 107, 39, 5850, 0xc39683, { orders: 10 }],
  [5, 'sauropod', 'Стегозавр', 'Stegosaurus', 'dinosaurs', 'rare', 109, 40, 6300, 0x95bc8d, { collection: 10 }],
  [5, 'airship', 'Дирижабль', 'Airship', 'transport', 'epic', 112, 41, 6770, 0xe0b780, { orders: 11 }],
  [5, 'spaceShuttle', 'Космический шаттл', 'Space shuttle', 'transport', 'epic', 114, 42, 7280, 0xaec8ec, { collection: 11 }],
  [5, 'orbitalHabitat', 'Орбитальная станция', 'Orbital habitat', 'architecture', 'epic', 117, 44, 7800, 0x94b9cc, { orders: 12 }],
  [5, 'cathedral', 'Готический собор', 'Gothic cathedral', 'architecture', 'epic', 122, 46, 8350, 0xb6afd0, { collection: 12 }],
  [5, 'castle', 'Горная крепость', 'Mountain keep', 'architecture', 'legendary', 128, 48, 8890, 0xcfab9a, { research: 'alloys' }],
  [5, 'turbine', 'Турбина', 'Turbine', 'mechanical', 'legendary', 134, 50, 9480, 0x93cbdb, { research: 'efficiency' }],
  [5, 'humanoid', 'Андроид «Атлас»', 'Atlas android', 'robots', 'legendary', 137, 52, 10200, 0xb0accf, { research: 'robotics' }],
  [5, 'telescope', 'Космический телескоп', 'Space telescope', 'premium', 'legendary', 140, 55, 10800, 0xcca261, { research: 'quality' }],
];

export const PRODUCTS = catalog.map(([tier, id, ru, en, category, rarity, grams, seconds, price, color, unlock], index) => ({
  id, ru, en, tier, grams, seconds, price, rarity, category, color, unlock,
  colors: tier >= 4 ? (rarity === 'legendary' ? 4 : 2) : 1,
  scale: [0.86, 0.95, 1, 1.06, 1.14][tier - 1],
  thumb: index,
}));

export const COLLECTIONS = {
  cats: { ru: 'Коты', en: 'Cats' },
  dogs: { ru: 'Собаки', en: 'Dogs' },
  ducks: { ru: 'Утята', en: 'Ducks' },
  wildlife: { ru: 'Дикие животные', en: 'Wildlife' },
  dinosaurs: { ru: 'Динозавры', en: 'Dinosaurs' },
  transport: { ru: 'Транспорт', en: 'Transport' },
  decor: { ru: 'Декор', en: 'Decor' },
  mechanical: { ru: 'Механика', en: 'Mechanical' },
  architecture: { ru: 'Архитектура', en: 'Architecture' },
  robots: { ru: 'Роботы', en: 'Robots' },
  fantasy: { ru: 'Фантастические существа', en: 'Fantasy creatures' },
  premium: { ru: 'Премиальная серия', en: 'Premium edition' },
};

const entries = new Map(PRODUCTS.map(product => [product.id, product]));
const yAxis = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 24, 16);
const box = new THREE.BoxGeometry(1, 1, 1);
const cap = new THREE.CapsuleGeometry(0.5, 1, 5, 12);
const geometryCache = new Map();
const templates = new Map();

function geometry(key, create) {
  if (!geometryCache.has(key)) geometryCache.set(key, create());
  return geometryCache.get(key);
}

function paint(baseColor, role) {
  const color = new THREE.Color(baseColor);
  if (role === 'light') return color.lerp(new THREE.Color(0xffefe4), 0.63);
  if (role === 'accent') return color.offsetHSL(0.048, 0.04, -0.12);
  if (role === 'dark') return color.lerp(new THREE.Color(0x22223a), 0.66);
  if (role === 'black') return new THREE.Color(0x2a213c);
  if (role === 'white') return new THREE.Color(0xfff0df);
  if (role === 'gold') return new THREE.Color(0xffc876);
  if (role === 'coral') return new THREE.Color(0xff8d98);
  if (role === 'glass') return new THREE.Color(0x9ad9f2);
  if (role === 'mint') return new THREE.Color(0x8ad3b2);
  if (role === 'metal') return new THREE.Color(0x7996ab);
  return color;
}

function cartridge(role, color) {
  const material = new THREE.MeshStandardMaterial({
    color: paint(color, role),
    roughness: role === 'glass' ? 0.27 : role === 'black' ? 0.4 : 0.45,
    metalness: role === 'metal' ? 0.43 : role === 'gold' ? 0.12 : 0.035,
  });
  material.userData.productRole = role;
  return material;
}

function shapeGeometry(points, depth, bevel = 0.025, holes = []) {
  const key = 'extrude' + JSON.stringify([points, depth, bevel, holes]);
  return geometry(key, () => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const hole of holes) {
      shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
    }
    return new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1,
    }).translate(0, 0, -depth / 2);
  });
}

function pathPoints(points) {
  return points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
}

function regularShape(sides, outer = 1, inner = outer, phase = Math.PI / 2) {
  const count = inner === outer ? sides : sides * 2;
  return Array.from({ length: count }, (_, index) => {
    const angle = phase + index / count * Math.PI * 2;
    const radius = index % 2 ? inner : outer;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

function painter() {
  const group = new THREE.Group();
  const materials = new Map();

  function mesh(shape, role, x, y, z) {
    if (!materials.has(role)) materials.set(role, cartridge(role, 0xff8fa6));
    const object = new THREE.Mesh(shape, materials.get(role));
    object.position.set(x, y, z);
    group.add(object);
    return object;
  }

  function egg(x, y, z, width, height, depth, role = 'base', twist = 0) {
    const part = mesh(sphere, role, x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.z = twist;
    return part;
  }

  function block(x, y, z, width, height, depth, role = 'base', turn = 0) {
    const part = mesh(box, role, x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.y = turn;
    return part;
  }

  function tube(x, y, z, top, bottom, height, role = 'base', sides = 24) {
    const shape = geometry('cylinder' + JSON.stringify([top, bottom, height, sides]),
      () => new THREE.CylinderGeometry(top, bottom, height, sides));
    return mesh(shape, role, x, y, z);
  }

  function rod(start, end, radius, role = 'base', rounded = true) {
    const [from, to] = pathPoints([start, end]);
    const direction = to.clone().sub(from);
    const middle = from.clone().addScaledVector(direction, 0.5);
    const part = rounded
      ? mesh(cap, role, middle.x, middle.y, middle.z)
      : tube(middle.x, middle.y, middle.z, radius, radius, direction.length(), role, 10);
    if (rounded) part.scale.set(radius * 2, direction.length() * 0.5 + radius, radius * 2);
    part.quaternion.setFromUnitVectors(yAxis, direction.normalize());
    return part;
  }

  function cable(points, radius, role = 'base') {
    const shape = geometry('path' + JSON.stringify([points, radius]),
      () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pathPoints(points)), 23, radius, 8));
    return mesh(shape, role, 0, 0, 0);
  }

  function ring(x, y, z, radius, thickness, role = 'base', tiltX = 0, tiltY = 0, tiltZ = 0) {
    const shape = geometry('ring' + JSON.stringify([radius, thickness]),
      () => new THREE.TorusGeometry(radius, thickness, 9, 38));
    const part = mesh(shape, role, x, y, z);
    part.rotation.set(tiltX, tiltY, tiltZ);
    return part;
  }

  function profile(x, y, z, points, role = 'base', sides = 32) {
    const shape = geometry('lathe' + JSON.stringify([points, sides]),
      () => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), sides));
    return mesh(shape, role, x, y, z);
  }

  function plate(points, depth, x, y, z, role = 'base', bevel = 0.017, holes = []) {
    return mesh(shapeGeometry(points, depth, bevel, holes), role, x, y, z);
  }

  return { group, egg, block, tube, rod, cable, ring, profile, plate };
}

function eyes(p, y, z, offset = 0.16, radius = 0.042) {
  for (const side of [-1, 1]) {
    p.egg(side * offset, y, z, radius, radius * 1.18, radius * 0.38, 'black');
    p.egg(side * offset - radius * 0.28, y + radius * 0.29, z + radius * 0.35,
      radius * 0.29, radius * 0.34, radius * 0.16, 'white');
  }
}

function stand(p, radius = 0.51, role = 'dark') {
  p.profile(0, 0, 0, [[0, 0], [radius * 0.93, 0], [radius, 0.045], [radius, 0.105], [radius * 0.9, 0.15], [0, 0.15]], role);
}

function cat(p) {
  p.egg(0, 0.37, 0.01, 0.34, 0.365, 0.295);
  p.egg(0, 0.37, 0.211, 0.19, 0.24, 0.096, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.252, 0.165, 0.09, 0.167, 0.143, 0.171);
    p.egg(side * 0.129, 0.111, 0.29, 0.119, 0.111, 0.16);
    for (const toe of [-1, 0, 1]) {
      const x = side * 0.129 + toe * 0.037;
      p.egg(x, 0.092, 0.432 - Math.abs(toe) * 0.007, 0.011, 0.027, 0.011, 'accent');
    }
  }
  p.cable([[0.25, 0.14, -0.12], [0.48, 0.16, -0.07], [0.57, 0.18, 0.105],
    [0.50, 0.246, 0.25], [0.393, 0.278, 0.265]], 0.079);
  p.egg(0.393, 0.278, 0.265, 0.08, 0.08, 0.08);
  p.egg(0, 0.745, 0.151, 0.385, 0.297, 0.31);
  for (const side of [-1, 1]) {
    const ear = [[0.09, 0.889], [0.37, 0.875], [0.375, 1.038], [0.32, 1.19], [0.20, 1.105]];
    p.plate(ear.map(([x, y]) => [x * side, y]), 0.139, 0, 0, 0.15, 'base', 0.048);
    const innerEar = [[0.159, 0.913], [0.321, 0.907], [0.333, 1.039], [0.309, 1.126], [0.231, 1.059]];
    p.plate(innerEar.map(([x, y]) => [x * side, y]), 0.018, 0, 0, 0.257, 'accent', 0.021);
  }
  eyes(p, 0.772, 0.425, 0.147, 0.046);
  for (const side of [-1, 1]) {
    p.egg(side * 0.09, 0.671, 0.427, 0.102, 0.073, 0.048, 'light');
    p.egg(side * 0.245, 0.704, 0.391, 0.047, 0.026, 0.027, 'coral');
    p.cable([[0, 0.665, 0.472], [side * 0.033, 0.627, 0.462], [side * 0.067, 0.638, 0.458]], 0.007, 'dark');
  }
  p.plate([[0, -0.022], [0.034, 0.014], [0.011, 0.023], [-0.011, 0.023], [-0.034, 0.014]],
    0.015, 0, 0.712, 0.475, 'dark', 0.009);
}

function duck(p) {
  p.egg(0, 0.324, -0.059, 0.36, 0.305, 0.46);
  p.egg(0, 0.41, -0.365, 0.266, 0.163, 0.223, 'base', -0.2);
  p.egg(0, 0.7, 0.209, 0.285, 0.289, 0.268);
  for (const side of [-1, 1]) {
    p.egg(side * 0.247, 0.373, -0.078, 0.157, 0.12, 0.33, 'accent');
    p.egg(side * 0.249, 0.373, -0.014, 0.17, 0.1, 0.26, 'base');
  }
  p.egg(0, 0.641, 0.471, 0.17, 0.065, 0.124, 'coral');
  p.egg(0, 0.604, 0.458, 0.157, 0.041, 0.096, 'accent');
  eyes(p, 0.756, 0.421, 0.126, 0.038);
}

function rocket(p) {
  p.profile(0, 0.115, 0, [[0, 0], [0.2, 0], [0.24, 0.18], [0.23, 0.57], [0.208, 0.67],
    [0.166, 0.785], [0.104, 0.895], [0.036, 0.99], [0, 1.017]]);
  p.profile(0, 0.767, 0, [[0.216, 0], [0.195, 0.08], [0.165, 0.133], [0.103, 0.243],
    [0.033, 0.338], [0, 0.365]], 'accent');
  p.tube(0, 0.068, 0, 0.151, 0.184, 0.136, 'dark');
  p.ring(0, 0.2, 0, 0.221, 0.022, 'light', Math.PI / 2);
  p.ring(0, 0.635, 0.198, 0.111, 0.028, 'light');
  p.egg(0, 0.635, 0.229, 0.099, 0.099, 0.018, 'dark');
  p.egg(-0.026, 0.665, 0.247, 0.026, 0.025, 0.004, 'glass');
  for (let fin = 0; fin < 3; fin++) {
    const part = p.plate([[0.149, 0.333], [0.32, 0.16], [0.365, 0.028], [0.229, 0.055], [0.163, 0.12]],
      0.064, 0, 0, 0, 'accent', 0.025);
    part.rotation.y = 0.52 + fin * Math.PI * 2 / 3;
  }
}

function gear(p) {
  const teeth = 12;
  const points = Array.from({ length: teeth * 4 }, (_, index) => {
    const angle = index * Math.PI * 2 / (teeth * 4);
    const radius = index % 4 < 2 ? 0.53 : 0.423;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const hole = regularShape(6, 0.159);
  p.plate(points, 0.205, 0, 0.55, 0, 'base', 0.025, [hole]);
  p.plate(regularShape(40, 0.298), 0.043, 0, 0.55, 0.124, 'accent', 0.012, [hole]);
  p.ring(0, 0.55, 0.146, 0.245, 0.012, 'light');
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3;
    p.egg(Math.cos(angle) * 0.335, 0.55 + Math.sin(angle) * 0.335, 0.104, 0.041, 0.041, 0.02, 'dark');
  }
}

function bunny(p) {
  p.egg(0, 0.32, -0.03, 0.32, 0.32, 0.288);
  p.egg(0, 0.227, -0.323, 0.117, 0.113, 0.126, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.16, 0.108, 0.216, 0.136, 0.105, 0.195);
    p.egg(side * 0.16, 0.93, 0.02, 0.11, 0.335, 0.095, 'base', -side * 0.17);
    p.egg(side * 0.184, 0.974, 0.091, 0.063, 0.242, 0.035, 'accent', -side * 0.17);
  }
  p.egg(0, 0.619, 0.095, 0.311, 0.26, 0.24);
  p.egg(0, 0.513, 0.285, 0.147, 0.087, 0.072, 'light');
  eyes(p, 0.65, 0.307, 0.121, 0.033);
  p.egg(0, 0.554, 0.352, 0.045, 0.025, 0.016, 'coral');
  p.block(0, 0.481, 0.347, 0.061, 0.046, 0.024, 'white');
}

function flower(p, x, y, z, radius, role = 'coral') {
  for (let index = 0; index < 5; index++) {
    const angle = index * Math.PI * 2 / 5;
    p.egg(x + Math.sin(angle) * radius * 0.68, y + Math.cos(angle) * radius * 0.68, z,
      radius * 0.55, radius * 0.8, radius * 0.32, role, -angle);
  }
  p.egg(x, y, z + radius * 0.27, radius * 0.48, radius * 0.48, radius * 0.25, 'gold');
}

function cactus(p) {
  p.profile(0, 0, 0, [[0, 0], [0.23, 0], [0.26, 0.025], [0.31, 0.28], [0.325, 0.29], [0.326, 0.355],
    [0.3, 0.375], [0.267, 0.354], [0.265, 0.3], [0, 0.3]], 'coral');
  p.egg(0, 0.319, 0, 0.264, 0.018, 0.264, 'dark');
  p.egg(0, 0.62, 0, 0.18, 0.328, 0.163);
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI * 2 / 8;
    p.egg(Math.cos(angle) * 0.124, 0.624, Math.sin(angle) * 0.105, 0.055, 0.29, 0.053, index % 2 ? 'accent' : 'base');
  }
  p.rod([-0.12, 0.46, 0], [-0.33, 0.622, 0], 0.062);
  p.rod([-0.33, 0.62, 0], [-0.328, 0.77, 0], 0.059);
  p.rod([0.14, 0.55, 0], [0.33, 0.705, 0], 0.064);
  p.rod([0.33, 0.704, 0], [0.342, 0.855, 0], 0.06);
  flower(p, 0.075, 0.934, 0.072, 0.064);
}

function turtle(p) {
  p.egg(0, 0.255, -0.074, 0.4, 0.218, 0.419);
  p.egg(0, 0.13, -0.09, 0.369, 0.079, 0.38, 'light');
  p.egg(0, 0.193, 0.401, 0.184, 0.159, 0.182, 'mint');
  for (const side of [-1, 1]) {
    for (const z of [-0.3, 0.147]) {
      p.egg(side * 0.294, 0.075, z, 0.183, 0.075, 0.103, 'mint', side * 0.12);
    }
    p.egg(side * 0.101, 0.243, 0.519, 0.032, 0.038, 0.028, 'black');
  }
  p.rod([0, 0.116, -0.441], [0.058, 0.105, -0.56], 0.043, 'mint');
  const shell = [[0, -0.034], [0.188, -0.078], [-0.188, -0.078], [0.098, -0.231], [-0.098, -0.231], [0.095, 0.111], [-0.095, 0.111]];
  shell.forEach(([x, z], index) => {
    const patch = p.plate(regularShape(6, index ? 0.097 : 0.115, index ? 0.097 : 0.115, 0), 0.022, x,
      0.251 + 0.209 * Math.sqrt(Math.max(0, 1 - (x / 0.39) ** 2 - ((z + 0.075) / 0.415) ** 2)), z,
      index ? 'accent' : 'light', 0.01);
    patch.rotation.set(-Math.PI / 2 + (z + 0.035) * 1.5, 0, x * 2.3);
  });
}

function mushroom(p) {
  p.profile(0, 0, 0, [[0, 0], [0.186, 0], [0.207, 0.035], [0.168, 0.163], [0.12, 0.39], [0.135, 0.5], [0, 0.55]], 'light');
  p.profile(0, 0.422, 0, [[0, 0], [0.31, 0], [0.435, 0.053], [0.47, 0.114], [0.406, 0.237], [0.335, 0.348],
    [0.229, 0.447], [0.115, 0.492], [0, 0.505]]);
  const spots = [[-0.151, 0.828, 0.156, 0.061], [0.15, 0.781, 0.213, 0.084], [0.329, 0.667, 0.2, 0.067],
    [-0.293, 0.691, 0.235, 0.074], [0.038, 0.695, 0.365, 0.069], [-0.075, 0.911, 0.054, 0.072],
    [0.273, 0.734, -0.173, 0.074], [-0.16, 0.822, -0.16, 0.067]];
  for (const [x, y, z, radius] of spots) {
    const patch = p.egg(x, y, z, radius, radius * 0.78, 0.019, 'white');
    patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(x, y - 0.56, z).normalize());
  }
  for (let index = 0; index < 18; index++) {
    const angle = index * Math.PI * 2 / 18;
    p.rod([Math.cos(angle) * 0.14, 0.43, Math.sin(angle) * 0.14],
      [Math.cos(angle) * 0.395, 0.48, Math.sin(angle) * 0.395], 0.012, 'light');
  }
}

function fox(p) {
  p.egg(0, 0.325, -0.07, 0.298, 0.315, 0.27);
  p.egg(0, 0.32, 0.117, 0.183, 0.232, 0.108, 'light');
  p.egg(0, 0.675, 0.122, 0.34, 0.244, 0.263);
  for (const side of [-1, 1]) {
    p.plate([[side * 0.13, 0.79], [side * 0.342, 0.785], [side * 0.371, 1.046]],
      0.102, 0, 0, 0.105, 'base', 0.037);
    p.plate([[side * 0.192, 0.827], [side * 0.317, 0.815], [side * 0.35, 0.982]],
      0.02, 0, 0, 0.18, 'dark', 0.016);
    p.egg(side * 0.16, 0.605, 0.311, 0.183, 0.087, 0.058, 'light', side * 0.47);
    p.egg(side * 0.126, 0.079, 0.188, 0.134, 0.078, 0.185, 'dark');
  }
  p.egg(0, 0.612, 0.364, 0.084, 0.078, 0.104, 'light');
  p.egg(0, 0.635, 0.45, 0.052, 0.031, 0.035, 'black');
  eyes(p, 0.707, 0.35, 0.12, 0.032);
  p.egg(0.305, 0.177, -0.137, 0.135, 0.132, 0.355, 'base').rotation.y = -0.47;
  p.egg(0.408, 0.192, 0.121, 0.13, 0.125, 0.16, 'light').rotation.y = -0.47;
}

function penguin(p) {
  p.egg(0, 0.327, 0, 0.31, 0.322, 0.278);
  p.egg(0, 0.645, 0.02, 0.294, 0.29, 0.243);
  p.egg(0, 0.344, 0.211, 0.216, 0.277, 0.094, 'white');
  for (const side of [-1, 1]) {
    p.egg(side * 0.104, 0.639, 0.218, 0.123, 0.138, 0.064, 'white');
    p.egg(side * 0.303, 0.335, -0.002, 0.088, 0.2, 0.123, 'accent', side * 0.44);
    p.egg(side * 0.125, 0.061, 0.102, 0.126, 0.059, 0.168, 'gold');
  }
  eyes(p, 0.669, 0.282, 0.102, 0.033);
  p.egg(0, 0.585, 0.303, 0.09, 0.049, 0.084, 'gold');
  p.egg(0, 0.555, 0.289, 0.074, 0.02, 0.062, 'coral');
}

function whale(p) {
  p.egg(0, 0.302, 0.104, 0.316, 0.262, 0.456);
  p.egg(0, 0.177, 0.197, 0.271, 0.15, 0.324, 'light');
  p.rod([0, 0.26, -0.237], [0, 0.57, -0.559], 0.093);
  for (const side of [-1, 1]) {
    p.egg(side * 0.156, 0.57, -0.572, 0.192, 0.063, 0.095, 'accent', side * 0.66);
    p.egg(side * 0.305, 0.205, 0.142, 0.19, 0.068, 0.092, 'accent', -side * 0.36);
    p.egg(side * 0.238, 0.371, 0.395, 0.031, 0.037, 0.028, 'black');
    p.egg(side * 0.267, 0.305, 0.391, 0.039, 0.022, 0.02, 'coral');
  }
  p.egg(0, 0.562, 0.152, 0.059, 0.011, 0.055, 'dark');
  for (const side of [-1, 1]) {
    p.cable([[0, 0.558, 0.151], [side * 0.03, 0.686, 0.147], [side * 0.11, 0.731, 0.145]], 0.023, 'glass');
    p.egg(side * 0.13, 0.735, 0.145, 0.029, 0.039, 0.029, 'glass');
  }
}

function star(p) {
  const outline = regularShape(5, 0.5, 0.254);
  p.plate(outline, 0.19, 0, 0.448, 0, 'base', 0.052);
  p.plate(regularShape(5, 0.304, 0.163), 0.023, 0, 0.448, 0.142, 'light', 0.039);
  eyes(p, 0.485, 0.188, 0.102, 0.027);
  p.cable([[-0.04, 0.404, 0.196], [0, 0.383, 0.2], [0.04, 0.404, 0.196]], 0.01, 'dark');
  for (const side of [-1, 1]) p.egg(side * 0.158, 0.416, 0.174, 0.043, 0.025, 0.018, 'coral');
}

function puppy(p) {
  p.egg(0, 0.29, -0.043, 0.297, 0.29, 0.286);
  for (const side of [-1, 1]) {
    p.egg(side * 0.237, 0.145, -0.055, 0.123, 0.138, 0.151);
    p.egg(side * 0.139, 0.091, 0.23, 0.109, 0.09, 0.156, 'light');
    p.egg(side * 0.269, 0.616, 0.066, 0.113, 0.23, 0.123, 'accent', side * 0.3);
  }
  p.egg(0, 0.666, 0.129, 0.279, 0.276, 0.245);
  p.egg(-0.136, 0.708, 0.294, 0.105, 0.115, 0.054, 'accent');
  p.egg(0, 0.512, 0.309, 0.173, 0.105, 0.105, 'light');
  p.egg(0, 0.559, 0.4, 0.073, 0.048, 0.035, 'black');
  p.egg(0, 0.44, 0.373, 0.053, 0.061, 0.024, 'coral');
  eyes(p, 0.699, 0.335, 0.112, 0.032);
  p.cable([[0.15, 0.14, -0.212], [0.231, 0.216, -0.373], [0.23, 0.382, -0.406]], 0.055);
  p.egg(0.23, 0.383, -0.406, 0.055, 0.057, 0.054);
  p.ring(0, 0.453, 0.028, 0.173, 0.017, 'mint', Math.PI / 2);
  p.egg(0, 0.366, 0.243, 0.042, 0.048, 0.014, 'gold');
}

function gecko(p) {
  p.egg(0, 0.167, 0.081, 0.197, 0.144, 0.361);
  p.egg(0, 0.223, 0.402, 0.212, 0.149, 0.184);
  p.egg(0, 0.154, 0.481, 0.163, 0.069, 0.13, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.161, 0.285, 0.449, 0.069, 0.078, 0.07, 'light');
    p.egg(side * 0.17, 0.294, 0.51, 0.031, 0.053, 0.018, 'black');
    for (const z of [-0.17, 0.237]) {
      p.rod([side * 0.124, 0.137, z], [side * 0.29, 0.087, z - 0.05], 0.046);
      p.rod([side * 0.29, 0.083, z - 0.05], [side * 0.354, 0.037, z + 0.076], 0.037);
      for (const toe of [-1, 0, 1]) {
        p.rod([side * 0.351, 0.034, z + 0.072], [side * (0.405 + toe * 0.027), 0.026, z + 0.135 + toe * 0.035], 0.014, 'accent');
      }
    }
  }
  p.cable([[0, 0.145, -0.201], [0.164, 0.12, -0.41], [0.24, 0.092, -0.52],
    [0.123, 0.068, -0.662], [-0.002, 0.054, -0.62], [-0.024, 0.04, -0.522]], 0.051);
  for (let index = 0; index < 8; index++) {
    p.egg(Math.sin(index * 2.24) * 0.108, 0.29 - Math.abs(index - 3.5) * 0.007, 0.306 - index * 0.07,
      0.04, 0.021, 0.058, index % 2 ? 'gold' : 'accent');
  }
}

function owl(p) {
  p.egg(0, 0.465, 0, 0.318, 0.425, 0.247);
  p.egg(0, 0.34, 0.18, 0.219, 0.238, 0.098, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.251, 0.394, 0.058, 0.116, 0.261, 0.161, 'accent', side * 0.365);
    p.egg(side * 0.135, 0.083, 0.111, 0.099, 0.064, 0.139, 'gold');
    p.plate([[side * 0.12, 0.752], [side * 0.289, 0.743], [side * 0.26, 0.986]], 0.086, 0, 0, 0, 'base', 0.027);
    p.egg(side * 0.129, 0.64, 0.208, 0.14, 0.16, 0.068, 'light');
    p.egg(side * 0.129, 0.65, 0.265, 0.087, 0.102, 0.046, 'gold');
  }
  eyes(p, 0.65, 0.304, 0.13, 0.054);
  p.plate([[0, -0.072], [-0.045, 0.018], [0, 0.052], [0.045, 0.018]], 0.035, 0, 0.546, 0.29, 'gold');
  for (let row = 0; row < 3; row++) {
    for (const x of [-0.085, 0.085]) {
      p.cable([[x - 0.037, 0.322 - row * 0.055, 0.274 - row * 0.011],
        [x, 0.297 - row * 0.055, 0.282 - row * 0.009], [x + 0.037, 0.322 - row * 0.055, 0.274 - row * 0.011]], 0.007, 'accent');
    }
  }
}

function fourFeet(p, width, rear, front, top, footRadius, role = 'base') {
  for (const side of [-1, 1]) {
    for (const z of [rear, front]) {
      p.rod([side * width * 0.9, top, z], [side * width, footRadius, z + 0.02], footRadius * 0.7, role);
      p.egg(side * width, footRadius * 0.58, z + 0.042, footRadius, footRadius * 0.59, footRadius * 1.35, role);
    }
  }
}

function triceratops(p) {
  fourFeet(p, 0.199, -0.27, 0.238, 0.3, 0.091);
  p.egg(0, 0.309, -0.05, 0.286, 0.237, 0.391);
  p.cable([[0, 0.29, -0.328], [0, 0.185, -0.488], [-0.1, 0.168, -0.602]], 0.071);
  p.egg(0, 0.43, 0.276, 0.275, 0.254, 0.089, 'accent');
  for (let index = 0; index < 9; index++) {
    const angle = -0.33 + index * 0.478;
    p.egg(Math.cos(angle) * 0.238, 0.432 + Math.sin(angle) * 0.228, 0.287, 0.053, 0.062, 0.04, 'light');
  }
  p.egg(0, 0.357, 0.394, 0.204, 0.145, 0.195);
  p.egg(0, 0.295, 0.542, 0.118, 0.075, 0.096, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.137, 0.408, 0.502, 0.031, 0.036, 0.018, 'black');
    p.rod([side * 0.13, 0.471, 0.425], [side * 0.177, 0.587, 0.532], 0.031, 'white');
    p.egg(side * 0.179, 0.59, 0.533, 0.027, 0.038, 0.033, 'white', -side * 0.31);
  }
  p.rod([0, 0.387, 0.552], [0, 0.468, 0.614], 0.034, 'white');
}

function hull(p, x, y, z, width, height, length, role = 'base') {
  const part = p.plate([[-1, 0.36], [-0.7, -0.42], [-0.28, -0.62], [0.61, -0.6], [0.91, -0.25], [1, 0.45],
    [0.62, 0.28], [-0.5, 0.23]], 0.51, x, y, z, role, 0.12);
  part.scale.set(length * 0.49, height, width);
  part.rotation.y = Math.PI / 2;
}

function sail(p, x, y, z, size, role = 'light', mirrored = false) {
  const shape = [[-0.08, 0], [0.58, 0.035], [0.41, 0.327], [0.12, 0.776], [0, 1.055], [-0.015, 0.45]];
  const part = p.plate(shape.map(([a, b]) => [(mirrored ? -a : a) * size, b * size]), 0.022, x, y, z, role, 0.013);
  part.rotation.y = Math.PI * 0.33;
}

function sailboat(p) {
  hull(p, 0, 0.157, 0, 0.72, 0.25, 0.98);
  p.egg(0, 0.222, 0.023, 0.235, 0.033, 0.401, 'dark');
  p.rod([0, 0.22, 0.015], [0, 1.021, 0.015], 0.024, 'accent');
  sail(p, 0, 0.303, 0.015, 0.656);
  sail(p, 0, 0.295, 0.011, 0.485, 'accent', true);
  p.plate([[0, 0], [0.161, 0.02], [0.01, 0.115]], 0.018, 0, 0.946, 0.021, 'coral', 0.009);
  p.rod([0, 0.961, 0.015], [0, 0.249, -0.428], 0.007, 'light');
}

function submarine(p) {
  p.egg(0, 0.295, 0.045, 0.302, 0.255, 0.548);
  p.egg(0, 0.209, 0.056, 0.282, 0.16, 0.498, 'accent');
  p.egg(0, 0.531, -0.071, 0.148, 0.153, 0.184);
  p.rod([0, 0.611, -0.062], [0, 0.826, -0.062], 0.041, 'dark');
  p.rod([0, 0.81, -0.064], [0, 0.811, 0.055], 0.04, 'dark');
  p.egg(0, 0.811, 0.082, 0.037, 0.032, 0.019, 'glass');
  for (const side of [-1, 1]) {
    for (const z of [-0.13, 0.045, 0.22]) {
      p.ring(side * 0.274, 0.345, z, 0.068, 0.012, 'light', 0, Math.PI / 2);
      p.egg(side * 0.285, 0.345, z, 0.027, 0.057, 0.056, 'glass');
    }
    p.egg(side * 0.259, 0.176, -0.132, 0.148, 0.043, 0.138, 'accent');
  }
  p.egg(0, 0.44, -0.403, 0.043, 0.165, 0.157, 'accent');
  p.rod([0, 0.27, -0.423], [0, 0.27, -0.576], 0.057, 'dark');
  for (let blade = 0; blade < 3; blade++) {
    const angle = blade * Math.PI * 2 / 3;
    p.egg(Math.sin(angle) * 0.086, 0.27 + Math.cos(angle) * 0.086, -0.549, 0.046, 0.092, 0.023,
      'light', -angle + 0.4);
  }
  p.egg(0, 0.265, 0.549, 0.081, 0.077, 0.048, 'white');
}

function wheel(p, x, y, z, radius, width, role = 'dark', axis = 'x') {
  const part = p.tube(x, y, z, radius, radius, width, role, 20);
  if (axis === 'x') part.rotation.z = Math.PI / 2;
  else part.rotation.x = Math.PI / 2;
  const side = Math.sign(axis === 'x' ? x : z) || 1;
  const capPart = p.tube(axis === 'x' ? x + side * width * 0.53 : x, y, axis === 'x' ? z : z + side * width * 0.53,
    radius * 0.56, radius * 0.61, width * 0.18, 'metal', 12);
  capPart.rotation.copy(part.rotation);
}

function rover(p) {
  p.block(0, 0.315, 0, 0.449, 0.194, 0.775);
  p.block(0, 0.277, 0, 0.479, 0.081, 0.824, 'dark');
  for (const side of [-1, 1]) {
    p.rod([side * 0.309, 0.15, -0.35], [side * 0.309, 0.16, 0.35], 0.027, 'metal', false);
    for (const z of [-0.326, 0, 0.326]) wheel(p, side * 0.332, 0.134, z, 0.134, 0.109);
    for (const z of [-0.27, -0.103]) {
      const panel = p.block(side * 0.129, 0.46, z, 0.211, 0.031, 0.14, 'dark');
      panel.rotation.x = -0.19;
      p.block(side * 0.13, 0.476, z, 0.174, 0.012, 0.112, 'glass').rotation.x = -0.19;
    }
  }
  p.rod([0.077, 0.421, 0.191], [0.077, 0.696, 0.191], 0.034, 'metal', false);
  p.block(0.077, 0.696, 0.222, 0.216, 0.095, 0.125, 'light');
  for (const x of [0.024, 0.126]) p.egg(x, 0.696, 0.285, 0.035, 0.034, 0.021, 'dark');
  p.rod([-0.144, 0.404, -0.28], [-0.211, 0.707, -0.304], 0.019, 'metal');
  p.egg(-0.211, 0.708, -0.304, 0.083, 0.036, 0.077, 'white').rotation.z = -0.34;
}

function planter(p) {
  const points = [[0, 0], [0.316, 0], [0.345, 0.035], [0.43, 0.525], [0.463, 0.553], [0.462, 0.593],
    [0.433, 0.62], [0.391, 0.615], [0.388, 0.558], [0.291, 0.118], [0, 0.118]];
  p.profile(0, 0.05, 0, points);
  p.profile(0, 0, 0, [[0, 0], [0.4, 0], [0.43, 0.02], [0.429, 0.071], [0.39, 0.096], [0, 0.096]], 'accent');
  for (let index = 0; index < 30; index++) {
    const angle = index / 30 * Math.PI * 2;
    const stripe = [0, 1, 2, 3, 4].map(step => {
      const twist = angle + step * 0.08 + Math.sin(step * 1.65) * 0.034;
      const radius = 0.345 + step * 0.021;
      return [Math.cos(twist) * radius, 0.106 + step * 0.111, Math.sin(twist) * radius];
    });
    p.cable(stripe, 0.015, index % 3 === 0 ? 'light' : 'base');
  }
}

function lantern(p) {
  p.profile(0, 0, 0, [[0, 0], [0.269, 0], [0.31, 0.034], [0.305, 0.096], [0.268, 0.15], [0, 0.15]], 'dark');
  p.tube(0, 0.422, 0, 0.217, 0.239, 0.545, 'glass', 12);
  for (let post = 0; post < 6; post++) {
    const angle = Math.PI / 6 + post * Math.PI / 3;
    const x = Math.cos(angle), z = Math.sin(angle);
    p.rod([x * 0.253, 0.14, z * 0.253], [x * 0.222, 0.698, z * 0.222], 0.025, 'dark', false);
  }
  p.ring(0, 0.289, 0, 0.241, 0.021, 'metal', Math.PI / 2);
  p.ring(0, 0.577, 0, 0.225, 0.021, 'metal', Math.PI / 2);
  p.profile(0, 0.655, 0, [[0, 0], [0.249, 0], [0.232, 0.067], [0.142, 0.141], [0.093, 0.209], [0, 0.209]], 'accent');
  p.ring(0, 0.929, 0, 0.087, 0.018, 'dark', 0, 0.23);
}

function teapot(p) {
  p.profile(0, 0, 0, [[0, 0], [0.236, 0], [0.247, 0.05], [0.209, 0.083], [0.332, 0.181],
    [0.372, 0.292], [0.346, 0.416], [0.27, 0.494], [0.177, 0.519], [0, 0.519]]);
  p.profile(0, 0.505, 0, [[0, 0], [0.178, 0], [0.171, 0.041], [0.132, 0.096], [0.053, 0.115], [0, 0.121]], 'light');
  p.egg(0, 0.659, 0, 0.061, 0.06, 0.061, 'accent');
  p.ring(-0.363, 0.306, 0.003, 0.186, 0.041, 'accent', 0, 0, -0.52);
  p.cable([[0.271, 0.253, 0], [0.41, 0.294, 0], [0.504, 0.404, 0], [0.574, 0.545, 0]], 0.071);
  p.egg(0.574, 0.55, 0, 0.077, 0.038, 0.071, 'accent').rotation.z = 0.31;
  p.egg(0.574, 0.575, 0, 0.043, 0.015, 0.04, 'dark').rotation.z = 0.31;
  p.ring(0, 0.2, 0, 0.343, 0.013, 'light', Math.PI / 2);
  p.ring(0, 0.411, 0, 0.346, 0.013, 'light', Math.PI / 2);
  flower(p, -0.028, 0.306, 0.37, 0.067, 'light');
}

function windmill(p) {
  stand(p, 0.345, 'accent');
  p.tube(0, 0.451, 0, 0.194, 0.281, 0.638, 'light', 9);
  p.tube(0, 0.856, 0, 0.027, 0.244, 0.279, 'base', 8);
  p.block(0, 0.224, 0.252, 0.117, 0.168, 0.046, 'accent');
  p.block(-0.092, 0.5, 0.22, 0.069, 0.085, 0.016, 'dark');
  p.block(0.098, 0.5, 0.22, 0.069, 0.085, 0.016, 'dark');
  for (let index = 0; index < 4; index++) {
    const angle = Math.PI * 0.127 + index * Math.PI / 2;
    const blade = p.plate([[0.015, 0.059], [0.137, 0.104], [0.161, 0.38], [-0.005, 0.423]],
      0.026, 0, 0.739, 0.259, index % 2 ? 'base' : 'white', 0.012);
    blade.rotation.z = angle;
    const axis = [Math.cos(angle + Math.PI / 2), Math.sin(angle + Math.PI / 2)];
    p.rod([0, 0.739, 0.277], [axis[0] * 0.396, 0.739 + axis[1] * 0.396, 0.277], 0.014, 'accent', false);
  }
  p.egg(0, 0.739, 0.278, 0.063, 0.065, 0.05, 'dark');
}

function pivot(p, x, y, z, radius, role = 'metal') {
  p.egg(x, y, z, radius, radius, radius * 0.63, role);
  p.egg(x, y, z + radius * 0.59, radius * 0.42, radius * 0.42, radius * 0.14, 'dark');
}

function robot(p) {
  for (const side of [-1, 1]) {
    p.block(side * 0.13, 0.065, 0.069, 0.205, 0.13, 0.267, 'accent');
    p.block(side * 0.13, 0.192, 0.025, 0.129, 0.183, 0.134, 'metal');
    pivot(p, side * 0.247, 0.496, 0.021, 0.079);
    p.rod([side * 0.282, 0.494, 0.019], [side * 0.355, 0.328, 0.091], 0.052, 'base', false);
    p.egg(side * 0.363, 0.286, 0.102, 0.063, 0.068, 0.064, 'accent');
  }
  p.block(0, 0.415, 0.007, 0.413, 0.307, 0.263);
  p.block(0, 0.411, 0.151, 0.259, 0.19, 0.039, 'light');
  p.block(0, 0.463, 0.176, 0.187, 0.052, 0.013, 'dark');
  for (const x of [-0.063, 0, 0.063]) p.egg(x, 0.361, 0.177, 0.021, 0.021, 0.008, 'coral');
  p.tube(0, 0.608, 0.008, 0.054, 0.054, 0.11, 'metal');
  p.block(0, 0.75, 0.015, 0.464, 0.256, 0.284, 'base');
  p.block(0, 0.748, 0.164, 0.368, 0.181, 0.026, 'dark');
  for (const side of [-1, 1]) p.block(side * 0.086, 0.753, 0.184, 0.067, 0.079, 0.011, 'glass');
  p.rod([0.095, 0.862, 0], [0.15, 0.991, 0], 0.019, 'metal');
  p.egg(0.15, 0.999, 0, 0.044, 0.044, 0.044, 'coral');
}

function diplodocus(p) {
  fourFeet(p, 0.177, -0.244, 0.197, 0.317, 0.081);
  p.egg(0, 0.35, -0.04, 0.248, 0.241, 0.361);
  p.cable([[0, 0.333, -0.268], [0, 0.29, -0.48], [0.096, 0.246, -0.627], [0.23, 0.288, -0.686]], 0.065);
  p.rod([0, 0.382, 0.208], [0, 0.65, 0.328], 0.117);
  p.rod([0, 0.567, 0.292], [0, 0.882, 0.319], 0.078);
  p.egg(0, 0.883, 0.393, 0.122, 0.091, 0.157);
  p.egg(0, 0.842, 0.468, 0.104, 0.047, 0.08, 'light');
  for (const side of [-1, 1]) {
    p.egg(side * 0.073, 0.911, 0.484, 0.024, 0.028, 0.014, 'black');
    for (let i = 0; i < 7; i++) {
      p.egg(side * 0.188 * Math.cos((i - 3) * 0.18), 0.481, 0.16 - i * 0.063, 0.03, 0.044, 0.034, 'accent');
    }
  }
}

function redPanda(p) {
  fourFeet(p, 0.183, -0.216, 0.162, 0.306, 0.085, 'dark');
  p.egg(0, 0.352, -0.074, 0.258, 0.218, 0.373);
  p.egg(0, 0.574, 0.263, 0.283, 0.226, 0.24);
  for (const side of [-1, 1]) {
    p.egg(side * 0.198, 0.752, 0.223, 0.098, 0.096, 0.058, 'light');
    p.egg(side * 0.197, 0.751, 0.265, 0.066, 0.059, 0.023, 'dark');
    p.egg(side * 0.152, 0.55, 0.444, 0.136, 0.079, 0.054, 'light', side * 0.022);
    p.egg(side * 0.114, 0.66, 0.458, 0.076, 0.038, 0.018, 'light', side * 0.22);
  }
  p.egg(0, 0.521, 0.477, 0.116, 0.071, 0.076, 'light');
  p.egg(0, 0.562, 0.545, 0.041, 0.027, 0.022, 'black');
  eyes(p, 0.614, 0.474, 0.111, 0.031);
  const tail = [[0, 0.305, -0.313], [0.12, 0.292, -0.471], [0.225, 0.262, -0.525],
    [0.347, 0.22, -0.519], [0.444, 0.185, -0.435], [0.482, 0.167, -0.301]];
  for (let index = 0; index < tail.length - 1; index++) {
    p.rod(tail[index], tail[index + 1], 0.105 - index * 0.012, index % 2 ? 'accent' : 'base');
  }
}

function hedgehog(p) {
  p.egg(0, 0.278, -0.052, 0.36, 0.265, 0.397, 'dark');
  p.egg(0, 0.245, 0.242, 0.268, 0.204, 0.246, 'light');
  p.egg(0, 0.205, 0.448, 0.139, 0.085, 0.099, 'light');
  p.egg(0, 0.221, 0.529, 0.051, 0.045, 0.043, 'black');
  for (const side of [-1, 1]) {
    p.egg(side * 0.153, 0.331, 0.415, 0.031, 0.033, 0.021, 'black');
    p.egg(side * 0.193, 0.449, 0.247, 0.065, 0.077, 0.046, 'accent');
    for (const z of [-0.24, 0.189]) p.egg(side * 0.17, 0.043, z, 0.073, 0.043, 0.1, 'light');
  }
  for (let index = 0; index < 26; index++) {
    const angle = index * 2.399963;
    const radial = Math.sqrt((index + 0.7) / 26);
    const x = Math.sin(angle) * radial * 0.285;
    const z = Math.cos(angle) * radial * 0.305 - 0.094;
    const y = 0.286 + 0.239 * Math.sqrt(1 - radial ** 2);
    if (z > 0.167) continue;
    const spine = p.tube(x, y, z, 0.015, 0.055, 0.142, index % 3 ? 'base' : 'accent', 6);
    spine.quaternion.setFromUnitVectors(yAxis, new THREE.Vector3(x * 1.9, 0.48, z * 1.5 - 0.18).normalize());
  }
}

function manta(p) {
  p.egg(0, 0.236, 0.041, 0.202, 0.127, 0.377);
  for (const side of [-1, 1]) {
    const shape = [[0.08, 0.363], [0.336, 0.225], [0.548, -0.013], [0.674, -0.218],
      [0.409, -0.127], [0.307, -0.283], [0.083, -0.264]];
    const wing = p.plate(shape.map(([x, z]) => [side * x, z]), 0.052, 0, 0.222, 0, 'base', 0.027);
    wing.rotation.x = -Math.PI / 2;
    wing.rotation.y = side * 0.115;
    p.cable([[side * 0.169, 0.246, 0.311], [side * 0.128, 0.239, 0.451],
      [side * 0.068, 0.239, 0.427]], 0.037, 'light');
    p.egg(side * 0.141, 0.299, 0.282, 0.027, 0.03, 0.03, 'black');
    for (let gill = 0; gill < 3; gill++) {
      p.egg(side * (0.156 + gill * 0.061), 0.288, 0.054 - gill * 0.032, 0.035, 0.014, 0.02, 'accent');
    }
  }
  p.cable([[0, 0.2, -0.246], [0.025, 0.175, -0.407], [-0.064, 0.107, -0.587],
    [-0.017, 0.07, -0.733]], 0.022, 'accent');
  p.cable([[0, 0.012, 0.12], [-0.094, 0.077, 0.104], [-0.036, 0.13, 0.096]], 0.05, 'glass');
  p.egg(0, 0.023, 0.076, 0.208, 0.027, 0.173, 'glass');
}

function biplane(p) {
  p.egg(0, 0.383, 0.021, 0.141, 0.151, 0.568);
  p.egg(0, 0.507, 0.037, 0.09, 0.07, 0.128, 'dark');
  for (const y of [0.335, 0.656]) {
    const part = p.plate([[-0.61, -0.095], [-0.584, 0.13], [0.584, 0.13], [0.61, -0.095],
      [0.49, -0.136], [-0.49, -0.136]], 0.052, 0, y, 0.17, 'light', 0.031);
    part.rotation.x = -Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    for (const z of [0.113, 0.245]) p.rod([side * 0.418, 0.354, z], [side * 0.385, 0.64, z + 0.046], 0.018, 'dark', false);
    p.rod([side * 0.041, 0.292, 0.233], [side * 0.225, 0.106, 0.204], 0.022, 'dark', false);
    wheel(p, side * 0.224, 0.119, 0.206, 0.118, 0.065);
    p.egg(side * 0.15, 0.432, -0.382, 0.185, 0.032, 0.147, 'light');
  }
  p.egg(0, 0.531, -0.452, 0.041, 0.196, 0.171, 'base', -0.15);
  p.egg(0, 0.386, 0.535, 0.155, 0.155, 0.071, 'metal');
  const blade = p.egg(0, 0.387, 0.614, 0.046, 0.265, 0.026, 'dark');
  blade.rotation.z = 0.67;
  p.egg(0, 0.386, 0.628, 0.051, 0.052, 0.034, 'gold');
}

function locomotive(p) {
  p.block(0, 0.207, -0.013, 0.467, 0.123, 1.017, 'dark');
  p.rod([0, 0.422, -0.239], [0, 0.422, 0.415], 0.204, 'base', false);
  p.block(0, 0.465, -0.252, 0.37, 0.435, 0.28, 'accent');
  p.block(0, 0.709, -0.257, 0.442, 0.07, 0.351, 'dark');
  p.tube(0, 0.696, 0.293, 0.08, 0.059, 0.204, 'dark');
  p.tube(0, 0.809, 0.293, 0.095, 0.073, 0.044, 'gold');
  p.egg(0, 0.427, 0.423, 0.174, 0.181, 0.05, 'dark');
  p.egg(0, 0.496, 0.478, 0.052, 0.052, 0.031, 'gold');
  for (const side of [-1, 1]) {
    p.block(side * 0.191, 0.539, -0.258, 0.021, 0.107, 0.146, 'glass');
    for (const z of [-0.314, -0.068, 0.213, 0.384]) {
      const radius = z > 0.38 ? 0.078 : 0.119;
      wheel(p, side * 0.22, radius, z, radius, 0.065);
    }
    p.rod([side * 0.264, 0.138, -0.31], [side * 0.264, 0.135, 0.217], 0.016, 'light', false);
  }
  p.block(0, 0.112, 0.471, 0.472, 0.092, 0.155, 'coral').rotation.x = -0.27;
}

function treads(p, x, y, length, radius, width) {
  p.rod([x, y, -length / 2], [x, y, length / 2], radius, 'dark');
  for (const z of [-length * 0.45, -length * 0.14, length * 0.14, length * 0.45]) {
    wheel(p, x, y, z, radius * 0.65, width);
  }
  for (let index = 0; index < 9; index++) {
    const z = (index / 8 - 0.5) * length;
    for (const side of [-1, 1]) p.block(x, y + side * radius * 0.91, z, width, 0.023, 0.025, 'metal');
  }
}

function excavator(p) {
  for (const side of [-1, 1]) treads(p, side * 0.236, 0.123, 0.55, 0.118, 0.242);
  p.block(0, 0.264, -0.11, 0.504, 0.121, 0.607, 'dark');
  p.block(-0.081, 0.41, -0.143, 0.375, 0.2, 0.521);
  p.block(-0.139, 0.604, 0.006, 0.217, 0.228, 0.258, 'dark');
  p.block(-0.138, 0.62, 0.137, 0.183, 0.174, 0.02, 'glass');
  p.block(-0.25, 0.617, 0.011, 0.025, 0.166, 0.212, 'glass');
  p.block(-0.137, 0.723, 0.009, 0.25, 0.042, 0.271);
  p.rod([0.106, 0.437, 0.106], [0.135, 0.856, 0.313], 0.066, 'base', false);
  p.rod([0.135, 0.856, 0.313], [0.15, 0.439, 0.531], 0.052, 'base', false);
  p.rod([0.106, 0.353, 0.173], [0.132, 0.711, 0.279], 0.023, 'metal');
  p.rod([0.172, 0.817, 0.341], [0.185, 0.508, 0.5], 0.023, 'metal');
  pivot(p, 0.135, 0.847, 0.318, 0.046);
  const scoop = p.plate([[0, 0], [0.139, -0.014], [0.165, -0.156], [0.055, -0.221],
    [-0.073, -0.163], [-0.102, -0.082]], 0.197, 0.15, 0.435, 0.549, 'accent', 0.023);
  scoop.rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) p.rod([0.046 + i * 0.068, 0.23, 0.482], [0.045 + i * 0.068, 0.217, 0.567], 0.022, 'dark', false);
}

function observatory(p) {
  stand(p, 0.467, 'dark');
  p.tube(0, 0.313, 0, 0.371, 0.395, 0.374, 'light', 12);
  p.profile(0, 0.474, 0, [[0.357, 0], [0.372, 0.06], [0.35, 0.171], [0.281, 0.254],
    [0.179, 0.325], [0.071, 0.35], [0, 0.365]], 'base');
  p.ring(0, 0.504, 0, 0.377, 0.027, 'accent', Math.PI / 2);
  p.block(0, 0.277, 0.367, 0.121, 0.201, 0.035, 'accent');
  for (const side of [-1, 1]) {
    p.block(side * 0.232, 0.337, 0.302, 0.081, 0.098, 0.029, 'glass', side * 0.54);
    p.cable([[side * 0.066, 0.534, 0.371], [side * 0.066, 0.71, 0.243], [side * 0.065, 0.824, 0.095]], 0.014, 'dark');
  }
  p.cable([[0, 0.543, 0.359], [0, 0.709, 0.231], [0, 0.814, 0.096]], 0.059, 'dark');
  const start = [0, 0.711, 0.243];
  p.rod(start, [0, 0.844, 0.461], 0.067, 'metal', false);
  p.rod([0, 0.844, 0.461], [0, 0.867, 0.497], 0.08, 'accent', false);
  p.egg(0, 0.868, 0.498, 0.064, 0.06, 0.028, 'glass').rotation.x = -0.51;
  for (let step = 0; step < 3; step++) p.block(0, 0.025 + step * 0.036, 0.535 - step * 0.038, 0.197, 0.05, 0.147, 'base');
}

function pagoda(p) {
  p.block(0, 0.038, 0, 0.822, 0.076, 0.701, 'dark');
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.081 + tier * 0.224;
    const width = 0.605 - tier * 0.13;
    p.block(0, y + 0.086, 0, width, 0.172, width * 0.88, 'light');
    p.block(0, y + 0.067, width * 0.445, width * 0.25, 0.123, 0.026, 'accent');
    for (const side of [-1, 1]) {
      for (const z of [-1, 1]) p.block(side * width * 0.4, y + 0.08, z * width * 0.402, 0.041, 0.163, 0.037);
      p.block(side * width * 0.279, y + 0.092, width * 0.44, width * 0.14, 0.061, 0.023, 'dark');
    }
    const roof = p.profile(0, y + 0.163, 0, [[width * 0.667, 0.027], [width * 0.546, 0.011],
      [width * 0.415, 0.039], [width * 0.22, 0.129], [0, 0.151]], 'accent', 4);
    roof.rotation.y = Math.PI / 4;
    for (const side of [-1, 1]) {
      for (const z of [-1, 1]) {
        p.rod([side * width * 0.34, y + 0.183, z * width * 0.34],
          [side * width * 0.484, y + 0.218, z * width * 0.484], 0.019, 'gold');
      }
    }
  }
  p.rod([0, 0.954, 0], [0, 1.078, 0], 0.024, 'gold');
  p.egg(0, 1.058, 0, 0.048, 0.048, 0.048, 'gold');
}

function mechanicalClaw(p) {
  stand(p, 0.426);
  p.tube(0, 0.227, 0, 0.276, 0.309, 0.173, 'metal', 12);
  p.ring(0, 0.235, 0, 0.293, 0.035, 'accent', Math.PI / 2);
  p.block(0, 0.392, -0.088, 0.263, 0.183, 0.213);
  const points = [[0, 0.396, -0.092], [-0.19, 0.778, 0], [0.099, 0.894, 0.088], [0.245, 0.701, 0.161]];
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index], end = points[index + 1];
    p.rod(start, end, 0.068, index % 2 ? 'accent' : 'base', false);
    p.rod([start[0] + 0.042, start[1], start[2] + 0.068],
      [end[0] + 0.042, end[1], end[2] + 0.056], 0.024, 'metal', false);
    pivot(p, ...start, 0.074);
  }
  pivot(p, ...points[3], 0.071);
  for (const side of [-1, 1]) {
    p.cable([[0.245 + side * 0.043, 0.67, 0.16], [0.245 + side * 0.115, 0.568, 0.197],
      [0.245 + side * 0.073, 0.472, 0.209]], 0.032, 'dark');
    p.egg(0.245 + side * 0.061, 0.465, 0.212, 0.027, 0.039, 0.027, 'gold');
  }
}

function gyroscope(p) {
  stand(p, 0.39, 'dark');
  p.ring(0, 0.603, 0, 0.417, 0.045, 'base', 0.13, 0.03);
  p.ring(0, 0.603, 0, 0.34, 0.034, 'accent', Math.PI * 0.28, Math.PI * 0.26);
  p.ring(0, 0.603, 0, 0.251, 0.032, 'gold', -Math.PI * 0.13, -Math.PI * 0.37);
  p.ring(0, 0.603, 0, 0.163, 0.025, 'glass', Math.PI * 0.39, Math.PI * 0.17);
  p.egg(0, 0.603, 0, 0.102, 0.102, 0.102, 'light');
  for (const side of [-1, 1]) {
    p.rod([side * 0.197, 0.126, 0], [side * 0.42, 0.578, 0], 0.036, 'metal');
    p.egg(side * 0.415, 0.603, 0, 0.065, 0.065, 0.062, 'gold');
  }
}

function lunarLander(p) {
  p.tube(0, 0.385, 0, 0.339, 0.288, 0.201, 'gold', 8);
  p.tube(0, 0.234, 0, 0.115, 0.167, 0.138, 'dark', 8);
  p.block(0, 0.57, -0.032, 0.381, 0.262, 0.364, 'metal');
  p.egg(0, 0.605, 0.121, 0.182, 0.167, 0.161, 'light');
  p.plate([[0, 0.073], [-0.083, -0.053], [0.083, -0.053]], 0.027, 0, 0.628, 0.272, 'dark', 0.009);
  p.block(0, 0.509, 0.263, 0.075, 0.092, 0.019, 'gold');
  for (let index = 0; index < 4; index++) {
    const angle = Math.PI / 4 + index * Math.PI / 2;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    p.rod([dx * 0.23, 0.398, dz * 0.23], [dx * 0.438, 0.062, dz * 0.438], 0.027, 'metal', false);
    p.rod([dx * 0.257, 0.284, dz * 0.257], [dx * 0.39, 0.122, dz * 0.39], 0.019, 'gold', false);
    p.tube(dx * 0.446, 0.035, dz * 0.446, 0.08, 0.093, 0.068, 'gold', 12);
    p.egg(dx * 0.304, 0.434, dz * 0.304, 0.038, 0.041, 0.039, 'dark');
  }
  p.rod([-0.106, 0.693, -0.106], [-0.182, 0.89, -0.138], 0.022, 'metal');
  p.egg(-0.182, 0.887, -0.137, 0.092, 0.033, 0.091, 'light').rotation.z = -0.31;
  for (let i = 0; i < 5; i++) p.rod([-0.051, 0.38 - i * 0.035, 0.36], [0.051, 0.38 - i * 0.035, 0.36], 0.01, 'metal', false);
}

const builders = {
  cat, duck, rocket, gear, bunny, cactus, turtle, mushroom, fox, penguin, whale, star,
  puppy, gecko, owl, triceratops, sailboat, submarine, rover, planter, lantern, teapot, windmill, robot,
  diplodocus, redPanda, hedgehog, manta, biplane, locomotive, excavator, observatory, pagoda, mechanicalClaw, gyroscope, lunarLander,
};

function productTemplate(id) {
  if (templates.has(id)) return templates.get(id);
  const tool = painter();
  (builders[id] ?? cat)(tool);
  const bounds = new THREE.Box3().setFromObject(tool.group);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z);
  tool.group.scale.setScalar(scale);
  tool.group.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  const template = new THREE.Group();
  template.name = id;
  template.add(tool.group);
  template.userData.height = size.y * scale;
  template.userData.width = size.x * scale;
  template.userData.depth = size.z * scale;
  templates.set(id, template);
  return template;
}

/** Create a new display or build-plate model. Geometry is shared. Materials belong to the instance. */
export function createProduct(id = 'cat', color) {
  const definition = entries.get(id) ?? entries.get('cat');
  const object = productTemplate(definition.id).clone();
  const tint = color ?? definition.color;
  const paints = new Map();
  object.traverse(part => {
    if (!part.isMesh) return;
    const { productRole } = part.material.userData;
    if (!paints.has(productRole)) paints.set(productRole, cartridge(productRole, tint));
    part.material = paints.get(productRole);
    part.castShadow = true;
    part.receiveShadow = true;
  });
  return object;
}
function batWing(p, side, x, y, z, scale, role = 'base') {
  const outline = [[0, 0.018], [0.161, 0.432], [0.403, 0.557], [0.727, 0.591], [0.602, 0.362],
    [0.604, 0.173], [0.475, 0.234], [0.377, 0.196], [0.329, 0.076], [0.219, 0.14], [0.142, 0.102]];
  p.plate(outline.map(([u, v]) => [side * u * scale, v * scale]), scale * 0.031, x, y, z, role, 0.016);
  for (const [u, v] of [[0.727, 0.591], [0.604, 0.173], [0.329, 0.076]]) {
    p.rod([x + side * scale * 0.065, y + 0.055, z + 0.024],
      [x + side * u * scale, y + v * scale, z + 0.012], scale * 0.019, 'accent', false);
  }
}

function dragon(p) {
  p.egg(0, 0.276, -0.038, 0.269, 0.278, 0.29);
  p.egg(0, 0.297, 0.185, 0.153, 0.212, 0.087, 'light');
  p.egg(0, 0.608, 0.186, 0.269, 0.211, 0.252);
  p.egg(0, 0.546, 0.352, 0.171, 0.097, 0.149, 'light');
  eyes(p, 0.651, 0.393, 0.139, 0.035);
  for (const side of [-1, 1]) {
    p.egg(side * 0.19, 0.095, 0.194, 0.131, 0.093, 0.171);
    p.rod([side * 0.137, 0.382, 0.107], [side * 0.234, 0.236, 0.27], 0.055);
    p.rod([side * 0.15, 0.747, 0.066], [side * 0.245, 0.876, -0.001], 0.046, 'white');
    p.egg(side * 0.074, 0.58, 0.48, 0.025, 0.017, 0.012, 'dark');
    batWing(p, side, side * 0.123, 0.396, -0.171, 0.7, 'coral');
    for (const toe of [-1, 0, 1]) p.egg(side * 0.194 + toe * 0.058, 0.069, 0.341, 0.022, 0.031, 0.024, 'white');
  }
  p.cable([[0, 0.115, -0.18], [0.25, 0.13, -0.272], [0.416, 0.132, -0.105], [0.473, 0.22, 0.01]], 0.066);
  for (let index = 0; index < 5; index++) {
    p.tube(0, 0.217 + index * 0.098, -0.27 - index * 0.009, 0.009, 0.055, 0.086, 'accent', 5).rotation.x = -0.53;
  }
}

function featherWing(p, side, x, y, z, scale, role = 'light', lift = 0.45) {
  const outline = [[0, -0.035], [0.116, 0.222], [0.363, 0.422], [0.68, 0.491 + lift * 0.2],
    [0.603, 0.162], [0.478, 0.015], [0.234, -0.042]];
  p.plate(outline.map(([u, v]) => [side * u * scale, v * scale]), 0.073 * scale, x, y, z, role, 0.026);
  for (let index = 0; index < 6; index++) {
    const position = 0.15 + index * 0.074;
    const height = 0.083 + index * 0.032;
    p.egg(x + side * position * scale, y + height * scale, z + scale * 0.02,
      (0.04 + index * 0.002) * scale, (0.145 + index * 0.012) * scale, 0.029 * scale,
      index % 2 ? role : 'base', -side * (0.75 + index * 0.08));
  }
}

function pegasus(p) {
  fourFeet(p, 0.153, -0.245, 0.172, 0.418, 0.069, 'base');
  p.egg(0, 0.403, -0.035, 0.217, 0.193, 0.355);
  p.rod([0, 0.422, 0.198], [0, 0.706, 0.275], 0.116);
  p.egg(0, 0.706, 0.356, 0.141, 0.142, 0.169);
  p.egg(0, 0.65, 0.487, 0.131, 0.099, 0.106, 'light');
  eyes(p, 0.736, 0.486, 0.076, 0.022);
  for (const side of [-1, 1]) {
    p.egg(side * 0.073, 0.824, 0.293, 0.043, 0.084, 0.045, 'accent', -side * 0.15);
    featherWing(p, side, side * 0.137, 0.445, -0.042, 0.73, 'white');
    for (const z of [-0.225, 0.195]) p.egg(side * 0.153, 0.038, z, 0.074, 0.04, 0.078, 'accent');
  }
  p.cable([[0, 0.783, 0.183], [-0.055, 0.669, 0.14], [-0.078, 0.551, 0.094], [-0.049, 0.501, 0.031]], 0.069, 'accent');
  p.cable([[0, 0.45, -0.302], [-0.12, 0.459, -0.438], [-0.165, 0.349, -0.521],
    [-0.125, 0.242, -0.478]], 0.058, 'accent');
}

function elephant(p, mammoth = false) {
  fourFeet(p, 0.214, -0.245, 0.165, 0.423, 0.104);
  p.egg(0, 0.406, -0.086, 0.295, 0.312, 0.398);
  p.egg(0, 0.542, 0.27, 0.253, 0.271, 0.249);
  for (const side of [-1, 1]) {
    p.egg(side * 0.212, 0.548, 0.172, mammoth ? 0.106 : 0.198, mammoth ? 0.143 : 0.253, 0.084,
      'base', -side * 0.23);
    p.egg(side * 0.261, 0.546, 0.216, mammoth ? 0.067 : 0.132, mammoth ? 0.088 : 0.188, 0.033,
      'light', -side * 0.23);
    p.egg(side * 0.111, 0.627, 0.477, 0.028, 0.037, 0.018, 'black');
    p.cable([[side * 0.133, 0.46, 0.448], [side * 0.178, 0.374, 0.551],
      [side * 0.167, mammoth ? 0.359 : 0.354, mammoth ? 0.721 : 0.625],
      [side * (mammoth ? 0.023 : 0.131), mammoth ? 0.54 : 0.422, mammoth ? 0.752 : 0.638]],
    mammoth ? 0.039 : 0.027, 'white');
    for (const z of [-0.207, 0.202]) p.egg(side * 0.215, 0.048, z, 0.1, 0.047, 0.117, 'light');
  }
  p.cable([[0, 0.518, 0.468], [0, 0.334, 0.55], [0.015, 0.179, 0.625], [0.024, 0.214, 0.713],
    [0.026, 0.291, 0.724]], 0.077);
  p.egg(0.026, 0.307, 0.724, 0.075, 0.049, 0.073);
  p.egg(0.025, 0.345, 0.729, 0.034, 0.016, 0.028, 'accent');
  p.cable([[0, 0.415, -0.443], [0.038, 0.357, -0.504], [0.046, 0.249, -0.5]], 0.022, 'accent');
  if (mammoth) {
    for (let index = 0; index < 6; index++) {
      const z = -0.387 + index * 0.109;
      p.egg(0, 0.629 + Math.sin(index * 0.52) * 0.078, z, 0.244 - index * 0.009, 0.137, 0.129,
        index % 3 === 0 ? 'light' : 'accent');
    }
    for (const side of [-1, 1]) {
      for (let index = 0; index < 7; index++) p.egg(side * 0.229, 0.321, -0.384 + index * 0.101,
        0.067, 0.115, 0.066, 'accent', -side * 0.31);
    }
  }
}

function trex(p) {
  p.egg(0, 0.422, 0.003, 0.224, 0.271, 0.291);
  p.rod([0, 0.526, 0.169], [0, 0.755, 0.276], 0.135);
  p.egg(0, 0.768, 0.334, 0.212, 0.169, 0.272);
  p.egg(0, 0.797, 0.482, 0.171, 0.108, 0.15, 'base');
  p.egg(0, 0.65, 0.454, 0.144, 0.055, 0.151, 'light').rotation.x = 0.16;
  p.egg(0, 0.696, 0.493, 0.147, 0.046, 0.099, 'dark');
  p.cable([[0, 0.381, -0.161], [-0.027, 0.269, -0.407], [0.037, 0.276, -0.597],
    [0.138, 0.403, -0.673]], 0.076, 'base');
  for (const side of [-1, 1]) {
    p.egg(side * 0.153, 0.212, -0.043, 0.122, 0.174, 0.133, 'accent');
    p.rod([side * 0.17, 0.211, -0.078], [side * 0.18, 0.067, 0.077], 0.064);
    p.egg(side * 0.176, 0.05, 0.16, 0.113, 0.05, 0.142);
    p.rod([side * 0.157, 0.474, 0.213], [side * 0.212, 0.388, 0.363], 0.042);
    p.rod([side * 0.21, 0.39, 0.358], [side * 0.217, 0.418, 0.446], 0.027, 'accent');
    p.egg(side * 0.139, 0.827, 0.5, 0.034, 0.034, 0.028, 'gold');
    p.egg(side * 0.153, 0.827, 0.517, 0.011, 0.025, 0.016, 'black');
    for (let tooth = 0; tooth < 3; tooth++) {
      const part = p.tube(side * 0.132, 0.702, 0.439 + tooth * 0.045, 0.02, 0.002, 0.047, 'white', 8);
      part.rotation.z = side * 0.14;
    }
  }
}

function mech(p) {
  for (const side of [-1, 1]) {
    const x = side * 0.231;
    p.block(x, 0.062, 0.118, 0.244, 0.126, 0.323, 'dark');
    p.rod([x, 0.137, 0.035], [x, 0.301, -0.138], 0.065, 'metal', false);
    p.rod([x, 0.29, -0.133], [side * 0.188, 0.457, 0.05], 0.105, 'base', false);
    pivot(p, x, 0.302, -0.098, 0.105, 'accent');
    p.rod([side * 0.294, 0.655, 0.012], [side * 0.407, 0.476, 0.073], 0.094, 'base', false);
    p.block(side * 0.405, 0.422, 0.127, 0.166, 0.151, 0.224, 'dark');
    for (const offset of [-0.047, 0.047]) {
      p.tube(side * 0.405 + offset, 0.421, 0.27, 0.033, 0.04, 0.083, 'metal', 8).rotation.x = Math.PI / 2;
    }
  }
  p.plate([[-0.291, 0], [-0.243, 0.265], [0.243, 0.265], [0.291, 0], [0.166, -0.07], [-0.166, -0.07]],
    0.318, 0, 0.48, 0, 'base', 0.034);
  p.plate([[-0.203, 0], [-0.168, 0.135], [0.168, 0.135], [0.203, 0]], 0.039,
    0, 0.615, 0.179, 'dark', 0.018);
  p.block(0, 0.69, 0.209, 0.271, 0.067, 0.027, 'glass');
  p.block(0, 0.59, -0.206, 0.338, 0.27, 0.139, 'accent');
  p.rod([-0.213, 0.763, -0.121], [-0.28, 0.949, -0.159], 0.022, 'metal');
  p.egg(-0.281, 0.956, -0.161, 0.031, 0.03, 0.031, 'coral');
}

function crawler(p) {
  for (const side of [-1, 1]) treads(p, side * 0.292, 0.134, 0.81, 0.126, 0.191);
  p.block(0, 0.247, 0, 0.548, 0.165, 0.895, 'dark');
  p.plate([[-0.494, 0], [-0.447, 0.27], [-0.275, 0.387], [0.245, 0.387], [0.487, 0.157], [0.504, 0]],
    0.479, 0, 0.279, 0, 'base', 0.025).rotation.y = -Math.PI / 2;
  p.block(0, 0.524, 0.355, 0.369, 0.095, 0.031, 'glass').rotation.x = 0.62;
  for (const side of [-1, 1]) {
    p.block(side * 0.243, 0.526, 0.108, 0.025, 0.091, 0.363, 'accent');
    p.block(side * 0.246, 0.547, 0.181, 0.031, 0.069, 0.135, 'glass');
    p.block(side * 0.153, 0.34, 0.492, 0.108, 0.067, 0.032, 'gold');
    for (let vent = 0; vent < 4; vent++) p.block(side * 0.246, 0.4, -0.17 - vent * 0.057, 0.022, 0.057, 0.028, 'dark');
  }
  p.block(0, 0.736, 0.211, 0.113, 0.081, 0.123, 'metal');
  p.rod([0, 0.687, 0.222], [0, 0.751, 0.222], 0.027, 'dark', false);
  p.egg(0, 0.779, 0.228, 0.047, 0.024, 0.043, 'gold');
}

function crab(p) {
  p.egg(0, 0.34, 0.008, 0.313, 0.16, 0.281);
  p.plate([[-0.246, -0.014], [-0.145, 0.102], [0.145, 0.102], [0.246, -0.014],
    [0.13, -0.063], [-0.13, -0.063]], 0.027, 0, 0.344, 0.258, 'metal');
  for (const side of [-1, 1]) {
    for (const z of [-0.184, -0.039, 0.102]) {
      p.rod([side * 0.245, 0.305, z], [side * 0.419, 0.262, z - 0.034], 0.037, 'accent', false);
      p.rod([side * 0.415, 0.261, z - 0.035], [side * 0.53, 0.035, z - 0.106], 0.032, 'metal', false);
      pivot(p, side * 0.416, 0.257, z - 0.035, 0.048);
    }
    p.rod([side * 0.233, 0.322, 0.159], [side * 0.353, 0.354, 0.365], 0.078, 'metal');
    p.egg(side * 0.374, 0.384, 0.438, 0.112, 0.082, 0.123, 'base');
    for (const lobe of [-1, 1]) p.cable([[side * 0.374 + lobe * 0.045, 0.41, 0.464],
      [side * 0.374 + lobe * 0.083, 0.45, 0.563], [side * 0.374 + lobe * 0.052, 0.47, 0.618]], 0.043, 'accent');
    p.egg(side * 0.107, 0.382, 0.278, 0.055, 0.03, 0.022, 'dark');
    p.egg(side * 0.107, 0.385, 0.298, 0.036, 0.017, 0.012, 'glass');
  }
  p.ring(0, 0.483, -0.017, 0.121, 0.032, 'metal', Math.PI / 2);
  p.egg(0, 0.48, -0.021, 0.1, 0.035, 0.104, 'dark');
  p.egg(0, 0.507, 0.004, 0.056, 0.018, 0.056, 'gold');
}

function ship(p) {
  hull(p, 0, 0.166, 0.008, 0.84, 0.25, 1.37, 'dark');
  p.egg(0, 0.225, -0.013, 0.219, 0.028, 0.545, 'light');
  p.block(0, 0.255, -0.477, 0.286, 0.08, 0.199, 'base');
  p.block(0, 0.237, 0.39, 0.252, 0.06, 0.192, 'base');
  p.rod([0, 0.214, 0.467], [0, 0.355, 0.73], 0.029, 'gold', false);
  for (const [z, h] of [[-0.337, 0.79], [-0.022, 1.056], [0.273, 0.885]]) {
    p.rod([0, 0.234, z], [0, h, z], 0.022, 'gold');
    for (const [y, width] of [[h - 0.316, 0.207], [h - 0.164, 0.142]]) {
      const topsail = p.plate([[-width, 0], [-width * 0.891, 0.129], [width * 0.891, 0.129],
        [width, 0], [width * 0.63, -0.047], [-width * 0.63, -0.047]], 0.037, 0, y, z + 0.045, 'white');
      topsail.rotation.x = -0.13;
      p.rod([-width, y + 0.117, z + 0.014], [width, y + 0.117, z + 0.014], 0.012, 'accent', false);
    }
    p.plate([[0, 0], [0.133, 0.04], [0, 0.082]], 0.013, 0, h - 0.017, z, 'coral', 0.006);
    for (const side of [-1, 1]) p.rod([0, h - 0.17, z], [side * 0.189, 0.246, z - 0.123], 0.006, 'gold', false);
  }
}

function lighthouse(p) {
  stand(p, 0.362, 'dark');
  p.profile(0, 0.124, 0, [[0.275, 0], [0.278, 0.041], [0.173, 0.672], [0.169, 0.74], [0, 0.74]], 'white');
  for (const [y, radius] of [[0.242, 0.262], [0.49, 0.225], [0.718, 0.189]]) {
    p.tube(0, y, 0, radius - 0.017, radius + 0.006, 0.113, 'base', 24);
  }
  p.tube(0, 0.871, 0, 0.218, 0.193, 0.04, 'dark');
  p.tube(0, 0.969, 0, 0.141, 0.141, 0.167, 'glass', 12);
  p.ring(0, 0.933, 0, 0.208, 0.012, 'metal', Math.PI / 2);
  p.ring(0, 0.905, 0, 0.208, 0.013, 'metal', Math.PI / 2);
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4;
    p.tube(0.138 * Math.cos(angle), 0.966, 0.138 * Math.sin(angle), 0.012, 0.012, 0.162, 'metal', 8);
    p.tube(0.207 * Math.cos(angle), 0.915, 0.207 * Math.sin(angle), 0.009, 0.009, 0.081, 'metal', 8);
  }
  p.profile(0, 1.049, 0, [[0.17, 0], [0.173, 0.027], [0.12, 0.078], [0.059, 0.123], [0, 0.14]], 'accent', 24);
  p.egg(0, 1.19, 0, 0.026, 0.028, 0.026, 'gold');
  p.block(0, 0.222, 0.278, 0.087, 0.143, 0.025, 'dark');
}

function archedBridge(p) {
  const arch = [[-0.641, 0.001], [-0.641, 0.358], [-0.444, 0.4], [0, 0.499],
    [0.444, 0.4], [0.641, 0.358], [0.641, 0.001], [0.46, 0.001], [0.419, 0.163],
    [0.334, 0.28], [0.184, 0.351], [0, 0.371], [-0.184, 0.351], [-0.334, 0.28], [-0.419, 0.163], [-0.46, 0.001]];
  for (const side of [-1, 1]) {
    p.plate(arch, 0.101, 0, 0.016, side * 0.201, 'base', 0.018);
    p.cable([[-0.641, 0.404, side * 0.231], [-0.327, 0.472, side * 0.231], [0, 0.536, side * 0.231],
      [0.327, 0.472, side * 0.231], [0.641, 0.404, side * 0.231]], 0.023, 'light');
    for (let index = -6; index <= 6; index++) {
      const shift = index * 0.094;
      const curve = Math.max(0, 1 - (shift / 0.675) ** 2);
      p.tube(shift, 0.405 + curve * 0.09, side * 0.231, 0.013, 0.019, 0.11, 'accent', 8);
      if (Math.abs(index) > 3) p.block(shift, 0.151, side * 0.258, 0.061, 0.026, 0.016, 'accent');
    }
  }
  p.plate([[-0.646, 0.31], [-0.646, 0.369], [0, 0.493], [0.646, 0.37], [0.646, 0.31], [0, 0.437]],
    0.485, 0, 0.017, 0, 'dark', 0.012);
  p.block(-0.553, 0.02, 0, 0.254, 0.04, 0.553, 'accent');
  p.block(0.553, 0.02, 0, 0.254, 0.04, 0.553, 'accent');
}

function roseVase(p) {
  p.profile(0, 0, 0, [[0, 0], [0.222, 0], [0.254, 0.035], [0.308, 0.24], [0.297, 0.392], [0.199, 0.531],
    [0.147, 0.67], [0.188, 0.705], [0.176, 0.733], [0.128, 0.737], [0.11, 0.685], [0.112, 0.545],
    [0.216, 0.361], [0.228, 0.212], [0, 0.15]], 'glass');
  for (let index = 0; index < 12; index++) {
    const angle = index * 2 * Math.PI / 12;
    p.cable([[0.259 * Math.sin(angle), 0.13, 0.259 * Math.cos(angle)], [0.307 * Math.sin(angle + 0.12), 0.25,
      0.307 * Math.cos(angle + 0.12)], [0.299 * Math.sin(angle + 0.22), 0.39, 0.299 * Math.cos(angle + 0.22)],
    [0.222 * Math.sin(angle + 0.36), 0.51, 0.222 * Math.cos(angle + 0.36)]], 0.008, 'light');
  }
  for (const [x, y, z, color] of [[-0.193, 1.04, 0.07, 'base'], [0.204, 1.085, -0.132, 'coral'],
    [0.011, 1.174, -0.052, 'accent'], [0.078, 0.947, 0.187, 'coral'], [-0.222, 0.876, -0.15, 'base']]) {
    p.cable([[0, 0.557, 0], [x * 0.32, 0.776, z * 0.55], [x, y, z]], 0.016, 'mint');
    p.egg(x * 0.53 - 0.042, (y + 0.76) / 2, z * 0.65, 0.073, 0.026, 0.023, 'mint', 0.43);
    for (let petal = 0; petal < 10; petal++) {
      const angle = petal * 2.399963;
      const radius = 0.017 + petal * 0.0076;
      p.egg(x + Math.sin(angle) * radius, y + Math.cos(angle) * radius, z + 0.034 - petal * 0.004,
        0.043, 0.065, 0.025, petal % 3 === 0 ? 'light' : color, angle);
    }
  }
}

function orrery(p) {
  stand(p, 0.465, 'dark');
  p.profile(0, 0.11, 0, [[0.356, 0], [0.381, 0.055], [0.301, 0.092], [0.253, 0.106], [0, 0.139]], 'base');
  p.rod([0, 0.203, 0], [0, 0.593, 0], 0.053, 'gold', false);
  p.egg(0, 0.596, 0, 0.136, 0.136, 0.136, 'gold');
  for (const [radius, y, offset, diameter, color] of [
    [0.174, 0.505, 0.9, 0.043, 'coral'], [0.252, 0.488, -0.45, 0.056, 'glass'],
    [0.339, 0.446, 2.49, 0.065, 'mint'], [0.432, 0.416, -1.21, 0.083, 'light'],
  ]) {
    p.ring(0, y, 0, radius, 0.011, 'metal', Math.PI / 2);
    const x = Math.cos(offset) * radius, z = Math.sin(offset) * radius;
    p.rod([0, y - 0.044, 0], [x, y - 0.044, z], 0.012, 'gold', false);
    p.rod([x, y - 0.047, z], [x, y + 0.031, z], 0.013, 'metal', false);
    p.egg(x, y + 0.049, z, diameter, diameter, diameter, color);
    if (radius > 0.4) p.ring(x, y + 0.049, z, 0.107, 0.013, 'accent', Math.PI * 0.58, 0.16);
  }
  for (let index = 0; index < 24; index++) {
    const angle = index * Math.PI / 12;
    p.egg(Math.cos(angle) * 0.408, 0.149, Math.sin(angle) * 0.408, 0.014, 0.012, 0.014, 'gold');
  }
}

function phoenix(p) {
  stand(p, 0.273, 'dark');
  p.cable([[0, 0.14, 0], [0.124, 0.303, 0.068], [0.055, 0.485, 0.12], [0.002, 0.665, 0.051]], 0.067, 'accent');
  p.egg(0, 0.607, -0.017, 0.138, 0.234, 0.12, 'base', -0.16);
  p.egg(0.025, 0.79, 0.042, 0.092, 0.111, 0.09);
  p.egg(0.025, 0.763, 0.152, 0.053, 0.037, 0.077, 'gold');
  for (const side of [-1, 1]) {
    featherWing(p, side, side * 0.085, 0.57, -0.018, 0.92, 'gold', 0.81);
    p.egg(0.025 + side * 0.047, 0.821, 0.112, 0.017, 0.022, 0.009, 'dark');
    p.cable([[side * 0.043, 0.586, -0.07], [side * 0.167, 0.401, -0.113],
      [side * 0.26, 0.421, -0.173], [side * 0.295, 0.537, -0.208]], 0.035, 'coral');
    p.egg(side * 0.291, 0.53, -0.21, 0.043, 0.095, 0.032, 'gold', -side * 0.55);
  }
  for (let plume = -1; plume <= 1; plume++) p.egg(0.023 + plume * 0.045, 0.901, -0.009,
    0.031, 0.091 - Math.abs(plume) * 0.023, 0.022, 'gold', -plume * 0.34);
}

function griffin(p) {
  fourFeet(p, 0.175, -0.234, 0.195, 0.322, 0.089, 'accent');
  p.egg(0, 0.358, -0.088, 0.25, 0.217, 0.364);
  p.egg(0, 0.543, 0.183, 0.179, 0.25, 0.191, 'light');
  p.egg(0, 0.746, 0.274, 0.179, 0.147, 0.174, 'light');
  p.egg(0, 0.718, 0.438, 0.108, 0.062, 0.105, 'gold');
  p.egg(0, 0.673, 0.488, 0.052, 0.057, 0.042, 'gold');
  p.cable([[0, 0.363, -0.37], [0.103, 0.362, -0.478], [0.244, 0.417, -0.524],
    [0.303, 0.522, -0.48]], 0.047);
  p.egg(0.306, 0.537, -0.483, 0.066, 0.081, 0.06, 'accent');
  for (const side of [-1, 1]) {
    featherWing(p, side, side * 0.169, 0.416, -0.067, 0.81, 'accent');
    p.egg(side * 0.102, 0.749, 0.405, 0.035, 0.024, 0.016, 'dark');
    p.egg(side * 0.105, 0.871, 0.191, 0.045, 0.085, 0.036, 'accent', -side * 0.32);
    for (let toe = -1; toe <= 1; toe++) p.egg(side * 0.172 + toe * 0.049, 0.05, 0.322, 0.024, 0.036, 0.046, 'gold');
  }
}

function mammoth(p) {
  elephant(p, true);
}

function sauropod(p) {
  fourFeet(p, 0.19, -0.224, 0.188, 0.34, 0.082);
  p.egg(0, 0.342, -0.056, 0.252, 0.256, 0.374);
  p.egg(0, 0.302, 0.362, 0.142, 0.133, 0.189);
  p.egg(0, 0.248, 0.467, 0.124, 0.074, 0.083, 'light');
  p.cable([[0, 0.29, -0.322], [0.046, 0.234, -0.501], [0.12, 0.268, -0.676], [0.194, 0.331, -0.731]], 0.057);
  for (let index = 0; index < 8; index++) {
    const y = 0.37 + Math.sin(index * 0.45) * 0.19;
    const z = 0.272 - index * 0.106;
    const scale = 0.11 + Math.sin(index * 0.49) * 0.071;
    const points = [[-scale * 0.46, -0.016], [0, scale * 1.68], [scale * 0.6, scale * 0.37], [scale * 0.52, -0.027]];
    p.plate(points, 0.041, index % 2 ? 0.039 : -0.039, y, z, index % 2 ? 'accent' : 'gold', 0.013).rotation.y = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    p.egg(side * 0.096, 0.356, 0.486, 0.019, 0.028, 0.014, 'black');
    p.rod([0.126, 0.274, -0.662], [0.126 + side * 0.077, 0.35, -0.773], 0.023, 'accent');
  }
}

function airship(p) {
  stand(p, 0.336);
  p.rod([0, 0.12, 0.025], [0, 0.542, 0.025], 0.039, 'metal', false);
  p.egg(0, 0.691, 0.039, 0.267, 0.255, 0.575);
  for (let seam = 0; seam < 9; seam++) {
    const angle = seam * 2 * Math.PI / 9;
    const line = Array.from({ length: 9 }, (_, index) => {
      const t = Math.PI * 0.12 + index / 8 * Math.PI * 0.76;
      return [Math.sin(t) * Math.cos(angle) * 0.267, 0.69 + Math.sin(t) * Math.sin(angle) * 0.254,
        0.039 + Math.cos(t) * 0.575];
    });
    p.cable(line, 0.009, seam % 2 ? 'accent' : 'light');
  }
  p.egg(0, 0.413, 0.059, 0.154, 0.098, 0.243, 'accent');
  for (const side of [-1, 1]) {
    p.egg(side * 0.14, 0.434, 0.19, 0.016, 0.036, 0.058, 'glass');
    p.egg(side * 0.135, 0.43, 0.067, 0.021, 0.037, 0.055, 'glass');
    p.rod([side * 0.066, 0.397, -0.094], [side * 0.23, 0.417, -0.098], 0.018, 'dark', false);
    p.egg(side * 0.226, 0.418, -0.102, 0.052, 0.042, 0.099, 'metal');
    p.egg(side * 0.226, 0.418, -0.188, 0.021, 0.132, 0.015, 'gold', side * 0.61);
    p.egg(side * 0.107, 0.699, -0.459, 0.157, 0.035, 0.13, 'accent');
  }
  p.egg(0, 0.795, -0.46, 0.036, 0.18, 0.136, 'accent');
}

function spaceShuttle(p) {
  stand(p, 0.318, 'dark');
  p.rod([0, 0.121, -0.004], [0, 0.311, -0.003], 0.052, 'metal', false);
  p.egg(0, 0.409, 0.01, 0.15, 0.134, 0.622, 'light');
  p.egg(0, 0.355, 0.018, 0.137, 0.09, 0.579, 'dark');
  for (const side of [-1, 1]) {
    const wing = p.plate([[0.071, 0.21], [0.499, -0.283], [0.482, -0.462], [0.126, -0.428], [0.045, -0.389]]
      .map(([x, z]) => [side * x, z]), 0.064, 0, 0.385, 0, 'base', 0.024);
    wing.rotation.x = Math.PI / 2;
    p.egg(side * 0.089, 0.485, 0.345, 0.048, 0.03, 0.102, 'dark').rotation.y = -side * 0.13;
    p.rod([side * 0.087, 0.409, -0.414], [side * 0.09, 0.408, -0.604], 0.06, 'metal', false);
    p.egg(side * 0.09, 0.408, -0.607, 0.043, 0.044, 0.012, 'dark');
  }
  const rudder = p.plate([[0.026, 0.027], [-0.244, 0.387], [-0.368, 0.38], [-0.381, 0.03]], 0.048,
    0, 0.47, -0.218, 'base', 0.016);
  rudder.rotation.y = -Math.PI / 2;
  p.rod([0, 0.423, -0.452], [0, 0.43, -0.614], 0.062, 'metal', false);
}

function solarPanel(p, x, y, z, width, depth, tilt = 0) {
  p.block(x, y, z, width, 0.03, depth, 'metal').rotation.z = tilt;
  for (let ix = 0; ix < 5; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      p.block(x + (ix - 2) * width * 0.181, y + 0.018 + (ix - 2) * width * 0.18 * Math.sin(tilt),
        z + (iz - 1) * depth * 0.302, width * 0.158, 0.012, depth * 0.265,
        (ix + iz) % 3 ? 'glass' : 'dark').rotation.z = tilt;
    }
  }
}

function orbitalHabitat(p) {
  stand(p, 0.294, 'dark');
  p.rod([0, 0.138, 0], [0, 0.525, 0], 0.051, 'metal', false);
  p.rod([0, 0.511, -0.422], [0, 0.511, 0.407], 0.099, 'light', false);
  p.ring(0, 0.607, 0, 0.304, 0.06, 'base', Math.PI * 0.36, 0, -0.13);
  for (const side of [-1, 1]) {
    p.rod([0, 0.515, 0], [side * 0.57, 0.455, 0], 0.036, 'metal', false);
    solarPanel(p, side * 0.49, 0.452, -0.206, 0.48, 0.255);
    solarPanel(p, side * 0.49, 0.452, 0.206, 0.48, 0.255);
    p.rod([side * 0.501, 0.453, -0.3], [side * 0.501, 0.453, 0.3], 0.024, 'gold', false);
    p.egg(side * 0.11, 0.548, 0.2, 0.036, 0.026, 0.08, 'glass');
  }
  p.egg(0, 0.51, 0.433, 0.121, 0.111, 0.082, 'metal');
  p.egg(0, 0.523, 0.499, 0.07, 0.063, 0.015, 'glass');
  p.egg(0, 0.589, -0.295, 0.111, 0.047, 0.105, 'light').rotation.x = 0.49;
}

function peakedRoof(p, width, depth, base, height, x = 0, z = 0, role = 'accent') {
  p.plate([[-width / 2, 0], [0, height], [width / 2, 0]], depth, x, base, z, role, 0.009);
}

function lancet(p, x, y, z, width, height, role = 'glass') {
  p.plate([[-width * 0.5, -height / 2], [-width * 0.5, height * 0.22], [0, height / 2],
    [width * 0.5, height * 0.22], [width * 0.5, -height / 2]], 0.014, x, y, z, role, 0.005);
}

function cathedral(p) {
  p.block(0, 0.038, 0.003, 0.875, 0.074, 0.921, 'dark');
  p.block(0, 0.296, -0.074, 0.422, 0.461, 0.692, 'light');
  peakedRoof(p, 0.477, 0.71, 0.525, 0.19, 0, -0.073);
  p.block(0, 0.338, 0.337, 0.567, 0.5, 0.171, 'light');
  peakedRoof(p, 0.44, 0.08, 0.579, 0.207, 0, 0.402);
  lancet(p, 0, 0.203, 0.427, 0.143, 0.248, 'dark');
  p.ring(0, 0.472, 0.431, 0.075, 0.012, 'accent');
  p.egg(0, 0.473, 0.433, 0.061, 0.061, 0.012, 'glass');
  for (const side of [-1, 1]) {
    const x = side * 0.282;
    p.block(x, 0.448, 0.327, 0.192, 0.755, 0.211, 'base');
    const spire = p.tube(x, 0.978, 0.327, 0.011, 0.133, 0.315, 'accent', 4);
    spire.rotation.y = Math.PI / 4;
    p.rod([x, 1.088, 0.327], [x, 1.181, 0.327], 0.011, 'gold', false);
    lancet(p, x, 0.655, 0.438, 0.075, 0.224, 'dark');
    lancet(p, x, 0.351, 0.438, 0.052, 0.142, 'glass');
    for (let index = 0; index < 4; index++) {
      const z = 0.242 - index * 0.184;
      p.block(side * 0.245, 0.242, z, 0.081, 0.361, 0.069, 'base');
      p.rod([side * 0.205, 0.47, z], [side * 0.298, 0.342, z], 0.023, 'light', false);
    }
  }
}

function castle(p) {
  const base = p.profile(0, 0, 0, [[0, 0], [0.487, 0], [0.508, 0.065], [0.447, 0.126], [0.403, 0.168], [0, 0.168]],
    'dark', 9);
  base.scale.z = 0.9;
  p.block(0, 0.32, -0.047, 0.594, 0.332, 0.522, 'light');
  p.block(0, 0.486, -0.115, 0.312, 0.344, 0.321, 'base');
  peakedRoof(p, 0.368, 0.372, 0.642, 0.172, 0, -0.113, 'accent');
  for (const side of [-1, 1]) {
    for (const z of [-0.276, 0.247]) {
      const x = side * (z < 0 ? 0.279 : 0.312);
      const top = z < 0 ? 0.748 : 0.56;
      p.tube(x, (top + 0.122) / 2, z, 0.109, 0.139, top - 0.122, 'base', 12);
      p.tube(x, top, z, 0.132, 0.133, 0.057, 'light', 12);
      for (let index = 0; index < 6; index++) {
        const angle = index * Math.PI / 3;
        p.block(x + 0.116 * Math.sin(angle), top + 0.046, z + 0.116 * Math.cos(angle),
          0.059, 0.067, 0.034, 'light', angle);
      }
      p.block(x, top - 0.12, z + 0.115, 0.03, 0.083, 0.021, 'dark');
    }
    for (let index = 0; index < 3; index++) p.block(side * (0.068 + index * 0.073), 0.52, 0.224, 0.042, 0.062, 0.045, 'light');
  }
  lancet(p, 0, 0.263, 0.228, 0.142, 0.209, 'dark');
  p.rod([0, 0.798, -0.11], [0, 0.978, -0.11], 0.011, 'gold', false);
  p.plate([[0, 0], [0.156, 0.027], [0, 0.082]], 0.019, 0, 0.902, -0.11, 'coral', 0.007);
}

function turbine(p) {
  stand(p, 0.381);
  for (const side of [-1, 1]) p.rod([side * 0.186, 0.135, -0.04], [side * 0.31, 0.424, -0.04], 0.05, 'metal', false);
  p.ring(0, 0.552, -0.137, 0.352, 0.075, 'accent');
  p.ring(0, 0.552, 0.082, 0.39, 0.062, 'base');
  p.ring(0, 0.552, 0.124, 0.394, 0.023, 'light');
  p.rod([0, 0.552, -0.197], [0, 0.552, 0.198], 0.118, 'metal', false);
  p.egg(0, 0.552, 0.183, 0.103, 0.104, 0.076, 'light');
  for (let blade = 0; blade < 12; blade++) {
    const angle = blade * Math.PI / 6;
    const foil = p.plate([[0.086, -0.024], [0.192, 0.07], [0.324, 0.132], [0.355, 0.061],
      [0.224, -0.012], [0.104, -0.066]], 0.077, 0, 0.552, 0.041, blade % 2 ? 'base' : 'metal', 0.007);
    foil.rotation.z = angle;
    p.rod([Math.cos(angle) * 0.408, 0.552 + Math.sin(angle) * 0.408, -0.149],
      [Math.cos(angle) * 0.433, 0.552 + Math.sin(angle) * 0.433, 0.101], 0.016, 'metal', false);
  }
}

function humanoid(p) {
  p.plate([[-0.219, 0.003], [-0.273, 0.21], [-0.16, 0.295], [0.16, 0.295],
    [0.273, 0.21], [0.219, 0.003], [0.116, -0.076], [-0.116, -0.076]], 0.241, 0, 0.643, 0, 'base', 0.037);
  p.egg(0, 0.933, 0.046, 0.151, 0.153, 0.143, 'light');
  p.plate([[-0.101, -0.037], [-0.13, 0.029], [0.13, 0.029], [0.102, -0.037]], 0.053,
    0, 0.94, 0.159, 'dark', 0.015);
  p.block(0, 0.947, 0.195, 0.141, 0.016, 0.02, 'glass');
  p.plate(regularShape(6, 0.084), 0.035, 0, 0.753, 0.142, 'dark');
  p.plate(regularShape(6, 0.052), 0.026, 0, 0.753, 0.177, 'glass');
  p.block(0, 0.533, 0.017, 0.227, 0.11, 0.158, 'dark');
  for (const side of [-1, 1]) {
    const x = side * 0.141;
    p.egg(x, 0.059, 0.093, 0.105, 0.061, 0.157, 'dark');
    p.rod([x, 0.095, 0.027], [x * 1.12, 0.278, 0.067], 0.069, 'metal', false);
    p.rod([x * 1.12, 0.278, 0.067], [x * 0.83, 0.534, -0.014], 0.075, 'base', false);
    pivot(p, x * 1.12, 0.283, 0.075, 0.076, 'light');
    pivot(p, side * 0.278, 0.832, 0.006, 0.101, 'accent');
    p.rod([side * 0.294, 0.809, 0], [side * 0.357, 0.62, 0.066], 0.054, 'base', false);
    pivot(p, side * 0.348, 0.626, 0.072, 0.054, 'metal');
    p.rod([side * 0.349, 0.623, 0.074], [side * 0.325, 0.481, 0.134], 0.054, 'light', false);
    p.egg(side * 0.321, 0.446, 0.152, 0.056, 0.06, 0.047, 'dark');
  }
}

function telescope(p) {
  stand(p, 0.307, 'dark');
  p.rod([0, 0.104, 0], [0, 0.477, 0], 0.052, 'metal', false);
  p.rod([0, 0.398, -0.357], [0, 0.594, 0.39], 0.172, 'base', false);
  p.rod([0, 0.381, -0.43], [0, 0.415, -0.29], 0.131, 'dark', false);
  p.rod([0, 0.569, 0.301], [0, 0.606, 0.443], 0.198, 'gold', false);
  p.egg(0, 0.61, 0.445, 0.163, 0.162, 0.049, 'dark').rotation.x = -0.242;
  p.egg(0, 0.613, 0.476, 0.122, 0.12, 0.026, 'glass').rotation.x = -0.24;
  for (const side of [-1, 1]) {
    p.rod([side * 0.159, 0.478, 0], [side * 0.464, 0.476, 0], 0.028, 'metal', false);
    solarPanel(p, side * 0.465, 0.468, 0.022, 0.339, 0.653, side * 0.18);
    p.rod([side * 0.131, 0.482, -0.266], [side * 0.177, 0.663, -0.323], 0.019, 'dark', false);
    p.egg(side * 0.177, 0.663, -0.323, 0.066, 0.029, 0.068, 'gold');
  }
  p.block(0, 0.651, -0.106, 0.157, 0.106, 0.236, 'metal').rotation.x = -0.24;
}

Object.assign(builders, {
  dragon, pegasus, elephant, trex, mech, crawler, crab, ship, lighthouse, archedBridge, roseVase, orrery,
  phoenix, griffin, mammoth, sauropod, airship, spaceShuttle, orbitalHabitat, cathedral, castle, turbine, humanoid, telescope,
});
