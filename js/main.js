/* =========================================================
   圣诞网站交互脚本
   1. 信封打开 → 信纸浮现
   2. 继续 → 平滑滚动到奶蛙圣诞树
   3. 圣诞树图片进入视口时淡入
   4. 飘雪 / 暖色光斑
   5. 背景音乐：Web Audio 合成的圣诞铃声循环（无需外部音频文件）
   ========================================================= */

(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 信封 ---------- */
  const envelope = document.getElementById('envelope');
  const letterCard = document.getElementById('letterCard');
  let opened = false;

  function openEnvelope() {
    if (opened) return;
    opened = true;
    envelope.classList.add('is-open');
    envelope.setAttribute('aria-label', '信已打开');
    setTimeout(() => {
      letterCard.classList.add('is-visible');
      letterCard.setAttribute('aria-hidden', 'false');
    }, 650);
    startMusic(); // 点击是用户手势，可以合法启动音频
  }

  envelope.addEventListener('click', openEnvelope);
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openEnvelope();
    }
  });

  /* ---------- 2. 继续 → 圣诞树 ---------- */
  document.getElementById('toTree').addEventListener('click', () => {
    document.getElementById('scene-tree').scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  });

  document.getElementById('backTop').addEventListener('click', () => {
    document.getElementById('scene-desk').scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  });

  /* ---------- 3. 圣诞树淡入 ---------- */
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

  /* ---------- 5. 背景音乐（Web Audio 合成圣诞铃声） ---------- */
  const musicBtn = document.getElementById('musicToggle');
  const musicIcon = document.getElementById('musicIcon');
  const musicLabel = document.getElementById('musicLabel');

  // 音名 → 频率（Hz）
  const N = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
    R: 0, // 休止
  };

  // 《Jingle Bells》旋律（按拍：每拍 0.4 秒，八分音符=0.2 秒）
  const melody = [
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
    ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
    ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ['R', 1],
  ];

  // 低音伴奏（每小节根音）
  const bass = [
    ['C3', 4], ['G3', 4], ['C3', 4], ['G3', 4],
    ['F3', 4], ['C3', 4], ['G3', 4], ['C3', 4],
  ];

  const BEAT = 0.42; // 每拍秒数（约 143 BPM，轻快）

  let ctx = null;
  let master = null;
  let playing = false;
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
      // 轻微混响感：延迟回馈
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
    }
    return ctx;
  }

  // 铃声音色：基频 + 泛音，指数衰减，模拟钟琴/铃铛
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

  // 低音：柔和的三角波垫音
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
    // 提前 0.2 秒排程，保证节奏稳定
    while (nextTime < ctx.currentTime + 0.2) {
      const [note, beats] = melody[melodyIdx];
      const dur = beats * BEAT;
      playBell(N[note], nextTime, Math.min(dur * 1.6, 1.8), 0.16);

      // 伴奏每 4 拍换一个和弦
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
    if (c.state === 'suspended') c.resume();
    playing = true;
    melodyIdx = 0;
    bassIdx = 0;
    melodyTotal = 0;
    nextTime = c.currentTime + 0.1;
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(0, c.currentTime);
    master.gain.linearRampToValueAtTime(0.5, c.currentTime + 1.5); // 渐入
    scheduleTimer = setInterval(scheduler, 80);
    scheduler();
    setMusicUI(true);
  }

  function stopMusic() {
    if (!playing) return;
    playing = false;
    clearInterval(scheduleTimer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); // 渐出
    setMusicUI(false);
  }

  function setMusicUI(on) {
    musicBtn.classList.toggle('is-on', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicIcon.textContent = on ? '🎶' : '🔇';
    musicLabel.textContent = on ? '音乐中' : '已静音';
  }

  musicBtn.addEventListener('click', () => {
    if (playing) {
      stopMusic();
    } else {
      startMusic();
    }
  });

  // 初始状态：未播放
  setMusicUI(false);
  musicIcon.textContent = '🎵';
  musicLabel.textContent = '音乐';
})();
