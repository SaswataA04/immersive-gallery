import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

/* =========================================================
   A GALLERY OF YOU — 5 ROOMS, 9 PHOTOGRAPHS
   Replace each "file" path with the path to your own photo.
========================================================= */

const PHOTO_SLOTS = [
  {
    file: "./assets/photos/room1-left.jpg",
    title: "The way you smile",
    description: "One of those little moments I wish I could keep forever.",
    room: 0,
    type: "wall",
    side: "left"
  },
  {
    file: "./assets/photos/room1-right.jpg",
    title: "Us, together",
    description: "A little memory of my favourite person to make memories with.",
    room: 0,
    type: "wall",
    side: "right"
  },
  {
    file: "./assets/photos/room2-left.jpg",
    title: "Simply you",
    description: "You, being effortlessly and beautifully you.",
    room: 1,
    type: "wall",
    side: "left"
  },
  {
    file: "./assets/photos/room2-right.jpg",
    title: "A little happiness",
    description: "Some moments just make everything feel lighter.",
    room: 1,
    type: "wall",
    side: "right"
  },
  {
    file: "./assets/photos/room3-left.jpg",
    title: "My favourite view",
    description: "Some views never get old. You're one of them.",
    room: 2,
    type: "wall",
    side: "left"
  },
  {
    file: "./assets/photos/room3-right.jpg",
    title: "One for the memories",
    description: "I hope we make a thousand more moments like this.",
    room: 2,
    type: "wall",
    side: "right"
  },
  {
    file: "./assets/photos/room4-left.jpg",
    title: "Our little universe",
    description: "Wherever we are, it's a little more special together.",
    room: 3,
    type: "wall",
    side: "left"
  },
  {
    file: "./assets/photos/room4-right.jpg",
    title: "A moment together",
    description: "Every ordinary day becomes special with you.",
    room: 3,
    type: "wall",
    side: "right"
  },
  {
    file: "./assets/photos/room5-roof.jpg",
    title: "Always and forever",
    description: "The best is still unwritten, and I want to write it with you.",
    room: 4,
    type: "roof"
  }
];

const ROOM_DATA = [
  {
    name: "The Beginning",
    subtitle: "Every story has a beginning",
    color: 0xffb8d8,
    background: 0x100d25,
    light: 0xff8fc8,
    accent: 0xffc5e2,
    particle: 0xffb8d8
  },
  {
    name: "The Little Things",
    subtitle: "The details that make you, you",
    color: 0xd9b8ff,
    background: 0x100d28,
    light: 0xb88cff,
    accent: 0xe0c7ff,
    particle: 0xc7a5ff
  },
  {
    name: "Our Memories",
    subtitle: "A collection of moments",
    color: 0xffd7a8,
    background: 0x1a1028,
    light: 0xffb56e,
    accent: 0xffdfb8,
    particle: 0xffd2a0
  },
  {
    name: "To Be Continued",
    subtitle: "The best is still unwritten",
    color: 0xb9e5ff,
    background: 0x0b1729,
    light: 0x83caff,
    accent: 0xc8eaff,
    particle: 0x9bdcff
  },
  {
    name: "Forever",
    subtitle: "Some stories never end",
    color: 0xfff0b8,
    background: 0x14102a,
    light: 0xfff0b0,
    accent: 0xfff3cc,
    particle: 0xffe9a8
  }
];

const ROOM_SPACING = 22;
const ROOM_WIDTH = 20;
const ROOM_LENGTH = 22;
const ROOM_HEIGHT = 11;
const ROOM_CENTRES = ROOM_DATA.map((_, index) => -index * ROOM_SPACING);

const WALL_X = 9.55;          // distance of wall frames from the centre line
const WALL_CENTRE_Y = 3.8;    // height of wall frame centres
const FRAME_MAX_WIDTH = 4.6;  // largest frame width allowed
const FRAME_MAX_HEIGHT = 4.2; // largest frame height allowed
const FRAME_EDGE = 0.12;
const FRAME_DEPTH = 0.15;

// Rotate the roof photo inside its plane if it appears upside down. Use 0, Math.PI / 2, Math.PI, or -Math.PI / 2.
const ROOF_PHOTO_ROTATION = 0;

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

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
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

