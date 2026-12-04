import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

/* =========================================================
   A GALLERY OF YOU — VERSION 2
========================================================= */

const PHOTO_MANIFEST = [
  {
    file: "./assets/photos/her-1.jpg",
    title: "The way you smile",
    description: "One of those little moments I wish I could keep forever.",
    category: "her",
    room: 0
  },
  {
    file: "./assets/photos/her-2.jpg",
    title: "Simply you",
    description: "You, being effortlessly and beautifully you.",
    category: "her",
    room: 1
  },
  {
    file: "./assets/photos/her-3.jpg",
    title: "My favourite view",
    description: "Some views never get old. You're one of them.",
    category: "her",
    room: 2
  },
  {
    file: "./assets/photos/us-1.jpg",
    title: "Us, together",
    description: "A little memory of my favourite person to make memories with.",
    category: "us",
    room: 0
  },
  {
    file: "./assets/photos/us-2.jpg",
    title: "One for the memories",
    description: "I hope we make a thousand more moments like this.",
    category: "us",
    room: 2
  },
  {
    file: "./assets/photos/us-3.jpg",
    title: "Our little universe",
    description: "Wherever we are, it's a little more special together.",
    category: "us",
    room: 3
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
  }
];

const ROOM_SPACING = 22;
const ROOM_WIDTH = 20;
const ROOM_LENGTH = 22;
const ROOM_HEIGHT = 11;
const ROOM_CENTRES = [0, -22, -44, -66];

const $ = (selector) => document.querySelector(selector);

const sceneMount = $("#scene");
const intro = $("#intro");
const enterButton = $("#enterButton");
const memoryModal = $("#memoryModal");
const modalImage = $("#modalImage");
const uploadButton = $("#uploadButton");
const photoInput = $("#photoInput");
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
scene.background = new THREE.Color(0x100d25);
scene.fog = new THREE.FogExp2(0x100d25, 0.012);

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
// While pointer-locked the cursor is hidden and stuck, so we always aim from screen centre.
const CENTRE = new THREE.Vector2(0, 0);

const interactiveFrames = [];
const roomObjects = [];
const floatingObjects = [];
const photoTextures = [];
const objectUrls = [];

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
  floor: new THREE.MeshStandardMaterial({
    color: 0x17132c,
    roughness: 0.65,
    metalness: 0.25
  }),
  wall: new THREE.MeshStandardMaterial({
    color: 0x211a3b,
    roughness: 0.8,
    metalness: 0.12
  }),
  ceiling: new THREE.MeshStandardMaterial({
    color: 0x100d22,
    roughness: 0.9
  }),
  gold: new THREE.MeshStandardMaterial({
    color: 0xd7b47b,
    metalness: 0.75,
    roughness: 0.28
  }),
  darkFrame: new THREE.MeshStandardMaterial({
    color: 0x241b37,
    metalness: 0.55,
    roughness: 0.3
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

/* =========================================================
   FOUR DIFFERENT GALLERY ROOMS
========================================================= */

function createRoom(index) {
  const data = ROOM_DATA[index];
  const centreZ = ROOM_CENTRES[index];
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
  floor.position.y = 0;
  group.add(floor);

  makeBox(
    ROOM_WIDTH,
    0.35,
    ROOM_LENGTH,
    materials.ceiling,
    0,
    ROOM_HEIGHT,
    0,
    group
  );

  // Side walls.
  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, materials.wall, -ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);
  makeBox(0.35, ROOM_HEIGHT, ROOM_LENGTH, materials.wall, ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0, group);

  // The first room has a closed rear wall.
  // Other rooms have an open central passage at each end.
  if (index === 0) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, materials.wall, 0, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
  } else {
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, -6.25, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, 6.25, ROOM_HEIGHT / 2, ROOM_LENGTH / 2, group);
    makeBox(5, 3.2, 0.35, materials.wall, 0, ROOM_HEIGHT - 1.6, ROOM_LENGTH / 2, group);
  }

  // The last room has a closed front wall.
  if (index === ROOM_DATA.length - 1) {
    makeBox(ROOM_WIDTH, ROOM_HEIGHT, 0.35, materials.wall, 0, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
  } else {
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, -6.25, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
    makeBox(7.5, ROOM_HEIGHT, 0.35, materials.wall, 6.25, ROOM_HEIGHT / 2, -ROOM_LENGTH / 2, group);
    makeBox(5, 3.2, 0.35, materials.wall, 0, ROOM_HEIGHT - 1.6, -ROOM_LENGTH / 2, group);
  }

  // Decorative floor borders.
  const borderMaterial = new THREE.MeshStandardMaterial({
    color: data.accent,
    emissive: data.light,
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3
  });

  makeBox(0.12, 0.06, ROOM_LENGTH - 0.5, borderMaterial, -9.2, 0.04, 0, group);
  makeBox(0.12, 0.06, ROOM_LENGTH - 0.5, borderMaterial, 9.2, 0.04, 0, group);

  // Room title floating at the far end.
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

  // Ceiling ring.
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: data.accent,
    transparent: true,
    opacity: 0.34
  });

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.025, 8, 80),
    ringMaterial
  );

  ring.position.set(0, 9.8, 0);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // Room-specific light.
  const roomLight = new THREE.PointLight(data.light, 35, 28);
  roomLight.position.set(0, 6.5, 0);
  group.add(roomLight);

  // Floating decorative crystals.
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

  roomObjects.push({
    group,
    centreZ,
    data,
    roomLight
  });
}

