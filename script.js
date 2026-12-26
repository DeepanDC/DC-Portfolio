/* ============================================================
   Deepan Chakravarthy M — Portfolio
   Bright Prism Theme · React-style Spring Physics
   + Static Recruiter Chatbot
   ============================================================ */

(() => {
  "use strict";

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer    = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const lerp  = (a, b, t) => a + (b - a) * t;

  /* ----------------------------------------------------------
     Spring Physics Engine (React-Framer style damped spring)
     ---------------------------------------------------------- */
  class Spring {
    constructor(value = 0, { stiffness = 170, damping = 20, mass = 1 } = {}) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
      this.mass = mass;
    }
    setTarget(v) { this.target = v; }
    step(dt = 1 / 60) {
      const force = -this.stiffness * (this.value - this.target);
      const damper = -this.damping * this.velocity;
      const accel = (force + damper) / this.mass;
      this.velocity += accel * dt;
      this.value += this.velocity * dt;
      return this.value;
    }
    get settled() {
      return Math.abs(this.velocity) < 0.001 && Math.abs(this.value - this.target) < 0.001;
    }
  }

  /* ----------------------------------------------------------
     Global mouse state
     ---------------------------------------------------------- */
  const mouse = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    tx: window.innerWidth / 2,
    ty: window.innerHeight / 2,
    vx: 0,
    vy: 0
  };

  window.addEventListener("pointermove", (e) => {
    const prevX = mouse.tx;
    const prevY = mouse.ty;
    mouse.tx = e.clientX;
    mouse.ty = e.clientY;
    mouse.vx = e.clientX - prevX;
    mouse.vy = e.clientY - prevY;
  }, { passive: true });

  /* ----------------------------------------------------------
     Boot state
     ---------------------------------------------------------- */
  document.body.classList.add("is-loading");

  let booted = false;
  const bootCallbacks = [];
  function onBoot(cb) {
    if (booted) cb();
    else bootCallbacks.push(cb);
  }
  function fireBoot() {
    booted = true;
    document.body.classList.remove("is-loading");
    bootCallbacks.forEach((cb) => cb());
    bootCallbacks.length = 0;
  }

  /* ----------------------------------------------------------
     1. PRELOADER
     ---------------------------------------------------------- */
  const preloader = $("#preloader");
  const preFill   = $("#preloaderFill");
  const preCount  = $("#preloaderCount");

  function runPreloader() {
    if (!preloader) { fireBoot(); return; }

    const DURATION = prefersReduced ? 80 : 1350;
    const start = performance.now();

    function frame(now) {
      const t = clamp((now - start) / DURATION, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.round(eased * 100);

      if (preFill) preFill.style.width = pct + "%";
      if (preCount) preCount.textContent = String(pct).padStart(2, "0");

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        setTimeout(() => {
          preloader.classList.add("done");
          fireBoot();
        }, 260);
      }
    }

    requestAnimationFrame(frame);
  }

  runPreloader();

  /* ----------------------------------------------------------
     2. LIVE CLOCK (IST) — 12-hour format with seconds
     ---------------------------------------------------------- */
  const clockEl = $("#clockText");

  function updateClock() {
    if (!clockEl) return;
    try {
      const now = new Date();
      const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
      const h24 = ist.getHours();
      const ampm = h24 >= 12 ? "PM" : "AM";
      const h12 = h24 % 12 || 12;
      const hh = String(h12).padStart(2, "0");
      const mm = String(ist.getMinutes()).padStart(2, "0");
      const ss = String(ist.getSeconds()).padStart(2, "0");
      clockEl.textContent = `${hh}:${mm}:${ss} ${ampm} IST`;
    } catch (e) {
      clockEl.textContent = "IST";
    }
  }

  updateClock();
  setInterval(updateClock, 1000);

  /* ----------------------------------------------------------
     3. SCRAMBLE TEXT
     ---------------------------------------------------------- */
  function scramble(el, finalText, duration = 1200) {
    if (prefersReduced) {
      el.textContent = finalText;
      return;
    }

    const chars = "!<>-_\\/[]{}—=+*^?#$%&@";
    const original = finalText;
    const len = original.length;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      let result = "";
      for (let i = 0; i < len; i++) {
        const resolveAt = (i / len) * 0.65;
        if (progress > resolveAt) {
          result += original[i];
        } else {
          result += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = result;

      if (progress < 1) requestAnimationFrame(frame);
      else el.textContent = original;
    }

    requestAnimationFrame(frame);
  }

  /* ----------------------------------------------------------
     4. HERO NAME — full name scramble + spring tilt
     ---------------------------------------------------------- */
  const heroName = $("#heroName");
  const nameWords = $$(".name-word", heroName || document);

  if (heroName && nameWords.length) {
    onBoot(() => {
      nameWords.forEach((word, idx) => {
        const real = word.dataset.word || word.textContent.trim();
        scramble(word, real, 1200 + idx * 250);
      });
    });

    if (finePointer && !prefersReduced) {
      const rotY = new Spring(0, { stiffness: 120, damping: 16 });
      const rotX = new Spring(0, { stiffness: 120, damping: 16 });

      heroName.addEventListener("pointermove", (e) => {
        const rect = heroName.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        rotY.setTarget(px * 7);
        rotX.setTarget(-py * 7);
      });

      heroName.addEventListener("pointerleave", () => {
        rotY.setTarget(0);
        rotX.setTarget(0);
      });

      let last = performance.now();
      function nameLoop(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        rotY.step(dt);
        rotX.step(dt);
        heroName.style.transform =
          `perspective(900px) rotateY(${rotY.value.toFixed(2)}deg) rotateX(${rotX.value.toFixed(2)}deg)`;
        requestAnimationFrame(nameLoop);
      }
      requestAnimationFrame(nameLoop);
    }
  }

  /* ----------------------------------------------------------
     5. SCROLL PROGRESS + %
     ---------------------------------------------------------- */
  const progressFill    = $(".scroll-progress-fill");
  const scrollPercentEl = $("#scrollPercent");

  function updateProgress() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;

    if (progressFill) progressFill.style.transform = `scaleX(${p})`;
    if (scrollPercentEl) {
      scrollPercentEl.textContent = Math.round(p * 100) + "%";
      scrollPercentEl.classList.toggle("active", p > 0.02);
    }
  }

  /* ----------------------------------------------------------
     6. NAV
     ---------------------------------------------------------- */
  const navWrap   = $(".nav-wrap");
  const navToggle = $("#navToggle");
  const navLinks  = $("#navLinks");

  window.addEventListener("scroll", () => {
    if (navWrap) navWrap.classList.toggle("scrolled", window.scrollY > 40);
  }, { passive: true });

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });

    $$("#navLinks a").forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", (e) => {
      if (
        navLinks.classList.contains("open") &&
        !navLinks.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ----------------------------------------------------------
     7. SECTION DOTS + ACTIVE NAV LINK
     ---------------------------------------------------------- */
  const sectionDotsEl = $("#sectionDots");
  const mainSections  = $$("main section[id]");

  if (sectionDotsEl && mainSections.length) {
    mainSections.forEach((sec) => {
      const dot = document.createElement("a");
      dot.href = `#${sec.id}`;
      dot.className = "section-dot";
      dot.dataset.target = sec.id;
      dot.setAttribute("aria-label", `Go to ${sec.id}`);
      dot.innerHTML = `<span></span><em>${sec.id}</em>`;
      sectionDotsEl.appendChild(dot);
    });

    const dotMap = new Map();
    $$(".section-dot").forEach((d) => dotMap.set(d.dataset.target, d));

    if ("IntersectionObserver" in window) {
      const dotObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            $$(".section-dot").forEach((d) => d.classList.remove("active"));
            const active = dotMap.get(entry.target.id);
            if (active) active.classList.add("active");
          });
        },
        { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
      );
      mainSections.forEach((s) => dotObserver.observe(s));
    }
  }

  const navLinkMap = new Map();
  $$("#navLinks a[data-link]").forEach((a) => {
    navLinkMap.set(a.getAttribute("href").slice(1), a);
  });

  if ("IntersectionObserver" in window && mainSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          $$("#navLinks a").forEach((a) => a.classList.remove("active"));
          const active = navLinkMap.get(entry.target.id);
          if (active) active.classList.add("active");
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    mainSections.forEach((s) => navObserver.observe(s));
  }

  /* ----------------------------------------------------------
     8. TYPEWRITER
     ---------------------------------------------------------- */
  const typedEl = $("#typed");

  if (typedEl) {
    const phrases = [
      "Reporting Analyst II",
      "Automation Engineer",
      "Power Platform Developer",
      "SQL & Power BI Specialist",
      "AI-Assisted Builder",
      "Process Simplifier"
    ];

    let phraseIndex = 0;
    let charIndex   = 0;
    let deleting    = false;
    let timer       = null;

    const TYPE_SPEED   = 64;
    const DELETE_SPEED = 30;
    const HOLD_TIME    = 1800;
    const GAP_TIME     = 360;

    function tick() {
      const current = phrases[phraseIndex];

      if (!deleting) {
        charIndex++;
        typedEl.textContent = current.slice(0, charIndex);

        if (charIndex === current.length) {
          deleting = true;
          timer = setTimeout(tick, HOLD_TIME);
          return;
        }
        timer = setTimeout(tick, TYPE_SPEED + Math.random() * 40);
      } else {
        charIndex--;
        typedEl.textContent = current.slice(0, charIndex);

        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          timer = setTimeout(tick, GAP_TIME);
          return;
        }
        timer = setTimeout(tick, DELETE_SPEED);
      }
    }

    onBoot(() => { timer = setTimeout(tick, 450); });
  }

  /* ----------------------------------------------------------
     9. REVEAL OBSERVERS
     ---------------------------------------------------------- */
  const revealEls = $$(".reveal");

  if ("IntersectionObserver" in window && !prefersReduced) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -7% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ----------------------------------------------------------
     10. COUNTERS
     ---------------------------------------------------------- */
  const counters = $$("[data-count]");

  function animateCounter(el) {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const duration = 1500;
    const start = performance.now();

    function frame(now) {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const value = Math.round(target * eased);
      el.textContent = value + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if ("IntersectionObserver" in window && counters.length && !prefersReduced) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((c) => counterObserver.observe(c));
  } else {
    counters.forEach((c) => {
      c.textContent = c.dataset.count + (c.dataset.suffix || "");
    });
  }

  /* ----------------------------------------------------------
     11. CUSTOM CURSOR + TRAIL (Spring-driven)
     ---------------------------------------------------------- */
  const cursorDot   = $("#cursorDot");
  const cursorRing  = $("#cursorRing");
  const cursorTrail = $("#cursorTrail");

  let trailDots = [];

  if (finePointer && cursorDot && cursorRing && !prefersReduced) {
    document.body.classList.add("has-cursor", "cursor-active");

    if (cursorTrail) {
      const COUNT = 8;
      for (let i = 0; i < COUNT; i++) {
        const d = document.createElement("div");
        d.className = "trail-dot";
        cursorTrail.appendChild(d);
        trailDots.push({
          el: d,
          x: new Spring(mouse.tx, { stiffness: 180 - i * 14, damping: 22 }),
          y: new Spring(mouse.ty, { stiffness: 180 - i * 14, damping: 22 })
        });
      }
    }

    const dotX  = new Spring(mouse.tx, { stiffness: 420, damping: 28 });
    const dotY  = new Spring(mouse.ty, { stiffness: 420, damping: 28 });
    const ringX = new Spring(mouse.tx, { stiffness: 140, damping: 18 });
    const ringY = new Spring(mouse.ty, { stiffness: 140, damping: 18 });

    const hoverTargets = "a, button, .chip, .tags span, .cert-card, .skill-card, .tl-card, .stack-card, .section-dot, .chat-cat, .chat-quick-btn";

    let ringHalf = 19;
    function syncRingSize() {
      ringHalf = (cursorRing.offsetWidth || 38) / 2;
    }
    syncRingSize();
    window.addEventListener("resize", syncRingSize, { passive: true });
    document.addEventListener("pointerover", (e) => {
      if (e.target.closest(hoverTargets)) {
        cursorRing.classList.add("is-hover");
        setTimeout(syncRingSize, 320);
      }
    });
    document.addEventListener("pointerout", (e) => {
      if (e.target.closest(hoverTargets)) {
        cursorRing.classList.remove("is-hover");
        setTimeout(syncRingSize, 320);
      }
    });

    let last = performance.now();
    function cursorLoop(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      dotX.setTarget(mouse.tx);
      dotY.setTarget(mouse.ty);
      ringX.setTarget(mouse.tx);
      ringY.setTarget(mouse.ty);

      dotX.step(dt);
      dotY.step(dt);
      ringX.step(dt);
      ringY.step(dt);

      const dotSize = 10;
      cursorDot.style.transform =
        `translate3d(${(dotX.value - dotSize / 2).toFixed(2)}px, ${(dotY.value - dotSize / 2).toFixed(2)}px, 0)`;

      cursorRing.style.transform =
        `translate3d(${(ringX.value - ringHalf).toFixed(2)}px, ${(ringY.value - ringHalf).toFixed(2)}px, 0)`;

      for (const td of trailDots) {
        td.x.setTarget(mouse.tx);
        td.y.setTarget(mouse.ty);
        td.x.step(dt);
        td.y.step(dt);
        td.el.style.transform =
          `translate3d(${(td.x.value - 3).toFixed(2)}px, ${(td.y.value - 3).toFixed(2)}px, 0)`;
      }

      requestAnimationFrame(cursorLoop);
    }

    requestAnimationFrame(cursorLoop);
  }

  /* ----------------------------------------------------------
     12. PAGE-WIDE SPOTLIGHT
     ---------------------------------------------------------- */
  const spotlight = $("#spotlight");

  if (finePointer && spotlight && !prefersReduced) {
    const sx = new Spring(mouse.tx, { stiffness: 110, damping: 18 });
    const sy = new Spring(mouse.ty, { stiffness: 110, damping: 18 });

    let last = performance.now();
    function spotLoop(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      sx.setTarget(mouse.tx);
      sy.setTarget(mouse.ty);
      sx.step(dt);
      sy.step(dt);

      spotlight.style.setProperty("--mx", sx.value.toFixed(1) + "px");
      spotlight.style.setProperty("--my", sy.value.toFixed(1) + "px");
      requestAnimationFrame(spotLoop);
    }
    requestAnimationFrame(spotLoop);
  }

  /* ----------------------------------------------------------
     13. HERO GRID mouse response
     ---------------------------------------------------------- */
  const heroGrid = $(".hero-grid");

  if (finePointer && heroGrid && !prefersReduced) {
    const gx = new Spring(0, { stiffness: 90, damping: 16 });
    const gy = new Spring(0, { stiffness: 90, damping: 16 });

    let last = performance.now();
    function gridLoop(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const nx = (mouse.tx / window.innerWidth - 0.5) * 2;
      const ny = (mouse.ty / window.innerHeight - 0.5) * 2;

      gx.setTarget(nx * 26);
      gy.setTarget(ny * 26);
      gx.step(dt);
      gy.step(dt);

      heroGrid.style.transform = `translate3d(${gx.value.toFixed(2)}px, ${gy.value.toFixed(2)}px, 0)`;
      requestAnimationFrame(gridLoop);
    }
    requestAnimationFrame(gridLoop);
  }

  /* ----------------------------------------------------------
     14. 3D TILT CARDS (Spring)
     ---------------------------------------------------------- */
  const tiltCards = $$("[data-tilt]");

  if (finePointer && !prefersReduced) {
    tiltCards.forEach((card) => {
      const maxTilt = parseFloat(card.dataset.tilt) || 7;

      const rx = new Spring(0, { stiffness: 140, damping: 18 });
      const ry = new Spring(0, { stiffness: 140, damping: 18 });

      let running = false;

      function loop() {
        const dt = 1 / 60;
        rx.step(dt);
        ry.step(dt);

        card.style.transform =
          `perspective(1000px) rotateX(${rx.value.toFixed(2)}deg) rotateY(${ry.value.toFixed(2)}deg) translateZ(0)`;

        if (!rx.settled || !ry.settled) {
          requestAnimationFrame(loop);
        } else {
          running = false;
        }
      }

      function kick() {
        if (!running) {
          running = true;
          requestAnimationFrame(loop);
        }
      }

      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);

        ry.setTarget((px - 0.5) * 2 * maxTilt);
        rx.setTarget(-(py - 0.5) * 2 * maxTilt);
        kick();
      });

      card.addEventListener("pointerleave", () => {
        rx.setTarget(0);
        ry.setTarget(0);
        kick();
      });
    });
  }

  /* ----------------------------------------------------------
     15. MAGNETIC BUTTONS + liquid fill (Spring)
     ---------------------------------------------------------- */
  const magnets = $$("[data-magnet]");

  if (finePointer && !prefersReduced) {
    magnets.forEach((el) => {
      const strength = parseFloat(el.dataset.magnet) || 0.2;

      const x = new Spring(0, { stiffness: 180, damping: 18 });
      const y = new Spring(0, { stiffness: 180, damping: 18 });

      let running = false;

      function loop() {
        const dt = 1 / 60;
        x.step(dt);
        y.step(dt);
        el.style.transform = `translate3d(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px, 0)`;

        if (!x.settled || !y.settled) requestAnimationFrame(loop);
        else running = false;
      }

      function kick() {
        if (!running) {
          running = true;
          requestAnimationFrame(loop);
        }
      }

      el.addEventListener("pointermove", (e) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        x.setTarget((e.clientX - cx) * strength);
        y.setTarget((e.clientY - cy) * strength);

        el.style.setProperty("--bx", `${e.clientX - rect.left}px`);
        el.style.setProperty("--by", `${e.clientY - rect.top}px`);
        kick();
      });

      el.addEventListener("pointerleave", () => {
        x.setTarget(0);
        y.setTarget(0);
        kick();
      });
    });
  }

  /* ----------------------------------------------------------
     16. PARALLAX ELEMENTS
     ---------------------------------------------------------- */
  const parallaxEls = $$("[data-parallax]");

  if (finePointer && !prefersReduced && parallaxEls.length) {
    const springs = parallaxEls.map((el) => ({
      el,
      depth: parseFloat(el.dataset.parallax) || 1,
      x: new Spring(0, { stiffness: 80, damping: 16 }),
      y: new Spring(0, { stiffness: 80, damping: 16 })
    }));

    function parallaxLoop() {
      const dt = 1 / 60;
      const nx = (mouse.tx / window.innerWidth - 0.5) * 2;
      const ny = (mouse.ty / window.innerHeight - 0.5) * 2;

      springs.forEach((s) => {
        s.x.setTarget(nx * s.depth * 14);
        s.y.setTarget(ny * s.depth * 14);
        s.x.step(dt);
        s.y.step(dt);
        s.el.style.transform =
          `translate3d(${s.x.value.toFixed(2)}px, ${s.y.value.toFixed(2)}px, 0)`;
      });

      requestAnimationFrame(parallaxLoop);
    }
    requestAnimationFrame(parallaxLoop);
  }

  /* ----------------------------------------------------------
     17. STICKY PROJECT STACK + mouse spotlight on active card
     ---------------------------------------------------------- */
  const stackCards = $$(".stack-card");

  if (stackCards.length && !prefersReduced) {
    const isMobile = () => window.matchMedia("(max-width: 640px)").matches;

    function getBaseTop() {
      return window.matchMedia("(max-width: 860px)").matches ? 80 : 96;
    }
    function getStep() {
      return window.matchMedia("(max-width: 860px)").matches ? 12 : 16;
    }

    function updateStack() {
      if (isMobile()) {
        stackCards.forEach((c) => {
          c.style.transform = "";
          c.style.opacity = "";
          c.style.filter = "";
        });
        return;
      }

      const BASE_TOP = getBaseTop();
      const STEP = getStep();

      stackCards.forEach((card, i) => {
        const inner = $(".stack-inner", card);

        if (inner && finePointer) {
          const rect = card.getBoundingClientRect();
          const mx = ((mouse.tx - rect.left) / Math.max(rect.width, 1)) * 100;
          const my = ((mouse.ty - rect.top) / Math.max(rect.height, 1)) * 100;
          inner.style.setProperty("--mx", clamp(mx, 0, 100) + "%");
          inner.style.setProperty("--my", clamp(my, 0, 100) + "%");
        }

        const next = stackCards[i + 1];
        if (!next) {
          card.style.transform = "scale(1) translateY(0)";
          card.style.opacity = "1";
          card.style.filter = "blur(0px)";
          return;
        }

        const nextRect = next.getBoundingClientRect();
        const nextStickyTop = BASE_TOP + (i + 1) * STEP;
        const denom = window.innerHeight - nextStickyTop;
        const p = denom > 0 ? clamp((window.innerHeight - nextRect.top) / denom, 0, 1) : 0;

        const scale   = 1 - 0.05 * p;
        const yShift  = -10 * p;
        const opacity = 1 - 0.45 * p;
        const blur    = 2.6 * p;

        card.style.transform = `scale(${scale.toFixed(4)}) translateY(${yShift.toFixed(2)}px)`;
        card.style.opacity   = opacity.toFixed(3);
        card.style.filter    = `blur(${blur.toFixed(2)}px)`;
      });
    }

    let stackRaf = null;
    function onStackScroll() {
      if (stackRaf) return;
      stackRaf = requestAnimationFrame(() => {
        updateStack();
        stackRaf = null;
      });
    }

    window.addEventListener("scroll", onStackScroll, { passive: true });
    window.addEventListener("resize", onStackScroll);
    window.addEventListener("pointermove", onStackScroll, { passive: true });
    updateStack();
  }

  /* ----------------------------------------------------------
     18. KINETIC MARQUEE
     ---------------------------------------------------------- */
  const marqueeTrack = $("#marqueeTrack");

  if (marqueeTrack && !prefersReduced) {
    let lastY = window.scrollY;
    let lastTime = performance.now();
    const baseDuration = 40;
    let currentDuration = baseDuration;

    function updateMarqueeSpeed() {
      const now = performance.now();
      const dy = window.scrollY - lastY;
      const dt = now - lastTime;
      const velocity = Math.abs(dy) / Math.max(dt, 1) * 1000;

      lastY = window.scrollY;
      lastTime = now;

      const speedFactor = clamp(1 - velocity / 2800, 0.35, 1.6);
      const newDuration = baseDuration * speedFactor;

      currentDuration = lerp(currentDuration, newDuration, 0.15);
      marqueeTrack.style.animationDuration = currentDuration.toFixed(2) + "s";

      requestAnimationFrame(updateMarqueeSpeed);
    }

    requestAnimationFrame(updateMarqueeSpeed);
  }

  /* ----------------------------------------------------------
     19. BRIGHT INTERACTIVE CONSTELLATION CANVAS
     ---------------------------------------------------------- */
  const canvas = $("#bg-canvas");

  if (canvas && !prefersReduced) {
    const ctx = canvas.getContext("2d", { alpha: true });

    let w = 0, h = 0, dpr = 1;
    let particles = [];
    let animId = null;

    const CONFIG = {
      density: 0.000065,
      maxCount: 88,
      linkDist: 145,
      mouseDist: 200,
      speed: 0.22,
      radiusMin: 1.2,
      radiusMax: 2.6
    };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;

      canvas.width  = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width  = w + "px";
      canvas.style.height = h + "px";

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    }

    function buildParticles() {
      const count = Math.min(CONFIG.maxCount, Math.max(30, Math.floor(w * h * CONFIG.density)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * CONFIG.speed,
        vy: (Math.random() - 0.5) * CONFIG.speed,
        r: CONFIG.radiusMin + Math.random() * (CONFIG.radiusMax - CONFIG.radiusMin),
        color: Math.random() < 0.33 ? [79, 70, 229] :
               Math.random() < 0.5  ? [8, 145, 178] :
               Math.random() < 0.75 ? [219, 39, 119] : [124, 58, 237],
        phase: Math.random() * Math.PI * 2
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const time = performance.now() * 0.001;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.x += Math.sin(time + p.phase) * 0.06;
        p.y += Math.cos(time + p.phase) * 0.06;

        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < CONFIG.linkDist * CONFIG.linkDist) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / CONFIG.linkDist) * 0.28;
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;
            const wave = Math.sin(time * 0.6 + i * 0.3 + j * 0.2) * 10;

            const c = [
              Math.round((a.color[0] + b.color[0]) / 2),
              Math.round((a.color[1] + b.color[1]) / 2),
              Math.round((a.color[2] + b.color[2]) / 2)
            ];

            ctx.strokeStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(midX + wave, midY - wave, b.x, b.y);
            ctx.stroke();
          }
        }

        const mdx = a.x - mouse.x;
        const mdy = a.y - mouse.y;
        const mDistSq = mdx * mdx + mdy * mdy;

        if (mDistSq < CONFIG.mouseDist * CONFIG.mouseDist) {
          const mDist = Math.sqrt(mDistSq);
          const alpha = (1 - mDist / CONFIG.mouseDist) * 0.55;
          ctx.strokeStyle = `rgba(${a.color[0]}, ${a.color[1]}, ${a.color[2]}, ${alpha})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      for (const p of particles) {
        const pulse = 0.75 + 0.25 * Math.sin(time * 1.6 + p.phase);
        const [r, g, b] = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.6 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.08)`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    }

    function start() { if (!animId) animId = requestAnimationFrame(draw); }
    function stop()  { if (animId) { cancelAnimationFrame(animId); animId = null; } }

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 160);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    resize();
    start();
  }

  /* ----------------------------------------------------------
     20. FOOTER YEAR
     ---------------------------------------------------------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ----------------------------------------------------------
     21. SMOOTH ANCHOR SCROLL
     ---------------------------------------------------------- */
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;

    const href = link.getAttribute("href");
    if (!href || href === "#") return;

    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();

    const navH = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue("--nav-h")
    ) || 76;

    const top = target.getBoundingClientRect().top + window.scrollY - navH + 1;

    window.scrollTo({
      top,
      behavior: prefersReduced ? "auto" : "smooth"
    });
  });

  /* ----------------------------------------------------------
     22. STATIC RECRUITER CHATBOT (Category-wise Pre-loaded Q&A)
     ---------------------------------------------------------- */
  const chatWidget   = $("#chatWidget");
  const chatLauncher = $("#chatLauncher");
  const chatPanel    = $("#chatPanel");
  const chatClose    = $("#chatClose");
  const chatCatsEl   = $("#chatCats");
  const chatMessages = $("#chatMessages");
  const chatQuickEl  = $("#chatQuick");
  const chatForm     = $("#chatForm");
  const chatInput    = $("#chatInput");
  const heroAskBtn   = $("#heroAskBtn");

  if (chatWidget && chatLauncher && chatPanel && chatMessages) {
    const CHAT_KB = [
      // OVERVIEW
      {
        cat: "Overview",
        q: "Tell me about Deepan",
        keywords: ["about", "summary", "who", "profile", "overview", "introduce", "deepan"],
        a: "Deepan Chakravarthy M is a Business Intelligence, Automation, and Reporting Professional with nearly 10 years of experience across US mortgage and healthcare operations. Currently he is Reporting Analyst II at Rocket India (formerly Mr. Cooper), based in Bangalore. He has delivered 100+ scalable reporting and automation solutions that cut reporting turnaround by 30–50% and reduced rework by 40%+."
      },
      {
        cat: "Overview",
        q: "What is his current role & location?",
        keywords: ["role", "current", "company", "rocket", "location", "bangalore", "title", "analyst"],
        a: "Current role: Reporting Analyst II at Rocket India (formerly Mr. Cooper), Feb 2022 – Present. Location: Bangalore, Karnataka, India. He works as a reporting, analytics, automation, and operational support partner across all Lines of Business."
      },
      {
        cat: "Overview",
        q: "What measurable impact has he delivered?",
        keywords: ["impact", "results", "metrics", "roi", "percent", "reduction", "30", "40", "turnaround"],
        a: "Key measurable impact: 100+ solutions deployed; reporting turnaround cut by 30–50%; data inconsistencies and rework reduced by 40%+; improved stakeholder visibility into KPIs and operational metrics across 11+ Lines of Business."
      },

      // EXPERIENCE
      {
        cat: "Experience",
        q: "Which Lines of Business has he supported?",
        keywords: ["lines of business", "lob", "lobs", "departments", "hr", "servicing", "originations", "escrow", "contact center"],
        a: "At Rocket India he supports HR, Workplace Services (Admins, transportation, cafeteria, billing), Contact Center (Customer Relationships - Originations & Operations, Chats & Email), Investors Servicing, Originations, and Servicing (PYRO, Escrow, CMOD, Foreclosure, Performing Servicing, Rushmore) — covering all Lines of Business in the mortgage process plus Governance."
      },
      {
        cat: "Experience",
        q: "What is his previous work experience?",
        keywords: ["previous", "past", "history", "xome", "cognizant", "vulcan", "timeline"],
        a: "Before Rocket India: Xome India Pvt. Ltd. (Apr 2019 – Feb 2022) as Process Associate I handling Property Preservation, utility pay-and-deny, QC codes, FileNet and Mail R.E.O.; Vulcan Express (Aug–Nov 2018) as Delivery Executive (Data) building a VBA + MS Access tool; Cognizant (Jan 2016 – Jan 2018) as Process Executive — Digital Ops Expert in US Healthcare billing."
      },
      {
        cat: "Experience",
        q: "What domain knowledge does he bring?",
        keywords: ["domain", "mortgage", "healthcare", "property preservation", "foreclosure", "governance"],
        a: "Nearly 10 years of domain context in regulated US operations: US Mortgage Servicing (PYRO, Escrow, CMOD, Foreclosure, Performing Servicing, Rushmore), Investors Servicing, Originations, Property Preservation, Contact Center Operations, Governance, and US Healthcare Billing/Claims."
      },

      // TECH & AI
      {
        cat: "Tech & AI",
        q: "What is his core tech stack?",
        keywords: ["stack", "skills", "tech", "tools", "power bi", "sql", "salesforce", "postgresql", "ssis", "ssrs"],
        a: "Core stack: Power BI + DAX, SQL, SSMS, SSRS, SSIS, PostgreSQL, Salesforce, Power Apps, Power Automate, SharePoint, Adaptive Cards, VBA, Excel (advanced), Python, C# (.NET), Visual Studio, HTML, CSS, JavaScript, Git & GitHub, and MS Access."
      },
      {
        cat: "Tech & AI",
        q: "How does he use AI in his daily work?",
        keywords: ["ai", "copilot", "claude", "github copilot", "copilot studio", "llm", "prompt", "agents"],
        a: "He uses GitHub Copilot for AI pair-programming, Copilot Studio for building conversational agents and flows, and Claude Code for complex automation and refactoring in Visual Studio. He also applies prompt engineering to accelerate reporting and automation delivery."
      },
      {
        cat: "Tech & AI",
        q: "What kind of Power BI & data engineering work does he do?",
        keywords: ["power bi", "dax", "data model", "etl", "ssis", "ssrs", "pipeline", "validation", "trend analysis"],
        a: "He designs interactive Power BI dashboards with optimized data models and DAX, develops automated reporting pipelines using SSIS/SSRS/Power Automate, builds SharePoint → SQL/PostgreSQL ETL and validation frameworks, and performs trend analysis and performance optimization."
      },

      // IMPACT & PROJECTS
      {
        cat: "Impact & Projects",
        q: "What are his key projects?",
        keywords: ["projects", "work", "bps", "workbench", "sharepoint", "automation suite", "case management"],
        a: "Key projects: BPS Reporting Workbench (centralized trackers/SOPs/workflows), Cross-LOB Automation & Reporting Suite (100+ solutions), Production Tracking & Governance Platform, SharePoint → SQL/PostgreSQL Automation Framework, Workflow Assignment & Case Management, Operational Reporting & Analytics Suite, Self-Service Utilities, and AI-Assisted Development / Copilot Studio Agents."
      },
      {
        cat: "Impact & Projects",
        q: "How does he approach automation?",
        keywords: ["approach", "automation", "process", "ownership", "end-to-end", "delivery"],
        a: "He owns delivery end-to-end: requirements → design → development → testing → deployment → post-production support. Because he has worked in the queues and processes himself, his automations fit the real workflow, eliminate repetitive manual steps, and focus on measurable turnaround and accuracy gains."
      },

      // AWARDS & CERTS
      {
        cat: "Awards & Certs",
        q: "What awards has he won?",
        keywords: ["awards", "award", "unsung", "trailblazer", "ascend", "annual day", "monthly", "recognition"],
        a: "Deepan received the Unsung Trailblazer Award at Rocket India's 2026 Annual Day (ASCEND), along with various Monthly Awards for impact in Business Analytics, Automations, and Reporting."
      },
      {
        cat: "Awards & Certs",
        q: "What certifications and education does he hold?",
        keywords: ["certifications", "certs", "education", "bba", "coursera", "simplilearn", "degree", "ai"],
        a: "Education: Bachelor of Business Administration (BBA), Nazareth College of Arts & Science, Chennai (2012–2015). Certifications (13+): 7 AI certifications from Coursera (2026), Complete Data Analytics (LearnTube, 2025), and multiple SQL/PostgreSQL certifications from SimpliLearn UpSkill (2024)."
      },

      // CONTACT
      {
        cat: "Contact",
        q: "How can I contact or hire Deepan?",
        keywords: ["contact", "hire", "email", "phone", "linkedin", "reach", "call", "resume"],
        a: "You can reach Deepan directly: Email: deepanchakravarthy13@gmail.com | Phone: +91 86681 77427 | LinkedIn: linkedin.com/in/deepan-chakravarthy-7129771a0 | Location: Bangalore, Karnataka, India. He is open to conversations around Business Intelligence, Automation, and Reporting roles."
      }
    ];

    const CATEGORIES = ["Overview", "Experience", "Tech & AI", "Impact & Projects", "Awards & Certs", "Contact"];
    let activeCategory = "Overview";
    let hasGreeted = false;

    function createMsgEl(role, text) {
      const div = document.createElement("div");
      div.className = `chat-msg ${role}`;
      div.innerHTML = text;
      return div;
    }

    function scrollChatToBottom() {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function pushMessage(role, text, instant = false) {
      const el = createMsgEl(role, text);
      chatMessages.appendChild(el);
      scrollChatToBottom();
      return el;
    }

    function showTypingAndReply(answer) {
      const typing = document.createElement("div");
      typing.className = "chat-typing";
      typing.innerHTML = "<span></span><span></span><span></span>";
      chatMessages.appendChild(typing);
      scrollChatToBottom();

      const delay = prefersReduced ? 80 : 420;
      setTimeout(() => {
        typing.remove();
        pushMessage("bot", answer);
      }, delay);
    }

    function renderCategories() {
      if (!chatCatsEl) return;
      chatCatsEl.innerHTML = "";
      CATEGORIES.forEach((cat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chat-cat" + (cat === activeCategory ? " active" : "");
        btn.textContent = cat;
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(cat === activeCategory));
        btn.addEventListener("click", () => {
          activeCategory = cat;
          renderCategories();
          renderQuickQuestions();
        });
        chatCatsEl.appendChild(btn);
      });
    }

    function renderQuickQuestions() {
      if (!chatQuickEl) return;
      chatQuickEl.innerHTML = "";
      const items = CHAT_KB.filter((item) => item.cat === activeCategory).slice(0, 3);
      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chat-quick-btn";
        btn.textContent = item.q;
        btn.addEventListener("click", () => handleQuestionClick(item));
        chatQuickEl.appendChild(btn);
      });
    }

    function handleQuestionClick(item) {
      pushMessage("user", item.q);
      showTypingAndReply(item.a);
    }

    function findBestMatch(query) {
      const q = query.toLowerCase().trim();
      if (!q) return null;

      let best = null;
      let bestScore = 0;

      CHAT_KB.forEach((item) => {
        let score = 0;
        if (q.includes(item.q.toLowerCase())) score += 10;
        item.keywords.forEach((kw) => {
          if (q.includes(kw.toLowerCase())) score += 3;
        });
        if (score > bestScore) {
          bestScore = score;
          best = item;
        }
      });

      return bestScore > 0 ? best : null;
    }

    function initChatGreeting() {
      if (hasGreeted) return;
      hasGreeted = true;
      pushMessage(
        "bot",
        "Hi! I'm Deepan's Recruiter Assistant. Pick a category or click a suggested question to get instant answers about his experience, tech stack, projects, awards, or contact details."
      );
    }

    function openChat() {
      initChatGreeting();
      renderCategories();
      renderQuickQuestions();
      chatPanel.classList.add("open");
      chatPanel.setAttribute("aria-hidden", "false");
      chatLauncher.setAttribute("aria-expanded", "true");
      scrollChatToBottom();
    }

    function closeChat() {
      chatPanel.classList.remove("open");
      chatPanel.setAttribute("aria-hidden", "true");
      chatLauncher.setAttribute("aria-expanded", "false");
    }

    chatLauncher.addEventListener("click", () => {
      if (chatPanel.classList.contains("open")) closeChat();
      else openChat();
    });

    if (heroAskBtn) {
      heroAskBtn.addEventListener("click", () => {
        openChat();
      });
    }

    if (chatClose) chatClose.addEventListener("click", closeChat);

    if (chatForm) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = (chatInput.value || "").trim();
        if (!val) return;
        chatInput.value = "";
        pushMessage("user", val);

        const match = findBestMatch(val);
        if (match) {
          showTypingAndReply(match.a);
        } else {
          showTypingAndReply(
            "I only have pre-loaded answers about Deepan's profile. Try keywords like: <strong>Power BI</strong>, <strong>Salesforce</strong>, <strong>awards</strong>, <strong>contact</strong>, <strong>projects</strong>, or pick a category above."
          );
        }
      });
    }

    renderCategories();
    renderQuickQuestions();
  }

  /* ----------------------------------------------------------
     Initial paint
     ---------------------------------------------------------- */
  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  window.__portfolio = {
    mouse,
    version: "3.2.0-bright-prism-chatbot",
    booted: () => booted
  };
})();