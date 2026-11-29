import * as T from 'three';
import { createProduct } from './products.js';
import { ball, batchStatic, box, brass, contact, cyanLED, graphite, grain, group, lumens, metal, pigment, releaseBatch, sign, teal, tube, violetLED, warmLED } from './scene-assets.js';
import { createRoom, parcel } from './scene-room.js';
import { createPrinter, moveNozzle, setupFilament } from './scene-printer.js';
import { createFactory, readFactoryFrame } from './scene-factory.js';

const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;
const TOP_LAYERS = 48;
const CUT_OFFSET = .003;
const background = { printer: 0x3b324b, collection: 0x373045, inspect: 0x272138, factory: 0x202e43 };
const allowedModes = Object.keys(background);
const shelfWood = grain('#835662', '#634557');
const shelfEdge = grain('#9d6a6b', '#724857');
const showStage = pigment(0x423b5a, .68, .21);
const particleColor = new T.Color(0xffd694);

function matsOf(mesh) { return Array.isArray(mesh.material) ? mesh.material : [mesh.material]; }

function tuneMaterials(product, plane, materialId, finish = 'standard') {
  const tuned = new Map();
  product.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = false;
    const materials = matsOf(object).map(source => {
      if (tuned.has(source)) return tuned.get(source);
      const material = source;
      if (plane) material.clippingPlanes = [plane];
      if (materialId === 'metal') {
        material.metalness = .56;
        material.roughness = .29;
      } else if (materialId === 'wood') {
        material.roughness = .90;
        material.color.lerp(new T.Color(0xb28b5f), .44);
      } else if (materialId === 'clear') {
        material.color.lerp(new T.Color(0xd2f6ff), .33);
        material.roughness = .21;
        material.transparent = true;
        material.opacity = .69;
      } else if (materialId === 'glow') {
        material.emissive.copy(material.color);
        material.emissiveIntensity = .36;
      }
      if (finish === 'pearl') {
        material.color.lerp(new T.Color(0xf5e4ff), .24);
        material.roughness = .31;
        material.metalness = .12;
      } else if (finish === 'crystal') {
        material.color.lerp(new T.Color(0x7efbff), .36);
        material.roughness = .23;
        material.metalness = .19;
      } else if (finish === 'chameleon') {
        material.roughness = .27;
        material.metalness = .26;
      } else if (finish === 'gilded') {
        material.color.lerp(new T.Color(0xf6b84a), .76);
        material.roughness = .28;
        material.metalness = .55;
        material.emissive.setHex(0x704618);
        material.emissiveIntensity = .23;
      }
      const theme = materialId === 'rainbow'
        ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.49)+vec3(0.34)*sin(printWorldY*8.4+vec3(0.0,2.1,4.2)),0.54);'
        : materialId === 'wood'
          ? 'diffuseColor.rgb*=0.91+sin(printWorldY*199.0+sin(printWorldY*81.0)*0.43)*0.061;'
          : '';
      const coating = finish === 'crystal'
        ? 'diffuseColor.rgb *= 0.78 + 0.3*smoothstep(0.2,0.65,cos(printWorldY*39.0+normalize(vViewPosition).x*9.0));'
        : finish === 'chameleon'
          ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.6,0.4,0.58)+0.35*sin(normalize(vViewPosition).x*6.0+printWorldY*9.0+vec3(0.0,1.5,4.4)),0.67);'
          : '';
      material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying float printWorldY;\n' + shader.vertexShader.replace('#include <project_vertex>', 'printWorldY=(modelMatrix*vec4(transformed,1.0)).y;\n#include <project_vertex>');
        shader.fragmentShader = 'varying float printWorldY;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${theme}\n${coating}\nfloat printRidges=0.895+0.105*smoothstep(-0.74,0.45,sin(printWorldY*261.0));\ndiffuseColor.rgb*=printRidges;`);
      };
      material.customProgramCacheKey = () => `tycoon-print-layers/${materialId ?? 'pla'}/${finish}`;
      tuned.set(source, material);
      return material;
    });
    object.material = Array.isArray(object.material) ? materials : materials[0];
  });
  return () => {
    for (const material of tuned.values()) material.dispose();
  };
}

