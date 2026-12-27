/* =========================================================
   圣诞网站交互脚本（v6 · 全屏分页 + 上下滑动翻页）
   1. 翻页：上下滑动（慢速也可以）、滚轮、键盘、底部圆点
   2. 信封打开 → 自动翻到信纸页
   3. 奶蛙圣诞树图片淡入
   4. 飘雪 / 暖色光斑
   5. 背景音乐：默认自动开启（浏览器拦截时，首次操作即开始）
   ========================================================= */

(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 翻页引擎 ---------- */
  const deck = document.getElementById('deck');
  const order = ['page-envelope', 'page-letter', 'page-milkfrog', 'page-tree3d'];
  const dots = Array.from(document.querySelectorAll('.pager__dot'));
  const last = order.length - 1;
  let index = 0;

  // 页面变化时的回调（信纸页淡入等）
  function onPageChange(i) {
    if (i === 1) {
      letterInView = true;
      maybeShowLetter();
    }
  }

  function goTo(i) {
    i = Math.max(0, Math.min(last, i));
    const changed = i !== index;
    index = i;
    deck.style.transform = 'translate3d(0, ' + (-index * window.innerHeight) + 'px, 0)';
    dots.forEach((d) => d.classList.toggle('is-active', d.dataset.target === order[index]));
    if (changed) onPageChange(index);
  }
  window.deckGoTo = goTo;

  dots.forEach((dot) => {
    dot.addEventListener('click', () => goTo(order.indexOf(dot.dataset.target)));
  });

  // 视口尺寸变化时保持当前页对齐
  window.addEventListener('resize', () => {
    deck.style.transition = 'none';
    goTo(index);
    requestAnimationFrame(() => (deck.style.transition = ''));
  });

  // 滚轮：累计一定距离才翻页，避免一下子翻过多页
  let wheelAcc = 0;
  let wheelLock = false;
  window.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (wheelLock) return;
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) > 40) {
      goTo(index + (wheelAcc > 0 ? 1 : -1));
      wheelAcc = 0;
      wheelLock = true;
      setTimeout(() => (wheelLock = false), 850);
    }
  }, { passive: false });

  // 触摸：跟手拖动，松手时超过 50px 即翻页（慢速滑动同样有效）
  let touchStartY = 0;
  let touchDy = 0;
  let touchMode = null; // 'page' | 'ignore' | null（方向确定前）
  let touching = false;

  window.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) return;
    touchStartY = e.touches[0].clientY;
    touchDy = 0;
    touchMode = null;
    touching = true;
    deck.style.transition = 'none';
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!touching) return;
    const dx = e.touches[0].clientX - touchStartX;
    touchDy = e.touches[0].clientY - touchStartY;
    if (touchMode === null && (Math.abs(touchDy) > 8 || Math.abs(dx) > 8)) {
      touchMode = Math.abs(touchDy) > Math.abs(dx) ? 'page' : 'ignore';
    }
    if (touchMode !== 'page') return;
    if (e.cancelable) e.preventDefault();
    let d = touchDy;
    if ((index === 0 && d > 0) || (index === last && d < 0)) d *= 0.3; // 边界阻尼
    deck.style.transform = 'translate3d(0, ' + (-index * window.innerHeight + d) + 'px, 0)';
  }, { passive: false });

  let touchStartX = 0;
  window.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  window.addEventListener('touchend', () => {
    if (!touching) return;
    touching = false;
    deck.style.transition = '';
    if (touchMode !== 'page') {
      goTo(index);
      return;
    }
    if (touchDy < -50) goTo(index + 1);
    else if (touchDy > 50) goTo(index - 1);
    else goTo(index);
  });

  // 键盘翻页
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') goTo(index + 1);
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(index - 1);
  });

  /* ---------- 2. 信封 ---------- */
  const envelope = document.getElementById('envelope');
  const letterCard = document.getElementById('letterCard');
  let opened = false;

  function openEnvelope() {
    if (opened) return;
    opened = true;
    envelope.classList.add('is-open');
    envelope.setAttribute('aria-label', '信已打开');
    kickAudio(); // 点击是用户手势，可以合法启动音频
    setTimeout(() => goTo(1), 1800); // 信封打开动画结束后翻到信纸页
    maybeShowLetter();
  }

  envelope.addEventListener('click', openEnvelope);
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openEnvelope();
    }
  });

  // 信纸只在“已打开信封 + 在信纸页”时淡入
  let letterInView = false;
  function maybeShowLetter() {
    if (opened && letterInView) {
      letterCard.classList.add('is-visible');
      letterCard.setAttribute('aria-hidden', 'false');
    }
  }

  /* ---------- 3. 奶蛙树淡入 ---------- */
  const treeImg = document.getElementById('treeImg');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(treeImg);
  } else {
    treeImg.classList.add('is-in');
  }

  /* ---------- 4. 飘雪 & 光斑 ---------- */
  function makeSnow(count) {
    const box = document.getElementById('snow');
    if (!box) return;
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('span');
      flake.className = 'snowflake';
      const size = 3 + Math.random() * 6;
      flake.style.width = size + 'px';
      flake.style.height = size + 'px';
      flake.style.left = Math.random() * 100 + '%';
      flake.style.animationDuration = 8 + Math.random() * 12 + 's';
      flake.style.animationDelay = -Math.random() * 15 + 's';
      flake.style.opacity = 0.4 + Math.random() * 0.6;
      box.appendChild(flake);
    }
  }

  function makeBokeh(count) {
    const box = document.getElementById('bokeh');
    if (!box) return;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = 'bokeh-dot';
      const size = 40 + Math.random() * 120;
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.left = Math.random() * 100 + '%';
      dot.style.top = Math.random() * 100 + '%';
      dot.style.animationDuration = 10 + Math.random() * 10 + 's';
      dot.style.animationDelay = -Math.random() * 10 + 's';
      box.appendChild(dot);
    }
  }

  if (!reduceMotion) {
    makeSnow(70);
    makeBokeh(14);
  }

  /* ---------- 5. 背景音乐（Web Audio 合成，默认自动开启） ---------- */
  const musicBtn = document.getElementById('musicToggle');
  const musicIcon = document.getElementById('musicIcon');
  const musicLabel = document.getElementById('musicLabel');

  const N = {
    C3: 130.81, G3: 196.0, F3: 174.61, A3: 220.0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
    R: 0,
  };

  // 《Jingle Bells》旋律（拍数）
  const melody = [
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ['R', 1],
  ];

  const bass = [
    ['C3', 4], ['G3', 4], ['C3', 4], ['G3', 4],
    ['F3', 4], ['C3', 4], ['G3', 4], ['C3', 4],
  ];

  const BEAT = 0.42;

  let ctx = null;
  let master = null;
  let playing = false;   // 排程是否在进行
  let userMuted = false; // 用户手动关闭后，不再自动恢复
  let scheduleTimer = null;
  let nextTime = 0;
  let melodyIdx = 0;
  let bassIdx = 0;
  let melodyTotal = 0;

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      const delay = ctx.createDelay();
      delay.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      master.connect(ctx.destination);
      master.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(ctx.destination);
      ctx.onstatechange = refreshMusicUI;
    }
    return ctx;
  }

  function playBell(freq, time, dur, vol) {
    if (!freq) return;
    const partials = [
      { mult: 1, gain: 1 },
      { mult: 2.01, gain: 0.35 },
      { mult: 2.76, gain: 0.18 },
      { mult: 4.07, gain: 0.08 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * p.mult;
      const peak = vol * p.gain;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(peak, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  function playPad(freq, time, dur, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  function scheduler() {
    while (nextTime < ctx.currentTime + 0.2) {
      const [note, beats] = melody[melodyIdx];
      const dur = beats * BEAT;
      playBell(N[note], nextTime, Math.min(dur * 1.6, 1.8), 0.16);

      if (melodyTotal % 4 === 0) {
        const [bnote, bbeats] = bass[bassIdx % bass.length];
        playPad(N[bnote], nextTime, bbeats * BEAT * 0.98, 0.07);
        bassIdx++;
      }

      nextTime += dur;
      melodyTotal += beats;
      melodyIdx = (melodyIdx + 1) % melody.length;
    }
  }

  function startMusic() {
    if (playing) return;
    const c = getCtx();
    if (!c) return;
    playing = true;
    melodyIdx = 0;
    bassIdx = 0;
    melodyTotal = 0;
    nextTime = c.currentTime + 0.1;
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(0, c.currentTime);
    master.gain.linearRampToValueAtTime(0.5, c.currentTime + 1.5);
    scheduleTimer = setInterval(scheduler, 80);
    scheduler();
    refreshMusicUI();
  }

  function stopMusic() {
    if (!playing) return;
    playing = false;
    clearInterval(scheduleTimer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    refreshMusicUI();
  }

  // 尝试开始音乐：浏览器拦截自动播放时保持 suspended，等用户第一次操作再恢复
  function kickAudio() {
    if (userMuted) return;
    const c = getCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (!playing) startMusic();
    refreshMusicUI();
  }

  function refreshMusicUI() {
    const running = !!ctx && ctx.state === 'running' && playing;
    const waiting = playing && !running;
    musicBtn.classList.toggle('is-on', running);
    musicBtn.setAttribute('aria-pressed', String(playing));
    if (running) {
      musicIcon.textContent = '🎶';
      musicLabel.textContent = '音乐中';
    } else if (waiting) {
      musicIcon.textContent = '🎵';
      musicLabel.textContent = '点击开启';
    } else {
      musicIcon.textContent = '🔇';
      musicLabel.textContent = '已静音';
    }
  }

  musicBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (playing) {
      userMuted = true;
      stopMusic();
    } else {
      userMuted = false;
      kickAudio();
    }
  });

  // 默认自动开启：页面加载即尝试播放
  kickAudio();

  // 浏览器拦截时：用户第一次点击 / 触摸 / 滚动 / 按键，即开始播放
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, kickAudio, { passive: true });
  });

  goTo(0);
})();
