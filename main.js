import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { createRoom5Silk } from "./room5-silk.js";

/* =========================================================
   A GALLERY OF YOU — 5 ROOMS, 9 PHOTOGRAPHS
   Replace each "file" path with the path to your own photo.
========================================================= */

const PHOTO_SLOTS = [
  {
    file: "./assets/photos/room1-left.jpg",
    title: "The way you smile",
    description: "One of those little moments I wish I could keep forever.",
    room: 0, type: "wall", side: "left"
  },
  {
    file: "./assets/photos/room1-right.jpg",
    title: "Us, together",
    description: "A little memory of my favourite person to make memories with.",
    room: 0, type: "wall", side: "right"
  },
  {
    file: "./assets/photos/room2-left.jpg",
    title: "Simply you",
    description: "You, being effortlessly and beautifully you.",
    room: 1, type: "wall", side: "left"
  },
  {
    file: "./assets/photos/room2-right.jpg",
    title: "A little happiness",
    description: "Some moments just make everything feel lighter.",
    room: 1, type: "wall", side: "right"
  },
  {
    file: "./assets/photos/room3-left.jpg",
    title: "My favourite view",
    description: "Some views never get old. You're one of them.",
    room: 2, type: "wall", side: "left"
  },
  {
    file: "./assets/photos/room3-right.jpg",
    title: "One for the memories",
    description: "I hope we make a thousand more moments like this.",
    room: 2, type: "wall", side: "right"
  },
  {
    file: "./assets/photos/room4-left.jpg",
    title: "Our little universe",
    description: "Wherever we are, it's a little more special together.",
    room: 3, type: "wall", side: "left"
  },
  {
    file: "./assets/photos/room4-right.jpg",
    title: "A moment together",
    description: "Every ordinary day becomes special with you.",
    room: 3, type: "wall", side: "right"
  },
  {
    file: "./assets/photos/room5-roof.jpg",
    title: "Always and forever",
    description: "The best is still unwritten, and I want to write it with you.",
    room: 4, type: "roof"
  }
];

const ROOM_DATA = [
  { name: "The Beginning",     subtitle: "Every story has a beginning",    color: 0xffb8d8, background: 0x100d25, light: 0xff8fc8, accent: 0xffc5e2, particle: 0xffb8d8, metal: 0xe8c0d8, halo: 0xffd0ea },
  { name: "The Little Things", subtitle: "The details that make you, you", color: 0xd9b8ff, background: 0x100d28, light: 0xb88cff, accent: 0xe0c7ff, particle: 0xc7a5ff, metal: 0xd8c4f0, halo: 0xe2d0ff },
  { name: "Our Memories",      subtitle: "A collection of moments",        color: 0xffd7a8, background: 0x1a1028, light: 0xffb56e, accent: 0xffdfb8, particle: 0xffd2a0, metal: 0xe6c48f, halo: 0xffe2b8 },
  { name: "To Be Continued",   subtitle: "The best is still unwritten",    color: 0xb9e5ff, background: 0x0b1729, light: 0x83caff, accent: 0xc8eaff, particle: 0x9bdcff, metal: 0xc4d8e8, halo: 0xd0ecff },
  { name: "Forever",           subtitle: "Some stories never end",         color: 0xfff0b8, background: 0x14102a, light: 0xfff0b0, accent: 0xfff3cc, particle: 0xffe9a8, metal: 0xe8cf8a, halo: 0xfff3cc }
];

const ROOM_SPACING = 22;
const ROOM_WIDTH = 20;
const ROOM_LENGTH = 22;
const ROOM_HEIGHT = 11;
const ROOM_CENTRES = ROOM_DATA.map((_, index) => -index * ROOM_SPACING);

const WALL_X = 9.55;
const WALL_CENTRE_Y = 3.8;
const FRAME_MAX_WIDTH = 4.4;
const FRAME_MAX_HEIGHT = 4.0;
const FRAME_EDGE = 0.1;
const FRAME_DEPTH = 0.14;
const MAT_MARGIN = 0.22;

const PORTAL_W = 5;
const PORTAL_H = 7.8;

const ROOF_PHOTO_ROTATION = 0;

// Room 5 silk: where the approach starts and where the silk sits
const ROOM5_INDEX = 4;
const ROOM5_ENTRY_Z = ROOM_CENTRES[ROOM5_INDEX] + ROOM_LENGTH / 2 - 1;
const ROOM5_SILK_Z = ROOM_CENTRES[ROOM5_INDEX] - 10.78;

// Quieter palette: fewer hues, lower density. Shared by room air motes.
const SPARKLE_PALETTE = [
  0xffb8d8,
  0xd9b8ff,
  0xffd7a8,
  0xb9e5ff
].map((hex) => new THREE.Color(hex));

const $ = (selector) => document.querySelector(selector);

const sceneMount = $("#scene");
const intro = $("#intro");
const enterButton = $("#enterButton");
const memoryModal = $("#memoryModal");
const modalImage = $("#modalImage");
const modalTitle = $("#modalTitle");
const modalDescription = $("#modalDescription");
const soundButton = $("#soundButton");
const helpButton = $("#helpButton");
const helpPanel = $("#helpPanel");
const toastElement = $("#toast");

if (!sceneMount) {
  throw new Error('Could not find the element with id="scene".');
}

/* =========================================================
   THREE.JS SETUP
========================================================= */