function sectionContours(product, maxY) {
  const sections = Array.from({ length: TOP_LAYERS + 1 }, () => []);
  product.updateMatrixWorld(true);
  const vertices = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const step = Math.max(.002, maxY / TOP_LAYERS);
  product.traverse(object => {
    if (!object.isMesh || !object.geometry.attributes.position) return;
    const { index, attributes } = object.geometry;
    const position = attributes.position;
    const triangleCount = Math.floor((index?.count ?? position.count) / 3);
    for (let tri = 0; tri < triangleCount; tri++) {
      for (let i = 0; i < 3; i++) {
        const ptr = index ? index.getX(tri * 3 + i) : tri * 3 + i;
        vertices[i].fromBufferAttribute(position, ptr).applyMatrix4(object.matrixWorld);
      }
      const low = Math.min(vertices[0].y, vertices[1].y, vertices[2].y);
      const high = Math.max(vertices[0].y, vertices[1].y, vertices[2].y);
      for (let layer = Math.max(0, Math.ceil(low / step - .16)); layer <= Math.min(TOP_LAYERS - 1, Math.floor(high / step - .16)); layer++) {
        const y = (layer + .16) * step;
        const hits = [];
        for (let edge = 0; edge < 3; edge++) {
          const a = vertices[edge];
          const b = vertices[(edge + 1) % 3];
          if ((a.y < y) === (b.y < y)) continue;
          const t = (y - a.y) / (b.y - a.y);
          hits.push([lerp(a.x, b.x, t), lerp(a.z, b.z, t)]);
        }
        if (hits.length === 2) sections[layer].push(hits);
      }
    }
  });
  return sections.map(segments => ({ segments, tracks: makeTracks(segments) }));
}

function makeTracks(segments) {
  const tolerance = 720;
  const key = ([x, z]) => `${Math.round(x * tolerance)}:${Math.round(z * tolerance)}`;
  const connected = new Map();
  segments.forEach((seg, i) => {
    for (const pt of seg) {
      const id = key(pt);
      if (!connected.has(id)) connected.set(id, []);
      connected.get(id).push(i);
    }
  });
  const visited = new Set();
  const tracks = [];
  for (const [start, first] of segments.entries()) {
    if (visited.has(start)) continue;
    visited.add(start);
    const points = [...first];
    for (let i = 0; i < segments.length; i++) {
      const tip = key(points[points.length - 1]);
      const next = connected.get(tip)?.find(index => !visited.has(index));
      if (next === undefined) break;
      visited.add(next);
      const segment = segments[next];
      points.push(key(segment[0]) === tip ? segment[1] : segment[0]);
    }
    const bearings = [0];
    for (let i = 1; i < points.length; i++) bearings[i] = bearings[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    const length = bearings[bearings.length - 1];
    if (length > .025) tracks.push({ points, bearings, length });
  }
  return tracks.sort((a, b) => b.length - a.length).slice(0, 6);
}

function contourPosition(tracks, phase) {
  const total = tracks.reduce((sum, track) => sum + track.length + .035, 0);
  if (total <= .03) return [0, 0];
  let distance = phase * total;
  for (const [index, track] of tracks.entries()) {
    if (distance > track.length + .035) {
      distance -= track.length + .035;
      continue;
    }
    if (distance > track.length) {
      const previous = track.points[track.points.length - 1];
      const next = tracks[(index + 1) % tracks.length].points[0];
      const position = (distance - track.length) / .035;
      return [lerp(previous[0], next[0], position), lerp(previous[1], next[1], position)];
    }
    const edge = Math.max(1, track.bearings.findIndex(distanceAtPoint => distanceAtPoint >= distance));
    const length = track.bearings[edge] - track.bearings[edge - 1];
    const t = length > 0 ? clamp((distance - track.bearings[edge - 1]) / length, 0, 1) : 0;
    return [lerp(track.points[edge - 1][0], track.points[edge][0], t), lerp(track.points[edge - 1][1], track.points[edge][1], t)];
  }
  return [0, 0];
}

function createLayer(parent) {
  const mesh = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xf9c2e4, transparent: true, opacity: .77, depthWrite: false }));
  mesh.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(4096 * 6), 3).setUsage(T.DynamicDrawUsage));
  mesh.geometry.setDrawRange(0, 0);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.privateGeometry = true;
  mesh.userData.privateMaterial = true;
  parent.add(mesh);
  return mesh;
}

function updateLayer(mesh, section, height, scale) {
  if (!section) return;
  const position = mesh.geometry.getAttribute('position');
  const count = Math.min(position.count / 2, section.length);
  for (let i = 0; i < count; i++) {
    const [a, b] = section[i];
    position.setXYZ(i * 2, a[0] * scale, height, a[1] * scale);
    position.setXYZ(i * 2 + 1, b[0] * scale, height, b[1] * scale);
  }
  position.needsUpdate = true;
  mesh.geometry.setDrawRange(0, count * 2);
}

