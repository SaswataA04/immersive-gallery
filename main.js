
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

/* =========================================
   1. INITIAL SETUP
========================================= */

const sceneContainer = document.querySelector('#scene');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#100d20');
scene.fog = new THREE.FogExp2('#100d20', 0.025);

const camera = new THREE.PerspectiveCamera(
  72,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);

camera.position.set(0, 1.65, 7);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

sceneContainer.appendChild(renderer.domElement);

const controls = new PointerLockControls(
  camera,
  renderer.domElement
);

const clock = new THREE.Clock();

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(0, 0);

let entered = false;
let currentRoom = 0;

const keys = {};
const interactiveFrames = [];

const roomCenters = [0, -18, -36, -54];

const roomNames = [
  'The First Light',
  'Little Constellations',
  'Our Favourite Moments',
  'A Place to Stay'
];

/* =========================================
   2. MATERIALS
========================================= */

const materials = {

  floor: new THREE.MeshStandardMaterial({
    color: 0x211832,
    roughness: 0.7
  }),

  wall: new THREE.MeshStandardMaterial({
    color: 0x241a38,
    roughness: 0.9
  }),

  trim: new THREE.MeshStandardMaterial({
    color: 0x8e6eb2,
    metalness: 0.7,
    roughness: 0.3
  }),

  gold: new THREE.MeshStandardMaterial({
    color: 0xf2d9a1,
    emissive: 0x8b5b24,
    emissiveIntensity: 0.4,
    metalness: 0.7,
    roughness: 0.3
  }),

  dark: new THREE.MeshStandardMaterial({
    color: 0x100b1b
  })
};

/* =========================================
   3. HELPER FUNCTIONS
========================================= */

function addBox(
  width,
  height,
  depth,
  material,
  x,
  y,
  z,
  parent = scene
) {

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  mesh.position.set(x, y, z);

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  parent.add(mesh);

  return mesh;
}

function addLight(
  color,
  intensity,
  x,
  y,
  z,
  distance = 15,
  parent = scene
) {

  const light = new THREE.PointLight(
    color,
    intensity,
    distance
  );

  light.position.set(x, y, z);
  light.castShadow = true;

  parent.add(light);

  return light;
}

/* =========================================
   4. ENVIRONMENT LIGHTING
========================================= */

scene.add(
  new THREE.AmbientLight(0xaaa0d5, 0.7)
);

const mainLight = new THREE.DirectionalLight(
  0xffe6ff,
  1.1
);

mainLight.position.set(5, 10, 5);
mainLight.castShadow = true;

scene.add(mainLight);

const purpleLight = new THREE.PointLight(
  0x8f51ff,
  2,
  45
);

purpleLight.position.set(0, 5, -20);
scene.add(purpleLight);

/* =========================================
   5. STAR PARTICLES
========================================= */

function createStarField() {

  const count = 1200;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {

    positions[i * 3] =
      (Math.random() - 0.5) * 90;

    positions[i * 3 + 1] =
      Math.random() * 20 + 1;

    positions[i * 3 + 2] =
      -Math.random() * 85 + 10;
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  const material = new THREE.PointsMaterial({
    color: 0xe8d9ff,
    size: 0.06,
    transparent: true,
    opacity: 0.85
  });

  const stars = new THREE.Points(
    geometry,
    material
  );

  scene.add(stars);

  return stars;
}

const stars = createStarField();

/* =========================================
   6. FLOATING CRYSTALS
========================================= */

const floatingObjects = [];

function createCrystals(parent) {

  for (let i = 0; i < 12; i++) {

    const geometry = new THREE.OctahedronGeometry(
      0.15 + Math.random() * 0.25
    );

    const material = new THREE.MeshStandardMaterial({
      color: 0xc6a4ff,
      emissive: 0x59358c,
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.2
    });

    const crystal = new THREE.Mesh(
      geometry,
      material
    );

    crystal.position.set(
      (Math.random() - 0.5) * 13,
      1.5 + Math.random() * 4,
      -6 + Math.random() * 12
    );

    crystal.rotation.set(
      Math.random() * 3,
      Math.random() * 3,
      Math.random() * 3
    );

    crystal.userData.floatOffset = Math.random() * 10;

    parent.add(crystal);
    floatingObjects.push(crystal);
  }
}

/* =========================================
   7. ROOM TITLE PLAQUES
========================================= */

function createTextPlaque(index, parent) {

  const canvas = document.createElement('canvas');

  canvas.width = 1024;
  canvas.height = 256;

  const ctx = canvas.getContext('2d');

  ctx.textAlign = 'center';

  ctx.fillStyle = '#f1dcae';
  ctx.font = '24px Arial';

  ctx.fillText(
    `ROOM 0${index + 1}`,
    512,
    80
  );

  ctx.fillStyle = '#fff3ff';
  ctx.font = 'italic 64px Georgia';

  ctx.fillText(
    roomNames[index],
    512,
    166
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.4),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true
    })
  );

  plaque.position.set(0, 5.1, 7.1);

  parent.add(plaque);
}