let activeRoom = 0;
let soundEnabled = false;
let audioContext = null;
let masterGain = null;
let modalOpen = false;
let isEntering = false;

const movement = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false
};

const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

/* =========================================================
   LIGHTING
========================================================= */

scene.add(new THREE.AmbientLight(0xc8b8ff, 0.8));

const mainLight = new THREE.DirectionalLight(0xffe8f6, 1.2);
mainLight.position.set(0, 10, 5);
scene.add(mainLight);

const purpleLight = new THREE.PointLight(0x9b6dff, 35, 55);
purpleLight.position.set(0, 6, -18);
scene.add(purpleLight);

const pinkLight = new THREE.PointLight(0xff8acb, 25, 45);
pinkLight.position.set(-5, 4, 0);
scene.add(pinkLight);

/* =========================================================
   MATERIALS AND HELPERS
========================================================= */

const materials = {
  wall: new THREE.MeshStandardMaterial({
    color: 0x211a3b,
    roughness: 0.8,
    metalness: 0.12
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
  context.shadowBlur = 24;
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

// Fits the photo's own aspect ratio inside the maximum frame size.
// A 1:1 photo gives a square frame, a 16:9 photo gives a 16:9 frame, and so on.
function fitFrameSize(aspect) {
  let height = FRAME_MAX_HEIGHT;
  let width = height * aspect;

  if (width > FRAME_MAX_WIDTH) {
    width = FRAME_MAX_WIDTH;
    height = width / aspect;
  }

  return { width, height };
}

/* =========================================================
   ROOMS
========================================================= */

function createRoom(index) {
  const data = ROOM_DATA[index];
  const centreZ = ROOM_CENTRES[index];
  const isLastRoom = index === ROOM_DATA.length - 1;

  const group = new THREE.Group();
  group.position.z = centreZ;
  scene.add(group);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_LENGTH),
    new THREE.MeshStandardMaterial({
      color: data.background,
      roughness: 0.48,
      metalness: 0.2
    })
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  makeBox(ROOM_WIDTH, 0.35, ROOM_LENGTH, materials.ceiling, 0, ROOM_HEIGHT, 0, group);

  // Side walls
  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, materials.wall, -ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);
  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, materials.wall, ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);

  // Back wall (+Z end): closed for the first room, open passage for the others
  if (index === 0) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, materials.wall, 0, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
  } else {
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, -6.25, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, 6.25, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
    makeBox(5, 3.2, 0.35, materials.wall, 0, ROOM_HEIGHT - 1.6, ROOM_LENGTH / 2, group);
  }

  // Front wall (-Z end): closed for the last room, open passage for the others
  if (isLastRoom) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, materials.wall, 0, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
  } else {
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, -6.25, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, 6.25, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
    makeBox(5, 3.2, 0.35, materials.wall, 0, ROOM_HEIGHT - 1.6, -ROOM_LENGTH / 2, group);
  }

  // Decorative floor borders
  const borderMaterial = new THREE.MeshStandardMaterial({
    color: data.accent,
    emissive: data.light,
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3
  });
  makeBox(0.12, 0.06, ROOM_LENGTH - 0.5, borderMaterial, -9.2, 0.04, 0, group);
  makeBox(0.12, 0.06, ROOM_LENGTH - 0.5, borderMaterial, 9.2, 0.04, 0, group);

  // Room title and subtitle at the far end
  const titleSprite = makeTextSprite(data.name, {
    size: 62,
    width: 9,
    height: 2.2,
    color: "#fff0fb",
    glow: "#d7a5ff"
  });
  titleSprite.position.set(0, 7.2, -7.8);
  group.add(titleSprite);

  const subtitleSprite = makeTextSprite(data.subtitle, {
    size: 30,
    width: 8,
    height: 1.1,
    color: "#d8c7e8",
    glow: "#b28cff"
  });
  subtitleSprite.position.set(0, 6.1, -7.8);
  group.add(subtitleSprite);

  // Ceiling ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.025, 8, 80),
    new THREE.MeshBasicMaterial({
      color: data.accent,
      transparent: true,
      opacity: 0.34
    })
  );
  ring.position.set(0, 9.8, 0);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // Room light
  const roomLight = new THREE.PointLight(data.light, 35, 28);
  roomLight.position.set(0, 6.5, 0);
  group.add(roomLight);

  // Floating crystals
  for (let i = 0; i < 8; i++) {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12 + Math.random() * 0.16),
      new THREE.MeshStandardMaterial({
        color: data.particle,
        emissive: data.light,
        emissiveIntensity: 0.7,
        metalness: 0.45,
        roughness: 0.25
      })
    );
    crystal.position.set(
      (Math.random() - 0.5) * 14,
      1.5 + Math.random() * 6,
      (Math.random() - 0.5) * 15
    );
    group.add(crystal);

    floatingObjects.push({
      object: crystal,
      baseY: crystal.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.5
    });
  }

  roomObjects.push({ group, centreZ, data, roomLight });
}