function createReveal(parent) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(21 * 3), 3));
  const material = new T.PointsMaterial({ color: particleColor, size: .032, transparent: true, opacity: .77, depthWrite: false });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.visible = false;
  points.userData.privateGeometry = true;
  points.userData.privateMaterial = true;
  parent.add(points);
  return points;
}

function updateReveal(points, duration, rarity) {
  const fade = clamp(1 - duration / 1.2, 0, 1);
  points.visible = ['rare', 'epic', 'legendary', 'mythic'].includes(rarity) && fade > 0;
  if (!points.visible) return;
  const position = points.geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const angle = i * 2.39996 + duration * .73;
    const radius = .48 + (i % 5) * .057 + duration * .34;
    position.setXYZ(i, Math.cos(angle) * radius, .18 + (i * .143) % .83 + duration * .49, Math.sin(angle) * radius);
  }
  position.needsUpdate = true;
  points.material.opacity = .75 * fade;
}

function createCollection(parent) {
  const root = group(parent);
  const cabinets = group(root);
  const pieces = group(root);
  const furnitureSizes = [[3, 2], [4, 3], [6, 4], [7, 6], [9, 8]];
  let dimensions = { width: 3, height: 2 };
  let furnitureStage = -1;
  let current = '';
  let active = null;
  let cleanups = [];

  function build(stage) {
    furnitureStage = stage;
    releaseBatch(cabinets);
    cabinets.clear();
    const [cols, rows] = furnitureSizes[stage];
    const width = cols * 1.07 + .20;
    const height = rows * 1.09 + .42;
    dimensions = { width, height };
    box(cabinets, width + 9, .16, 14, 0, -.152, -.5, pigment(0x4d3f5d), .038, false);
    box(cabinets, width + 9, height + 11, .14, 0, 3, -1.72, pigment(0x4f435f), .02, false);
    box(cabinets, width - .15, height - .07, .155, 0, height / 2, -.61, shelfWood, .049);
    for (const x of [-width * .5, width * .5]) box(cabinets, .14, height, 1.23, x, height / 2, -.04, shelfEdge, .027);
    for (let row = 0; row < rows; row++) {
      const y = row * 1.09 + .29;
      box(cabinets, width + .11, .106, 1.24, 0, y, -.04, shelfEdge, .025);
      box(cabinets, width - .19, .015, .033, 0, y + .98, -.491, warmLED, .006, false);
    }
    box(cabinets, width + .16, .139, 1.29, 0, height, -.055, shelfEdge, .033);
    box(cabinets, width + .22, .15, 1.24, 0, .06, -.045, shelfWood, .034);
    for (let i = 0; i < cols * rows; i++) {
      const { x, y } = placement(i, cols);
      tube(cabinets, .374, .37, .087, x, y - .044, .033, showStage, 'y', 26);
      box(cabinets, .24, .027, .012, x, y - .11, .587, brass, .004, false);
    }
    batchStatic(cabinets);
  }

  function placement(slot, cols) {
    return { x: (slot % cols - (cols - 1) / 2) * 1.07, y: Math.floor(slot / cols) * 1.09 + .431 };
  }

  function update(collection, selection, stage) {
    if (stage !== furnitureStage) build(stage);
    const raw = Array.isArray(collection) ? collection : Object.values(collection ?? {});
    const key = JSON.stringify(raw) + `:${selection ?? ''}/${stage}`;
    if (key === current) return;
    current = key;
    releaseBatch(pieces);
    pieces.clear();
    for (const cleanup of cleanups) cleanup();
    cleanups = [];
    active = null;
    const [cols, rows] = furnitureSizes[stage];
    for (let i = 0; i < raw.length; i++) {
      const entry = raw[i];
      const slot = entry.slot ?? i;
      if (slot < 0 || slot >= cols * rows) continue;
      const model = typeof entry === 'string' ? entry : entry.model ?? entry.id;
      const { x, y } = placement(slot, cols);
      const holder = group(pieces, x, y, .033);
      contact(holder, 0, .002, 0, .71, .69, .63);
      const selected = model === selection;
      if (selected) {
        tube(holder, .376, .373, .018, 0, -.085, 0, cyanLED, 'y', 26);
        active = holder;
      }
      const figure = createProduct(model, entry.color ?? 0xe98cb4);
      cleanups.push(tuneMaterials(figure, null, entry.material, entry.finish));
      figure.scale.setScalar(.695);
      holder.add(figure);
    }
  }
  return {
    root, update, dimensions: () => dimensions,
    spin(elapsed) { if (active) active.rotation.y = Math.sin(elapsed * .87) * .42; },
    dispose() { for (const cleanup of cleanups) cleanup(); },
  };
}