ROOM_DATA.forEach((_, index) => createRoom(index));

/* =========================================================
   PHOTO FRAME CREATION
========================================================= */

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
  ctx.fillText("Your photograph will live here", 350, 550);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPhotoFrame({
  texture,
  title,
  description,
  room = 0,
  category = "memory",
  side = "left",
  zOffset = 0,
  imageUrl = null
}) {
  const roomData = ROOM_DATA[room] || ROOM_DATA[0];
  const frameGroup = new THREE.Group();

  const width = 3.05;
  const height = 3.8;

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
    opacity: 0.0
  });

  // Soft light behind the photograph.
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.65, height + 0.65),
    glowMaterial
  );

  glow.position.z = -0.09;
  frameGroup.add(glow);

  // Frame backing.
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.25, height + 0.25, 0.22),
    backingMaterial
  );

  backing.position.z = -0.03;
  frameGroup.add(backing);

  // Four frame edges.
  const edge = 0.12;
  const depth = 0.15;

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(width + edge * 2, edge, depth),
    frameMaterial
  );
  top.position.y = height / 2 + edge / 2;
  frameGroup.add(top);

  const bottom = top.clone();
  bottom.position.y = -height / 2 - edge / 2;
  frameGroup.add(bottom);

  const left = new THREE.Mesh(
    new THREE.BoxGeometry(edge, height, depth),
    frameMaterial
  );
  left.position.x = -width / 2 - edge / 2;
  frameGroup.add(left);

  const right = left.clone();
  right.position.x = width / 2 + edge / 2;
  frameGroup.add(right);

  // Photograph plane.
  const photoMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide
  });

  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    photoMaterial
  );

  photo.position.z = 0.09;
  frameGroup.add(photo);

  // Label below the frame.
  const label = makeTextSprite(title, {
    size: 27,
    width: 4.2,
    height: 0.8,
    color: "#f8e8d2",
    glow: "#d7b47b"
  });

  label.position.set(0, -height / 2 - 0.85, 0.12);
  frameGroup.add(label);

  // Position frame on a side wall.
  const centreZ = ROOM_CENTRES[room] + zOffset;

  if (side === "left") {
    frameGroup.position.set(-9.55, 3.6, centreZ);
    frameGroup.rotation.y = Math.PI / 2;
  } else {
    frameGroup.position.set(9.55, 3.6, centreZ);
    frameGroup.rotation.y = -Math.PI / 2;
  }

  scene.add(frameGroup);

  const frameData = {
    title,
    description,
    imageUrl,
    category,
    room,
    side,
    zOffset,
    texture,
    glow,
    photo,
    frameGroup
  };

  frameGroup.userData.memory = frameData;

  // Every child points back to the parent frame for raycasting.
  frameGroup.traverse((child) => {
    child.userData.frameRoot = frameGroup;
  });

  interactiveFrames.push(frameGroup);

  const frameLight = new THREE.PointLight(roomData.light, 0, 7);
  frameLight.position.copy(frameGroup.position);
  scene.add(frameLight);

  frameData.light = frameLight;

  return frameGroup;
}