/* =========================================
   8. BUILD FOUR CONNECTED ROOMS
========================================= */

function createRoom(index, zPosition) {

  const group = new THREE.Group();

  group.position.z = zPosition;

  scene.add(group);

  const width = 18;
  const length = 18;
  const height = 8;

  // Floor

  addBox(
    width, 0.35, length,
    materials.floor,
    0, -0.2, 0,
    group
  );

  // Side walls

  addBox(
    0.28, height, length,
    materials.wall,
    -width / 2, height / 2, 0,
    group
  );

  addBox(
    0.28, height, length,
    materials.wall,
    width / 2, height / 2, 0,
    group
  );

  // Ceiling border

  addBox(
    width, 0.3, 0.35,
    materials.trim,
    0, height, -length / 2,
    group
  );

  // Decorative ceiling rings

  for (let j = 0; j < 3; j++) {

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(
        2.4 + j * 0.65,
        0.018,
        8,
        100
      ),

      new THREE.MeshBasicMaterial({
        color: j === 1 ? 0xe8c8ff : 0x8d71b6,
        transparent: true,
        opacity: 0.65
      })
    );

    ring.rotation.x = Math.PI / 2;

    ring.position.set(
      0,
      6.8 - j * 0.45,
      -4 + j * 4
    );

    group.add(ring);
  }

  // Glowing portal

  const portal = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.055, 12, 100),

    new THREE.MeshStandardMaterial({
      color: 0xd9b8ff,
      emissive: 0x9a5bff,
      emissiveIntensity: 2,
      metalness: 0.3,
      roughness: 0.2
    })
  );

  portal.position.set(0, 2.5, -7.5);

  group.add(portal);

  // Room lighting

  addLight(
    0xa56cff, 2.5,
    0, 4, -5, 17,
    group
  );

  addLight(
    0xffd99b, 1.6,
    -5, 4, 0, 13,
    group
  );

  addLight(
    0x9c7aff, 1.6,
    5, 4, -2, 13,
    group
  );

  createCrystals(group);

  createTextPlaque(index, group);

  return group;
}

const rooms = roomCenters.map(
  (z, index) => createRoom(index, z)
);

/* =========================================
   9. PHOTO PLACEHOLDERS
========================================= */