function buildInspection(parent) {
  const pedestal = group(parent);
  box(pedestal, 14, .14, 14, 0, -.11, 0, pigment(0x4a3b59), .022, false);
  const rose = new T.PointLight(0xf1a2cf, 5.3, 5.1, 2);
  rose.position.set(-2, 2.34, 1.22);
  pedestal.add(rose);
  const fill = new T.PointLight(0x81bef0, 8, 4.2, 2);
  fill.position.set(1.22, 2.3, -1.2);
  pedestal.add(fill);
  contact(pedestal, 0, -.034, .19, 4.4, 4, .73);
  const base = pigment(0x33374f, .38, .34);
  const trim = pigment(0x645372, .36, .29);
  tube(pedestal, 1.33, 1.40, .192, 0, .069, 0, base, 'y', 48);
  tube(pedestal, 1.24, 1.29, .109, 0, .196, 0, trim, 'y', 48);
  tube(pedestal, 1.22, 1.23, .037, 0, .263, 0, showStage, 'y', 48);
  tube(pedestal, 1.299, 1.305, .017, 0, .148, 0, violetLED, 'y', 48);
  contact(pedestal, 0, .285, 0, 1.90, 1.68, .78);
  const object = group(pedestal, 0, .285, 0);
  let current = '';
  let cleanup = null;
  return {
    pedestal,
    update(view, elapsed, dragging) {
      const signature = `${view.model}/${view.color}/${view.material}/${view.finish}`;
      if (signature !== current) {
        current = signature;
        object.clear();
        cleanup?.();
        const figure = createProduct(view.model, view.color);
        cleanup = tuneMaterials(figure, null, view.material, view.finish);
        figure.scale.setScalar(1.85);
        object.add(figure);
      }
      if (!dragging) object.rotation.y = elapsed * .28;
    },
    dispose() { cleanup?.(); },
  };
}

