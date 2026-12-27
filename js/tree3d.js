/* =========================================================
   3D 交互圣诞树（Three.js，本地加载，无需外网）
   - 按住拖动 / 手指滑动：旋转（松手后带惯性）
   - 不操作时缓慢自动旋转
   - 点击挂在树上的愿望卡：弹出完整祝福
   ========================================================= */
import * as THREE from './vendor/three.module.min.js?v=3';

const container = document.getElementById('tree3d');
const modal = document.getElementById('wishModal');
const modalNo = document.getElementById('wishNo');
const modalText = document.getElementById('wishText');
const modalClose = document.getElementById('wishClose');

if (container && modal) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 愿望内容（可自行修改） ---------- */
  const WISHES = [
    { zh: '愿你平安喜乐', en: 'May you always be peaceful and joyful.' },
    { zh: '愿你所想皆所得', en: 'May everything you dream of come true.' },
    { zh: '愿你被温柔以待', en: 'May you be treated with tenderness.' },
    { zh: '愿你步步生花', en: 'May every step bloom into something lovely.' },
    { zh: '愿你热爱的都热烈回应', en: 'May what you love love you back.' },
    { zh: '愿你的冬天有暖灯', en: 'May your winter always have warm lights.' },
    { zh: '愿你旅途有风有光', en: 'May wind and light follow your journey.' },
    { zh: '愿你永远有勇气', en: 'May you always find the courage to shine.' },
    { zh: '愿你甜过所有糖', en: 'May your days be sweeter than any candy.' },
    { zh: '新年快乐，我的挚友', en: 'Happy New Year, my dearest friend.' },
  ];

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

  // 灯光：暖色主光 + 柔和补光
  scene.add(new THREE.AmbientLight(0xfff1dc, 0.9));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xffb37a, 1.2, 12);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);

  // 整棵树的容器（拖动旋转作用在这里）
  const tree = new THREE.Group();
  tree.position.y = -0.35;
  scene.add(tree);

  /* ---------- 树体：螺旋粒子锥体 ---------- */
  const HEIGHT = 3.4;
  const BASE_R = 1.45;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));

  // 锥面位置函数：t∈[0,1] 从底到顶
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
    const t = Math.pow(Math.random(), 0.85); // 偏向下半部分更密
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
  const foliage = new THREE.Points(pGeo, pMat);
  tree.add(foliage);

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

  /* ---------- 挂球（彩色小球） ---------- */
  const ballColors = [0xe8b86d, 0xd9826b, 0xf3e3c3, 0xb8553f, 0xf0c98a];
  const ballGeo = new THREE.SphereGeometry(0.06, 20, 16);
  const ballsGroup = new THREE.Group();
  tree.add(ballsGroup);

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
    ballsGroup.add(ball);
  }

  /* ---------- 暖色小灯（会闪烁） ---------- */
  const lightGeo = new THREE.SphereGeometry(0.035, 10, 8);
  const lights = [];
  for (let i = 0; i < 60; i++) {
    const t = 0.05 + Math.random() * 0.9;
    const y = -HEIGHT / 2 + t * HEIGHT;
    const r = coneRadius(t) * 1.02;
    const a = Math.random() * Math.PI * 2;
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe0a0 });
    const l = new THREE.Mesh(lightGeo, mat);
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    l.userData.phase = Math.random() * Math.PI * 2;
    l.userData.speed = 1.2 + Math.random() * 1.8;
    tree.add(l);
    lights.push(l);
  }

  /* ---------- 愿望卡（可点击） ---------- */
  const cards = [];
  const cardGroup = new THREE.Group();
  tree.add(cardGroup);

  function makeCardTexture(index, zh) {
    const W = 512;
    const H = 360;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // 奶油渐变底
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fff6e6');
    bg.addColorStop(1, '#f6dcc0');
    g.fillStyle = bg;
    roundRect(g, 8, 8, W - 16, H - 16, 28);
    g.fill();

    // 金色细边
    g.strokeStyle = '#c9933f';
    g.lineWidth = 6;
    roundRect(g, 26, 26, W - 52, H - 52, 20);
    g.stroke();

    // 顶部丝带
    g.fillStyle = '#b8553f';
    g.fillRect(W / 2 - 46, 0, 92, 34);

    // 编号
    g.fillStyle = '#9a6a3a';
    g.font = '600 34px "Cormorant Garamond", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Wish · ' + String(index + 1).padStart(2, '0'), W / 2, 92);

    // 愿望文字
    g.fillStyle = '#5a3a24';
    g.font = '600 52px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
    g.fillText(zh, W / 2, 200);

    // 小星点缀
    g.fillStyle = '#c9933f';
    g.font = '28px serif';
    g.fillText('✦  ✦  ✦', W / 2, 290);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  const CARD_W = 0.42;
  const CARD_H = CARD_W * (360 / 512);
  const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);

  WISHES.forEach((wish, i) => {
    // 沿螺旋均匀分布，避免扎堆
    const t = 0.18 + (i / WISHES.length) * 0.7;
    const y = -HEIGHT / 2 + t * HEIGHT;
    const r = coneRadius(t) + 0.12;
    const a = i * GOLDEN * 1.0 + 0.6;

    const mat = new THREE.MeshStandardMaterial({
      map: makeCardTexture(i, wish.zh),
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const card = new THREE.Mesh(cardGeo, mat);
    const pos = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    card.position.copy(pos);
    // 卡片朝外，且保持竖直
    const outward = new THREE.Vector3(pos.x, 0, pos.z).normalize();
    card.lookAt(pos.clone().add(outward));
    card.userData = { wish: i, baseScale: 1 };

    // 挂绳
    const ropeTop = new THREE.Vector3(pos.x * 0.6, y + CARD_H / 2 + 0.22, pos.z * 0.6);
    const rope = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([ropeTop, new THREE.Vector3(pos.x, y + CARD_H / 2, pos.z)]),
      new THREE.LineBasicMaterial({ color: 0xc9933f, transparent: true, opacity: 0.8 })
    );

    cardGroup.add(card);
    cardGroup.add(rope);
    cards.push(card);
  });

  /* ---------- 尺寸自适应 ---------- */
  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    camera.aspect = w / h;
    // 竖屏时拉远相机，保证整棵树都在画面内
    camera.position.z = camera.aspect < 0.8 ? 8.4 : 6.4;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- 拖动旋转 + 惯性 ---------- */
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.style.cursor = 'grab';

  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;
  let velX = 0;
  let tiltX = 0;
  let velY = 0;
  let pointerDownAt = null;

  el.addEventListener('pointerdown', (e) => {
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = 0;
    velY = 0;
    pointerDownAt = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
    el.style.cursor = 'grabbing';
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) {
      // 悬停时：愿望卡显示指针
      el.style.cursor = pickCard(e) ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    velX = dx * 0.0045;
    velY = dy * 0.0025;
    tree.rotation.y += velX;
    tiltX = clamp(tiltX + velY, -0.35, 0.35);
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    el.style.cursor = 'grab';
    if (moved < 8 && pointerDownAt) {
      // 视为点击
      const card = pickCard(e);
      if (card) openWish(card.userData.wish);
    }
    pointerDownAt = null;
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', () => (dragging = false));

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickCard(e) {
    const rect = el.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(cards, false)[0];
    return hit ? hit.object : null;
  }

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  /* ---------- 愿望弹窗 ---------- */
  function openWish(i) {
    const w = WISHES[i];
    modalNo.textContent = 'Wish · ' + String(i + 1).padStart(2, '0');
    modalText.innerHTML = '';
    const zh = document.createElement('p');
    zh.className = 'wish-modal__zh';
    zh.textContent = w.zh;
    const en = document.createElement('p');
    en.className = 'wish-modal__en';
    en.textContent = w.en;
    modalText.append(zh, en);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeWish() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  modalClose.addEventListener('click', closeWish);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeWish();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeWish();
  });

  /* ---------- 动画循环 ---------- */
  const clock = new THREE.Clock();
  let autoSpin = !reduceMotion;
  let visible = true;

  // 只在可见时渲染，省电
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
      // 惯性衰减 + 默认缓慢自转
      velX *= 0.94;
      tree.rotation.y += velX + (autoSpin && Math.abs(velX) < 0.001 ? 0.0028 : 0);
      tiltX *= 0.98;
    }
    tree.rotation.x += (tiltX * 0.2 - tree.rotation.x) * 0.1;

    // 星星缓慢摆动 + 光晕呼吸
    star.rotation.y = Math.sin(t * 0.8) * 0.35;
    starGlow.material.opacity = 0.65 + Math.sin(t * 2) * 0.2;

    // 小灯闪烁
    lights.forEach((l) => {
      const s = 0.75 + 0.45 * Math.sin(t * l.userData.speed + l.userData.phase);
      l.scale.setScalar(s);
    });

    // 整体轻微起伏
    tree.position.y = -0.35 + Math.sin(t * 0.9) * 0.03;

    renderer.render(scene, camera);
  }
  frame();
}
