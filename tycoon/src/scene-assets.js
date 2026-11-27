import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const geometries = new Map();
const materials = new Map();
const textures = new Map();

function cached(cache, key, build) {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
}

export function pigment(color, roughness = .62, metalness = 0) {
  return cached(materials, `${color}/${roughness}/${metalness}`, () => new T.MeshStandardMaterial({ color, roughness, metalness }));
}

export function lumens(color, intensity = .8) {
  return cached(materials, `light/${color}/${intensity}`, () => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity }));
}

export function add(parent, geometry, material, x, y, z, shadow = true) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const result = new T.Group();
  result.position.set(x, y, z);
  parent?.add(result);
  return result;
}

export function box(parent, width, height, depth, x, y, z, material, radius = .035, shadow = true) {
  const safeRadius = Math.min(radius, width * .45, height * .45, depth * .45);
  const geometry = cached(geometries, `box:${width},${height},${depth},${safeRadius}`, () => safeRadius > 0
    ? new RoundedBoxGeometry(width, height, depth, 2, safeRadius)
    : new T.BoxGeometry(width, height, depth));
  return add(parent, geometry, material, x, y, z, shadow);
}

export function tube(parent, top, bottom, height, x, y, z, material, axis = 'y', sides = 24) {
  const geometry = cached(geometries, `cyl:${top},${bottom},${height},${sides}`, () => new T.CylinderGeometry(top, bottom, height, sides));
  const result = add(parent, geometry, material, x, y, z);
  if (axis === 'x') result.rotation.z = Math.PI / 2;
  if (axis === 'z') result.rotation.x = Math.PI / 2;
  return result;
}

export function ball(parent, x, y, z, sx, sy, sz, material, detail = 16) {
  const geometry = cached(geometries, `sphere:${detail}`, () => new T.SphereGeometry(1, detail, 10));
  const result = add(parent, geometry, material, x, y, z);
  result.scale.set(sx, sy, sz);
  return result;
}

export function ring(parent, x, y, z, radius, thickness, material, flat = false, sides = 36) {
  const geometry = cached(geometries, `ring:${radius},${thickness},${sides}`, () => new T.TorusGeometry(radius, thickness, 8, sides));
  const result = add(parent, geometry, material, x, y, z);
  if (flat) result.rotation.x = Math.PI / 2;
  return result;
}

export function wire(parent, path, radius, material) {
  const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const geometry = new T.TubeGeometry(curve, 26, radius, 7, false);
  const mesh = add(parent, geometry, material, 0, 0, 0, false);
  mesh.userData.privateGeometry = true;
  return mesh;
}

function proceduralTexture(key, width, height, paint) {
  return cached(textures, key, () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d'), width, height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  });
}

export function sign(parent, x, y, z, width, height, content, style = {}) {
  const { background = '#112833', color = '#bdffe5', font = 'bold 33px monospace', sub = '', glow = false } = style;
  const map = proceduralTexture(JSON.stringify({ content, background, color, font, sub, glow }), 320, 96, (ctx, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    ctx.fillText(content, w / 2, sub ? 39 : h / 2 + 2, w - 20);
    if (sub) {
      ctx.globalAlpha = .75;
      ctx.font = 'bold 16px monospace';
      ctx.fillText(sub, w / 2, 72, w - 20);
    }
  });
  const material = cached(materials, `sign:${map.id}`, () => new T.MeshBasicMaterial({ map, toneMapped: !glow }));
  const mesh = add(parent, new T.PlaneGeometry(width, height), material, x, y, z, false);
  mesh.userData.privateGeometry = true;
  return mesh;
}

export function contact(parent, x, y, z, width, depth, opacity = .72) {
  const map = proceduralTexture('contact', 128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(20,10,36,.96)');
    gradient.addColorStop(.49, 'rgba(27,14,41,.70)');
    gradient.addColorStop(1, 'rgba(27,14,41,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  const material = cached(materials, `contact:${opacity}`, () => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -1 }));
  const shadow = add(parent, new T.PlaneGeometry(width, depth), material, x, y, z, false);
  shadow.userData.privateGeometry = true;
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

export function grain(top = '#a07264', bottom = '#8e5e55') {
  const map = proceduralTexture(`wood/${top}/${bottom}`, 512, 256, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 145; i++) {
      const y = (i * 73.17) % h;
      const start = (i * 41.37) % w - 100;
      const end = Math.min(w + 10, start + 125 + i % 7 * 48);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,215,180,.14)' : 'rgba(57,28,39,.135)';
      ctx.lineWidth = i % 5 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(start, y);
      ctx.bezierCurveTo(start + 120, y + Math.sin(i * 3) * 12, end - 90, y + Math.cos(i * 7) * 8, end, y + Math.sin(i) * 2);
      ctx.stroke();
    }
  });
  return cached(materials, `wood:${map.id}`, () => new T.MeshStandardMaterial({ map, roughness: .79, color: 0xcbb5cc }));
}

export const metal = pigment(0x30354b, .42, .47);
export const graphite = pigment(0x202538, .6, .22);
export const dark = pigment(0x171725, .65, .15);
export const teal = pigment(0x268b90, .38, .37);
export const jade = pigment(0x45bcc0, .38, .24);
export const aluminum = pigment(0x8caec6, .3, .64);
export const brass = pigment(0xf0ad58, .34, .54);
export const ivory = pigment(0xf2d8ba, .51, .11);
export const orange = pigment(0xe88350, .55, .11);
export const pink = pigment(0xd765ab, .43, .12);
export const cyanLED = lumens(0x66efc7, 1.55);
export const warmLED = lumens(0xffbd63, 1.1);
export const violetLED = lumens(0xba90ff, 1.15);


export function batchStatic(root, movable = []) {
  root.updateWorldMatrix(true, true);
  const inverse = new T.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  const dynamic = new Set(movable);
  function collect(object) {
    if (dynamic.has(object)) return;
    if (object.isMesh && !object.isInstancedMesh && !Array.isArray(object.material) && !object.material.transparent && !object.geometry.morphAttributes.position) {
      const group = groups.get(object.material) ?? [];
      group.push(object);
      groups.set(object.material, group);
    }
    for (const child of object.children) collect(child);
  }
  collect(root);
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map(mesh => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      if (!geometry.getAttribute('uv')) geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 2), 2));
      if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
      return geometry;
    });
    const joined = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    if (!joined) continue;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      if (mesh.userData.privateGeometry) mesh.geometry.dispose();
    }
    const merged = new T.Mesh(joined, material);
    merged.userData.privateGeometry = true;
    root.add(merged);
  }
}

export function releaseBatch(root) {
  root.traverse(object => {
    if (object.geometry && object.userData.privateGeometry) object.geometry.dispose();
    if (object.material && object.userData.privateMaterial) object.material.dispose();
  });
}