const scene = new THREE.Scene();
scene.background = new THREE.Color(ROOM_DATA[0].background);
scene.fog = new THREE.FogExp2(ROOM_DATA[0].background, 0.012);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  250
);
camera.position.set(0, 2.1, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
sceneMount.appendChild(renderer.domElement);

const controls = new PointerLockControls(camera, renderer.domElement);
scene.add(camera);

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const CENTRE = new THREE.Vector2(0, 0);

const interactiveFrames = [];
const roomObjects = [];
const floatingObjects = [];
const photoTextures = [];
const veils = [];
const burstParticles = [];
const ceilingUpdaters = [];
const pillars = [];

let activeRoom = 0;
let soundEnabled = false;
let audioContext = null;
let masterGain = null;
let sweepFilter = null;
let modalOpen = false;
let isEntering = false;
let fovPulse = 0;
let room5Silk = null;

const movement = { forward: false, backward: false, left: false, right: false, sprint: false };
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

/* =========================================================
   LIGHTING
========================================================= */

scene.add(new THREE.AmbientLight(0xc8b8ff, 0.6));

const mainLight = new THREE.DirectionalLight(0xffe8f6, 0.9);
mainLight.position.set(0, 10, 5);
scene.add(mainLight);

const purpleLight = new THREE.PointLight(0x9b6dff, 22, 55);
purpleLight.position.set(0, 6, -18);
scene.add(purpleLight);

const pinkLight = new THREE.PointLight(0xff8acb, 16, 45);
pinkLight.position.set(-5, 4, 0);
scene.add(pinkLight);

/* =========================================================
   TEXTURE GENERATORS
   Procedural canvas textures: plaster, marble, linen. No
   external files needed, and they are baked once at startup.
========================================================= */

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Soft plaster / linen grain used on walls.
function makePlasterTexture(baseHex, seed = 7) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rnd = seededRandom(seed);

  const base = new THREE.Color(baseHex);
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2600; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.6 + rnd() * 2.2;
    const shade = rnd() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.02 + rnd() * 0.035})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint linen-like crosshatch
  ctx.strokeStyle = "rgba(255,255,255,0.025)";
  ctx.lineWidth = 1;
  for (let x = 0; x < size; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x + rnd() * 2, 0);
    ctx.lineTo(x + rnd() * 2, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Dark marble with faint veining.
function makeMarbleTexture(baseHex, veinHex, seed = 21) {
  const size = 768;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rnd = seededRandom(seed);

  ctx.fillStyle = `#${new THREE.Color(baseHex).getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `#${new THREE.Color(veinHex).getHexString()}`;
  for (let v = 0; v < 14; v++) {
    ctx.globalAlpha = 0.05 + rnd() * 0.08;
    ctx.lineWidth = 0.8 + rnd() * 2.2;
    let x = rnd() * size;
    let y = rnd() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rnd() - 0.5) * 120;
      y += (rnd() - 0.5) * 120;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Soft nebula-like gradient for the night sky ceiling.
function makeNebulaTexture(colorA, colorB, seed = 3) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rnd = seededRandom(seed);

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.7);
  g.addColorStop(0, `#${new THREE.Color(colorB).getHexString()}`);
  g.addColorStop(1, `#${new THREE.Color(colorA).getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 40; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 60 + rnd() * 140;
    const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, `rgba(255,255,255,${0.02 + rnd() * 0.03})`);
    cg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const plasterCache = new Map();
const marbleCache = new Map();

function getPlaster(hex) {
  if (!plasterCache.has(hex)) plasterCache.set(hex, makePlasterTexture(hex));
  return plasterCache.get(hex);
}

function getMarble(hex) {
  if (!marbleCache.has(hex)) marbleCache.set(hex, makeMarbleTexture(hex, 0xffffff));
  return marbleCache.get(hex);
}

/* =========================================================
   MATERIALS AND HELPERS
========================================================= */

const materials = {
  wall: new THREE.MeshStandardMaterial({
    color: 0x2a2148,
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide
  }),
  ceiling: new THREE.MeshStandardMaterial({
    color: 0x100d22,
    roughness: 0.9
  })
};

function makeBox(width, height, depth, material, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function archedWall(width, height, depth, openW, openH, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo( width / 2, 0);
  shape.lineTo( width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const r = openW / 2;
  const hole = new THREE.Path();
  hole.moveTo(-r, 0);
  hole.lineTo(-r, openH - r);
  hole.absarc(0, openH - r, r, Math.PI, 0, true);
  hole.lineTo(r, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, material);
}

function makeTextSprite(message, options = {}) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = 1024;
  canvas.height = 256;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${options.weight || 500} ${options.size || 52}px Georgia`;
  context.fillStyle = options.color || "#f6e8ff";
  context.shadowColor = options.glow || "#d9a8ff";
  context.shadowBlur = options.blur ?? 14;
  context.fillText(message, 512, 128, 950);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false
    })
  );

  sprite.scale.set(options.width || 8, options.height || 2, 1);
  return sprite;
}

function getTextureAspect(texture) {
  const image = texture.image;
  return image.width / image.height;
}

function fitFrameSize(aspect) {
  let height = FRAME_MAX_HEIGHT;
  let width = height * aspect;
  if (width > FRAME_MAX_WIDTH) {
    width = FRAME_MAX_WIDTH;
    height = width / aspect;
  }
  return { width, height };
}

const _colA = new THREE.Color();
const _colB = new THREE.Color();
function roomColorAt(z, key) {
  const t = THREE.MathUtils.clamp(-z / ROOM_SPACING, 0, ROOM_DATA.length - 1);
  const i = Math.floor(t);
  const f = t - i;
  _colA.setHex(ROOM_DATA[i][key]);
  _colB.setHex(ROOM_DATA[Math.min(i + 1, ROOM_DATA.length - 1)][key]);
  const s = f * f * (3 - 2 * f);
  return _colA.clone().lerp(_colB, s);
}

/* =========================================================
   ROOMS
========================================================= */

