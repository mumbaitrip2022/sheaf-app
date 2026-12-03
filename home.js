// Sheaf home: reveals, rotating headline, race, product tabs, and the hero demo (plays itself, and you can drive it).
(() => {
  document.documentElement.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const set = (el, k, v) => el.style.setProperty(k, v);

  // Header hairline once the page moves.
  const top = $(".top");
  if (top) { const f = () => top.style.setProperty("--k", Math.min(1, Math.max(0, scrollY / 150)).toFixed(3)); addEventListener("scroll", f, { passive: true }); f(); }

  // Reading progress on the header, and a download dock on phones once the hero is gone.
  const dock = $("[data-dock]"), heroEnd = () => ($(".hero .demo")?.getBoundingClientRect().bottom ?? 0);
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (dock) { const on = heroEnd() < 0 && (innerHeight + scrollY) < document.documentElement.scrollHeight - 600; dock.classList.toggle("on", on); dock.setAttribute("aria-hidden", !on); $("a", dock).tabIndex = on ? 0 : -1; }
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Big numbers count up the first time they're seen.
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, m = el.textContent.match(/^([\d.]+)(.*)$/); if (!m || reduce) return;
    const end = parseFloat(m[1]), dec = (m[1].split(".")[1] || "").length, rest = m[2], t0 = performance.now();
    const k = now => { const x = clamp((now - t0) / 1200), v = end * (1 - Math.pow(1 - x, 3)); el.textContent = v.toFixed(dec) + rest; if (x < 1) requestAnimationFrame(k); };
    requestAnimationFrame(k);
  }), { threshold: .6 });
  $$("[data-count]").forEach(el => cio.observe(el));

  // Why: the website lane uploads the file (counter climbs to 42.7 MB each trip); the Sheaf lane stays at 0.
  $$("[data-flow]").forEach(fl => {
    const up = $("[data-up]", fl); let t0 = 0, raf = 0;
    const fmt = v => v.toLocaleString(document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " MB";
    const tick = now => { const x = ((now - t0) % 2400) / 2400, p = clamp((x - .12) / .58); up.textContent = fmt(42.7 * (1 - Math.pow(1 - p, 2))); raf = requestAnimationFrame(tick); };
    if (reduce) { up.textContent = fmt(42.7); return; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { fl.classList.add("play"); fl.getAnimations?.({ subtree: true }).forEach(a => { a.currentTime = 0; }); t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
      else { fl.classList.remove("play"); cancelAnimationFrame(raf); }
    }, { threshold: .4 }).observe(fl);
  });

  // Reveal blocks as they enter.
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$("[data-in]").forEach(el => io.observe(el));

  // Headline: the quoted search retypes itself, each in its own colour.
  const roll = $(".roll");
  // Fit: size the headline so the longest rotating search still fits on its line (long German or Portuguese
  // terms on a phone), instead of clipping or wrapping it mid-rotation.
  if (roll) {
    const h1 = roll.closest(".display"), rw = $(".roll-w", roll), all = JSON.parse(roll.dataset.words).map(x => x[0]);
    const fit = () => {
      h1.style.fontSize = "";
      const keep = rw.textContent, avail = h1.parentElement.clientWidth;
      let widest = 0;
      all.forEach(x => { rw.textContent = x; widest = Math.max(widest, roll.getBoundingClientRect().width); });
      rw.textContent = keep;
      const base = parseFloat(getComputedStyle(h1).fontSize);
      if (widest > avail) h1.style.fontSize = Math.floor(base * avail / widest * 0.98) + "px";
    };
    fit(); addEventListener("resize", fit);
    if (document.fonts) document.fonts.ready.then(fit);
  }
  if (roll && !reduce) {
    const words = JSON.parse(roll.dataset.words), w = $(".roll-w", roll); let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      w.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-.3em)", opacity: 0 }], { duration: 240, easing: "cubic-bezier(.55,0,.75,.2)" }).onfinish = () => {
        w.textContent = words[i][0]; set(roll, "--c", words[i][1]);
        w.animate([{ transform: "translateY(.4em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, easing: "cubic-bezier(.22,1,.36,1)" });
      };
    }, 2600);
  }

  // The race: 42.7 MB, two trips, shown 8x faster than real time.
  $$("[data-race]").forEach(race => {
    const total = +race.dataset.total, lanes = $$(".lane", race).map(l => ({ fill: $(".fill", l), t: $(".t", l), end: +l.dataset.end }));
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf); const t0 = performance.now();
      const step = now => {
        const s = reduce ? total : (now - t0) / 1000 * 8;
        lanes.forEach(l => { const v = Math.min(s, l.end); l.fill.style.width = Math.max(v / total * 100, v > 0 ? 1.2 : 0) + "%"; l.t.textContent = (v < 10 ? v.toFixed(1) : Math.round(v)) + " s"; });
        if (s < total) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { run(); o.disconnect(); } }, { threshold: .6 }).observe(race);
    $(".again", race)?.addEventListener("click", run);
  });

  // Product tabs: keyboard-friendly, auto-advance while visible until someone picks one.
  // Card decks: a card plays its demo as it arrives; the one beneath recedes as the next slides over it.
  const counters = p => $$("[data-from]", p).forEach(b => {
    const a = +b.dataset.from, z = +b.dataset.to, s = performance.now() + 300;
    if (reduce) { b.textContent = z.toFixed(1); return; }
    const k = now => { const x = clamp((now - s) / 1100), e = 1 - Math.pow(1 - x, 4); b.textContent = (a + (z - a) * e).toFixed(1); if (x < 1) requestAnimationFrame(k); };
    b.textContent = a.toFixed(1); requestAnimationFrame(k);
  });
  $$("[data-deck]").forEach(deck => {
    const cards = $$(":scope > .card", deck);
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !e.target.classList.contains("show")) { e.target.classList.add("show"); counters(e.target); }
    }), { threshold: .3 });
    cards.forEach(c => io.observe(c));
    // Job cards loop: gesture (.go, 1.9 s) → the job (.run) → hold → reset. Only while the card is on screen.
    const jobs = cards.filter(c => c.classList.contains("pane"));
    if (reduce) jobs.forEach(c => c.classList.add("run"));
    else jobs.forEach(c => {
      let on = false, timers = [];
      const later = (f, ms) => timers.push(setTimeout(f, ms));
      const cycle = () => {
        if (!on) return;
        c.classList.add("reset"); c.classList.remove("go", "run");
        $$("[data-from]", c).forEach(b => { b.textContent = (+b.dataset.from).toFixed(1); });   // back to the "before" sizes
        void c.offsetWidth; c.classList.remove("reset");
        c.classList.add("go");
        later(() => { c.classList.add("run"); counters(c); }, 1750);
        later(cycle, 7200);
      };
      new IntersectionObserver(([e]) => {
        const vis = e.isIntersecting && !document.hidden;
        if (vis && !on) { on = true; cycle(); }
        else if (!vis && on) { on = false; timers.forEach(clearTimeout); timers = []; }
      }, { threshold: .45 }).observe(c);
    });
    if (reduce) return;
    let raf = 0;
    const fit = () => cards.forEach(c => {          // pin only cards that fit on screen below the header
      c.classList.remove("flow");
      const top = parseFloat(getComputedStyle(c).top) || 0;
      c.classList.toggle("flow", c.offsetHeight > innerHeight - top - 16);
    });
    const update = () => {
      raf = 0;
      cards.forEach((c, i) => {
        const n = cards[i + 1];
        let cover = 0;
        if (n && !c.classList.contains("flow")) { const top = parseFloat(getComputedStyle(c).top) || 0, h = c.offsetHeight; cover = clamp((top + h - n.getBoundingClientRect().top) / h); }
        c.style.setProperty("--cover", cover.toFixed(3));
      });
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener("resize", () => { fit(); update(); }); fit(); update();
  });

  // ---------------------------------------------------------------- cinema
  // Inertia scrolling (Lenis, desktop pointers only) plus one scroll-linked loop that plays the page like a
  // camera move: hero defocuses and lifts while the Mac screen tilts up toward you, headlines pull into
  // focus word by word, the big numbers float on a slower plane, and the closing line scales into place.
  if (!reduce) {
    const root = document.documentElement;
    root.classList.add("cine");
    if (window.Lenis && matchMedia("(pointer: fine)").matches) {
      const lenis = new Lenis({ duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true, anchors: { offset: -80 } });
      const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      window.__lenis = lenis;
    }
    const hm = $(".hero-main"), hs = $(".hero-side"), frame = $(".dm-frame");
    const heads = $$(".sh .h2, .close .h2").map(h => ({ h, ws: $$(".w > span", h) }));
    const bigs = $$(".reason .big"), closeH = $(".close .h2");
    const touch = !matchMedia("(pointer: fine)").matches;
    let vh = innerHeight, raf = 0;
    addEventListener("resize", () => { vh = innerHeight; frameTick(); });
    const frameTick = () => {
      raf = 0;
      const y = scrollY;
      // 1. hero lifts and defocuses
      const p = clamp(y / (vh * .75));
      if (hm) { hm.style.transform = `translate3d(0, ${-70 * p}px, 0)`; hm.style.opacity = 1 - .85 * p; hm.style.filter = p > .01 ? `blur(${10 * p}px)` : ""; }
      if (hs) { hs.style.transform = `translate3d(0, ${-40 * p}px, 0)`; hs.style.opacity = 1 - p; hs.style.filter = p > .01 ? `blur(${8 * p}px)` : ""; }
      // 2. the Mac screen tilts upright and pushes in
      if (frame) {
        const r = frame.getBoundingClientRect(), q = clamp(1 - (r.top - vh * .12) / (vh * .8));
        frame.style.transform = q > .999 ? "" : `rotateX(${(1 - q) * 16}deg) scale(${.84 + .16 * q})`;
      }
      // 3. headlines pull into focus, word by word
      heads.forEach(({ h, ws }) => {
        const r = h.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        const k = clamp((vh * .95 - r.top) / (vh * .45)), n = ws.length;
        ws.forEach((w, i) => {
          const e = clamp(k * 1.7 - (i / Math.max(1, n - 1)) * .7), b = (1 - e) * (touch ? 5 : 9);
          w.style.opacity = .08 + .92 * e;
          w.style.transform = `translate3d(0, ${(1 - e) * 38}%, 0)`;
          w.style.filter = b > .05 ? `blur(${b}px)` : "";
        });
      });
      // 4. big numbers float on a slower plane
      // gentle drift, measured on the (untransformed) cell and capped so a number never crosses its divider
      const wide = innerWidth > 900;
      bigs.forEach(b => { const r = b.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
        b.style.transform = wide ? `translate3d(0, ${clamp((r.top + r.height / 2 - vh / 2) * -.06, -18, 18)}px, 0)` : ""; });
      // 5. the closing line scales into place
      if (closeH) { const r = closeH.getBoundingClientRect(), c = clamp((vh - r.top) / (vh * .7)); closeH.style.transform = `scale(${.86 + .14 * c})`; closeH.style.letterSpacing = `${-.045 + (1 - c) * .03}em`; }
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(frameTick); }, { passive: true });
    frameTick();
  }

  // ---------------------------------------------------------------- hero demo
  // Plays by itself: drag three PDFs out of Finder, pause, the circle opens, aim at Compress, let go.
  // Press on a file and it's yours: drag, hold still, the circle opens where you are; let go on Compress.
  // Positions are in the 1040×650 screen; the circle images are Sheaf's real interface.
  const demo = $("[data-demo]");
  if (!demo) return;
  const tips = JSON.parse(demo.dataset.tips);
  const vp = $(".dm-viewport", demo), screen = $(".dm-screen", demo), cursor = $(".dm-cursor", demo), ghost = $(".dm-ghost", demo),
        seed = $(".dm-seed", demo), bloom = $(".bloomer", demo), tip = $(".dm-tip", demo), steps = $$(".steps li", demo);
  const W = 1040, H = 650, FOCUS = 690, VIEW = 600, LOOP = 9600;
  const C = [314.7, 302.7];                          // circle centre inside the 632×640 image
  const AIM = [95, -83];                             // Compress button, relative to the centre
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const FILE = [323, 190], MID = [690, 360], COMPRESS = [785, 277], SMALLEST = [885, 237];
  const path = [[0, ...FILE], [550, ...FILE], [1750, ...MID], [2950, ...MID], [3550, ...COMPRESS], [4000, ...COMPRESS], [4500, ...SMALLEST], [8300, ...SMALLEST], [9200, ...FILE], [LOOP, ...FILE]];
  const at = t => {
    let i = 0; while (i < path.length - 2 && t >= path[i + 1][0]) i++;
    const [t0, x0, y0] = path[i], [t1, x1, y1] = path[i + 1], k = ease(clamp((t - t0) / (t1 - t0 || 1)));
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  };
  screen.classList.add("sel");

  let vw = 0, vs = 1, narrow = false, lastX = FOCUS, shift = 0;
  const pan = x => {
    lastX = x;
    shift = narrow ? clamp(vw / 2 - Math.min(x, FOCUS) * vs, vw - W * vs, 0) : 0;
    set(screen, "--shift", shift.toFixed(1) + "px");
  };
  function fit() {
    vw = vp.clientWidth; narrow = vw < 700; vs = narrow ? vw / VIEW : vw / W;
    set(screen, "--s", vs.toFixed(4)); vp.style.height = (H * vs).toFixed(1) + "px"; pan(lastX);
  }
  fit(); addEventListener("resize", fit);

  const stepOn = (active, p = []) => steps.forEach((li, i) => { li.classList.toggle("on", i === active); set(li, "--p", (p[i] ?? (i < active ? 1 : 0)).toFixed(3)); });
  const placeBloom = (cx, cy) => { set(bloom, "--bx", (cx - C[0]).toFixed(1) + "px"); set(bloom, "--by", (cy - C[1]).toFixed(1) + "px"); };
  const say = (msg, ms = 2400) => { tip.textContent = msg; tip.classList.add("on"); clearTimeout(say.t); if (ms) say.t = setTimeout(() => tip.classList.remove("on"), ms); };

  function paint(t) {
    const [x, y] = at(t);
    set(cursor, "--cx", x + "px"); set(cursor, "--cy", y + "px"); pan(x);
    set(cursor, "--cs", t > 350 && t < 4700 ? .9 : 1);
    const g = t < 450 ? 0 : t < 4700 ? Math.min(1, (t - 450) / 150) : Math.max(0, 1 - (t - 4700) / 120);
    ghost.style.opacity = g; set(ghost, "--gx", (x - 30) + "px"); set(ghost, "--gy", (y - 20) + "px");
    const seedOn = t > 1650 && t < 2300;
    seed.style.opacity = seedOn ? 1 : 0; set(seed, "--ss", seedOn ? 1 : .9);
    set(seed, "--ring", clamp((t - 1800) / 450).toFixed(3)); set(seed, "--sx", (x + 22) + "px"); set(seed, "--sy", (y - 50) + "px");
    const open = t >= 2250 && t < 8700;
    placeBloom(...MID);
    bloom.style.opacity = open ? (t > 8300 ? Math.max(0, 1 - (t - 8300) / 400) : 1) : 0;
    const pop = clamp((t - 2250) / 340);
    set(bloom, "--bs", (open ? .9 + .1 * (1 - Math.pow(1 - pop, 3)) + Math.sin(pop * Math.PI) * .018 : .9).toFixed(4));
    bloom.dataset.k = t < 3480 ? "bloom" : t < 4380 ? "bloom-aim" : t < 4750 ? "bloom-option" : t < 5650 ? "bloom-running" : "bloom-result";
    const bounds = [[0, 1750], [1750, 3480], [3480, 8700]], active = t < 1750 ? 0 : t < 3480 ? 1 : t < 8700 ? 2 : -1;
    stepOn(active, bounds.map(([a, b]) => clamp((t - a) / (b - a))));
  }

  // autoplay
  const frozen = new URLSearchParams(location.search).get("demo-t");
  let start = 0, raf = 0, visible = false, offset = 0, mine = false, resume = 0;
  const tick = now => { if (!start) start = now - offset; paint((now - start) % LOOP); raf = requestAnimationFrame(tick); };
  const play = () => { if (!raf && visible && !mine && !document.hidden && !reduce && !frozen) { start = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; offset = (performance.now() - start) % LOOP; } };
  if (reduce || frozen) { demo.classList.add("still"); paint(frozen ? +frozen : 4500); }
  else paint(0);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : stop(); }, { threshold: .25 }).observe(demo);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : play());

  // interactive
  let drag = null, opened = false, centre = [0, 0], aiming = false, busy = false;
  const local = e => { const r = vp.getBoundingClientRect(); return [(e.clientX - r.left - shift) / vs, (e.clientY - r.top) / vs]; };
  function takeOver() {
    mine = true; stop(); clearTimeout(resume);
    bloom.style.opacity = 0; ghost.style.opacity = 0; seed.style.opacity = 0; offset = 0;
    screen.classList.add("live"); stepOn(0);
  }
  function giveBack(ms) {
    clearTimeout(resume);
    resume = setTimeout(() => { mine = false; busy = false; screen.classList.remove("live"); bloom.style.opacity = 0; play(); }, ms);
  }
  function openAt(x, y) {
    opened = true; centre = [x, y]; seed.style.opacity = 0;
    placeBloom(x, y); bloom.dataset.k = "bloom"; bloom.style.opacity = 1;
    bloom.animate([{ transform: "scale(.9)" }, { transform: "scale(1.018)", offset: .6 }, { transform: "scale(1)" }], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" });
    stepOn(1, [1, 1, 0]); say(tips.drop, 0);
  }
  function finish() {
    busy = true; tip.classList.remove("on"); stepOn(2, [1, 1, 0]);
    const seq = [["bloom-option", 0], ["bloom-running", 380], ["bloom-result", 1280]];
    seq.forEach(([k, ms]) => setTimeout(() => { bloom.dataset.k = k; }, ms));
    const t0 = performance.now(), bar = n => { const p = clamp((n - t0) / 3800); set(steps[2], "--p", p.toFixed(3)); if (p < 1) requestAnimationFrame(bar); }; requestAnimationFrame(bar);
    setTimeout(() => bloom.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" }).onfinish = () => { bloom.getAnimations().forEach(a => a.cancel()); bloom.style.opacity = 0; }, 3900);
    setTimeout(() => say(tips.done, 2600), 4300);
    giveBack(7000);
  }
  function cancel(msg) {
    bloom.getAnimations().forEach(a => a.cancel()); bloom.style.opacity = 0; ghost.style.opacity = 0; seed.style.opacity = 0;
    if (msg) say(msg); giveBack(4500);
  }
  $$("[data-file]", screen).forEach(file => file.addEventListener("pointerdown", e => {
    if (e.button || busy) return; e.preventDefault(); try { file.setPointerCapture(e.pointerId); } catch {}
    takeOver(); const [x, y] = local(e);
    drag = { x, y, last: performance.now(), sx: x, sy: y }; opened = false; aiming = false;
    set(ghost, "--gx", (x - 30) + "px"); set(ghost, "--gy", (y - 20) + "px");
  }));
  screen.addEventListener("pointermove", e => {
    if (!drag) return;
    const [x, y] = local(e);
    if (Math.hypot(x - drag.x, y - drag.y) > 2.5 && !opened) drag.last = performance.now();
    drag.x = x; drag.y = y;   // the view holds still while you drag
    if (Math.hypot(x - drag.sx, y - drag.sy) > 6) ghost.style.opacity = 1;
    set(ghost, "--gx", (x - 30) + "px"); set(ghost, "--gy", (y - 20) + "px");
    set(seed, "--sx", (x + 22) + "px"); set(seed, "--sy", (y - 50) + "px");
    if (opened) {
      const hit = Math.hypot(x - centre[0] - AIM[0], y - centre[1] - AIM[1]) < 50;
      if (hit !== aiming) { aiming = hit; bloom.dataset.k = hit ? "bloom-aim" : "bloom"; }
    }
  });
  // Hold still: the ring fills, then the circle opens.
  (function watch() {
    if (drag && !opened && ghost.style.opacity === "1") {
      const still = performance.now() - drag.last;
      seed.style.opacity = still > 140 ? 1 : 0; set(seed, "--ss", still > 140 ? 1 : .9);
      set(seed, "--ring", clamp((still - 140) / 420).toFixed(3));
      if (still > 560) openAt(drag.x, drag.y);
    }
    requestAnimationFrame(watch);
  })();
  const up = () => {
    if (!drag) return;
    const moved = ghost.style.opacity === "1"; drag = null;
    if (opened && aiming) { ghost.style.opacity = 0; finish(); }
    else if (opened) cancel(tips.drop);
    else cancel(moved ? tips.pause : null);
  };
  screen.addEventListener("pointerup", up); screen.addEventListener("pointercancel", up);
})();