function createPlaceholder(index) {

  const canvas = document.createElement('canvas');

  canvas.width = 600;
  canvas.height = 760;

  const ctx = canvas.getContext('2d');

  const palettes = [
    ['#d8b8f2', '#6b4b91', '#211b3c'],
    ['#f2c7dc', '#8d6099', '#27203f'],
    ['#b5d5e7', '#6175a4', '#28203f'],
    ['#f0d5a7', '#9872a8', '#29203f']
  ];

  const colors = palettes[index % palettes.length];

  const gradient = ctx.createLinearGradient(
    0, 0, 600, 760
  );

  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.5, colors[1]);
  gradient.addColorStop(1, colors[2]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 600, 760);

  for (let i = 0; i < 40; i++) {

    ctx.beginPath();

    ctx.arc(
      Math.random() * 600,
      Math.random() * 760,
      Math.random() * 2 + 1,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = Math.random() * 0.6;
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffffcc';
  ctx.font = 'italic 38px Georgia';

  ctx.fillText(
    'your photo here',
    300,
    380
  );

  ctx.font = '18px Arial';

  ctx.fillText(
    'ADD A MEMORY',
    300,
    425
  );

  const texture = new THREE.CanvasTexture(canvas);

  texture.colorSpace = THREE.SRGBColorSpace;

  return texture;
}

/* =========================================
   10. CREATE INTERACTIVE PHOTO FRAMES
========================================= */

function createPhotoFrame(options) {

  const {
    texture,
    title,
    description,
    position,
    rotationY = 0,
    imageUrl = null
  } = options;

  const group = new THREE.Group();

  group.position.set(...position);
  group.rotation.y = rotationY;

  scene.add(group);

  const width = 2.25;
  const height = 2.85;

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0xb18acb,
    metalness: 0.8,
    roughness: 0.25,
    emissive: 0x39224f,
    emissiveIntensity: 0.5
  });

  // Back panel

  addBox(
    width + 0.22,
    height + 0.22,
    0.13,
    materials.dark,
    0, 0, 0,
    group
  );

  // Frame edges

  addBox(
    width + 0.18, 0.09, 0.18,
    frameMaterial,
    0, height / 2 + 0.08, 0.02,
    group
  );

  addBox(
    width + 0.18, 0.09, 0.18,
    frameMaterial,
    0, -height / 2 - 0.08, 0.02,
    group
  );

  addBox(
    0.09, height + 0.18, 0.18,
    frameMaterial,
    -width / 2 - 0.045, 0, 0.02,
    group
  );

  addBox(
    0.09, height + 0.18, 0.18,
    frameMaterial,
    width / 2 + 0.045, 0, 0.02,
    group
  );

  // Photograph

  const image = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: texture
    })
  );

  image.position.z = 0.085;

  group.add(image);

  // Purple aura

  const aura = new THREE.Mesh(
    new THREE.PlaneGeometry(
      width + 0.8,
      height + 0.8
    ),

    new THREE.MeshBasicMaterial({
      color: 0xb991ff,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );

  aura.position.z = -0.09;

  group.add(aura);

  // Frame spotlight

  const light = new THREE.PointLight(
    0xc7a1ff,
    1.3,
    5
  );

  light.position.set(0, 1.7, 1.1);

  group.add(light);

  group.userData = {
    title,
    description,
    imageUrl
  };

  interactiveFrames.push(group);

  return group;
}

/* =========================================
   11. ADD STARTER PHOTOGRAPHS
========================================= */

const memories = [

  [
    'The way your smile changes a room',
    'A little reminder that ordinary days can be beautiful.'
  ],

  [
    'A favourite kind of sunshine',
    'If I could frame a feeling, it might look a little like this.'
  ],

  [
    'A moment I would replay',
    'Some memories feel like they were made of stardust.'
  ],

  [
    'My favourite place',
    'Not a place on a map. Just wherever you are.'
  ],

  [
    'The little things',
    'The details I hope I never stop noticing.'
  ],

  [
    'Us, in our own universe',
    'Two people, a thousand tiny stories.'
  ],

  [
    'A day worth keeping',
    'A pocket-sized piece of forever.'
  ],

  [
    'Still my favourite view',
    'Some things never get old.'
  ]

];

function seedPhotos() {

  for (let i = 0; i < 8; i++) {

    const room = Math.floor(i / 2);

    const isLeft = i % 2 === 0;

    const x = isLeft ? -5.05 : 5.05;

    const z = roomCenters[room] - 4.5;

    createPhotoFrame({

      texture: createPlaceholder(i),

      title: memories[i][0],

      description: memories[i][1],

      position: [x, 2.5, z],

      rotationY: isLeft
        ? Math.PI / 2
        : -Math.PI / 2

    });

  }
}

seedPhotos();

/* =========================================
   12. MEMORY POPUP
========================================= */

const modal = document.querySelector('#memoryModal');

function openMemory(frame) {

  const data = frame.userData;

  const image = document.querySelector('#modalImage');

  if (data.imageUrl) {

    image.src = data.imageUrl;
    image.style.display = 'block';

  } else {

    image.removeAttribute('src');
    image.style.display = 'none';

  }

  document.querySelector('#modalTitle').textContent =
    data.title;

  document.querySelector('#modalDescription').textContent =
    data.description;

  modal.classList.add('open');

  controls.unlock();
}

function closeMemory() {

  modal.classList.remove('open');
}

document.querySelector('#closeModal')
  .addEventListener('click', closeMemory);

/* =========================================
   13. PHOTO UPLOAD
========================================= */

const photoInput = document.querySelector('#photoInput');

document.querySelector('#uploadButton')
  .addEventListener('click', () => {
    photoInput.click();
  });

function showToast(message) {

  const toast = document.querySelector('#toast');

  toast.textContent = message;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

function addUploadedPhoto(file, index) {

  const url = URL.createObjectURL(file);

  const loader = new THREE.TextureLoader();

  loader.load(url, texture => {

    texture.colorSpace = THREE.SRGBColorSpace;

    const left = index % 2 === 0;

    const frame = createPhotoFrame({

      texture,

      title: file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]/g, ' '),

      description:
        'A memory you chose to bring into this little universe.',

      position: [
        left ? -5.05 : 5.05,
        2.5,
        roomCenters[currentRoom] - 1 - Math.floor(index / 2) * 2
      ],

      rotationY: left
        ? Math.PI / 2
        : -Math.PI / 2,

      imageUrl: url

    });

    frame.userData.ownedUrl = url;

    showToast('Your memory found a place in the gallery ✧');

  }, undefined, () => {

    URL.revokeObjectURL(url);
    showToast('Unable to load this photograph.');

  });
}

