/* =========================================================
   3D 交互圣诞树（Three.js，本地加载，无需外网）
   - 按住拖动 / 手指滑动：旋转（松手后带惯性）
   - 不操作时缓慢自动旋转
   - 树周围的祝福文字持续漂浮
   ========================================================= */
import * as THREE from './vendor/three.module.min.js?v=5';

const container = document.getElementById('tree3d');

if (container) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 漂浮的背景文字 ---------- */
  const PHRASES = ['天天开心', '平安健康', '吕月欣牛逼', '圣诞节快乐'];

  /* ---------- 场景 / 相机 / 渲染器 ---------- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.6, 6.4);
  camera.lookAt(0, 0.1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xfff1dc, 0.9));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xffb37a, 1.2, 12);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);

  // 树（拖动旋转作用在这里）
  const tree = new THREE.Group();
  tree.position.y = -0.35;
  scene.add(tree);

  // 漂浮文字（独立于树，不随拖动转动）
  const floatGroup = new THREE.Group();
  floatGroup.position.y = -0.35;
  scene.add(floatGroup);

  /* ---------- 树体：螺旋粒子锥体 ---------- */
  const HEIGHT = 3.4;
  const BASE_R = 1.45;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));

  function coneRadius(t) {
    return BASE_R * (1 - t);
  }

  const PARTICLES = 5200;
  const pPos = new Float32Array(PARTICLES * 3);
  const pCol = new Float32Array(PARTICLES * 3);
  const cDeep = new THREE.Color(0x2c5e47);
  const cLight = new THREE.Color(0x8cc49a);
  const cGold = new THREE.Color(0xf5d58a);
  const tmp = new THREE.Color();

  for (let i = 0; i < PARTICLES; i++) {
    const t = Math.pow(Math.random(), 0.85);
    const y = -HEIGHT / 2 + t * HEIGHT;
    const r = coneRadius(t) * (0.82 + Math.random() * 0.18);
    const a = i * GOLDEN + Math.random() * 0.2;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = Math.sin(a) * r;

    if (Math.random() < 0.04) {
      tmp.copy(cGold);
    } else {
      tmp.copy(cDeep).lerp(cLight, Math.random() * 0.75 + t * 0.2);
    }
    pCol[i * 3] = tmp.r;
    pCol[i * 3 + 1] = tmp.g;
    pCol[i * 3 + 2] = tmp.b;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  tree.add(new THREE.Points(pGeo, pMat));

  // 树干
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.55, 16),
    new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.8 })
  );
  trunk.position.y = -HEIGHT / 2 - 0.2;
  tree.add(trunk);

  /* ---------- 星星 ---------- */
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.24 : 0.1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  starGeo.center();
  const star = new THREE.Mesh(
    starGeo,
    new THREE.MeshStandardMaterial({
      color: 0xffd98a,
      emissive: 0xffa84d,
      emissiveIntensity: 0.9,
      metalness: 0.7,
      roughness: 0.25,
    })
  );
  star.position.y = HEIGHT / 2 + 0.2;
  tree.add(star);

  function makeGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,230,170,1)');
    grd.addColorStop(0.35, 'rgba(255,180,100,0.35)');
    grd.addColorStop(1, 'rgba(255,160,90,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const starGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0xffc777,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  starGlow.scale.set(1.1, 1.1, 1);
  starGlow.position.copy(star.position);
  tree.add(starGlow);

  /* ---------- 挂球 ---------- */
  const ballColors = [0xe8b86d, 0xd9826b, 0xf3e3c3, 0xb8553f, 0xf0c98a];
  const ballGeo = new THREE.SphereGeometry(0.06, 20, 16);
  for (let i = 0; i < 90; i++) {
    const t = 0.08 + Math.random() * 0.88;
    const y = -HEIGHT / 2 + t * HEIGHT;
    const r = coneRadius(t) * 0.92;
    const a = Math.random() * Math.PI * 2;
    const mat = new THREE.MeshStandardMaterial({
      color: ballColors[i % ballColors.length],
      metalness: 0.55,
      roughness: 0.22,
      emissive: 0x3a1a08,
      emissiveIntensity: 0.25,
    });
    const ball = new THREE.Mesh(ballGeo, mat);
    ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    tree.add(ball);
  }

  /* ---------- 暖色小灯（闪烁） ---------- */
  const lightGeo = new THREE.SphereGeometry(0.035, 10, 8);
  const lights = [];
  for (let i = 0; i < 60; i++) {
    const t = 0.05 + Math.random() * 0.9;
    const y = -HEIGHT / 2 + t * HEIGHT;
    const r = coneRadius(t) * 1.02;
    const a = Math.random() * Math.PI * 2;
    const l = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    l.userData.phase = Math.random() * Math.PI * 2;
    l.userData.speed = 1.2 + Math.random() * 1.8;
    tree.add(l);
    lights.push(l);
  }

  /* ---------- 漂浮文字 ---------- */
  function makeTextTexture(text) {
    const W = 512;
    const H = 160;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 76px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
    // 柔和的暖金描边 + 阴影，保证在深色背景上清晰
    g.shadowColor = 'rgba(255, 170, 90, 0.85)';
    g.shadowBlur = 22;
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(120, 60, 20, 0.55)';
    g.strokeText(text, W / 2, H / 2);
    g.fillStyle = '#fff1cf';
    g.fillText(text, W / 2, H / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // 每句 3 个，分散在树的四周，各自有半径、速度、高度和相位
  const floaters = [];
  PHRASES.forEach((text, pi) => {
    const tex = makeTextTexture(text);
    for (let k = 0; k < 3; k++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const w = 1.25 + Math.random() * 0.25;
      sprite.scale.set(w, w * (160 / 512), 1);
      sprite.userData.w = w;
      floatGroup.add(sprite);
      floaters.push({
        sprite,
        radius: 2.1 + Math.random() * 0.7,
        angle: (pi / PHRASES.length + k / 3) * Math.PI * 2 + Math.random() * 0.5,
        speed: (0.12 + Math.random() * 0.1) * (k % 2 === 0 ? 1 : -1),
        height: -1.3 + ((pi * 3 + k) / 12) * 2.6 + (Math.random() - 0.5) * 0.4,
        bob: 0.12 + Math.random() * 0.08,
        bobSpeed: 0.6 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
      });
    }
  });

  /* ---------- 尺寸自适应 ---------- */
  let floatK = 1; // 漂浮半径缩放（窄屏收紧，避免文字被裁切）
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    camera.aspect = w / h;
    camera.position.z = camera.aspect < 0.8 ? 8.4 : 6.4;
    camera.updateProjectionMatrix();
    floatK = clamp(camera.aspect * 0.9, 0.42, 1);
    const textK = clamp(camera.aspect * 1.1, 0.6, 1);
    floaters.forEach((f) => {
      const w = f.sprite.userData.w * textK;
      f.sprite.scale.set(w, w * (160 / 512), 1);
    });
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- 拖动旋转 + 惯性 ---------- */
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.style.cursor = 'grab';

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let tiltX = 0;
  let velY = 0;

  el.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = 0;
    velY = 0;
    el.setPointerCapture(e.pointerId);
    el.style.cursor = 'grabbing';
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = dx * 0.0045;
    velY = dy * 0.0025;
    tree.rotation.y += velX;
    tiltX = clamp(tiltX + velY, -0.35, 0.35);
  });

  function endDrag() {
    dragging = false;
    el.style.cursor = 'grab';
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  /* ---------- 动画循环 ---------- */
  const clock = new THREE.Clock();
  const autoSpin = !reduceMotion;
  let visible = true;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.05 }).observe(container);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();

    if (!dragging) {
      velX *= 0.94;
      tree.rotation.y += velX + (autoSpin && Math.abs(velX) < 0.001 ? 0.0028 : 0);
      tiltX *= 0.98;
    }
    tree.rotation.x += (tiltX * 0.2 - tree.rotation.x) * 0.1;

    star.rotation.y = Math.sin(t * 0.8) * 0.35;
    starGlow.material.opacity = 0.65 + Math.sin(t * 2) * 0.2;

    lights.forEach((l) => {
      const s = 0.75 + 0.45 * Math.sin(t * l.userData.speed + l.userData.phase);
      l.scale.setScalar(s);
    });

    tree.position.y = -0.35 + Math.sin(t * 0.9) * 0.03;

    // 漂浮文字：绕树缓慢公转，同时上下起伏
    floaters.forEach((f) => {
      const a = f.angle + t * f.speed;
      const R = f.radius * floatK;
      const x = Math.cos(a) * R;
      const z = Math.sin(a) * R;
      const y = f.height + Math.sin(t * f.bobSpeed + f.phase) * f.bob;
      f.sprite.position.set(x, y, z);
      // 远处的字淡一些，近处的亮一些，形成景深
      f.sprite.material.opacity = 0.55 + 0.4 * ((z + R) / (2 * R));
    });

    renderer.render(scene, camera);
  }
  frame();
}
