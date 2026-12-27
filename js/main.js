/* =========================================================
   交互逻辑 · 圣诞祝福网站
   ========================================================= */
(function () {
  "use strict";

  const envelope = document.getElementById("envelope");
  const letterCard = document.getElementById("letterCard");
  const toTreeBtn = document.getElementById("toTree");
  const treeScene = document.getElementById("scene-tree");
  const treeImg = document.getElementById("treeImg");
  const backTop = document.getElementById("backTop");
  const snowLayer = document.getElementById("snow");
  const bokehLayer = document.getElementById("bokeh");

  /* ---------- 信封打开 ---------- */
  function openEnvelope() {
    if (envelope.classList.contains("is-open")) return;
    envelope.classList.add("is-open");
    // 稍等封口翻开，再让信纸浮现
    setTimeout(() => {
      letterCard.classList.add("is-visible");
      letterCard.setAttribute("aria-hidden", "false");
    }, 650);
  }

  envelope.addEventListener("click", openEnvelope);
  envelope.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelope();
    }
  });

  /* ---------- 滚动到圣诞树 ---------- */
  toTreeBtn.addEventListener("click", () => {
    treeScene.scrollIntoView({ behavior: "smooth" });
  });

  backTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- 圣诞树图片进入视口时浮现 ---------- */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            treeImg.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(treeScene);
  } else {
    treeImg.classList.add("is-in");
  }

  /* ---------- 生成飘雪 ---------- */
  function makeSnow(count) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const flake = document.createElement("span");
      const size = Math.random() * 5 + 2; // 2~7px
      flake.style.width = size + "px";
      flake.style.height = size + "px";
      flake.style.left = Math.random() * 100 + "%";
      flake.style.opacity = (Math.random() * 0.5 + 0.4).toFixed(2);
      const duration = Math.random() * 8 + 7; // 7~15s
      flake.style.animationDuration = duration + "s";
      flake.style.animationDelay = (-Math.random() * duration) + "s";
      frag.appendChild(flake);
    }
    snowLayer.appendChild(frag);
  }

  /* ---------- 生成暖色光斑 ---------- */
  function makeBokeh(count) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      const size = Math.random() * 90 + 30; // 30~120px
      dot.style.width = size + "px";
      dot.style.height = size + "px";
      dot.style.left = Math.random() * 100 + "%";
      dot.style.top = Math.random() * 100 + "%";
      const duration = Math.random() * 6 + 5;
      dot.style.animationDuration = duration + "s";
      dot.style.animationDelay = (-Math.random() * duration) + "s";
      frag.appendChild(dot);
    }
    bokehLayer.appendChild(frag);
  }

  makeSnow(70);
  makeBokeh(14);
})();