ROOM_DATA.forEach((_, index) => createRoom(index));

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
  ctx.lineWidth = 5;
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

// Wall frame: its size comes from the photo's own aspect ratio.
function createWallFrame(slot, texture) {
  const roomData = ROOM_DATA[slot.room];
  const { width, height } = fitFrameSize(getTextureAspect(texture));

  const group = new THREE.Group();

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0xe0c08b,
    metalness: 0.78,
    roughness: 0.25
  });

  const backingMaterial = new THREE.MeshStandardMaterial({
    color: 0x171225,
    roughness: 0.65
  });

  const glowMaterial = new THREE.MeshBasicMaterial({
    color: roomData.accent,
    transparent: true,
    opacity: 0
  });

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.65, height + 0.65),
    glowMaterial
  );
  glow.position.z = -0.09;
  group.add(glow);

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.25, height + 0.25, 0.22),
    backingMaterial
  );
  backing.position.z = -0.03;
  group.add(backing);

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(width + FRAME_EDGE * 2, FRAME_EDGE, FRAME_DEPTH),
    frameMaterial
  );
  top.position.y = height / 2 + FRAME_EDGE / 2;
  group.add(top);

  const bottom = top.clone();
  bottom.position.y = -height / 2 - FRAME_EDGE / 2;
  group.add(bottom);

  const left = new THREE.Mesh(
    new THREE.BoxGeometry(FRAME_EDGE, height, FRAME_DEPTH),
    frameMaterial
  );
  left.position.x = -width / 2 - FRAME_EDGE / 2;
  group.add(left);

  const right = left.clone();
  right.position.x = width / 2 + FRAME_EDGE / 2;
  group.add(right);

  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    })
  );
  photo.position.z = 0.09;
  group.add(photo);

  const label = makeTextSprite(slot.title, {
    size: 27,
    width: 4.2,
    height: 0.8,
    color: "#f8e8d2",
    glow: "#d7b47b"
  });
  label.position.set(0, -height / 2 - 0.85, 0.12);
  group.add(label);

  const centreZ = ROOM_CENTRES[slot.room];

  if (slot.side === "left") {
    group.position.set(-WALL_X, WALL_CENTRE_Y, centreZ);
    group.rotation.y = Math.PI / 2;
  } else {
    group.position.set(WALL_X, WALL_CENTRE_Y, centreZ);
    group.rotation.y = -Math.PI / 2;
  }

  scene.add(group);

  const light = new THREE.PointLight(roomData.light, 0, 7);
  light.position.copy(group.position);
  scene.add(light);

  const memory = {
    title: slot.title,
    description: slot.description,
    imageUrl: slot.file,
    room: slot.room,
    glow,
    light
  };

  group.userData.memory = memory;
  group.traverse((child) => {
    child.userData.frameRoot = group;
  });

  interactiveFrames.push(group);
}