function createRoom(index) {
  const data = ROOM_DATA[index];
  const centreZ = ROOM_CENTRES[index];
  const isFirstRoom = index === 0;
  const isLastRoom = index === ROOM_DATA.length - 1;

  const group = new THREE.Group();
  group.position.z = centreZ;
  scene.add(group);

  /* ---- Floor: dark marble with faint veining ---- */
  const floorMap = getMarble(data.background);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_LENGTH),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorMap,
      roughness: 0.22,
      metalness: 0.35,
      envMapIntensity: 0.6
    })
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // Faint champagne inlay grid
  const gridMat = new THREE.LineBasicMaterial({
    color: data.metal,
    transparent: true,
    opacity: 0.12
  });
  const gridPts = [];
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.6;
    gridPts.push(new THREE.Vector3(x, 0.01, -ROOM_LENGTH / 2 + 0.4), new THREE.Vector3(x, 0.01, ROOM_LENGTH / 2 - 0.4));
  }
  for (let j = -4; j <= 4; j++) {
    const z = j * 2.4;
    gridPts.push(new THREE.Vector3(-ROOM_WIDTH / 2 + 0.4, 0.01, z), new THREE.Vector3(ROOM_WIDTH / 2 - 0.4, 0.01, z));
  }
  const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
  group.add(new THREE.LineSegments(gridGeo, gridMat));

  // Room 3 (barrel vault) provides its own ceiling. Room 5 has the roof photo, so it also skips the flat box.
  if (index !== 3 && index !== 4) {
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0x100d22,
      map: makeNebulaTexture(0x0a0818, data.light, 11 + index),
      roughness: 0.95
    });
    makeBox(ROOM_WIDTH, 0.35, ROOM_LENGTH, ceilMat, 0, ROOM_HEIGHT, 0, group);
  }

  /* ---- Walls: plaster texture with accent-tinted emissive wash ---- */
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getPlaster(data.background),
    roughness: 0.85,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  const wallTint = new THREE.Color(data.light).multiplyScalar(0.25);
  wallMat.emissive = wallTint;
  wallMat.emissiveIntensity = 0.35;

  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, wallMat, -ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);
  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, wallMat,  ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);

  // Fluted wall panels: thin vertical recesses on each side wall
  const flute = new THREE.MeshStandardMaterial({
    color: 0x1a1430, roughness: 0.9, metalness: 0.05
  });
  [-1, 1].forEach((side) => {
    for (let k = -4; k <= 4; k++) {
      const z = k * 2.1;
      makeBox(0.08, ROOM_HEIGHT - 1.2, 0.18, flute, side * (ROOM_WIDTH / 2 - 0.16), ROOM_HEIGHT / 2 - 0.2, z, group);
    }
  });

  // Back wall (+Z end): closed only for the very first room
  if (isFirstRoom) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, wallMat, 0, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
  }

  // Front wall (-Z end): arched doorway, or closed for the last room
  if (isLastRoom) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, wallMat, 0, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
  } else {
    const arch = archedWall(ROOM_WIDTH, ROOM_HEIGHT, 0.35, PORTAL_W, PORTAL_H, wallMat);
    arch.position.set(0, 0, -ROOM_LENGTH / 2);
    group.add(arch);
  }

  /* ---- Dividers: thin brushed metal profile with slow shimmer ---- */
  const borderMaterial = new THREE.MeshStandardMaterial({
    color: data.metal,
    emissive: data.light,
    emissiveIntensity: 0.18,
    metalness: 0.85,
    roughness: 0.22
  });
  makeBox(0.1, 0.05, ROOM_LENGTH - 0.8, borderMaterial, -9.2, 0.03, 0, group);
  makeBox(0.1, 0.05, ROOM_LENGTH - 0.8, borderMaterial,  9.2, 0.03, 0, group);

  // Title and subtitle at the far end (room 5 has none; its wall carries the photo)
  const titleSprite = makeTextSprite(data.name, {
    size: 62, width: 9, height: 2.2, color: "#fff0fb", glow: data.light, blur: 14
  });
  titleSprite.position.set(0, 7.2, -7.8);
  titleSprite.material.opacity = 0;
  if (!isLastRoom) group.add(titleSprite);

  const subtitleSprite = makeTextSprite(data.subtitle, {
    size: 30, width: 8, height: 1.1, color: "#d8c7e8", glow: data.light, blur: 10
  });
  subtitleSprite.position.set(0, 6.1, -7.8);
  subtitleSprite.material.opacity = 0;
  if (!isLastRoom) group.add(subtitleSprite);

  // Ceiling halo ring above the pillar
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.018, 8, 96),
    new THREE.MeshBasicMaterial({ color: data.metal, transparent: true, opacity: 0.28 })
  );
  ring.position.set(0, 9.8, 0);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // Room light
  const roomLight = new THREE.PointLight(data.light, 26, 28);
  roomLight.position.set(0, 6.5, 0);
  group.add(roomLight);

  // Central glass vitrine (pillar) with slow beam and reflections
  createPillar(group, data, index);

  // Very few, slow floating accents
  for (let i = 0; i < 3; i++) {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09 + Math.random() * 0.08),
      new THREE.MeshStandardMaterial({
        color: data.particle,
        emissive: data.light,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.3
      })
    );
    crystal.position.set(
      (Math.random() - 0.5) * 12,
      2.5 + Math.random() * 4,
      (Math.random() - 0.5) * 13
    );
    group.add(crystal);

    floatingObjects.push({
      object: crystal,
      baseY: crystal.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.25
    });
  }

  // Ceiling detail
  createCeilingFeature(index, group, data);

  // Soft, quiet air motes
  addAirSparkles(group, data);

  roomObjects.push({
    group, centreZ, data, roomLight, titleSprite, subtitleSprite
  });
}

/* =========================================================
   CENTRAL PILLAR — glass vitrine with beam and glass highlights
========================================================= */

function createPillar(group, data, index) {
  const warmth = index / (ROOM_DATA.length - 1);
  const glassColor = new THREE.Color(data.light).lerp(new THREE.Color(0xffe2b0), warmth * 0.5);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: glassColor,
    transparent: true,
    opacity: 0.18,
    roughness: 0.05,
    metalness: 0.0,
    transmission: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const w = 1.8;
  const h = 4.6;

  const glassWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(w / 2, w / 2, h, 48, 1, true),
    glassMat
  );
  glassWrap.position.set(0, h / 2 + 0.6, 0);
  group.add(glassWrap);

  const innerMat = new THREE.MeshBasicMaterial({
    color: glassColor,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(w * 0.28, w * 0.34, h - 0.6, 32, 1, true),
    innerMat
  );
  inner.position.set(0, h / 2 + 0.6, 0);
  group.add(inner);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(w / 2 + 0.06, w / 2 + 0.1, 0.12, 48),
    new THREE.MeshStandardMaterial({ color: data.metal, metalness: 0.9, roughness: 0.2 })
  );
  rim.position.set(0, 0.08, 0);
  group.add(rim);

  const beamMat = new THREE.MeshBasicMaterial({
    color: glassColor,
    transparent: true,
    opacity: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(w * 0.9, w * 0.25, 7.5, 40, 1, true),
    beamMat
  );
  beam.position.set(0, 6.2, 0);
  group.add(beam);

  const dustCount = 60;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = Math.random() * 1.4;
    const a = Math.random() * Math.PI * 2;
    dustPos[i * 3]     = Math.cos(a) * r;
    dustPos[i * 3 + 1] = 1 + Math.random() * 7;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: glassColor,
      size: 0.04,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  group.add(dust);

  pillars.push({ inner, beam, beamMat, innerMat, dust, glassMat });

  ceilingUpdaters.push((elapsed) => {
    beamMat.opacity = 0.045 + Math.sin(elapsed * 0.6 + index) * 0.012;
    innerMat.opacity = 0.12 + Math.sin(elapsed * 0.9 + index * 0.5) * 0.03;
    dust.rotation.y = elapsed * 0.05;
  });
}

/* =========================================================
   CEILING DETAIL
========================================================= */