export function createScene(canvas, options = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const context = renderer.getContext();
  const rendererDetails = context.getExtension('WEBGL_debug_renderer_info');
  const rendererName = rendererDetails ? context.getParameter(rendererDetails.UNMASKED_RENDERER_WEBGL) : '';
  const software = /swiftshader|llvmpipe|software/i.test(rendererName);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.pixelRatio ?? (software ? .84 : 1.50)));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.27;
  renderer.localClippingEnabled = true;
  const scene = new T.Scene();
  scene.background = new T.Color(background.printer);
  const camera = new T.PerspectiveCamera(38, 1, .08, 95);
  const hemi = new T.HemisphereLight(0xffeadb, 0x64629c, 2.40);
  const key = new T.DirectionalLight(0xffd5bf, 2.96);
  key.position.set(-3.35, 6.5, 4.5);
  const fill = new T.DirectionalLight(0xa5bfff, 1.42);
  fill.position.set(4.5, 4.0, 1.75);
  const rim = new T.DirectionalLight(0xc5a9ff, 1.36);
  rim.position.set(-1.5, 3.0, -4.5);
  scene.add(hemi, key, fill, rim);
  const environment = group(scene);
  const privateRoom = group(environment);
  const { room, lampLight } = createRoom(privateRoom, 0);
  batchStatic(room);
  const transport = parcel(room, 0, -.028, .35, 2.18, 1.28, .88);
  transport.rotation.y = -.14;
  transport.visible = false;
  const space = group(privateRoom);
  const bookcase = createCollection(environment);
  bookcase.root.visible = false;
  const inspection = buildInspection(environment);
  inspection.pedestal.visible = false;
  const factoryStages = new Map();
  let activeFactory = null;
  let factoryFrame = null;
  const cameraPosition = new T.Vector3();
  const cameraTarget = new T.Vector3();
  const expectedTarget = new T.Vector3();
  const currentAngles = new T.Vector3(0, 0, 0);
  const orbit = { theta: 0, phi: 0, zoom: 1, x: 0, z: 0 };
  const pointers = new Map();
  let initialPointer = null;
  let pinch = null;
  let frameHandle = 0;
  let mode = 'printer';
  let printer = null;
  let designer = null;
  let designLift = null;
  let particles = null;
  let activeLayer = null;
  let definition = null;
  let tier = -1;
  let lastStage = 0;
  let lastColor = null;
  let lastPart = '';
  let lastLayer = -1;
  let nozzleInitialized = false;
  let readyTime = -10;
  let unpackedTime = -5;
  let awaitingFirstPrinter = false;
  let previousReady = false;
  let previousPrinting = false;
  let view = {};
  let shownProgress = 0;
  let dirtyUntil = 0;
  let invalidated = true;
  let finishMark = '';
  let lastQuality = '';
  let lastRenderedAt = 0;
  let quality = 'auto';
  let reportedAt = 0;
  let aspect = 1.78;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let initializedCamera = false;
  let visible = true;
  let disposed = false;
  const fallbackColor = 0xf193bd;
  const cut = new T.Plane(new T.Vector3(0, -1, 0), 7);
  const colorTarget = new T.Color(background.printer);
  const raycaster = new T.Raycaster();
  const positionForPick = new T.Vector2();
  const localPosition = new T.Vector3();
  const outputXY = new T.Vector2();
  const smoothedXY = new T.Vector2();
  const timestamp = () => performance.now() / 1000;
  const started = timestamp();
  let last = started;

  function requestFrame() {
    if (!frameHandle && visible && !document.hidden && !disposed) frameHandle = requestAnimationFrame(draw);
  }

  function invalidate(seconds = 0) {
    invalidated = true;
    dirtyUntil = Math.max(dirtyUntil, timestamp() + seconds);
    requestFrame();
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    if (width === canvasWidth && height === canvasHeight) return;
    canvasWidth = width;
    canvasHeight = height;
    aspect = width / height;
    camera.aspect = aspect;
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
    invalidate(.19);
  }

  function resetCamera() { Object.assign(orbit, { theta: 0, phi: 0, zoom: 1, x: 0, z: 0 }); invalidate(.8); }
  function setZoom(delta) { orbit.zoom = clamp(orbit.zoom * Math.exp(-Number(delta) * .16), .55, 2.15); invalidate(.64); }
  function wheel(event) {
    event.preventDefault();
    setZoom(-event.deltaY / 120);
  }
  function pointerDown(event) {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 1) initialPointer = [event.clientX, event.clientY, started];
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a[0] - b[0], a[1] - b[1]), center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
      initialPointer = null;
    }
  }
  function pointerMove(event) {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    invalidate(.8);
    const dx = event.clientX - previous[0];
    const dy = event.clientY - previous[1];
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (pinch) {
        orbit.zoom = clamp(orbit.zoom * (pinch.distance / Math.max(1, distance)) ** .80, .55, 2.15);
        if (mode === 'factory') pan(center[0] - pinch.center[0], center[1] - pinch.center[1]);
      }
      pinch = { distance, center };
      return;
    }
    if (mode === 'factory' && (event.shiftKey || event.buttons === 2)) {
      pan(dx, dy);
    } else {
      const yaw = mode === 'inspect' ? Math.PI * 2 : mode === 'factory' ? 1.40 : mode === 'collection' ? .64 : 1.05;
      orbit.theta = clamp(orbit.theta - dx * .006, -yaw, yaw);
      orbit.phi = clamp(orbit.phi + dy * .005, -.29, .43);
    }
  }
  function pan(dx, dy) {
    const theta = currentAngles.x;
    const scale = .016 * orbit.zoom;
    const limit = Math.max(4, activeFactory?.width / 2 ?? 4);
    orbit.x = clamp(orbit.x + (-Math.cos(theta) * dx + Math.sin(theta) * dy) * scale, -limit, limit);
    orbit.z = clamp(orbit.z + (Math.sin(theta) * dx + Math.cos(theta) * dy) * scale, -limit, limit);
  }
  function pointerEnd(event) {
    if (initialPointer && mode === 'factory' && activeFactory && pointers.size === 1 && Math.hypot(event.clientX - initialPointer[0], event.clientY - initialPointer[1]) < 7) {
      const rect = canvas.getBoundingClientRect();
      positionForPick.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(positionForPick, camera);
      const hit = raycaster.intersectObjects(activeFactory.getSelectables(), false)[0];
      if (hit) options.onSelectEquipment?.(hit.object.userData.equipmentId);
    }
    pointers.delete(event.pointerId);
    pinch = null;
    initialPointer = null;
  }
  function keydown(event) {
    if (event.key === '+' || event.key === '=') setZoom(1);
    else if (event.key === '-') setZoom(-1);
    else if (event.key === '0') resetCamera();
    else if (event.key === 'ArrowLeft') orbit.theta = clamp(orbit.theta + .13, -1.05, 1.05);
    else if (event.key === 'ArrowRight') orbit.theta = clamp(orbit.theta - .13, -1.05, 1.05);
    else if (event.key === 'ArrowUp') orbit.phi = clamp(orbit.phi - .09, -.29, .43);
    else if (event.key === 'ArrowDown') orbit.phi = clamp(orbit.phi + .09, -.29, .43);
    else return;
    event.preventDefault();
    invalidate(.64);
  }
  const noContextMenu = event => event.preventDefault();
  const events = { wheel, pointerdown: pointerDown, pointermove: pointerMove, pointerup: pointerEnd, pointercancel: pointerEnd, lostpointercapture: pointerEnd, keydown, contextmenu: noContextMenu };
  for (const [name, callback] of Object.entries(events)) canvas.addEventListener(name, callback, { passive: false });
  canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibilityObserver = new IntersectionObserver(([observer]) => {
    visible = observer.isIntersecting;
    if (visible) invalidate();
  });
  visibilityObserver.observe(canvas);
  const resumeScene = () => { if (!document.hidden) invalidate(); };
  document.addEventListener('visibilitychange', resumeScene);
  resize();

  function homeEquipment(nextTier, elapsed) {
    if (nextTier === tier) return;
    unpackedTime = awaitingFirstPrinter && nextTier === 1 ? elapsed : -5;
    if (unpackedTime === elapsed) invalidate(.74);
    if (nextTier) awaitingFirstPrinter = false;
    tier = nextTier;
    if (designer) designer.cleanup();
    releaseBatch(space);
    space.clear();
    designer = null;
    lastColor = null;
    lastPart = '';
    lastLayer = -1;
    nozzleInitialized = false;
    printer = tier ? createPrinter(space, tier) : null;
    if (!printer) return;
    contact(printer.machine, 0, .001, .02, 5.2, 3.42, .77);
    designLift = group(printer.printStage);
    particles = createReveal(printer.printStage);
    activeLayer = createLayer(printer.printStage);
  }

  function changePart(model, color, materialId, finish) {
    const partKey = `${model}/${color}/${materialId}/${finish}`;
    if (partKey === lastPart) return;
    lastPart = partKey;
    if (designer) {
      designLift.remove(designer.product);
      designer.cleanup();
    }
    const product = createProduct(model, color);
    const bounds = new T.Box3().setFromObject(product);
    const maxY = Math.max(.05, bounds.max.y);
    const scale = clamp(1.30 + .022 * printer.tier, .84, 1.40);
    const cleanup = tuneMaterials(product, cut, materialId, finish);
    const sections = sectionContours(product, maxY);
    const offset = group(designLift);
    offset.add(product);
    designer = { product: offset, maxY, scale, cleanup, sections };
    offset.scale.setScalar(scale);
    lastLayer = -1;
  }

  function renderPrinter(now, elapsed, delta) {
    const nextTier = clamp(Number(view.tier ?? 0), 0, 5);
    homeEquipment(nextTier, elapsed);
    lampLight.intensity = view.glow === false ? 2.6 : 7.2;
    const unpackTime = elapsed - unpackedTime;
    const installing = nextTier === 1 && unpackTime < .72 && !view.printing && !view.ready;
    transport.visible = installing && unpackTime < .46;
    if (transport.visible) {
      transport.position.x = -2.65 * clamp((unpackTime - .23) / .23, 0, 1);
      transport.position.y = -.028 + .48 * (1 - clamp(unpackTime / .19, 0, 1));
    }
    if (!printer) return;
    const installedScale = tier > 2 ? (tier === 4 ? .866 : .89) : 1;
    const assembly = installing ? clamp((unpackTime - .28) / .44, 0, 1) : 1;
    printer.machine.visible = assembly > 0;
    printer.machine.scale.setScalar(installedScale * (.62 + .38 * assembly));
    printer.machine.position.y = -.023;
    const color = view.color ?? fallbackColor;
    const model = view.model ?? 'cat';
    if (lastColor !== color) {
      lastColor = color;
      setupFilament(printer, color);
      activeLayer.material.color.set(color).lerp(new T.Color(0xffe8f8), .58);
    }
    changePart(model, color, view.material, view.finish);
    if (view.ready && !previousReady) {
      readyTime = elapsed;
      invalidate(1.24);
    }
    previousReady = Boolean(view.ready);
    if (view.printing && !previousPrinting) shownProgress = Math.max(0, view.progress ?? 0);
    previousPrinting = Boolean(view.printing);
    const isPrinting = Boolean(view.printing);
    const targetProgress = isPrinting ? clamp(Number(view.progress ?? 0), 0, 1) : 1;
    const duration = Math.max(1, view.durationSeconds ?? view.duration ?? 18);
    const extrapolated = view.paused ? targetProgress : clamp(targetProgress + (Math.min(now - reportedAt, .21) / duration), targetProgress, Math.min(.998, targetProgress + .04));
    shownProgress = isPrinting ? lerp(shownProgress, extrapolated, Math.min(1, delta * 18)) : 1;
    const revealTime = view.ready ? elapsed - readyTime : -10;
    const lift = revealTime >= 0 ? Math.sin(clamp(revealTime / .56, 0, 1) * Math.PI) * .115 + .024 : 0;
    designLift.position.y = lift;
    designLift.rotation.y = view.ready ? Math.min(revealTime * .82, .68) : 0;
    designer.product.visible = Boolean(view.ready) || isPrinting;
    printer.shadow.visible = designer.product.visible;
    const exactLayer = shownProgress * TOP_LAYERS;
    const layerIndex = clamp(Math.floor(exactLayer), 0, TOP_LAYERS - 1);
    const section = designer.sections[layerIndex];
    const sectionHeight = (layerIndex + .16) / TOP_LAYERS * designer.maxY * designer.scale;
    const effectiveHeight = shownProgress * designer.maxY * designer.scale;
    const partLayer = isPrinting ? Math.max(.002, sectionHeight) : designer.maxY * designer.scale + .09;
    printer.printStage.getWorldPosition(localPosition);
    cut.constant = localPosition.y + partLayer * printer.machine.scale.y + CUT_OFFSET;
    activeLayer.visible = isPrinting && shownProgress > .003 && section?.segments.length > 0;
    if (activeLayer.visible && lastLayer !== layerIndex) {
      lastLayer = layerIndex;
      updateLayer(activeLayer, section.segments, sectionHeight + CUT_OFFSET * .25, designer.scale);
    }
    const toolPhase = (exactLayer % 1 + (layerIndex % 2) * .47) % 1;
    const [rawX, rawZ] = isPrinting ? contourPosition(section?.tracks ?? [], toolPhase) : [.727, -.275];
    const stageDepth = printer.tier < 3 ? .245 - rawZ * designer.scale * .18 : .245;
    printer.bed.position.z = lerp(printer.bed.position.z, stageDepth, Math.min(1, delta * 16));
    outputXY.set(isPrinting ? rawX * designer.scale : rawX, printer.bed.position.z + (isPrinting ? rawZ * designer.scale : rawZ));
    if (!nozzleInitialized) {
      smoothedXY.copy(outputXY);
      nozzleInitialized = true;
    }
    smoothedXY.lerp(outputXY, Math.min(1, delta * (isPrinting ? 31 : 11)));
    const nozzleGoal = isPrinting
      ? printer.bedY + .031 + Math.max(partLayer + .044, effectiveHeight)
      : Math.min(printer.height - .61, printer.bedY + 1.53 + designer.maxY * .27);
    const nozzleY = isPrinting ? nozzleGoal : lerp(printer.nozzle.gantry.position.y - .397, nozzleGoal, Math.min(1, delta * 8));
    moveNozzle(printer, smoothedXY.x, nozzleY, smoothedXY.y, isPrinting, elapsed);
    if (printer.spool && isPrinting && !view.paused) printer.spool.rotation.z += delta * .83;
    for (const [index, spool] of printer.spools.entries()) if (isPrinting && !view.paused && Math.floor(shownProgress * 19) % 4 === index) spool.rotation.z += delta * .72;
    particles.visible = false;
    if (revealTime >= 0) updateReveal(particles, revealTime, view.rarity);
  }

  function modeUpdate() {
    const targetMode = view.inspect ? 'inspect' : allowedModes.includes(view.mode) ? view.mode : 'printer';
    const stage = clamp(Number(view.stage ?? 0), 0, 4);
    const actual = targetMode === 'factory' && stage < 1 ? 'printer' : targetMode;
    if (actual !== mode || stage !== lastStage) {
      mode = actual;
      lastStage = stage;
      resetCamera();
      colorTarget.set(background[mode]);
      privateRoom.visible = mode === 'printer';
      bookcase.root.visible = mode === 'collection';
      inspection.pedestal.visible = mode === 'inspect';
      for (const instance of factoryStages.values()) instance.area.visible = false;
      if (mode === 'factory') {
        if (!factoryStages.has(stage)) factoryStages.set(stage, createFactory(environment, stage));
        activeFactory = factoryStages.get(stage);
        activeFactory.area.visible = true;
      }
    }
  }

  function setCamera(delta) {
    const narrow = Math.max(0, 1.36 - aspect);
    let theta = .245;
    let phi = .195;
    let distance = 6.39;
    if (mode === 'factory' && activeFactory) {
      theta = .64;
      phi = .66;
      const wide = Math.max(activeFactory.width, activeFactory.depth * 1.13);
      distance = wide * (aspect < 1.35 ? 1.17 : .94) + 3.1;
      camera.fov = 40 + narrow * 11;
      expectedTarget.set(orbit.x + (lastStage > 2 ? .36 : 0), .57, orbit.z + (lastStage > 2 ? -.27 : -.18));
    } else if (mode === 'collection') {
      theta = .14;
      phi = .135;
      const { width, height } = bookcase.dimensions();
      distance = Math.max(5.35, height * 1.53 + .78, width * 1.46 / Math.max(.76, aspect) + .93);
      camera.fov = 39 + narrow * 14;
      expectedTarget.set(0, height * .53, 0);
    } else if (mode === 'inspect') {
      theta = .19;
      phi = .17;
      distance = 4.54 + narrow * .98;
      camera.fov = 38 + narrow * 9;
      expectedTarget.set(0, 1.14, .02);
    } else {
      const advanced = Math.max(0, tier - 1);
      phi = .179;
      distance = 6.11 + advanced * .207 + narrow * 1.93;
      camera.fov = 39 + narrow * 8;
      expectedTarget.set(.12, 1.56 + advanced * .046, -.05);
    }
    const strength = initializedCamera ? 1 - Math.exp(-Math.max(delta, .000001) * 7.2) : 1;
    initializedCamera = true;
    cameraTarget.lerp(expectedTarget, strength);
    currentAngles.lerp(localPosition.set(theta + orbit.theta, clamp(phi + orbit.phi, .05, 1.27), distance * orbit.zoom), strength);
    const { x: yaw, y: pitch, z: radius } = currentAngles;
    cameraPosition.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(radius).add(cameraTarget);
    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);
    camera.updateProjectionMatrix();
  }

  function animatedScene() {
    if (mode === 'factory') return factoryFrame?.moving;
    if (mode === 'printer') return view.printing && !view.paused;
    return mode === 'inspect' || (mode === 'collection' && view.collectionModel);
  }

  function draw() {
    frameHandle = 0;
    if (disposed || !visible || document.hidden) return;
    const now = timestamp();
    if (!invalidated && !animatedScene() && lastRenderedAt >= dirtyUntil) return;
    const maxFps = quality === 'high' ? 60 : quality === 'low' || software ? 30 : 48;
    if (now - lastRenderedAt < 1 / maxFps - .003) {
      requestFrame();
      return;
    }
    invalidated = false;
    const delta = Math.min(.1, now - last);
    last = now;
    lastRenderedAt = now;
    const elapsed = now - started;
    modeUpdate();
    scene.background.lerp(colorTarget, Math.min(1, delta * 5.2));
    if (mode === 'printer') renderPrinter(now, elapsed, delta);
    if (mode === 'collection') {
      bookcase.update(view.collection, view.collectionModel, lastStage);
      bookcase.spin(elapsed);
    }
    if (mode === 'factory' && factoryFrame) activeFactory.update(factoryFrame, delta);
    if (mode === 'inspect') inspection.update(view, elapsed, pointers.size > 0);
    setCamera(delta);
    renderer.render(scene, camera);
    if (invalidated || animatedScene() || lastRenderedAt < dirtyUntil) requestFrame();
  }

  return {
    update(nextView = {}) {
      view = nextView;
      if (view.tier === 0) awaitingFirstPrinter = true;
      reportedAt = timestamp();
      factoryFrame = view.mode === 'factory' && !view.inspect ? readFactoryFrame(view) : null;
      const collectionKey = view.mode === 'collection' ? view.collection?.map(item => `${item.model}/${item.slot}/${item.color}/${item.finish}`).join('|') : '';
      const details = factoryFrame?.key ?? `${view.tier}/${view.model}/${view.color}/${view.material}/${view.finish}/${view.ready}/${view.printing}/${view.paused}/${view.glow}/${view.collectionModel}/${collectionKey}`;
      const signature = `${view.stage}/${view.mode}/${view.inspect}/${details}`;
      if (signature !== finishMark) {
        finishMark = signature;
        invalidate(factoryFrame ? 0 : view.ready ? 1.24 : .79);
      }
      quality = view.quality ?? 'auto';
      if (lastQuality !== quality) {
        lastQuality = quality;
        const pixelRatio = quality === 'low' ? .75 : quality === 'high' ? 1.78 : options.pixelRatio ?? (software ? .84 : 1.28);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatio));
        resize();
        invalidate();
      }
    },
    resize,
    resetCamera,
    setZoom,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameHandle);
      for (const [name, callback] of Object.entries(events)) canvas.removeEventListener(name, callback);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', resumeScene);
      designer?.cleanup();
      bookcase.dispose();
      inspection.dispose();
      releaseBatch(environment);
      renderer.dispose();
    },
  };
}