// Roof photo: no frame, spread across the fifth room's ceiling, cropped to fill it.
function createRoofPhoto(slot, texture) {
  const roomObject = roomObjects[slot.room];
  if (!roomObject) return;

  const areaWidth = ROOM_WIDTH - 1;
  const areaLength = ROOM_LENGTH - 1;
  const areaAspect = areaWidth / areaLength;
  const imageAspect = getTextureAspect(texture);

  // Cover-fit: fill the whole ceiling without stretching the photo.
  if (imageAspect > areaAspect) {
    texture.repeat.set(areaAspect / imageAspect, 1);
  } else {
    texture.repeat.set(1, imageAspect / areaAspect);
  }
  texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
  texture.needsUpdate = true;

  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(areaWidth, areaLength),
    new THREE.MeshBasicMaterial({ map: texture })
  );

  roof.rotation.x = Math.PI / 2;
  roof.rotation.z = ROOF_PHOTO_ROTATION;
  roof.position.set(0, ROOM_HEIGHT - 0.25, 0);
  roomObject.group.add(roof);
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
  if (event.key === "Escape" && modalOpen) {
    closeMemory();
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

  if (progressFill) {
    progressFill.style.width = `${((activeRoom + 1) / total) * 100}%`;
  }
}

let toastTimer = null;

function updateToast(message) {
  if (!toastElement) return;

  toastElement.textContent = message;
  toastElement.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastElement.classList.remove("show");
  }, 3500);
}

/* =========================================================
   MOVEMENT AND POINTER LOCK
========================================================= */

const KEY_MAP = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "backward",
  ArrowDown: "backward",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "sprint",
  ShiftRight: "sprint"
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

  if (!modalOpen) {
    updateToast("Mouse released. Click the gallery to continue exploring.");
  }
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

  if (!modalOpen && !isEntering) {
    controls.lock();
  }
});

/* =========================================================
   AMBIENT SOUND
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
    masterGain.connect(audioContext.destination);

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

soundButton?.addEventListener("click", () => {
  if (soundEnabled) {
    stopAmbientSound();
  } else {
    startAmbientSound().catch((error) => {
      console.error("Ambient audio could not start:", error);
      updateToast("Ambient audio could not start in this browser.");
    });
  }
});

/* =========================================================
   HELP PANEL
========================================================= */

helpButton?.addEventListener("click", () => {
  helpPanel?.classList.toggle("active");
});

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
      memory.glow.material.opacity,
      isHovered ? 0.42 : 0,
      0.12
    );

    memory.light.intensity = THREE.MathUtils.lerp(
      memory.light.intensity,
      isHovered ? 8 : 0,
      0.12
    );

    const targetScale = isHovered ? 1.025 : 1;
    frame.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
  });

  renderer.domElement.style.cursor = hoveredRoot ? "pointer" : "default";
}

/* =========================================================
   ANIMATION LOOP
========================================================= */

function updateMovement(delta) {
  if (!controls.isLocked || modalOpen) return;

<<<<<<< HEAD
  // Faster default walking, with a stronger sprint boost.
  const speed = movement.sprint ? 17 : 10;
=======
  const speed = 55;
>>>>>>> e81fff4 (push2)

  velocity.x -= velocity.x * 10 * delta;
  velocity.z -= velocity.z * 10 * delta;

  direction.z = Number(movement.forward) - Number(movement.backward);
  direction.x = Number(movement.right) - Number(movement.left);
  direction.normalize();

  if (movement.forward || movement.backward) {
    velocity.z -= direction.z * speed * delta;
  }

  if (movement.left || movement.right) {
    velocity.x -= direction.x * speed * delta;
  }

  controls.moveRight(-velocity.x * delta);
  controls.moveForward(-velocity.z * delta);

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.2, 8.2);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.5, 5.5);

  // Keep the visitor inside the corridor of all rooms.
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

    const room = ROOM_DATA[activeRoom];
    scene.fog.color.setHex(room.background);
    scene.background.setHex(room.background);

    updateToast(room.name);
  }
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  updateMovement(delta);
  updateRoom();
  updateFrameHover();

  floatingObjects.forEach((item) => {
    item.object.position.y =
      item.baseY + Math.sin(elapsed * item.speed + item.phase) * 0.3;
    item.object.rotation.x += delta * 0.35;
    item.object.rotation.y += delta * 0.55;
  });

  roomObjects.forEach((room, index) => {
    room.roomLight.intensity = 30 + Math.sin(elapsed * 0.7 + index) * 4;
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
  renderer.dispose();
});

/* =========================================================
   START
========================================================= */

updateProgress();
loadGalleryPhotos();
animate();
updateToast("Welcome to A Gallery of You 💗");