function addCoveLighting(group, color) {
  const y = ROOM_HEIGHT - 0.45;
  const inset = 0.55;
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const sideGeo = new THREE.PlaneGeometry(0.12, ROOM_LENGTH - inset * 2);
  const endGeo  = new THREE.PlaneGeometry(ROOM_WIDTH - inset * 2, 0.12);

  [-1, 1].forEach((sign) => {
    const strip = new THREE.Mesh(sideGeo, mat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(sign * (ROOM_WIDTH / 2 - inset), y, 0);
    group.add(strip);
  });
  [-1, 1].forEach((sign) => {
    const strip = new THREE.Mesh(endGeo, mat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(0, y, sign * (ROOM_LENGTH / 2 - inset));
    group.add(strip);
  });

  ceilingUpdaters.push((elapsed) => {
    mat.opacity = 0.26 + Math.sin(elapsed * 0.5) * 0.06;
  });
}

function addStarCeiling(group, color) {
  const count = 180;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * (ROOM_WIDTH - 2);
    positions[i * 3 + 1] = ROOM_HEIGHT - 0.25 - Math.random() * 0.3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * (ROOM_LENGTH - 2);
    sizes[i]  = 0.04 + Math.random() * 0.08;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSize",  new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

  const uniforms = {
    uTime:  { value: 0 },
    uColor: { value: new THREE.Color(color) }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      varying float vTw;
      void main() {
        vTw = 0.4 + 0.6 * sin(uTime * 0.9 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * 380.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      varying float vTw;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        gl_FragColor = vec4(uColor, a * vTw);
      }
    `
  });

  group.add(new THREE.Points(geo, material));
  ceilingUpdaters.push((elapsed) => { uniforms.uTime.value = elapsed; });
}

function addCofferedCeiling(group, data) {
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x2a2146, metalness: 0.5, roughness: 0.45
  });
  const frostMat = new THREE.MeshStandardMaterial({
    color: data.accent,
    emissive: data.accent,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.55,
    roughness: 0.2,
    metalness: 0.0,
    depthWrite: false
  });

  const cols = 4;
  const rows = 5;
  const cw = ROOM_WIDTH / cols;
  const cl = ROOM_LENGTH / rows;
  const beamW = 0.28;
  const beamH = 0.26;
  const beamY = ROOM_HEIGHT - 0.175 - beamH / 2;

  for (let i = 0; i <= cols; i++) {
    const x = -ROOM_WIDTH / 2 + i * cw;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(beamW, beamH, ROOM_LENGTH), beamMat);
    beam.position.set(x, beamY, 0);
    group.add(beam);
  }
  for (let j = 0; j <= rows; j++) {
    const z = -ROOM_LENGTH / 2 + j * cl;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH, beamH, beamW), beamMat);
    beam.position.set(0, beamY, z);
    group.add(beam);
  }

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -ROOM_WIDTH / 2 + cw * (i + 0.5);
      const z = -ROOM_LENGTH / 2 + cl * (j + 0.5);

      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(cw - beamW - 0.3, cl - beamW - 0.3),
        frostMat
      );
      panel.rotation.x = Math.PI / 2;
      panel.position.set(x, ROOM_HEIGHT - 0.22, z);
      group.add(panel);
    }
  }

  const uplight = new THREE.PointLight(data.light, 10, 22);
  uplight.position.set(0, ROOM_HEIGHT - 1.2, 0);
  group.add(uplight);
}

function addSkylight(group, data) {
  const ringY = ROOM_HEIGHT - 0.38;

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.65, 48),
    new THREE.MeshBasicMaterial({ color: 0xf0f5ff })
  );
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, ringY, 0);
  group.add(disc);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.65, 2.05, 64),
    new THREE.MeshBasicMaterial({
      color: data.halo,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, ringY + 0.01, 0);
  group.add(halo);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.3, 8.5, 36, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xdfe9ff,
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  shaft.position.set(0, ROOM_HEIGHT - 4.6, 0);
  group.add(shaft);

  const spot = new THREE.SpotLight(0xfff2df, 24, 20, Math.PI / 6.5, 0.7, 1.6);
  spot.position.set(0, ROOM_HEIGHT - 0.4, 0);
  spot.target.position.set(0, 0, 0);
  group.add(spot);
  group.add(spot.target);

  ceilingUpdaters.push((elapsed) => {
    halo.material.opacity = 0.2 + Math.sin(elapsed * 0.6) * 0.05;
    shaft.material.opacity = 0.04 + Math.sin(elapsed * 0.5 + 1.3) * 0.015;
  });
}

function addBarrelVault(group, data) {
  const segs = 48;
  const baseY = ROOM_HEIGHT;
  const peakY = ROOM_HEIGHT + 2.4;

  const geo = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_LENGTH, segs, 1);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = x / ROOM_WIDTH + 0.5;
    pos.setZ(i, -Math.sin(u * Math.PI) * (peakY - baseY));
  }
  geo.computeVertexNormals();

  const uniforms = {
    uTime:   { value: 0 },
    uColorA: { value: new THREE.Color(data.light) },
    uColorB: { value: new THREE.Color(data.accent) }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }
      void main() {
        vec2 p = vUv * vec2(2.6, 3.4);
        float t = uTime * 0.03;
        float n = fbm(p + vec2(t, -t * 0.7));
        n = fbm(p + n * 1.4 + vec2(-t * 0.4, t * 0.8));
        vec3 col = mix(uColorA * 0.18, uColorB * 0.55, smoothstep(0.25, 0.9, n));
        float stars = step(0.996, hash(floor(vUv * vec2(200.0, 240.0))));
        col += stars * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, baseY, 0);
  group.add(mesh);

  ceilingUpdaters.push((elapsed) => { uniforms.uTime.value = elapsed; });
}

function createCeilingFeature(index, group, data) {
  switch (index) {
    case 0:
      addStarCeiling(group, data.particle);
      addCoveLighting(group, data.accent);
      break;
    case 1:
      addCofferedCeiling(group, data);
      break;
    case 2:
      addSkylight(group, data);
      addCoveLighting(group, data.accent);
      break;
    case 3:
      addBarrelVault(group, data);
      addCoveLighting(group, data.accent);
      break;
    case 4:
      addCoveLighting(group, data.accent);
      break;
  }
}

/* =========================================================
   AIR SPARKLES — quiet, fewer motes
========================================================= */

function addAirSparkles(group, data) {
  const count = 140;
  const positions = new Float32Array(count * 3);
  const colors    = new Float32Array(count * 3);
  const sizes     = new Float32Array(count);
  const phases    = new Float32Array(count);
  const drifts    = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * (ROOM_WIDTH - 2);
    positions[i * 3 + 1] = 0.6 + Math.random() * (ROOM_HEIGHT - 2.0);
    positions[i * 3 + 2] = (Math.random() - 0.5) * (ROOM_LENGTH - 2);

    const c = SPARKLE_PALETTE[(Math.random() * SPARKLE_PALETTE.length) | 0];
    colors[i * 3]     = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i]  = 0.04 + Math.random() * 0.08;
    phases[i] = Math.random() * Math.PI * 2;
    drifts[i] = 0.1 + Math.random() * 0.25;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aColor",   new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("aSize",    new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aPhase",   new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aDrift",   new THREE.BufferAttribute(drifts, 1));

  const uniforms = { uTime: { value: 0 } };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aDrift;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        float wave = sin(uTime * 1.6 + aPhase * 3.0) * 0.5 + 0.5;
        vTwinkle = 0.15 + 0.6 * pow(wave, 3.0);

        vec3 pos = position;
        pos.y += sin(uTime * aDrift + aPhase) * 0.25;
        pos.x += cos(uTime * aDrift * 0.7 + aPhase * 1.3) * 0.1;
        pos.z += sin(uTime * aDrift * 0.9 + aPhase * 2.1) * 0.1;

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * 600.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        float core = smoothstep(0.12, 0.0, d);
        vec3 col = vColor + core * 0.5;
        gl_FragColor = vec4(col, a * vTwinkle);
      }
    `
  });

  group.add(new THREE.Points(geo, material));
  ceilingUpdaters.push((elapsed) => { uniforms.uTime.value = elapsed; });
}

ROOM_DATA.forEach((_, index) => createRoom(index));

/* =========================================================
   PORTALS (doorway dressing: threshold, side glow, spill, veil)
========================================================= */

function createPortal(index) {
  const portalZ = ROOM_CENTRES[index] - ROOM_LENGTH / 2;
  const next = ROOM_DATA[index + 1];

  const threshold = new THREE.Mesh(
    new THREE.PlaneGeometry(PORTAL_W, 0.5),
    new THREE.MeshBasicMaterial({
      color: next.metal,
      transparent: true,
      opacity: 0.4,
      depthWrite: false
    })
  );
  threshold.rotation.x = -Math.PI / 2;
  threshold.position.set(0, 0.03, portalZ);
  scene.add(threshold);

  const stripMat = new THREE.MeshBasicMaterial({
    color: next.metal,
    transparent: true,
    opacity: 0.45
  });
  [-1, 1].forEach((side) => {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.08, PORTAL_H),
      stripMat
    );
    strip.position.set(side * (PORTAL_W / 2 + 0.06), PORTAL_H / 2, portalZ + 0.02);
    scene.add(strip);
  });

  const spill = new THREE.PointLight(next.light, 12, 14, 2);
  spill.position.set(0, 3.2, portalZ - 1.0);
  scene.add(spill);

  const uniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };
  const veilMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PORTAL_W, PORTAL_H),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float folds = sin(vUv.x * 18.0 + sin(vUv.y * 3.0 + uTime * 0.4) * 1.5) * 0.5 + 0.5;
          float edge = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
          edge *= smoothstep(0.0, 0.12, vUv.y);
          gl_FragColor = vec4(vec3(1.0, 0.92, 0.98), folds * edge * uOpacity * 0.4);
        }
      `
    })
  );
  veilMesh.position.set(0, PORTAL_H / 2, portalZ);
  scene.add(veilMesh);

  veils.push({ mesh: veilMesh, uniforms, portalZ, threshold, stripMat });
}

for (let i = 0; i < ROOM_DATA.length - 1; i++) {
  createPortal(i);
}

/* =========================================================
   PHOTOGRAPHS
========================================================= */

const textureLoader = new THREE.TextureLoader();

function loadTexture(path) {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      path,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

function makePlaceholderTexture(label, accent = "#d9b8ff") {
  const canvas = document.createElement("canvas");
  canvas.width = 700;
  canvas.height = 900;

  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 700, 900);
  gradient.addColorStop(0, "#30234c");
  gradient.addColorStop(0.55, "#1b1834");
  gradient.addColorStop(1, "#100e21");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 700, 900);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 644, 844);

  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "48px Georgia";
  ctx.fillText("A little memory", 350, 400);

  ctx.fillStyle = "#f8eaff";
  ctx.font = "34px Georgia";
  ctx.fillText(label, 350, 475);

  ctx.fillStyle = "#bcaed0";
  ctx.font = "23px sans-serif";
  ctx.fillText("Photo not found, check the path", 350, 550);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWallFrame(slot, texture) {
  const roomData = ROOM_DATA[slot.room];
  const { width, height } = fitFrameSize(getTextureAspect(texture));

  const group = new THREE.Group();

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: roomData.metal, metalness: 0.9, roughness: 0.22
  });
  const matMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4ebdc, roughness: 0.9, metalness: 0.0
  });
  const backingMaterial = new THREE.MeshStandardMaterial({
    color: 0x14101f, roughness: 0.7
  });
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: roomData.halo, transparent: true, opacity: 0, depthWrite: false
  });
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false
  });

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.7, height + 0.7),
    glowMaterial
  );
  glow.position.z = -0.1;
  group.add(glow);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.5, height + 0.5),
    shadowMaterial
  );
  shadow.position.set(0.04, -0.05, -0.08);
  group.add(shadow);

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + MAT_MARGIN * 2 + 0.1, height + MAT_MARGIN * 2 + 0.1, 0.18),
    backingMaterial
  );
  backing.position.z = -0.03;
  group.add(backing);

  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(width + MAT_MARGIN * 2, height + MAT_MARGIN * 2),
    matMaterial
  );
  mat.position.z = 0.061;
  group.add(mat);

  const outerW = width + MAT_MARGIN * 2 + FRAME_EDGE * 2;
  const outerH = height + MAT_MARGIN * 2 + FRAME_EDGE * 2;
  const innerOffsetX = width / 2 + MAT_MARGIN;
  const innerOffsetY = height / 2 + MAT_MARGIN;

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(outerW, FRAME_EDGE, FRAME_DEPTH),
    frameMaterial
  );
  top.position.set(0, innerOffsetY + FRAME_EDGE / 2, 0.02);
  group.add(top);

  const bottom = top.clone();
  bottom.position.set(0, -innerOffsetY - FRAME_EDGE / 2, 0.02);
  group.add(bottom);

  const left = new THREE.Mesh(
    new THREE.BoxGeometry(FRAME_EDGE, outerH - FRAME_EDGE * 2, FRAME_DEPTH),
    frameMaterial
  );
  left.position.set(-innerOffsetX - FRAME_EDGE / 2, 0, 0.02);
  group.add(left);

  const right = left.clone();
  right.position.set(innerOffsetX + FRAME_EDGE / 2, 0, 0.02);
  group.add(right);

  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  );
  photo.position.z = 0.085;
  group.add(photo);

  const rim = new THREE.PointLight(roomData.halo, 0, 4);
  rim.position.set(0, 0, 1.2);
  group.add(rim);

  const rule = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.012),
    new THREE.MeshBasicMaterial({ color: roomData.metal, transparent: true, opacity: 0.55 })
  );
  rule.position.set(0, -outerH / 2 - 0.42, 0.12);
  group.add(rule);

  const label = makeTextSprite(slot.title, {
    size: 26, width: 4.2, height: 0.8, color: "#f3e6d4", glow: roomData.metal, blur: 6
  });
  label.position.set(0, -outerH / 2 - 0.85, 0.12);
  group.add(label);

  const centreZ = ROOM_CENTRES[slot.room];

  if (slot.side === "left") {
    group.position.set(-WALL_X, WALL_CENTRE_Y, centreZ);
    group.rotation.y = Math.PI / 2;
  } else {
    group.position.set(WALL_X, WALL_CENTRE_Y, centreZ);
    group.rotation.y = -Math.PI / 2;
  }

  group.rotation.z = (slot.side === "left" ? 1 : -1) * 0.01;

  scene.add(group);

  const memory = {
    title: slot.title,
    description: slot.description,
    imageUrl: slot.file,
    room: slot.room,
    glow,
    light: rim
  };

  group.userData.memory = memory;
  group.traverse((child) => { child.userData.frameRoot = group; });

  interactiveFrames.push(group);
}

function createRoofPhoto(slot, texture) {
  const roomObject = roomObjects[slot.room];
  if (!roomObject) return;

  const areaWidth = ROOM_WIDTH - 1;
  const areaLength = ROOM_LENGTH - 1;
  const areaAspect = areaWidth / areaLength;
  const imageAspect = getTextureAspect(texture);

  // Fit the photo inside the roof area without stretching it
  if (imageAspect > areaAspect) {
    texture.repeat.set(1, 1);
    texture.offset.set(0, 0);
  }
  texture.needsUpdate = true;

  const photoW = imageAspect > areaAspect ? areaWidth : areaLength * imageAspect;
  const photoL = imageAspect > areaAspect ? areaWidth / imageAspect : areaLength;

  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(photoW + 0.5, photoL + 0.5),
    new THREE.MeshStandardMaterial({
      color: roomObject.data.metal,
      metalness: 0.9,
      roughness: 0.2,
      side: THREE.DoubleSide
    })
  );
  frame.rotation.x = Math.PI / 2;
  frame.position.set(0, ROOM_HEIGHT - 0.2, 0);
  roomObject.group.add(frame);

  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(photoW, photoL),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
  );
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, ROOM_HEIGHT - 0.3, 0);
  roomObject.group.add(roof);

  const finaleHalo = new THREE.Mesh(
    new THREE.RingGeometry(3.0, 3.1, 96),
    new THREE.MeshBasicMaterial({
      color: roomObject.data.halo,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  finaleHalo.rotation.x = Math.PI / 2;
  finaleHalo.position.set(0, ROOM_HEIGHT - 0.15, 0);
  roomObject.group.add(finaleHalo);

  ceilingUpdaters.push((elapsed) => {
    finaleHalo.material.opacity = 0.2 + Math.sin(elapsed * 0.6) * 0.06;
  });
}

async function loadGalleryPhotos() {
  const results = await Promise.all(
    PHOTO_SLOTS.map(async (slot) => {
      try {
        const texture = await loadTexture(slot.file);
        return { slot, texture, loaded: true };
      } catch (error) {
        console.info(`Photo not found, using placeholder: ${slot.file}`);
        return {
          slot,
          texture: makePlaceholderTexture(slot.title, ROOM_DATA[slot.room].accent),
          loaded: false
        };
      }
    })
  );

  let loadedCount = 0;
  results.forEach(({ slot, texture, loaded }) => {
    photoTextures.push(texture);
    if (loaded) loadedCount++;

    if (slot.type === "roof") {
      createRoofPhoto(slot, texture);
    } else {
      createWallFrame(slot, texture);
    }
  });

  // Room 5: silk curtain over a wall photo, using the roof image
  const roofResult = results.find((r) => r.slot.type === "roof");
  if (roofResult) {
    room5Silk = createRoom5Silk({
      scene,
      camera,
      controls,
      texture: roofResult.texture,
      centreZ: ROOM_CENTRES[ROOM5_INDEX],
      metalColor: ROOM_DATA[ROOM5_INDEX].metal,
      ceilingUpdaters,
      onPhaseChange: (phase) => {
        if (phase === "threshold") updateToast("Come a little closer…");
        if (phase === "silk") updateToast("Move gently to pull the silk aside");
        if (phase === "revealed") updateToast("Something was waiting behind the silk");
        if (phase === "exited") updateToast("Back to exploring");
      }
    });
  }

  updateToast(
    loadedCount === PHOTO_SLOTS.length
      ? `${loadedCount} photographs joined your gallery ✨`
      : `${loadedCount} of ${PHOTO_SLOTS.length} photographs loaded. Check the paths for the rest.`
  );
  updateProgress();
}

/* =========================================================
   MEMORY MODAL
========================================================= */

function openMemory(frameGroup) {
  const memory = frameGroup.userData.memory;
  if (!memory || !memoryModal) return;

  modalOpen = true;
  controls.unlock();

  if (modalImage) {
    modalImage.src = memory.imageUrl;
    modalImage.alt = memory.title;
    modalImage.style.objectFit = "contain";
    modalImage.style.display = "block";
  }
  if (modalTitle) modalTitle.textContent = memory.title;
  if (modalDescription) modalDescription.textContent = memory.description;

  memoryModal.classList.add("active");
  memoryModal.setAttribute("aria-hidden", "false");
}

function closeMemory() {
  if (!memoryModal) return;
  memoryModal.classList.remove("active");
  memoryModal.setAttribute("aria-hidden", "true");
  modalOpen = false;
  updateToast("Click the gallery to continue exploring.");
}

memoryModal?.addEventListener("click", (event) => {
  if (
    event.target === memoryModal ||
    event.target.closest("[data-close-modal]") ||
    event.target.closest(".modal-close")
  ) {
    closeMemory();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modalOpen) closeMemory();
});

/* =========================================================
   ROOM 5 EXIT
   X or Backspace returns from the silk to normal navigation.
========================================================= */

document.addEventListener("keydown", (event) => {
  if (modalOpen) return;
  if (event.code === "KeyX" || event.code === "Backspace") {
    if (room5Silk && room5Silk.getPhase() !== "approach") {
      room5Silk.exitSilk();
      if (!controls.isLocked) controls.lock();
    }
  }
});

/* =========================================================
   ROOM DETECTION AND HUD
========================================================= */

function getCurrentRoom() {
  const z = camera.position.z;
  let closest = 0;
  let closestDistance = Infinity;
  ROOM_CENTRES.forEach((centre, index) => {
    const distance = Math.abs(z - centre);
    if (distance < closestDistance) {
      closestDistance = distance;
      closest = index;
    }
  });
  return closest;
}

function updateProgress() {
  const roomNumber = $("#roomNumber");
  const roomTitle = $("#roomTitle");
  const progressNumber = $("#progressNumber");
  const progressTotal = $("#progressTotal");
  const progressFill = $("#progressFill");
  const total = ROOM_DATA.length;

  if (roomNumber) roomNumber.textContent = String(activeRoom + 1).padStart(2, "0");
  if (roomTitle) roomTitle.textContent = ROOM_DATA[activeRoom].name;
  if (progressNumber) progressNumber.textContent = String(activeRoom + 1).padStart(2, "0");
  if (progressTotal) progressTotal.textContent = String(total).padStart(2, "0");
  if (progressFill) progressFill.style.width = `${((activeRoom + 1) / total) * 100}%`;
}

let toastTimer = null;
function updateToast(message) {
  if (!toastElement) return;
  toastElement.textContent = message;
  toastElement.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastElement.classList.remove("show"), 3500);
}

/* =========================================================
   MOVEMENT AND POINTER LOCK
========================================================= */

const KEY_MAP = {
  KeyW: "forward", ArrowUp: "forward",
  KeyS: "backward", ArrowDown: "backward",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
  ShiftLeft: "sprint", ShiftRight: "sprint"
};

function setMovementKey(event, isPressed) {
  const action = KEY_MAP[event.code];
  if (!action) return;
  event.preventDefault();
  movement[action] = isPressed;
}

document.addEventListener("keydown", (event) => setMovementKey(event, true));
document.addEventListener("keyup", (event) => setMovementKey(event, false));

controls.addEventListener("lock", () => {
  intro?.classList.add("leaving");
  isEntering = false;
});

controls.addEventListener("unlock", () => {
  isEntering = false;
  Object.keys(movement).forEach((key) => { movement[key] = false; });
  velocity.set(0, 0, 0);
  if (!modalOpen) updateToast("Mouse released. Click the gallery to continue exploring.");
});

document.addEventListener("pointerlockerror", () => {
  isEntering = false;
  updateToast("Mouse lock was blocked. Check browser permissions and try again.");
});

enterButton?.addEventListener("click", () => {
  if (modalOpen) return;
  isEntering = true;
  controls.lock();
});

renderer.domElement.addEventListener("click", () => {
  if (controls.isLocked) {
    if (modalOpen) return;
    raycaster.setFromCamera(CENTRE, camera);
    const hits = raycaster.intersectObjects(interactiveFrames, true);
    if (hits.length) {
      const root = hits[0].object.userData.frameRoot;
      if (root) openMemory(root);
    }
    return;
  }
  if (!modalOpen && !isEntering) controls.lock();
});

/* =========================================================
   AMBIENT SOUND (with doorway sweep filter)
========================================================= */

async function startAmbientSound() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    updateToast("This browser does not support ambient audio.");
    return;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();

    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.0001;

    sweepFilter = audioContext.createBiquadFilter();
    sweepFilter.type = "lowpass";
    sweepFilter.frequency.value = 2200;

    masterGain.connect(sweepFilter);
    sweepFilter.connect(audioContext.destination);

    const notes = [130.81, 164.81, 196.0, 261.63];
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;

      filter.type = "lowpass";
      filter.frequency.value = 700;

      gain.gain.value = index === 0 ? 0.14 : 0.055;

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      oscillator.start();
    });
  }

  try {
    await audioContext.resume();
  } catch (error) {
    updateToast("The browser blocked audio playback. Try the sound button again.");
    return;
  }

  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.setTargetAtTime(0.12, audioContext.currentTime, 1.2);

  soundEnabled = true;
  if (soundButton) {
    soundButton.textContent = "♫";
    soundButton.setAttribute("aria-label", "Turn sound off");
  }
  updateToast("A little ambience for your gallery ♫");
}

function stopAmbientSound() {
  if (!audioContext || !masterGain) return;
  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.6);
  soundEnabled = false;
  if (soundButton) {
    soundButton.textContent = "♪";
    soundButton.setAttribute("aria-label", "Turn sound on");
  }
}

function triggerAudioSweep() {
  if (!soundEnabled || !audioContext || !sweepFilter) return;
  const now = audioContext.currentTime;
  sweepFilter.frequency.cancelScheduledValues(now);
  sweepFilter.frequency.setValueAtTime(450, now);
  sweepFilter.frequency.exponentialRampToValueAtTime(2600, now + 0.9);
}

soundButton?.addEventListener("click", () => {
  if (soundEnabled) stopAmbientSound();
  else startAmbientSound().catch((error) => {
    console.error("Ambient audio could not start:", error);
    updateToast("Ambient audio could not start in this browser.");
  });
});

/* =========================================================
   HELP PANEL
========================================================= */

helpButton?.addEventListener("click", () => helpPanel?.classList.toggle("active"));
helpPanel?.addEventListener("click", (event) => {
  if (event.target === helpPanel || event.target.closest("[data-close-help]")) {
    helpPanel.classList.remove("active");
  }
});

/* =========================================================
   FRAME HOVER GLOW
========================================================= */

function updateFrameHover() {
  if (!controls.isLocked || modalOpen) {
    interactiveFrames.forEach((frame) => {
      const memory = frame.userData.memory;
      if (memory?.glow) memory.glow.material.opacity = 0;
      if (memory?.light) memory.light.intensity = 0;
    });
    renderer.domElement.style.cursor = "default";
    return;
  }

  raycaster.setFromCamera(CENTRE, camera);
  const hits = raycaster.intersectObjects(interactiveFrames, true);
  const hoveredRoot = hits.length ? hits[0].object.userData.frameRoot : null;

  interactiveFrames.forEach((frame) => {
    const memory = frame.userData.memory;
    if (!memory) return;
    const isHovered = frame === hoveredRoot;
    memory.glow.material.opacity = THREE.MathUtils.lerp(
      memory.glow.material.opacity, isHovered ? 0.3 : 0, 0.1
    );
    memory.light.intensity = THREE.MathUtils.lerp(
      memory.light.intensity, isHovered ? 4 : 0, 0.1
    );
    const targetScale = isHovered ? 1.02 : 1;
    frame.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
  });

  renderer.domElement.style.cursor = hoveredRoot ? "pointer" : "default";
}

/* =========================================================
   PARTICLE BURST ON DOORWAY CROSSING (gentler)
========================================================= */

function triggerParticleBurst(roomIndex) {
  const doorwayZ = ROOM_CENTRES[roomIndex] + ROOM_LENGTH / 2;
  const color = ROOM_DATA[roomIndex].particle;

  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.05 + Math.random() * 0.05),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
    );
    mesh.position.set(
      (Math.random() - 0.5) * (PORTAL_W - 1),
      1 + Math.random() * 5,
      doorwayZ + (Math.random() - 0.5) * 1.2
    );
    scene.add(mesh);

    burstParticles.push({
      mesh,
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 1.2,
        0.4 + Math.random() * 1.0,
        (Math.random() - 0.5) * 1.2
      ),
      life: 1
    });
  }
}

/* =========================================================
   ROOM 5 SILK PROGRESS
   0 at the room 5 entrance, 1 at the silk.
========================================================= */

function getRoom5Progress() {
  const z = camera.position.z;
  const t = (ROOM5_ENTRY_Z - z) / (ROOM5_ENTRY_Z - ROOM5_SILK_Z);
  return THREE.MathUtils.clamp(t, 0, 1);
}

/* =========================================================
   ANIMATION LOOP
========================================================= */

function updateMovement(delta) {
  if (!controls.isLocked || modalOpen) return;

  // Room 5 silk controller takes over camera motion past the threshold
  if (room5Silk?.isMovementLocked()) {
    velocity.set(0, 0, 0);
    return;
  }

  const speed = 55;
  velocity.x -= velocity.x * 10 * delta;
  velocity.z -= velocity.z * 10 * delta;

  direction.z = Number(movement.forward) - Number(movement.backward);
  direction.x = Number(movement.right) - Number(movement.left);
  direction.normalize();

  if (movement.forward || movement.backward) velocity.z -= direction.z * speed * delta;
  if (movement.left || movement.right) velocity.x -= direction.x * speed * delta;

  controls.moveRight(-velocity.x * delta);
  controls.moveForward(-velocity.z * delta);

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.2, 8.2);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.5, 5.5);
  camera.position.z = THREE.MathUtils.clamp(
    camera.position.z,
    -ROOM_SPACING * (ROOM_DATA.length - 1) - 9,
    9
  );
}

function updateRoom() {
  const nextRoom = getCurrentRoom();
  if (nextRoom !== activeRoom) {
    activeRoom = nextRoom;
    updateProgress();
    updateToast(ROOM_DATA[activeRoom].name);
    fovPulse = 1;
    triggerAudioSweep();
    triggerParticleBurst(activeRoom);
  }
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  updateMovement(delta);
  updateRoom();
  updateFrameHover();

  /* ---- room 5 silk: drive phases and the camera once in the last room ---- */
  if (room5Silk && activeRoom === ROOM5_INDEX) {
    room5Silk.update(delta, getRoom5Progress());
  }

  /* ---- ceiling, pillar, sparkle, silk animations ---- */
  ceilingUpdaters.forEach((fn) => fn(elapsed));

  /* ---- continuous fog/background blend between rooms ---- */
  const bg = roomColorAt(camera.position.z, "background");
  scene.background.copy(bg);
  scene.fog.color.copy(bg);

  /* ---- room-title reveal ---- */
  roomObjects.forEach((room, i) => {
    const target = i === activeRoom ? 1 : 0;
    room.titleSprite.material.opacity = THREE.MathUtils.lerp(
      room.titleSprite.material.opacity, target, 0.06
    );
    room.subtitleSprite.material.opacity = THREE.MathUtils.lerp(
      room.subtitleSprite.material.opacity, target * 0.75, 0.06
    );
  });

  /* ---- door veils ---- */
  veils.forEach(({ uniforms, portalZ, threshold }) => {
    uniforms.uTime.value = elapsed;

    const d = Math.abs(camera.position.z - portalZ);
    const visible = THREE.MathUtils.smoothstep(d, 1.0, 2.5);
    uniforms.uOpacity.value = visible * (0.85 + Math.sin(elapsed * 1.0) * 0.1);

    if (threshold.material) {
      threshold.material.opacity = 0.35 + Math.sin(elapsed * 1.6) * 0.1;
    }
  });

  /* ---- FOV pulse on room change ---- */
  if (fovPulse > 0.005) {
    fovPulse = Math.max(0, fovPulse - delta * 1.4);
    camera.fov = 70 + fovPulse * 4;
    camera.updateProjectionMatrix();
  } else if (camera.fov !== 70) {
    camera.fov = 70;
    camera.updateProjectionMatrix();
  }

  /* ---- burst particles ---- */
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const p = burstParticles[i];
    p.life -= delta * 1.0;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      burstParticles.splice(i, 1);
      continue;
    }
    p.mesh.position.addScaledVector(p.velocity, delta);
    p.velocity.y -= delta * 0.5;
    p.mesh.material.opacity = p.life;
    p.mesh.rotation.x += delta * 1.5;
    p.mesh.rotation.y += delta * 2;
  }

  /* ---- ambient floaters (slower) ---- */
  floatingObjects.forEach((item) => {
    item.object.position.y =
      item.baseY + Math.sin(elapsed * item.speed + item.phase) * 0.25;
    item.object.rotation.x += delta * 0.2;
    item.object.rotation.y += delta * 0.3;
  });

  /* ---- room light breathing, slower ---- */
  roomObjects.forEach((room, index) => {
    room.roomLight.intensity = 26 + Math.sin(elapsed * 0.4 + index) * 2.5;
  });

  renderer.render(scene, camera);
}

/* =========================================================
   RESIZE AND CLEANUP
========================================================= */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

window.addEventListener("beforeunload", () => {
  photoTextures.forEach((texture) => texture.dispose());
  burstParticles.forEach((p) => {
    p.mesh.geometry.dispose();
    p.mesh.material.dispose();
  });
  renderer.dispose();
});

/* =========================================================
   START
========================================================= */

updateProgress();
loadGalleryPhotos();
animate();
updateToast("Welcome to A Gallery of You 💗");