/* =========================================================
   LOAD REAL PHOTOGRAPHS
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

function removePlaceholderFrames(roomIndex) {
  const placeholders = interactiveFrames.filter((frame) => {
    const memory = frame.userData.memory;
    return memory?.category === "placeholder" && memory.room === roomIndex;
  });

  placeholders.forEach((frame) => {
    const memory = frame.userData.memory;
    scene.remove(frame);
    if (memory?.light) scene.remove(memory.light);

    frame.traverse((child) => {
      child.geometry?.dispose();
      const materials = Array.isArray(child.material)
        ? child.material
        : child.material ? [child.material] : [];

      materials.forEach((material) => {
        if (child.isSprite && material.map) material.map.dispose();
        material.dispose();
      });
    });

    memory?.texture?.dispose();
    const index = interactiveFrames.indexOf(frame);
    if (index !== -1) interactiveFrames.splice(index, 1);
  });
}

async function loadGalleryPhotos() {
  let loadedCount = 0;
  const roomPhotoCounts = new Map();

  for (const photo of PHOTO_MANIFEST) {
    try {
      const texture = await loadTexture(photo.file);
      photoTextures.push(texture);
      removePlaceholderFrames(photo.room);

      const roomSlot = roomPhotoCounts.get(photo.room) || 0;
      roomPhotoCounts.set(photo.room, roomSlot + 1);

      createPhotoFrame({
        texture,
        title: photo.title,
        description: photo.description,
        room: photo.room,
        category: photo.category,
        side: roomSlot % 2 === 0 ? "left" : "right",
        zOffset: roomSlot % 2 === 0 ? -3.2 : 3.2,
        imageUrl: photo.file
      });

      loadedCount++;
    } catch (error) {
      console.info(`Optional sample photo unavailable: ${photo.file}`);
    }
  }

  updateToast(
    loadedCount
      ? `${loadedCount} photographs joined your gallery ✨`
      : "Your gallery is ready. Add your own photographs to begin."
  );
  updateProgress();
}

/* =========================================================
   PLACEHOLDER FRAMES
========================================================= */

function seedPhotos() {
  const placeholderMemories = [
    {
      title: "A favourite moment",
      description: "A space waiting for a memory.",
      room: 0,
      side: "left",
      zOffset: -3
    },
    {
      title: "A little happiness",
      description: "A space waiting for a memory.",
      room: 1,
      side: "right",
      zOffset: 3
    },
    {
      title: "A moment together",
      description: "A space waiting for a memory.",
      room: 2,
      side: "left",
      zOffset: -3
    },
    {
      title: "More to come",
      description: "The story is still being written.",
      room: 3,
      side: "right",
      zOffset: 3
    }
  ];

  placeholderMemories.forEach((memory, index) => {
    const texture = makePlaceholderTexture(
      memory.title,
      ["#ffb8d8", "#d9b8ff", "#ffd7a8", "#b9e5ff"][index]
    );

    createPhotoFrame({
      texture,
      title: memory.title,
      description: memory.description,
      room: memory.room,
      side: memory.side,
      zOffset: memory.zOffset,
      category: "placeholder"
    });
  });
}

seedPhotos();
loadGalleryPhotos();

/* =========================================================
   MEMORY MODAL
========================================================= */

const modalTitle = $("#modalTitle");
const modalDescription = $("#modalDescription");

function openMemory(frameGroup) {
  const memory = frameGroup.userData.memory;
  if (!memory || !memoryModal) return;

  modalOpen = true;
  controls.unlock();

  if (modalImage) {
    modalImage.src = memory.imageUrl || "";
    modalImage.alt = memory.title;
    modalImage.style.display = memory.category === "placeholder" ? "none" : "block";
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

  // Let the visitor choose when to recapture the mouse after closing.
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
   UPLOAD AND PERSIST PHOTOS WITH INDEXEDDB
========================================================= */

const DB_NAME = "GalleryOfYouDB";
const DB_STORE = "uploadedMemories";
let database = null;
let databasePromise = null;

function openDatabase() {
  if (database) return Promise.resolve(database);
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available."));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, {
          keyPath: "id",
          autoIncrement: true
        });
      }
    };

    request.onsuccess = () => {
      database = request.result;
      database.onversionchange = () => {
        database.close();
        database = null;
        databasePromise = null;
      };
      resolve(database);
    };

    request.onerror = () => {
      databasePromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error("The photo database is blocked by another tab."));
    };
  });

  return databasePromise;
}

async function saveUploadedMemory(file, title) {
  const db = database || await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DB_STORE, "readwrite");
    const store = transaction.objectStore(DB_STORE);

    store.add({
      title,
      description: "A memory added to this little gallery.",
      fileName: file.name,
      file,
      createdAt: Date.now()
    });

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error || new Error("Photo save failed."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo save was cancelled."));
  });
}

async function getUploadedMemories() {
  const db = database || await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(DB_STORE, "readonly");
    const request = transaction.objectStore(DB_STORE).getAll();
    let memories = [];

    request.onsuccess = () => {
      memories = request.result || [];
    };

    transaction.oncomplete = () => resolve(memories);
    transaction.onerror = () => reject(transaction.error || new Error("Could not read saved photos."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo read was cancelled."));
  });
}

function getNextUploadedPlacement() {
  const offsets = [-7, -3.5, 0, 3.5, 7];
  const roomOrder = [3, 2, 1, 0];

  for (const room of roomOrder) {
    for (let slot = 0; slot < offsets.length * 2; slot++) {
      const side = slot % 2 === 0 ? "left" : "right";
      const zOffset = offsets[Math.floor(slot / 2)];

      const occupied = interactiveFrames.some((frame) => {
        const memory = frame.userData.memory;
        return memory?.room === room &&
          memory.side === side &&
          Math.abs((memory.zOffset ?? 0) - zOffset) < 1.25;
      });

      if (!occupied) return { room, side, zOffset };
    }
  }

  return null;
}

