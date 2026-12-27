import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createPcbTexture, createCpuTexture, createRamTexture, createGpuTexture,
  createPsuTexture, createSsdTexture, createHddTexture, createSignTexture, createMonitor
} from './textures.js';

/* ------------------------------------------------------------------ */
/*  Материалы и геометрические помощники                              */
/* ------------------------------------------------------------------ */
function std(color, opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.2,
    ...opts
  });
  m.userData.baseEmissive = m.emissive ? m.emissive.getHex() : 0;
  return m;
}

function box(parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function rbox(parent, w, h, d, radius, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function cyl(parent, rt, rb, h, material, x = 0, y = 0, z = 0, segments = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function edges(parent, w, h, d, color = 0x2dd4bf, opacity = 0.6) {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.LineSegments(geo, mat);
  parent.add(line);
  return line;
}

function invisibleHitbox(part, id) {
  const bounds = new THREE.Box3().setFromObject(part);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const localCenter = part.worldToLocal(center.clone());
  const hb = new THREE.Mesh(
    new THREE.BoxGeometry(size.x * 1.15, size.y * 1.15, size.z * 1.22),
    new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, depthWrite: false, colorWrite: false, side: THREE.DoubleSide
    })
  );
  hb.position.copy(localCenter);
  hb.userData.partId = id;
  part.add(hb);
  return hb;
}

/* ------------------------------------------------------------------ */
/*  Сцена: комната, стол, открытый стенд системного блока             */
/* ------------------------------------------------------------------ */
export function createScene(canvas, opts = {}) {
  const detailed = !!opts.detailed;
  const useTextures = !!opts.textures;
  const useWorkbench = !!opts.workbench;
  const usePower = !!opts.powerOn;
  const useFlow = !!opts.flow;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06101c);
  scene.fog = new THREE.Fog(0x06101c, 13, 27);
  if (useTextures) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    envScene.dispose?.();
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 70);
  camera.position.set(5.4, 3.25, 6.9);

  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.75, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.3;
  controls.maxDistance = 13;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.update();
  controls.saveState();

  // свет
  scene.add(new THREE.HemisphereLight(0x8fc7e8, 0x0a1420, 1.35));
  const key = new THREE.DirectionalLight(0xfff4df, 2.3);
  key.position.set(4.5, 7, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x3c9fbf, 1.5);
  rim.position.set(-5, 3.5, -4);
  scene.add(rim);
  const glow = new THREE.PointLight(0x2dd4bf, 2.1, 7, 2);
  glow.position.set(-1.6, 2.6, 2.2);
  scene.add(glow);

  // пол и сетка
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(24, 80),
    new THREE.MeshStandardMaterial({ color: 0x071421, roughness: 0.95, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.GridHelper(26, 26, 0x1a3d4d, 0x0d2633);
  grid.position.y = 0.006;
  grid.material.transparent = true;
  grid.material.opacity = 0.34;
  scene.add(grid);

  // стол
  const desk = new THREE.Group();
  const deskMat = std(0x1a2535, { roughness: 0.78, metalness: 0.1 });
  box(desk, 5.8, 0.16, 3.4, deskMat, 0, 0.87, 0);
  const legMat = std(0x111b2a, { roughness: 0.8, metalness: 0.2 });
  for (const x of [-2.62, 2.62]) {
    for (const z of [-1.36, 1.36]) {
      box(desk, 0.12, 0.88, 0.12, legMat, x, 0.44, z);
    }
  }
  const deskEdge = edges(desk, 5.8, 0.16, 3.4, 0x2b4a63, 0.46);
  deskEdge.position.set(0, 0.87, 0);
  scene.add(desk);

  // корпус-стенд
  const pcRoot = new THREE.Group();
  pcRoot.position.set(0, 0.95, 0);
  scene.add(pcRoot);

  const caseMat = std(0x172538, { roughness: 0.55, metalness: 0.45 });
  const caseDark = std(0x0d1724, { roughness: 0.7, metalness: 0.3 });
  box(pcRoot, 1.72, 0.045, 0.98, caseDark, 0, 0.025, 0);            // основание
  box(pcRoot, 1.72, 2.08, 0.045, caseMat, 0, 1.04, -0.48);          // задняя стенка
  for (const x of [-0.84, 0.84]) {
    for (const z of [-0.46, 0.46]) {
      box(pcRoot, 0.055, 2.08, 0.055, caseMat, x, 1.04, z);          // стойки
    }
  }
  box(pcRoot, 1.72, 0.055, 0.055, caseMat, 0, 2.07, 0.46);
  box(pcRoot, 1.72, 0.055, 0.055, caseMat, 0, 2.07, -0.46);
  const caseOutline = edges(pcRoot, 1.72, 2.08, 0.98, 0x3f7d97, 0.42);
  caseOutline.position.set(0, 1.04, 0);
  // Корпус как выбираемый компонент: верхняя крышка и рама.
  const caseGroup = new THREE.Group();
  caseGroup.userData.partId = 'case';
  pcRoot.add(caseGroup);
  box(caseGroup, 1.72, 0.04, 0.98, caseMat, 0, 2.075, 0);
  edges(caseGroup, 1.72, 0.04, 0.98, 0x3f7d97, 0.42).position.set(0, 2.075, 0);

  // маленькая светящаяся полоска на корпусе
  const strip = box(pcRoot, 1.1, 0.03, 0.03, std(0x2dd4bf, { emissive: 0x0f7a70, emissiveIntensity: 1.3 }), 0, 2.03, 0.43);

  // блок питания
  const psu = new THREE.Group();
  psu.position.set(0.08, 0.25, -0.13);
  psu.userData.partId = 'psu';
  pcRoot.add(psu);
  rbox(psu, 0.86, 0.36, 0.62, 0.05, std(0x1b2737, { roughness: 0.5, metalness: 0.45 }));
  const psuRing = new THREE.Mesh(
    new THREE.RingGeometry(0.075, 0.16, 28),
    new THREE.MeshBasicMaterial({ color: 0x35566e, side: THREE.DoubleSide })
  );
  psuRing.position.set(0, 0, 0.316);
  psu.add(psuRing);
  cyl(psu, 0.045, 0.045, 0.022, std(0x6a7d91, { metalness: 0.6 }), 0, 0, 0.322);

  // жёсткий диск (статичный компонент, не входит в основной сценарий сборки)
  const hdd = new THREE.Group();
  hdd.position.set(-0.52, 0.27, -0.04);
  hdd.userData.partId = 'hdd';
  pcRoot.add(hdd);
  box(hdd, 0.42, 0.22, 0.55, std(0x3c4b5c, { roughness: 0.5, metalness: 0.5 }));
  box(hdd, 0.32, 0.05, 0.45, std(0x1b2635, { roughness: 0.6, metalness: 0.3 }), 0, 0.11, 0);
  edges(hdd, 0.42, 0.22, 0.55, 0x8496aa, 0.5);

  // материнская плата
  const board = new THREE.Group();
  board.position.set(0.08, 1.14, -0.30);
  board.userData.partId = 'board';
  pcRoot.add(board);
  box(board, 1.27, 1.48, 0.045, std(0x0d4b3b, { roughness: 0.68 }), 0, 0, 0);
  edges(board, 1.27, 1.48, 0.045, 0x39a582, 0.65);

  // сокет процессора
  box(board, 0.42, 0.42, 0.03, std(0x101b29, { metalness: 0.5 }), -0.03, 0.37, 0.037);
  const socketEdge = edges(board, 0.42, 0.42, 0.03, 0xcda24a, 0.9);
  socketEdge.position.set(-0.03, 0.37, 0.052);
  // ключ-треугольник у сокета
  box(board, 0.035, 0.035, 0.012, std(0xfacc15, { emissive: 0x8a6a0b, emissiveIntensity: 0.4 }), -0.195, 0.535, 0.055);

  // слоты DIMM
  for (const dx of [0.365, 0.455, 0.545, 0.635]) {
    box(board, 0.032, 0.67, 0.045, std(0x1e2d42, { metalness: 0.35 }), dx, 0.27, 0.03);
  }

  // слот M.2 и разъём PCIe
  box(board, 0.58, 0.09, 0.026, std(0x111c2b, { metalness: 0.5 }), -0.19, -0.055, 0.034);
  box(board, 0.90, 0.052, 0.026, std(0x111c2b, { metalness: 0.5 }), 0.0, -0.34, 0.034);
  box(board, 0.06, 0.065, 0.03, std(0xd2b55a, { metalness: 0.7 }), 0.47, -0.34, 0.039);
  // небольшие элементы платы
  box(board, 0.22, 0.22, 0.02, std(0x1c2d3f, { metalness: 0.5 }), 0.43, -0.55, 0.03);
  box(board, 0.90, 0.035, 0.03, std(0x18263a), 0.0, 0.70, 0.03);
  for (let i = 0; i < 4; i++) {
    box(board, 0.035, 0.09, 0.035, std(0x1f3045), -0.5 + i * 0.065, -0.58, 0.03);
  }

  // процессор
  const cpu = new THREE.Group();
  cpu.position.set(0.05, 1.51, -0.252);
  cpu.userData.partId = 'cpu';
  pcRoot.add(cpu);
  box(cpu, 0.34, 0.34, 0.045, std(0xc7d2df, { metalness: 0.65, roughness: 0.28 }));
  box(cpu, 0.21, 0.21, 0.05, std(0x91a4b9, { metalness: 0.75, roughness: 0.3 }));
  box(cpu, 0.04, 0.04, 0.05, std(0xd4a93f, { metalness: 0.7 }), -0.14, 0.14, 0.001);
  edges(cpu, 0.34, 0.34, 0.045, 0xffe4a3, 0.45);

  // оперативная память — две планки
  const ram = new THREE.Group();
  ram.position.set(0.533, 1.41, -0.25);
  ram.userData.partId = 'ram';
  pcRoot.add(ram);
  for (const dx of [-0.045, 0.045]) {
    box(ram, 0.068, 0.67, 0.055, std(0x1d4d8f, { roughness: 0.45 }), dx, 0, 0);
    box(ram, 0.073, 0.045, 0.06, std(0x2dd4bf, { emissive: 0x0d7f76, emissiveIntensity: 1.0 }), dx, 0.315, 0);
    for (let i = 0; i < 3; i++) {
      box(ram, 0.04, 0.035, 0.06, std(0x0e1726, { metalness: 0.4 }), dx, -0.25 + i * 0.11, 0.002);
    }
    box(ram, 0.068, 0.045, 0.06, std(0xd4b15e, { metalness: 0.65 }), dx, -0.345, 0);
  }

  // SSD M.2
  const ssd = new THREE.Group();
  ssd.position.set(-0.10, 1.07, -0.25);
  ssd.userData.partId = 'ssd';
  pcRoot.add(ssd);
  box(ssd, 0.58, 0.105, 0.042, std(0x273b74, { roughness: 0.5 }), 0, 0, 0);
  box(ssd, 0.29, 0.07, 0.047, std(0xc7d2df, { metalness: 0.5 }), -0.075, 0, 0);
  box(ssd, 0.07, 0.04, 0.048, std(0xd4b15e, { metalness: 0.65 }), 0.23, 0.0, 0);

  // видеокарта
  const gpu = new THREE.Group();
  gpu.position.set(0.08, 0.78, -0.15);
  gpu.userData.partId = 'gpu';
  pcRoot.add(gpu);
  rbox(gpu, 1.0, 0.30, 0.14, 0.035, std(0x1f2d40, { roughness: 0.5, metalness: 0.4 }), 0, 0, 0);
  box(gpu, 0.90, 0.035, 0.145, std(0x2c3b52, { metalness: 0.5 }), 0, 0.165, 0);
  gpu.userData.fanSpins = [];
  for (const dx of [-0.24, 0.24]) {
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.028, 28), std(0x0b1422, { metalness: 0.3 }));
    fan.rotation.x = Math.PI / 2;
    fan.position.set(dx, 0, 0.082);
    gpu.add(fan);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.034, 16), std(0x5b718a, { metalness: 0.5 }));
    hub.rotation.x = Math.PI / 2;
    hub.position.set(dx, 0, 0.095);
    gpu.add(hub);
    gpu.userData.fanSpins.push(fan, hub);
  }
  box(gpu, 0.04, 0.25, 0.02, std(0x9eafc2, { metalness: 0.6 }), -0.5, 0, 0.01);

  // кулер (появляется в детализированной модели)
  let cooler = null;
  if (detailed) {
    cooler = new THREE.Group();
    cooler.position.set(0.05, 1.51, -0.06);
    cooler.userData.partId = 'cooler';
    pcRoot.add(cooler);
    box(cooler, 0.58, 0.58, 0.25, std(0x7b8da1, { metalness: 0.55, roughness: 0.42 }), 0, 0, -0.045);
    box(cooler, 0.62, 0.035, 0.27, std(0x26374b, { metalness: 0.4 }), 0, 0.305, -0.045);
    box(cooler, 0.62, 0.035, 0.27, std(0x26374b, { metalness: 0.4 }), 0, -0.305, -0.045);
    // вентилятор
    const fanDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.035, 36), std(0x162235, { metalness: 0.3 }));
    fanDisk.rotation.x = Math.PI / 2;
    fanDisk.position.set(0, 0, 0.11);
    cooler.add(fanDisk);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.045, 24), std(0x2dd4bf, { emissive: 0x0a5d56, emissiveIntensity: 0.9 }));
    fanHub.rotation.x = Math.PI / 2;
    fanHub.position.set(0, 0, 0.125);
    cooler.add(fanHub);
    const fanSpin = new THREE.Group();
    cooler.add(fanSpin);
    cooler.userData.fanSpin = fanSpin;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const blade = box(fanSpin, 0.17, 0.055, 0.02, std(0x3f546b, { metalness: 0.3 }), 0.135 * Math.cos(a), 0.135 * Math.sin(a), 0.126, 0, 0, a);
    }
    // две защёлки
    for (const dx of [-0.29, 0.29]) {
      cyl(cooler, 0.035, 0.035, 0.09, std(0xd4b15e, { metalness: 0.65 }), dx, -0.2, 0.065).rotation.z = Math.PI / 2;
    }
  }

  // вспомогательные группы
  const parts = { case: caseGroup, board, psu, hdd, cpu, ram, ssd, gpu };
  if (cooler) parts.cooler = cooler;

  // Процедурные текстуры (v2.2+). Наносятся как тонкие текстурные плоскости.
  if (useTextures) {
    const addPlane = (parent, w, h, tex, x = 0, y = 0, z = 0, matOpts = {}) => {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.25, ...matOpts })
      );
      plane.position.set(x, y, z);
      parent.add(plane);
      return plane;
    };
    addPlane(board, 1.245, 1.455, createPcbTexture(), 0, 0, 0.028, { transparent: false, metalness: 0.15 });
    addPlane(cpu, 0.335, 0.335, createCpuTexture(), 0, 0, 0.031);
    for (const dx of [-0.045, 0.045]) {
      addPlane(ram, 0.065, 0.655, createRamTexture(), dx, 0, 0.030);
    }
    addPlane(ssd, 0.56, 0.096, createSsdTexture(), 0, 0, 0.025);
    addPlane(gpu, 0.98, 0.275, createGpuTexture(), 0, 0, 0.073);
    addPlane(psu, 0.32, 0.16, createPsuTexture(), 0.22, 0.05, 0.318);
    addPlane(hdd, 0.38, 0.20, createHddTexture(), 0, 0.005, 0.278);
    // стеклянная боковая панель
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x8ed8e6, transparent: true, opacity: 0.11, roughness: 0.08,
      metalness: 0.0, clearcoat: 1.0, depthWrite: false
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.0), glassMat);
    glass.position.set(0, 1.05, 0.505);
    pcRoot.add(glass);
    // контактные площадки RAM — небольшой InstancedMesh
    const contactGeo = new THREE.BoxGeometry(0.012, 0.03, 0.008);
    const contactMat = new THREE.MeshStandardMaterial({ color: 0xd8b250, metalness: 0.8, roughness: 0.25 });
    const inst = new THREE.InstancedMesh(contactGeo, contactMat, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      dummy.position.set(-0.33 + i * 0.024, -0.36, 0.033);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    ram.add(inst);
  }

  // метки, смещения для разборки, позиции лотка (v1.x) и рабочего стола (v2.1+)
  const meta = {
    case:  { labelOffset: [0.8, 0.85, 0.55], explode: [0, 0, 0], tray: null, table: null },
    board: { labelOffset: [-0.85, 0.98, 0.03], explode: [0, 0.0, 0.03], tray: null,
             table: { pos: [-1.72, 0.74, 0.95], rot: [0, 0, 0] } },
    psu:   { labelOffset: [-0.68, -0.25, 0], explode: [0, 0.02, 0.42], tray: null,
             table: { pos: [-0.55, 0.20, 0.78], rot: [0, 0, 0] } },
    hdd:   { labelOffset: [-0.44, 0.24, 0], explode: [0, 0.05, 0.45], tray: null,
             table: { pos: [-0.55, 0.12, 1.39], rot: [0, 0, 0] } },
    cpu:   { labelOffset: [-0.68, 0.26, 0], explode: [0, 0.30, 0.50],
             tray: { pos: [-1.35, 0.11, 0.86], rot: [-Math.PI / 2, 0, 0] },
             table: { pos: [0.34, 0.06, 0.60], rot: [-Math.PI / 2, 0, 0] } },
    ram:   { labelOffset: [0.74, 0.14, 0], explode: [0, 0.14, 0.55],
             tray: { pos: [-0.80, 0.39, 0.86], rot: [0, 0, 0] },
             table: { pos: [1.30, 0.39, 0.68], rot: [0, 0, 0] } },
    ssd:   { labelOffset: [-0.66, -0.18, 0], explode: [-0.22, 0.04, 0.42],
             tray: { pos: [-0.22, 0.055, 0.86], rot: [-Math.PI / 2, 0, 0] },
             table: { pos: [0.34, 0.045, 1.55], rot: [-Math.PI / 2, 0, 0] } },
    gpu:   { labelOffset: [0.66, -0.46, 0], explode: [0, -0.04, 0.54],
             tray: { pos: [0.50, 0.19, 0.86], rot: [0, 0, 0] },
             table: { pos: [1.30, 0.16, 1.26], rot: [0, 0, 0] } },
    cooler:{ labelOffset: [0.58, 0.54, 0], explode: [0, 0.53, 0.52],
             tray: { pos: [1.26, 0.30, 0.86], rot: [0, 0, 0] },
             table: { pos: [0.34, 0.30, 1.10], rot: [0, 0, 0] } }
  };

  for (const [id, part] of Object.entries(parts)) {
    const m = meta[id];
    part.userData.assembled = { position: part.position.clone(), quaternion: part.quaternion.clone() };
    part.userData.labelOffset = new THREE.Vector3(...m.labelOffset);
    part.userData.explodeOffset = new THREE.Vector3(...m.explode);
    part.userData.id = id;
    if (m.tray) {
      part.userData.tray = {
        position: new THREE.Vector3(...m.tray.pos),
        quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(...m.tray.rot))
      };
    }
    if (m.table) {
      part.userData.table = {
        position: new THREE.Vector3(...m.table.pos),
        quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(...m.table.rot))
      };
    }
  }

  // хитбоксы для Raycaster
  const hitboxes = [];
  for (const [id, part] of Object.entries(parts)) {
    hitboxes.push(invisibleHitbox(part, id));
  }

  // лоток для деталей (виден только в режиме сборки)
  const tray = new THREE.Group();
  tray.position.set(0, 0, 0);
  const trayPlate = new THREE.Mesh(
    new THREE.BoxGeometry(3.35, 0.018, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x12343c, roughness: 0.8, transparent: true, opacity: 0.5 })
  );
  trayPlate.position.set(0.02, 0.01, 0.86);
  tray.add(trayPlate);
  const trayEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.35, 0.018, 0.78));
  const trayEdge = new THREE.LineSegments(trayEdgeGeo, new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.5 }));
  trayEdge.position.copy(trayPlate.position);
  tray.add(trayEdge);
  tray.visible = false;
  pcRoot.add(tray);

  // Workbench: стол перед ПК со слотами (v2.1+)
  const workbench = new THREE.Group();
  workbench.visible = false;
  pcRoot.add(workbench);
  const slots = {};
  if (useWorkbench) {
    const wbMat = new THREE.MeshStandardMaterial({
      color: 0x0f2a33, roughness: 0.82, metalness: 0.12, transparent: true, opacity: 0.55
    });
    box(workbench, 4.65, 0.014, 1.36, wbMat, -0.2, 0.006, 1.06);
    const wbEdge = edges(workbench, 4.65, 0.014, 1.36, 0x2dd4bf, 0.42);
    wbEdge.position.set(-0.2, 0.006, 1.06);
    const slotSizes = {
      board: [1.35, 0.26], psu: [0.98, 0.72], hdd: [0.52, 0.62], cpu: [0.42, 0.42],
      ram: [0.28, 0.28], ssd: [0.62, 0.18], gpu: [1.08, 0.24], cooler: [0.70, 0.70]
    };
    for (const [id, [w, d]] of Object.entries(slotSizes)) {
      const p = parts[id] && parts[id].userData.table ? parts[id].userData.table.position : null;
      if (!p) continue;
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.006, d),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.10, depthWrite: false })
      );
      s.position.set(p.x, 0.012, p.z);
      s.userData.slotId = id;
      workbench.add(s);
      const se = edges(workbench, w, 0.006, d, 0x2dd4bf, 0.45);
      se.position.set(p.x, 0.012, p.z);
      slots[id] = s;
    }
    workbench.visible = true;
  }

  // Монитор с BIOS/POST-текстом (v2.4+)
  let monitor = null;
  if (usePower) {
    const mon = createMonitor();
    const mg = new THREE.Group();
    mg.position.set(1.95, 1.25, -0.22);
    mg.rotation.y = -0.15;
    pcRoot.add(mg);
    box(mg, 1.45, 0.92, 0.06, std(0x101a2a, { roughness: 0.5, metalness: 0.3 }), 0, 0, 0);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.30, 0.79),
      new THREE.MeshBasicMaterial({ map: mon.texture })
    );
    screen.position.set(0, 0, 0.034);
    mg.add(screen);
    box(mg, 0.08, 0.55, 0.08, std(0x1b2a3c, { metalness: 0.4 }), 0, -0.69, -0.02);
    box(mg, 0.75, 0.04, 0.45, std(0x1b2a3c, { metalness: 0.4 }), 0, -0.985, 0.02);
    monitor = { group: mg, texture: mon.texture, draw: mon.draw };
  }

  // Визуализация воздушного потока и потоков данных (v2.4+)
  let flow = null;
  if (useFlow) {
    const airflowGroup = new THREE.Group();
    const dataflowGroup = new THREE.Group();
    airflowGroup.visible = false;
    dataflowGroup.visible = false;
    pcRoot.add(airflowGroup);
    pcRoot.add(dataflowGroup);
    const particles = [];
    const addFlow = (group, pts, color, radius = 0.011) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, radius, 6, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
      );
      group.add(tube);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 2.2, 8, 8),
        new THREE.MeshBasicMaterial({ color })
      );
      group.add(dot);
      particles.push({ curve, mesh: dot, group });
      return curve;
    };
    for (const x of [-0.55, 0, 0.55]) {
      addFlow(airflowGroup, [
        [x, 0.3, 0.36], [x, 0.9, 0.5], [x, 1.65, 0.38], [x, 2.03, 0.08]
      ], 0x60c8ff, 0.010);
    }
    addFlow(dataflowGroup, [[0.05, 1.51, -0.19], [0.25, 1.59, -0.16], [0.53, 1.41, -0.17]], 0xfbbf24, 0.012);
    addFlow(dataflowGroup, [[0.05, 1.51, -0.19], [0.1, 1.18, -0.1], [0.08, 0.8, -0.07]], 0xfbbf24, 0.012);
    addFlow(dataflowGroup, [[-0.1, 1.14, -0.25], [-0.1, 1.07, -0.17]], 0xa78bfa, 0.012);
    flow = { airflowGroup, dataflowGroup, particles };
  }

  // 3D-билборд с названием (v2.0+)
  let billboard = null;
  if (opts.billboard) {
    let tex = createSignTexture('ВНУТРИ ПК', 'интерактивная модель устройства компьютера');
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), mat);
    mesh.position.set(0, 2.42, -0.25);
    pcRoot.add(mesh);
    billboard = {
      mesh, material: mat,
      setText(text, subtitle) {
        const old = mat.map;
        mat.map = createSignTexture(text, subtitle);
        mat.needsUpdate = true;
        if (old) old.dispose();
      }
    };
  }

  // маркеры телепортации для WebXR
  const teleportMarkers = [];
  for (const [x, z] of [[-2.4, 1.8], [0, 2.6], [2.4, 1.8]]) {
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 32),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(x, 0.012, z);
    marker.visible = false;
    marker.userData.teleport = true;
    scene.add(marker);
    teleportMarkers.push(marker);
  }

  return {
    renderer, scene, camera, rig, controls, pcRoot, parts, hitboxes, tray, teleportMarkers,
    workbench, slots, monitor, flow, billboard, strip
  };
}
