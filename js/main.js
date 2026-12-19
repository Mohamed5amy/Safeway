/* Safe Way Tourism — interactions & scroll effects (no dependencies) */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  if (reduce) root.classList.add('reduced');

  const WA_NUMBER = '201013800803';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const isDesktop = () => window.innerWidth > 900;

  /* ---------- WhatsApp links with prefilled messages ---------- */
  document.querySelectorAll('a[data-msg]').forEach(a => {
    a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(a.dataset.msg)}`;
  });

  /* ---------- Mobile menu ---------- */
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('nav');
  const setMenu = open => {
    header.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Split headings into words ---------- */
  document.querySelectorAll('[data-split]').forEach(el => {
    let i = 0;
    [...el.childNodes].forEach(node => {
      if (node.nodeType !== Node.TEXT_NODE) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'w';
        const inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--i', i++);
        w.appendChild(inner);
        frag.appendChild(w);
      });
      node.replaceWith(frag);
    });
  });

  /* ---------- Reveal on enter ---------- */
  const revealEls = document.querySelectorAll('[data-reveal], [data-split]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('in');
        io.unobserve(el);
        if (el.classList.contains('ticket')) {
          setTimeout(() => el.classList.add('settled'), 1500);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  }
  if (reduce) document.querySelectorAll('.ticket').forEach(t => t.classList.add('settled'));

  /* ---------- Page-load sequence ---------- */
  const heroImg = document.querySelector('.hero-img');
  const ready = Promise.race([
    Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve()
    ]),
    new Promise(r => setTimeout(r, 1800))
  ]);
  ready.then(() => {
    requestAnimationFrame(() => {
      body.classList.add('loaded');
      const plane = document.querySelector('.flight-plane');
      const anim = document.getElementById('flightAnim');
      if (plane && anim && !reduce && isDesktop()) {
        setTimeout(() => {
          plane.classList.add('go');
          try { anim.beginElement(); } catch (e) { /* SMIL unsupported */ }
        }, 1100);
      }
    });
  });

  /* ---------- HERO: arched window grows into the full scene ---------- */
  const hero = document.querySelector('.hero');
  const stage = hero.querySelector('.hero-stage');
  const win = hero.querySelector('.hero-window');
  const content = hero.querySelector('.hero-content');
  const verse = hero.querySelector('.hero-verse');
  const shade = hero.querySelector('.hero-shade');
  const flight = hero.querySelector('.hero-flight');
  const cue = hero.querySelector('.scroll-cue');
  let w0 = null, vw = 0, vh = 0, iw = 0, ih = 0;

  function measureHero() {
    win.removeAttribute('style');
    const s = stage.getBoundingClientRect();
    const r = win.getBoundingClientRect();
    vw = s.width; vh = s.height;
    w0 = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, br: parseFloat(getComputedStyle(win).borderBottomLeftRadius) || 30 };
    // size the photo box to its own aspect ratio, covering the viewport, centred
    const a = heroImg.naturalWidth && heroImg.naturalHeight ? heroImg.naturalWidth / heroImg.naturalHeight : 2 / 3;
    iw = Math.max(vw, vh * a); ih = iw / a;
    Object.assign(heroImg.style, {
      inset: 'auto', left: (vw - iw) / 2 + 'px', top: (vh - ih) / 2 + 'px',
      width: iw + 'px', height: ih + 'px'
    });
  }

  function updateHero(force) {
    if (!w0) return;
    const r = hero.getBoundingClientRect();
    const total = r.height - vh;
    const p = force === 0 ? 0 : (total > 0 ? clamp(-r.top / total) : 0);

    const e = easeInOut(range(p, 0.03, 0.6));
    const M = Math.max(vw, vh) * 3;          // final size: big enough that the arch clears every corner
    const tx = (vw - M) / 2, ty = (vh - M) / 2;
    const w = w0.w + (M - w0.w) * e;
    const h = w0.h + (M - w0.h) * e;
    const x = w0.x + (tx - w0.x) * e;
    const y = w0.y + (ty - w0.y) * e;

    win.style.left = x + 'px';
    win.style.top = y + 'px';
    win.style.width = w + 'px';
    win.style.height = h + 'px';
    win.style.borderRadius = `${w / 2}px ${w / 2}px ${w0.br}px ${w0.br}px`;
    win.style.setProperty('--bezel', String(1 - range(e, 0, 0.35)));

    // the photo always covers the visible part of the window (plus a little zoom that settles)
    const rx = Math.max(0, x), ry = Math.max(0, y);
    const rw = Math.min(vw, x + w) - rx, rh = Math.min(vh, y + h) - ry;
    const u = 1 - e;
    const s = Math.max(rw / iw, rh / ih) * (1 + 0.12 * u);
    const fy = 0.04 * u;                      // aim slightly below centre (the Kaaba) while small
    const dx = rx + rw / 2 - vw / 2;
    const dy = ry + rh / 2 - vh / 2 - s * fy * ih;
    heroImg.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${s})`;

    const fade = range(p, 0.02, 0.2);
    content.style.opacity = String(1 - fade);
    content.style.transform = `translateY(${-50 * fade}px)`;
    content.style.visibility = fade >= 1 ? 'hidden' : '';
    if (flight) flight.style.opacity = String(1 - range(p, 0.01, 0.1));
    cue.style.visibility = p > 0.04 ? 'hidden' : '';

    shade.style.opacity = String(range(p, 0.45, 0.72));
    const v = range(p, 0.58, 0.8);
    verse.style.opacity = String(v);
    verse.style.transform = `translateY(${30 * (1 - easeOut(v))}px)`;
  }

  /* ---------- JOURNEY: progress line + plane ---------- */
  const stepsWrap = document.querySelector('.steps-wrap');
  const stepsLine = document.querySelector('.steps-line');
  const stepsFill = document.querySelector('.steps-fill');
  const stepsPlane = document.querySelector('.steps-plane');
  const steps = [...document.querySelectorAll('.step')];

  function updateJourney() {
    const lr = stepsLine.getBoundingClientRect();
    const anchor = window.innerHeight * 0.55;
    const p = reduce ? 1 : clamp((anchor - lr.top) / lr.height);
    stepsFill.style.transform = `scaleY(${p})`;
    stepsPlane.style.top = (p * 100) + '%';
    const lineY = lr.top + lr.height * p;
    steps.forEach(s => {
      const num = s.querySelector('.step-num').getBoundingClientRect();
      s.classList.toggle('on', reduce || num.top + num.height / 2 <= lineY + 2);
    });
  }

  /* ---------- EGYPT: pinned horizontal scroll (desktop) ---------- */
  const egypt = document.querySelector('.egypt');
  const track = egypt.querySelector('.egypt-track');
  const places = [...egypt.querySelectorAll('.place')];
  const eBar = egypt.querySelector('.egypt-progress span');
  let pinned = false, maxShift = 0, placeCenters = [], trackLeft0 = 0;

  function measureEgypt() {
    pinned = isDesktop() && !reduce;
    egypt.classList.toggle('pinned', pinned);
    track.style.transform = '';
    places.forEach(pl => { pl.querySelector('img').style.transform = ''; });
    if (!pinned) { egypt.style.height = ''; return; }
    const stageW = egypt.querySelector('.egypt-stage').clientWidth;
    maxShift = Math.max(0, track.scrollWidth - stageW);
    egypt.style.height = (maxShift + window.innerHeight) + 'px';
    const tr = track.getBoundingClientRect();
    trackLeft0 = tr.left;
    placeCenters = places.map(pl => {
      const r = pl.getBoundingClientRect();
      return r.left + r.width / 2 - tr.left;
    });
  }

  function updateEgypt() {
    if (!pinned) return;
    const r = egypt.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    const p = total > 0 ? clamp(-r.top / total) : 0;
    const shift = p * maxShift;                      // RTL: move right to reveal what's on the left
    track.style.transform = `translate3d(${shift}px,0,0)`;
    if (eBar) eBar.style.transform = `scaleX(${p})`;
    const mid = window.innerWidth / 2;
    places.forEach((pl, i) => {
      const cx = trackLeft0 + placeCenters[i] + shift;
      const off = clamp((cx - mid) / window.innerWidth, -1, 1);
      pl.querySelector('img').style.transform = `translate3d(${off * -6}%,0,0)`;
    });
  }

  /* ---------- Global: progress bar, header, WhatsApp button ---------- */
  const bar = document.querySelector('.progress span');
  const waFloat = document.querySelector('.wa-float');

  function updateGlobal() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y = window.scrollY;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    waFloat.classList.toggle('show', y > window.innerHeight * 0.6);
  }

  /* ---------- Loop ---------- */
  let ticking = false;
  function frame() {
    ticking = false;
    if (!reduce) updateHero();
    updateJourney();
    updateEgypt();
    updateGlobal();
  }
  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  function measureAll() {
    measureHero();
    if (reduce) updateHero(0);
    measureEgypt();
    frame();
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measureAll, 120);
  });
  window.addEventListener('load', measureAll);
  heroImg.addEventListener('load', measureAll);
  measureAll();
})();
