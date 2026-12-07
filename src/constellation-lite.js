import * as THREE from 'three';

const keys = ['memory', 'admiration', 'wish'];
const labels = [
  'Primera estrella de Orión: Alnitak',
  'Segunda estrella de Orión: Alnilam',
  'Tercera estrella de Orión: Mintaka',
];

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const base = ctx.createLinearGradient(0, 0, 0, 1024);
  base.addColorStop(0, '#070b19');
  base.addColorStop(.48, '#10172b');
  base.addColorStop(1, '#080d1d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 2048, 1024);

  ctx.save();
  ctx.translate(1024, 512);
  ctx.rotate(-.22);
  const veil = ctx.createLinearGradient(0, -450, 0, 450);
  veil.addColorStop(0, 'rgba(94,106,166,0)');
  veil.addColorStop(.36, 'rgba(103,111,178,.04)');
  veil.addColorStop(.5, 'rgba(171,151,207,.105)');
  veil.addColorStop(.67, 'rgba(95,119,174,.045)');
  veil.addColorStop(1, 'rgba(94,106,166,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(-1250, -480, 2500, 960);
  ctx.restore();

  let seed = 903152;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 5600; i += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = .28 + Math.pow(random(), 4) * 1.12;
    const alpha = .20 + random() * .52;
    const warm = random() > .94;
    ctx.beginPath();
    ctx.fillStyle = warm ? `rgba(255,226,192,${alpha})` : `rgba(219,229,255,${alpha})`;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

function makeStarGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? .42 : .19;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,240,199,.55)');
  glow.addColorStop(.18, 'rgba(221,204,255,.20)');
  glow.addColorStop(1, 'rgba(194,176,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function mountConstellation(container, onStar) {
  let renderer;
  let animationFrame = 0;
  let observer;
  let disposed = false;
  const discovered = new Set();
  const fallback = container.querySelector('.orion-first-paint');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(54, 1, .1, 180);
  camera.position.set(0, 0, 0);
  scene.add(camera);
  const constellationLayer = new THREE.Group();
  camera.add(constellationLayer);
  const texture = makeSkyTexture();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(110, 48, 32),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(sky);

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    texture?.dispose();
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', 'Cielo nocturno 360 con la constelación de Orión');
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  container.appendChild(renderer.domElement);

  const glowTexture = makeGlowTexture();
  const starGeometry = makeStarGeometry();
  const pickTargets = [];
  const sizes = container.getBoundingClientRect();
  const worldWidth = Math.max(13, 24 * (sizes.width / Math.max(sizes.height, 1)) * .72);
  const stars = [
    { x: 0, y: 3.4, color: '#e3e5ff', size: .7 },
    { x: -2.9, y: 2.15, color: '#ffc18e', size: .94 },
    { x: 2.8, y: 2.28, color: '#c7dcff', size: .68 },
    { x: -2.28, y: -2.85, color: '#c8dcff', size: .82 },
    { x: 2.16, y: -2.5, color: '#dce4ff', size: .62 },
    { x: -1.12, y: .15, color: '#fff0c5', size: .78, key: keys[0] },
    { x: 0, y: .02, color: '#fff8e8', size: .83, key: keys[1] },
    { x: 1.12, y: -.12, color: '#fff0c5', size: .72, key: keys[2] },
  ];

  stars.forEach((star) => {
    const material = new THREE.MeshBasicMaterial({ color: star.color, side: THREE.DoubleSide, transparent: true });
    const mesh = new THREE.Mesh(starGeometry, material);
    mesh.position.set(star.x * (worldWidth / 13), star.y * .82, -20);
    mesh.scale.setScalar(star.size);
    mesh.userData.starKey = star.key || null;
    constellationLayer.add(mesh);
    if (star.key) pickTargets.push(mesh);
    if (glowTexture) {
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: star.color, transparent: true, depthWrite: false }));
      glow.position.copy(mesh.position);
      glow.scale.set(star.size * 2.5, star.size * 2.5, 1);
      constellationLayer.add(glow);
    }
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const activate = (key) => {
    if (!key || discovered.has(key)) return;
    discovered.add(key);
    onStar(key, discovered.size);
    const button = controls.querySelector(`[data-key="${key}"]`);
    if (button) {
      button.classList.add('is-lit');
      button.setAttribute('aria-pressed', 'true');
    }
  };

  const controls = document.createElement('div');
  controls.className = 'r3f-hotspots';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Elegir una estrella del cinturón de Orión');
  [42, 50, 58].forEach((left, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'r3f-star-hit';
    button.dataset.key = keys[index];
    button.setAttribute('aria-label', labels[index]);
    button.setAttribute('aria-pressed', 'false');
    button.style.left = `${left}%`;
    button.style.top = '50%';
    button.innerHTML = '<span aria-hidden="true">✦</span>';
    button.querySelector('span').style.cssText = 'opacity:.68;font-size:17px;color:#fff0c5;text-shadow:0 0 12px #fff0c5,0 0 26px #bfa6ff;';
    button.addEventListener('click', () => activate(keys[index]));
    controls.appendChild(button);
  });
  container.appendChild(controls);

  let pointerStart = null;
  let orientationBaseline = null;
  let motionEnabled = false;
  const motionButton = document.createElement('button');
  motionButton.type = 'button';
  motionButton.className = 'constellation-motion-toggle';
  motionButton.textContent = 'Mover celular';
  motionButton.setAttribute('aria-label', 'Activar orientación del cielo con el movimiento del teléfono');
  container.appendChild(motionButton);

  const handleOrientation = (event) => {
    if (!motionEnabled || event.alpha === null || event.beta === null) return;
    if (!orientationBaseline) {
      orientationBaseline = { alpha: event.alpha, beta: event.beta, yaw: camera.rotation.y, pitch: camera.rotation.x };
      return;
    }
    const deltaAlpha = ((event.alpha - orientationBaseline.alpha + 540) % 360) - 180;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = orientationBaseline.yaw - THREE.MathUtils.degToRad(deltaAlpha);
    camera.rotation.x = THREE.MathUtils.clamp(
      orientationBaseline.pitch + THREE.MathUtils.degToRad(event.beta - orientationBaseline.beta),
      -.45,
      .45,
    );
  };

  motionButton.addEventListener('click', async () => {
    if (!('DeviceOrientationEvent' in window)) {
      motionButton.textContent = 'Sensor no disponible';
      motionButton.disabled = true;
      return;
    }
    try {
      const orientationApi = window.DeviceOrientationEvent;
      if (typeof orientationApi.requestPermission === 'function') {
        const permission = await orientationApi.requestPermission();
        if (permission !== 'granted') throw new Error('permission denied');
      }
      motionEnabled = true;
      window.addEventListener('deviceorientation', handleOrientation, true);
      motionButton.textContent = 'Movimiento activado';
      motionButton.setAttribute('aria-pressed', 'true');
    } catch {
      motionButton.textContent = 'Permite el movimiento';
    }
  });

  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerStart = { x: event.clientX, y: event.clientY, moved: false };
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) pointerStart.moved = true;
    camera.rotation.order = 'YXZ';
    camera.rotation.y += dx * .0035;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + dy * .002, -.45, .45);
    pointerStart.x = event.clientX;
    pointerStart.y = event.clientY;
  });
  renderer.domElement.addEventListener('pointerup', (event) => {
    if (!pointerStart) return;
    if (!pointerStart.moved) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(pickTargets, false)[0];
      if (hit) activate(hit.object.userData.starKey);
    }
    pointerStart = null;
  });

  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };
  observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  if (fallback) fallback.style.display = 'none';

  const render = () => {
    if (disposed) return;
    renderer.render(scene, camera);
    animationFrame = window.requestAnimationFrame(render);
  };
  render();

  return () => {
    disposed = true;
    window.cancelAnimationFrame(animationFrame);
    observer?.disconnect();
    window.removeEventListener('deviceorientation', handleOrientation, true);
    motionButton.remove();
    controls.remove();
    renderer.domElement.remove();
    renderer.dispose();
    scene.traverse((object) => {
      if (object.geometry && object.geometry !== starGeometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    starGeometry.dispose();
    texture?.dispose();
    glowTexture?.dispose();
  };
}