photoInput.addEventListener('change', event => {

  [...event.target.files].forEach((file, index) => {

    if (file.type.startsWith('image/')) {
      addUploadedPhoto(file, index);
    }

  });

  event.target.value = '';

});

/* =========================================
   14. AMBIENT SOUND GENERATOR
========================================= */



/* 

let audioContext = null;
let masterGain = null;
let audioEnabled = false;

function startAmbient() {

  if (!audioContext) {

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    audioContext = new AudioContextClass();

    masterGain = audioContext.createGain();

    masterGain.gain.value = 0;

    masterGain.connect(audioContext.destination);

    // Original synthesized ambient chord

    const frequencies = [
      110,
      164.81,
      220,
      329.63
    ];

    frequencies.forEach((frequency, index) => {

      const oscillator = audioContext.createOscillator();

      const gain = audioContext.createGain();

      const filter = audioContext.createBiquadFilter();

      oscillator.type = index === 0
        ? 'sine'
        : 'triangle';

      oscillator.frequency.value = frequency;

      filter.type = 'lowpass';
      filter.frequency.value = 650;

      gain.gain.value = [
        0.25,
        0.10,
        0.07,
        0.035
      ][index];

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      oscillator.start();

    });

    // Gentle breathing modulation

    const lfo = audioContext.createOscillator();

    const lfoGain = audioContext.createGain();

    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 30;

    lfo.connect(lfoGain);
    lfoGain.connect(masterGain.gain);

    lfo.start();

  }

  audioContext.resume();

  audioEnabled = true;

  masterGain.gain.cancelScheduledValues(
    audioContext.currentTime
  );

  masterGain.gain.setTargetAtTime(
    0.12,
    audioContext.currentTime,
    2
  );

  document.querySelector('#soundButton').textContent = '♫';
}

function toggleSound() {

  if (!audioContext || !audioEnabled) {

    startAmbient();

    return;
  }

  audioEnabled = false;

  masterGain.gain.setTargetAtTime(
    0,
    audioContext.currentTime,
    0.5
  );

  document.querySelector('#soundButton').textContent = '♪';
}

document.querySelector('#soundButton')
  .addEventListener('click', toggleSound);
  
  
  
  
  
  */



  

/* =========================================
   15. ENTER THE GALLERY
========================================= */

document.querySelector('#enterButton')
  .addEventListener('click', () => {

    entered = true;

    document.querySelector('#intro')
      .classList.add('leaving');

    startAmbient();

    camera.position.set(0, 1.65, 7);

    camera.lookAt(0, 1.65, -5);

    setTimeout(() => {

      controls.lock();

    }, 700);

  });

/* =========================================
   16. HELP PANEL
========================================= */

const helpPanel = document.querySelector('#helpPanel');

