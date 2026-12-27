/* =========================================================
   3D 圣诞树（Three.js，本地加载，无需外网）
   - 分层枝条 + 大量针叶 + 树干纹理
   - 光泽挂球、蝴蝶结、金色彩带、暖色灯串、礼物与树裙
   - 环境反射（PMREM）让金属与玻璃球更真实
   - 横向拖动旋转（松手带惯性），不操作时缓慢自转
   - 树周围的祝福文字持续漂浮
   ========================================================= */
import * as THREE from './vendor/three.module.min.js?v=6';

const container = document.getElementById('tree3d');

if (container) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHRASES = ['天天开心', '平安健康', '吕月欣牛逼', '圣诞节快乐'];

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // 树的几何参数
  const Y0 = -1.7;     // 树底（第一层枝条附近）
  const H = 3.4;       // 树高
  const MAXR = 1.45;   // 底部半径
  const rAt = (t) => MAXR * Math.pow(1 - t, 0.95);
  const yAt = (t) => Y0 + t * H;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));

  /* ---------- 场景 / 相机 / 渲染器 ---------- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.6, 6.4);
  camera.lookAt(0, 0.1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  // 环境反射：暖色天光 + 柔光箱，让玻璃球和金属有真实高光
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader:
        'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 top = vec3(1.0,0.92,0.78); vec3 mid = vec3(0.92,0.6,0.38); vec3 bot = vec3(0.2,0.1,0.06); vec3 c = h > 0.0 ? mix(mid, top, h) : mix(mid, bot, -h); gl_FragColor = vec4(c, 1.0); }',
    })
  ));
  [[6, 8, 6, 5], [-7, 5, -4, 3], [0, 10, -8, 3]].forEach(([x, y, z, k]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 4),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.96, 0.88).multiplyScalar(k), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  });
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;

  // 灯光
  scene.add(new THREE.AmbientLight(0xfff1dc, 0.35));
  const key = new THREE.DirectionalLight(0xffe2b8, 1.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xffb37a, 1.4, 14);
  rim.position.set(-3, 1.5, -2);
  scene.add(rim);

  // 整棵树（拖动旋转作用在这里）
  const tree = new THREE.Group();
  tree.position.y = -0.35;
  scene.add(tree);

  // 漂浮文字（独立于树，不随拖动转动）
  const floatGroup = new THREE.Group();
  floatGroup.position.y = -0.35;
  scene.add(floatGroup);

  /* ---------- 树干（带纹理）与树裙 ---------- */
  function makeBarkTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#5b3b26';
    g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = Math.random() < 0.5 ? 'rgba(30,15,8,0.55)' : 'rgba(150,100,62,0.35)';
      g.lineWidth = 1 + Math.random() * 3;
      const x = Math.random() * 128;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + rnd(-6, 6), 80, x + rnd(-6, 6), 170, x + rnd(-4, 4), 256);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    return t;
  }

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.17, 0.9, 20),
    new THREE.MeshStandardMaterial({ map: makeBarkTexture(), roughness: 0.95 })
  );
  trunk.position.y = Y0 - 0.25;
  tree.add(trunk);

  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.7, 0.08, 48),
    new THREE.MeshStandardMaterial({ color: 0x8c2f2f, roughness: 0.9 })
  );
  skirt.position.y = Y0 - 0.62;
  tree.add(skirt);

  /* ---------- 礼物 ---------- */
  function makePresent(w, h, d, color, ribbon) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4 })
    );
    box.position.y = h / 2;
    g.add(box);
    const rb = new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.35, metalness: 0.2 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, d * 0.14), rb);
    r1.position.y = h / 2;
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.14, h * 1.02, d * 1.02), rb);
    r2.position.y = h / 2;
    g.add(r1, r2);
    return g;
  }

  const presents = [
    [makePresent(0.5, 0.32, 0.42, 0xa8323a, 0xf2d28a), -0.9, 0.5, 0.3],
    [makePresent(0.38, 0.24, 0.34, 0x2f5d4a, 0xe9b872), 0.25, 1.05, -0.4],
    [makePresent(0.3, 0.42, 0.3, 0xe8dcc4, 0xb8553f), 0.95, -0.35, 0.2],
  ];
  presents.forEach(([g, x, z, ry]) => {
    g.position.set(x, Y0 - 0.66, z);
    g.rotation.y = ry;
    tree.add(g);
  });

  /* ---------- 枝条 + 针叶 ---------- */
  const branchMat = new THREE.MeshStandardMaterial({ color: 0x3e2516, roughness: 0.9 });
  const needleDeep = new THREE.Color(0x1f4a36);
  const needleLight = new THREE.Color(0x7fb878);
  const snowWhite = new THREE.Color(0xf4f8ff);
  const needlePos = [];
  const needleCol = [];
  const ornCandidates = [];

  const TIERS = 16;
  for (let k = 0; k < TIERS; k++) {
    const t = 0.04 + (k / (TIERS - 1)) * 0.9;
    const y = yAt(t);
    const R = rAt(t) + 0.02;
    const count = Math.round(rnd(7, 11) * (1 - t * 0.35));
    const phase = rnd(0, Math.PI * 2);

    for (let b = 0; b < count; b++) {
      const a = phase + (b / count) * Math.PI * 2 + rnd(-0.25, 0.25);
      const L = R * rnd(0.88, 1.08);

      // 枝条路径：从树干向外伸展，并自然下垂
      const ptAt = (s) => {
        const r = s * L;
        return new THREE.Vector3(Math.cos(a) * r, y + 0.06 * s - 0.42 * L * s * s, Math.sin(a) * r);
      };

      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push(ptAt(0.04 + (i / 8) * 0.96));
      const curve = new THREE.CatmullRomCurve3(pts);
      tree.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012, 5, false), branchMat));

      // 针叶：沿枝条分布，朝外并略向下
      const nNeedles = Math.round(rnd(60, 90));
      for (let n = 0; n < nNeedles; n++) {
        const s = 0.18 + Math.pow(Math.random(), 0.7) * 0.82;
        const p = ptAt(s);
        const heading = a + rnd(-0.6, 0.6);
        const out = new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading));
        const len = (0.05 + rnd(0, 0.05)) * (1.1 - 0.4 * s);
        const dir = out
          .multiplyScalar(0.8)
          .add(new THREE.Vector3(rnd(-0.3, 0.3), rnd(-0.55, 0.1), rnd(-0.3, 0.3)))
          .normalize()
          .multiplyScalar(len);
        const start = p.clone().add(new THREE.Vector3(rnd(-0.02, 0.02), rnd(-0.02, 0.02), rnd(-0.02, 0.02)));
        const end = start.clone().add(dir);
        needlePos.push(start.x, start.y, start.z, end.x, end.y, end.z);

        const cA = needleDeep.clone().lerp(needleLight, Math.random() * 0.6 + s * 0.25);
        // 枝梢偶尔带一点雪
        if (s > 0.85 && Math.random() < 0.25) cA.lerp(snowWhite, 0.55);
        const cB = cA.clone().lerp(needleLight, 0.3);
        needleCol.push(cA.r, cA.g, cA.b, cB.r, cB.g, cB.b);
      }

      if (Math.random() < 0.55) {
        ornCandidates.push({ p: ptAt(rnd(0.45, 0.95)), out: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) });
      }
    }
  }

  const needleGeo = new THREE.BufferGeometry();
  needleGeo.setAttribute('position', new THREE.Float32BufferAttribute(needlePos, 3));
  needleGeo.setAttribute('color', new THREE.Float32BufferAttribute(needleCol, 3));
  tree.add(new THREE.LineSegments(
    needleGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 })
  ));

  // 内部填充：细密的深绿粒子，让树看起来有体积
  const FILL = 2400;
  const fPos = new Float32Array(FILL * 3);
  const fCol = new Float32Array(FILL * 3);
  const fDeep = new THREE.Color(0x1d3f30);
  const fMid = new THREE.Color(0x3d7a58);
  const tmp = new THREE.Color();
  for (let i = 0; i < FILL; i++) {
    const t = Math.pow(Math.random(), 0.85);
    const r = rAt(t) * (0.55 + Math.random() * 0.4);
    const a = i * GOLDEN;
    fPos[i * 3] = Math.cos(a) * r;
    fPos[i * 3 + 1] = yAt(t);
    fPos[i * 3 + 2] = Math.sin(a) * r;
    tmp.copy(fDeep).lerp(fMid, Math.random() * 0.8);
    fCol[i * 3] = tmp.r;
    fCol[i * 3 + 1] = tmp.g;
    fCol[i * 3 + 2] = tmp.b;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  tree.add(new THREE.Points(fGeo, new THREE.PointsMaterial({
    size: 0.05, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false,
  })));

  /* ---------- 挂球（光泽玻璃球） ---------- */
  const ballPalette = [0xa8323a, 0xd4a64a, 0xf1dfb4, 0xb5643c, 0x8f2d33];
  const ballMats = ballPalette.map((c) => new THREE.MeshPhysicalMaterial({
    color: c, metalness: 0.35, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2,
  }));
  const ballGeos = [0.05, 0.065, 0.082].map((r) => new THREE.SphereGeometry(r, 24, 18));

  const shuffled = ornCandidates.slice().sort(() => Math.random() - 0.5);
  shuffled.slice(0, 70).forEach((c, i) => {
    const ball = new THREE.Mesh(ballGeos[i % ballGeos.length], ballMats[i % ballMats.length]);
    ball.position.copy(c.p).addScaledVector(c.out, 0.04);
    tree.add(ball);
  });

  /* ---------- 蝴蝶结 ---------- */
  const bowMat = new THREE.MeshPhysicalMaterial({
    color: 0xa8323a, roughness: 0.4, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color(0xffb3a0),
  });
  const bowLoopGeo = new THREE.TorusGeometry(0.045, 0.015, 8, 18);
  const bowKnotGeo = new THREE.SphereGeometry(0.026, 14, 12);
  const bowTailGeo = new THREE.ConeGeometry(0.02, 0.1, 6);
  shuffled.slice(70, 77).forEach((c) => {
    const bow = new THREE.Group();
    const loopL = new THREE.Mesh(bowLoopGeo, bowMat);
    loopL.position.x = -0.05;
    loopL.rotation.z = 0.5;
    const loopR = new THREE.Mesh(bowLoopGeo, bowMat);
    loopR.position.x = 0.05;
    loopR.rotation.z = -0.5;
    const knot = new THREE.Mesh(bowKnotGeo, bowMat);
    const tailL = new THREE.Mesh(bowTailGeo, bowMat);
    tailL.position.set(-0.02, -0.08, 0);
    tailL.rotation.z = 0.3;
    const tailR = new THREE.Mesh(bowTailGeo, bowMat);
    tailR.position.set(0.02, -0.08, 0);
    tailR.rotation.z = -0.3;
    bow.add(loopL, loopR, knot, tailL, tailR);
    bow.position.copy(c.p).addScaledVector(c.out, 0.06);
    bow.lookAt(bow.position.clone().add(c.out));
    tree.add(bow);
  });

  /* ---------- 金色彩带（沿树螺旋缠绕） ---------- */
  function helixPoints(turns, tStart, tEnd, steps, phase, rOff) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const t = tStart + (tEnd - tStart) * u;
      const a = phase + u * turns * Math.PI * 2;
      const r = rAt(t) + rOff;
      pts.push(new THREE.Vector3(Math.cos(a) * r, yAt(t), Math.sin(a) * r));
    }
    return pts;
  }

  const tinselCurve = new THREE.CatmullRomCurve3(helixPoints(7, 0.03, 0.97, 400, 0, 0.09));
  tree.add(new THREE.Mesh(
    new THREE.TubeGeometry(tinselCurve, 800, 0.008, 4, false),
    new THREE.MeshStandardMaterial({ color: 0xf2c96b, metalness: 1, roughness: 0.25, emissive: 0x4a2a05, emissiveIntensity: 0.3 })
  ));

  /* ---------- 暖色灯串（两条，带灯泡与光晕） ---------- */
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,236,190,1)');
    grd.addColorStop(0.3, 'rgba(255,190,110,0.45)');
    grd.addColorStop(1, 'rgba(255,160,90,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();

  const bulbs = [];
  const bulbColors = [0xffd27a, 0xff9e6b, 0xfff0c4];
  [
    { turns: 5, phase: 1.2, rOff: 0.13, count: 38 },
    { turns: 4.4, phase: 3.6, rOff: 0.11, count: 34 },
  ].forEach((w) => {
    const curve = new THREE.CatmullRomCurve3(helixPoints(w.turns, 0.04, 0.95, 300, w.phase, w.rOff));
    tree.add(new THREE.Mesh(
      new THREE.TubeGeometry(curve, 400, 0.004, 4, false),
      new THREE.MeshBasicMaterial({ color: 0x2a1a10 })
    ));
    const bulbGeo = new THREE.SphereGeometry(0.03, 12, 10);
    for (let i = 0; i < w.count; i++) {
      const p = curve.getPointAt((i + 0.5) / w.count);
      const col = bulbColors[i % bulbColors.length];
      const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: col }));
      bulb.position.copy(p);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      glow.scale.set(0.2, 0.2, 1);
      glow.position.copy(p);
      tree.add(bulb, glow);
      bulbs.push({ bulb, glow, phase: Math.random() * Math.PI * 2, speed: 1.2 + Math.random() * 1.8 });
    }
  });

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
    depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2,
  });
  starGeo.center();
  const star = new THREE.Mesh(starGeo, new THREE.MeshPhysicalMaterial({
    color: 0xffd98a, emissive: 0xffa84d, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.2, clearcoat: 1,
  }));
  star.position.y = Y0 + H + 0.25;
  tree.add(star);

  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffc777, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  starGlow.scale.set(1.1, 1.1, 1);
  starGlow.position.copy(star.position);
  tree.add(starGlow);

  /* ---------- 漂浮文字 ---------- */
  function makeTextTexture(text) {
    const W = 512;
    const Hc = 160;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = Hc;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 76px "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
    g.shadowColor = 'rgba(255, 170, 90, 0.85)';
    g.shadowBlur = 22;
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(120, 60, 20, 0.55)';
    g.strokeText(text, W / 2, Hc / 2);
    g.fillStyle = '#fff1cf';
    g.fillText(text, W / 2, Hc / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  const floaters = [];
  PHRASES.forEach((text, pi) => {
    const tex = makeTextTexture(text);
    for (let k = 0; k < 3; k++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, opacity: 0.9, depthWrite: false,
      }));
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
  let floatK = 1; // 窄屏收紧漂浮半径，避免文字被裁切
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
      const w2 = f.sprite.userData.w * textK;
      f.sprite.scale.set(w2, w2 * (160 / 512), 1);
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
  let velY = 0;
  let tiltX = 0;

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
    // 触摸时以上下滑动为主的手势交给页面翻页，树不跟着动
    if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.2) return;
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

    // 灯泡闪烁
    bulbs.forEach((b) => {
      const s = 0.75 + 0.4 * Math.sin(t * b.speed + b.phase);
      b.bulb.scale.setScalar(s);
      b.glow.material.opacity = 0.3 + 0.35 * Math.sin(t * b.speed + b.phase);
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
      f.sprite.material.opacity = 0.55 + 0.4 * ((z + R) / (2 * R));
    });

    renderer.render(scene, camera);
  }
  frame();
}
