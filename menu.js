/* Menu pages motion. Every piece is optional: without this file the pages are complete and readable. */
(() => {
  const d = document, root = d.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, el = d) => [...el.querySelectorAll(s)];

  // Split the text nodes of an element into word spans, keeping inline elements (chips, boxes) intact.
  const split = (el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const parts = c.textContent.split(/(\s+)/);
          const frag = d.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(p); return; }
            const s = d.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = p; frag.append(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && !c.matches('img, .chip, br')) {
          if (c.matches('.box')) { c.classList.add('w'); c.style.setProperty('--i', i++); } else walk(c);
        } else if (c.nodeType === 1 && c.matches('img, .chip')) {
          c.classList.add('w'); c.style.setProperty('--i', i++);
        }
      });
    };
    walk(el);
    return $$('.w', el);
  };

  // 1. Headline: words rise out of a blur (Butter / Grail entrance, 42 ms stagger).
  $$('[data-words]').forEach((el) => { if (!still) split(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('go'))); });

  // 2. Reveals.
  const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-r]').forEach((el) => (still ? el.classList.add('in') : rv.observe(el)));

  // 3. Scroll-lit paragraphs (Telescope): words light up as the paragraph crosses the screen.
  const scrubs = $$('[data-scrub]').map((el) => ({ el, w: split(el) }));

  // 4. Timelines fill as you scroll.
  const tls = $$('.tl');

  const tick = () => {
    const vh = innerHeight;
    scrubs.forEach(({ el, w }) => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
      const n = Math.round(p * w.length);
      w.forEach((x, k) => x.classList.toggle('lit', still || k < n));
    });
    tls.forEach((tl) => {
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * .8 - r.top) / (r.height + vh * .3)));
      tl.style.setProperty('--p', still ? 1 : p.toFixed(3));
      const items = $$('li', tl);
      items.forEach((li, k) => li.classList.toggle('on', still || p >= k / items.length + .02));
    });
  };
  let q = 0;
  const onScroll = () => { if (!q) q = requestAnimationFrame(() => { q = 0; tick(); }); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); tick();

  // 5. Sticky word list: the section in view lights its name (Butter "Remix / Describe / Code").
  $$('[data-stick]').forEach((nav) => {
    const links = $$('a[href^="#"]', nav);
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const seen = new Map();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
      let best = null, top = Infinity;
      map.forEach((a, id) => { const el = d.getElementById(id); if (!el || el.hidden) return; const t = el.getBoundingClientRect().top; if (seen.get(id) > 0 && t < top) { top = t; best = a; } });
      if (!best) return;
      links.forEach((a) => a.classList.toggle('on', a === best));
      if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: best.offsetLeft - 16, behavior: still ? 'auto' : 'smooth' });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: [0, .01, .5, 1] });
    map.forEach((_, id) => { const el = d.getElementById(id); if (el) io.observe(el); });
  });

  // 6. Cursor preview over index rows (Telescope image trail), desktop pointers only.
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const rows = $$('.ix .row[data-peek]');
    if (rows.length) {
      const pk = d.createElement('div'); pk.className = 'peek'; pk.setAttribute('aria-hidden', 'true');
      const img = d.createElement('img'); img.alt = ''; img.decoding = 'async'; pk.append(img); d.body.append(pk);
      let x = 0, y = 0, tx = 0, ty = 0, on = false, raf = 0;
      const loop = () => { x += (tx - x) * .16; y += (ty - y) * .16; pk.style.transform = `translate3d(${x + 28}px, ${y - 90}px, 0) rotate(${Math.max(-6, Math.min(6, (tx - x) * .05))}deg)`; raf = on || Math.abs(tx - x) > .5 ? requestAnimationFrame(loop) : 0; };
      rows.forEach((r) => {
        r.addEventListener('pointerenter', (e) => { const src = r.dataset.peek; if (img.getAttribute('src') !== src) img.src = src; if (!on) { x = tx = e.clientX; y = ty = e.clientY; } on = true; pk.classList.add('on'); if (!raf) raf = requestAnimationFrame(loop); });
        r.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
        r.addEventListener('pointerleave', () => { on = false; pk.classList.remove('on'); });
      });
    }
  }

  // 7. Find: filters [data-item] inside [data-scope]; hides empty groups and their nav links.
  $$('[data-find]').forEach((input) => {
    const scope = d.querySelector(input.dataset.find);
    const none = d.querySelector(input.dataset.none);
    if (!scope) return;
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const run = () => {
      const v = norm(input.value.trim());
      let shown = 0;
      $$('[data-group]', scope).forEach((g) => {
        let n = 0;
        $$('[data-item]', g).forEach((it) => {
          const ok = !v || norm(it.textContent + ' ' + (it.dataset.k || '')).includes(v);
          it.hidden = !ok; if (ok) n++;
          if (it.tagName === 'DETAILS') it.open = !!v && ok;
        });
        g.hidden = !n; shown += n;
        const link = d.querySelector(`[data-stick] a[href="#${g.id}"]`); if (link) link.hidden = !n;
      });
      if (none) none.style.display = shown ? 'none' : 'block';
    };
    input.addEventListener('input', run);
    addEventListener('keydown', (e) => {
      if (e.key === '/' && d.activeElement !== input && !/INPUT|TEXTAREA/.test(d.activeElement.tagName)) { e.preventDefault(); input.focus(); }
      if (e.key === 'Escape' && d.activeElement === input) { input.value = ''; run(); input.blur(); }
    });
  });

  // 8. Compare: pick what matters, the table dims every app that doesn't fit.
  $$('[data-prio]').forEach((box) => {
    const table = d.querySelector(box.dataset.prio), say = d.querySelector(box.dataset.say);
    const base = say ? say.innerHTML : '';
    $$('button', box).forEach((b) => b.addEventListener('click', () => {
      const was = b.getAttribute('aria-pressed') === 'true';
      $$('button', box).forEach((x) => x.setAttribute('aria-pressed', 'false'));
      const hits = was ? [] : b.dataset.hit.split(' ');
      if (!was) b.setAttribute('aria-pressed', 'true');
      table.classList.toggle('focus', !was);
      $$('tbody tr', table).forEach((tr) => tr.classList.toggle('hit', hits.includes(tr.dataset.app)));
      if (say) { say.style.opacity = 0; setTimeout(() => { say.innerHTML = was ? base : b.dataset.say; say.style.opacity = 1; }, still ? 0 : 180); }
    }));
  });

  // 9. Copy the support address.
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const t = b.querySelector('span'), old = t.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); t.textContent = 'Copied'; } catch { t.textContent = b.dataset.copy; }
    setTimeout(() => (t.textContent = old), 1800);
  }));
})();
// Open an answer when a link points at it.
(() => {
  const open = () => { const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el && el.tagName === 'DETAILS') el.open = true; };
  addEventListener('hashchange', open); open();
})();
// Download page: press D or click; a frosted overlay plays the whole install (Dock → window → Applications → menu bar).
(() => {
  const btn = document.querySelector('[data-dl]'); if (!btn) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PH = [['dock', 1900], ['open', 1300], ['aim', 950], ['grab', 450], ['carry', 1500], ['drop', 450], ['copy', 1500], ['ready', 3600]];
  const STEP = { dock: 0, open: 0, aim: 1, grab: 1, carry: 1, drop: 1, copy: 1, ready: 2 };
  const players = [...document.querySelectorAll('[data-stage]')].map((stage) => {
    const steps = [...stage.closest('.dl-grid, .dl-panel').querySelectorAll('[data-steps] li')];
    const p = { stage, i: 0, t: 0, on: false };
    p.set = (ph) => { stage.dataset.phase = ph; steps.forEach((li, k) => li.classList.toggle('on', still || k === STEP[ph])); };
    p.run = () => { clearTimeout(p.t); if (!p.on) return; const [ph, ms] = PH[p.i]; p.set(ph); p.t = setTimeout(() => { p.i = (p.i + 1) % PH.length; p.run(); }, ms); };
    p.start = () => { p.on = true; p.i = 0; if (still) p.set('ready'); else p.run(); };
    p.stop = () => { p.on = false; clearTimeout(p.t); };
    if (still) p.set('ready');
    return p;
  });
  const page = players.find((p) => !p.stage.closest('[data-over]'));
  const over = document.querySelector('[data-over]');
  const pop = players.find((p) => p.stage.closest('[data-over]'));
  if (page && !still) new IntersectionObserver((es) => { const v = es[0].isIntersecting && (!over || over.hidden); if (v && !page.on) page.start(); else if (!v) page.stop(); }, { threshold: .35 }).observe(page.stage);
  let last = null;
  const open = () => {
    if (!over) return;
    last = document.activeElement; over.hidden = false; document.documentElement.classList.add('dl-locked');
    requestAnimationFrame(() => over.classList.add('in'));
    page && page.stop(); pop && pop.start(); over.querySelector('[data-close]').focus({ preventScroll: true });
  };
  const close = () => {
    if (!over || over.hidden) return;
    over.classList.remove('in'); document.documentElement.classList.remove('dl-locked'); pop && pop.stop();
    setTimeout(() => { over.hidden = true; }, still ? 0 : 450); last && last.focus && last.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => { document.documentElement.classList.add('dl-started'); setTimeout(open, 250); });
  if (over) {
    over.addEventListener('click', (e) => { if (e.target === over || e.target.closest('[data-close]')) close(); });
    over.querySelector('.dl-again a').addEventListener('click', () => {});
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return close();
    if ((e.key === 'd' || e.key === 'D') && !e.metaKey && !e.ctrlKey && !e.altKey && (!over || over.hidden) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) btn.click();
  });
})();