document.querySelector('#helpButton')
  .addEventListener('click', () => {

    helpPanel.classList.add('open');

    controls.unlock();

  });

document.querySelector('#closeHelp')
  .addEventListener('click', () => {

    helpPanel.classList.remove('open');

  });

/* =========================================
   17. POINTER LOCK
========================================= */

renderer.domElement.addEventListener('click', () => {

  if (!entered) return;

  if (modal.classList.contains('open')) return;

  if (helpPanel.classList.contains('open')) return;

  if (!controls.isLocked) {

    controls.lock();

  }

});

/* =========================================
   18. FRAME INTERACTION
========================================= */

renderer.domElement.addEventListener('pointerdown', () => {

  if (!entered || !controls.isLocked) return;

  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(
    interactiveFrames,
    true
  );

  if (hits.length > 0) {

    let object = hits[0].object;

    while (object && !object.userData.title) {
      object = object.parent;
    }

    if (object?.userData.title) {
      openMemory(object);
    }

  }

});

/* =========================================
   19. KEYBOARD MOVEMENT
========================================= */

window.addEventListener('keydown', event => {

  keys[event.code] = true;

});

window.addEventListener('keyup', event => {

  keys[event.code] = false;

});

window.addEventListener('blur', () => {

  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });

});

function updateMovement(delta) {

  if (!controls.isLocked) return;

  const speed =
    keys.ShiftLeft ? 7 : 4;

  if (keys.KeyW || keys.ArrowUp) {
    controls.moveForward(speed * delta);
  }

  if (keys.KeyS || keys.ArrowDown) {
    controls.moveForward(-speed * delta);
  }

  if (keys.KeyA || keys.ArrowLeft) {
    controls.moveRight(-speed * delta);
  }

  if (keys.KeyD || keys.ArrowRight) {
    controls.moveRight(speed * delta);
  }

  camera.position.y = THREE.MathUtils.lerp(
    camera.position.y,
    1.65,
    0.12
  );

  // Keep player inside gallery

  camera.position.x = THREE.MathUtils.clamp(
    camera.position.x,
    -7.5,
    7.5
  );

  camera.position.z = THREE.MathUtils.clamp(
    camera.position.z,
    -61,
    9
  );

  // Detect current room

  const room = Math.max(
    0,
    Math.min(
      3,
      Math.floor((8 - camera.position.z) / 18)
    )
  );

  if (room !== currentRoom) {

    currentRoom = room;

    updateRoomUI();

  }

}

/* =========================================
   20. UPDATE ROOM LABELS
========================================= */

function updateRoomUI() {

  const number = String(
    currentRoom + 1
  ).padStart(2, '0');

  document.querySelector('#roomNumber').textContent =
    `ROOM ${number}`;

  document.querySelector('#progressNumber').textContent =
    number;

  document.querySelector('#roomTitle').textContent =
    roomNames[currentRoom];

  document.querySelector('#progressFill').style.width =
    `${(currentRoom + 1) * 25}%`;

}

/* =========================================
   21. ANIMATION LOOP
========================================= */

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(
    clock.getDelta(),
    0.05
  );

  const time = clock.elapsedTime;

  updateMovement(delta);

  // Slow star movement

  stars.rotation.y =
    Math.sin(time * 0.025) * 0.04;

  // Floating crystal animations

  floatingObjects.forEach((object, index) => {

    const offset = object.userData.floatOffset;

    object.position.y +=
      Math.sin(time * 0.8 + offset) * 0.0008;

    object.rotation.x += 0.002;
    object.rotation.y += 0.003;

  });

  // Subtle floating photo frames

  interactiveFrames.forEach((frame, index) => {

    frame.position.y =
      2.5 + Math.sin(time * 0.8 + index) * 0.035;

  });

  renderer.render(scene, camera);

}

animate();

/* =========================================
   22. RESPONSIVE RESIZE
========================================= */

window.addEventListener('resize', () => {

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

});

/* =========================================
   23. ESCAPE HANDLING
========================================= */

window.addEventListener('keydown', event => {

  if (event.code === 'Escape') {

    closeMemory();

    helpPanel.classList.remove('open');

  }

});

updateRoomUI();