async function restoreUploadedMemories() {
  try {
    const memories = await getUploadedMemories();

    for (const memory of memories) {
      const imageUrl = URL.createObjectURL(memory.file);
      objectUrls.push(imageUrl);

      try {
        const texture = await loadTexture(imageUrl);
        photoTextures.push(texture);

        const placement = getNextUploadedPlacement();
        if (!placement) {
          texture.dispose();
          photoTextures.pop();
          URL.revokeObjectURL(imageUrl);
          objectUrls.pop();
          updateToast("The gallery is full. Remove a memory before adding more.");
          break;
        }

        createPhotoFrame({
          texture,
          title: memory.title,
          description: memory.description,
          room: placement.room,
          category: "uploaded",
          side: placement.side,
          zOffset: placement.zOffset,
          imageUrl
        });
      } catch (error) {
        console.warn("Could not restore uploaded photo:", error);
        URL.revokeObjectURL(imageUrl);
        objectUrls.pop();
      }
    }

    if (memories.length) {
      updateToast(`${memories.length} saved memories checked 💗`);
    }
  } catch (error) {
    console.warn("Saved memories could not be restored:", error);
    updateToast("Saved photos could not be restored in this browser.");
  }
}

async function uploadPhotos(files) {
  const validFiles = Array.from(files).filter((file) =>
    file.type.startsWith("image/")
  );

  if (!validFiles.length) {
    updateToast("Please choose an image file.");
    return;
  }

  let addedCount = 0;

  for (const file of validFiles) {
    const placement = getNextUploadedPlacement();
    if (!placement) {
      updateToast("The gallery is full. It can hold up to 40 photographs.");
      break;
    }

    const title = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

    const imageUrl = URL.createObjectURL(file);

    try {
      const texture = await loadTexture(imageUrl);
      await saveUploadedMemory(file, title);

      photoTextures.push(texture);
      objectUrls.push(imageUrl);

      createPhotoFrame({
        texture,
        title,
        description: "A memory added to this little gallery.",
        room: placement.room,
        category: "uploaded",
        side: placement.side,
        zOffset: placement.zOffset,
        imageUrl
      });

      addedCount++;
    } catch (error) {
      console.error("Upload failed:", error);
      URL.revokeObjectURL(imageUrl);
      updateToast("A photo could not be added. Check storage space and try again.");
    }
  }

  if (addedCount) {
    updateToast(`${addedCount} photo(s) added to your gallery 💗`);
    updateProgress();
  }
}

uploadButton?.addEventListener("click", () => {
  photoInput?.click();
});

photoInput?.addEventListener("change", async (event) => {
  await uploadPhotos(event.target.files);
  event.target.value = "";
});

restoreUploadedMemories();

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
  const progressFill = $("#progressFill");

  if (roomNumber) roomNumber.textContent = String(activeRoom + 1).padStart(2, "0");
  if (roomTitle) roomTitle.textContent = ROOM_DATA[activeRoom].name;
  if (progressNumber) progressNumber.textContent = `${activeRoom + 1} / 4`;

  if (progressFill) {
    progressFill.style.width = `${((activeRoom + 1) / 4) * 100}%`;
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
    // Locked: click a photograph to open it.
    if (modalOpen) return;

    raycaster.setFromCamera(CENTRE, camera);
    const hits = raycaster.intersectObjects(interactiveFrames, true);

    if (hits.length) {
      const root = hits[0].object.userData.frameRoot;
      if (root) openMemory(root);
    }
    return;
  }

  // Unlocked: clicking the canvas re-captures the mouse.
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
  if (
    event.target === helpPanel ||
    event.target.closest("[data-close-help]")
  ) {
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

  // Faster default walking, with a stronger sprint boost.
  const speed = movement.sprint ? 17 : 10;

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

  // Keep the visitor inside the gallery's width and height.
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.2, 8.2);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.5, 5.5);

  // Keep the visitor within the four-room corridor.
  camera.position.z = THREE.MathUtils.clamp(
    camera.position.z,
    -ROOM_SPACING * 3 - 9,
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

  // Gentle pulsing room lights.
  roomObjects.forEach((room, index) => {
    room.roomLight.intensity = 30 + Math.sin(elapsed * 0.7 + index) * 4;
  });

  renderer.render(scene, camera);
}

animate();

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
  objectUrls.forEach((url) => URL.revokeObjectURL(url));
  database?.close();
  renderer.dispose();
});

/* =========================================================
   INITIAL UI
========================================================= */

updateProgress();
updateToast("Welcome to A Gallery of You 💗");