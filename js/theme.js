// Theme switcher: Spider-Man (crimson / ivory), and Doctor Doom (emerald / steel).
(function () {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'portfolio_theme';
  const LABELS = {
    spider: { next: 'Swing to next', top: 'Back to top' },
    doom: { next: 'Proceed', top: 'Return to Latveria' }
  };
  const THEMES = ['spider', 'doom'];
  const get = () => (THEMES.includes(root.dataset.theme) ? root.dataset.theme : 'spider');
  window.PORTFOLIO_THEME = { get, label: (last) => LABELS[get()][last ? 'top' : 'next'] };

  // ---------- Doom scenery: stained glass shards, embers, lightning ----------
  let scenery = null;
  function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function buildScenery() {
    if (scenery) return;
    const r = rnd(7), cols = 9, rows = 6, W = 1600, H = 1000;
    const pt = [];
    for (let y = 0; y <= rows; y++) {
      pt[y] = [];
      for (let x = 0; x <= cols; x++) {
        const edgeX = x === 0 || x === cols, edgeY = y === 0 || y === rows;
        pt[y][x] = [(x / cols) * W + (edgeX ? 0 : (r() - 0.5) * 110), (y / rows) * H + (edgeY ? 0 : (r() - 0.5) * 110)];
      }
    }
    let panes = '', lead = '';
    const P = (a) => a.map((p) => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ');
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const a = pt[y][x], b = pt[y][x + 1], c = pt[y + 1][x + 1], d = pt[y + 1][x];
      const tris = (x + y) % 2 ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]];
      tris.forEach((t) => {
        const o = (0.04 + r() * 0.2).toFixed(2), dur = (4 + r() * 7).toFixed(1), del = (-r() * 9).toFixed(1);
        panes += `<polygon class="pane" points="${P(t)}" style="--o:${o};animation-duration:${dur}s;animation-delay:${del}s"/>`;
      });
      lead += `M${a[0].toFixed(0)} ${a[1].toFixed(0)}L${b[0].toFixed(0)} ${b[1].toFixed(0)}`;
      lead += `M${a[0].toFixed(0)} ${a[1].toFixed(0)}L${d[0].toFixed(0)} ${d[1].toFixed(0)}`;
      lead += (x + y) % 2 ? `M${b[0].toFixed(0)} ${b[1].toFixed(0)}L${d[0].toFixed(0)} ${d[1].toFixed(0)}` : `M${a[0].toFixed(0)} ${a[1].toFixed(0)}L${c[0].toFixed(0)} ${c[1].toFixed(0)}`;
    }
    let embers = '';
    for (let i = 0; i < 26; i++) {
      embers += `<i style="left:${(r() * 100).toFixed(1)}%;--s:${(2 + r() * 4).toFixed(1)}px;--dur:${(9 + r() * 12).toFixed(1)}s;--del:${(-r() * 20).toFixed(1)}s;--dx:${((r() - 0.5) * 80).toFixed(0)}px"></i>`;
    }
    scenery = document.createElement('div');
    scenery.className = 'doom-scenery';
    scenery.innerHTML =
      `<svg class="doom-glass" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g>${panes}</g><path d="${lead}" class="lead"/></svg>` +
      `<div class="doom-embers">${embers}</div><div class="doom-flash"></div>`;
    document.body.appendChild(scenery);   // own layer: main.js redraws #webBg
  }


  // ---------- shared effects (also used for the section transitions in main.js) ----------
  const fx = document.getElementById('themeFx');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const finished = (a) => a.finished.catch(() => {});

  // Doom: a jagged "blade" edge sweeping across the screen. e = edge position in %, side = which side is covered
  function slashPoly(e, side) {
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) pts.push(`${(e + (i % 2 ? 5 : -5)).toFixed(1)}% ${(i * 100 / n).toFixed(1)}%`);
    const far = side === 'right' ? '160%' : '-60%';
    return `polygon(${pts.join(',')},${far} 100%,${far} 0%)`;
  }
  const farR = (x, y) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 80;

  window.PORTFOLIO_FX = { slashPoly, wait };

  // ---------- applying a theme ----------
  const sw = document.getElementById('themeSwitch');
  const btns = sw ? [...sw.querySelectorAll('[data-theme-set]')] : [];
  const soundBtn = document.getElementById('soundBtn');
  function syncSound() {
    if (!soundBtn) return;
    const on = window.PortfolioSound ? window.PortfolioSound.isEnabled() : false;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', 'Sound effects: ' + (on ? 'on' : 'off'));
    soundBtn.classList.toggle('muted', !on);
  }
  if (soundBtn) soundBtn.addEventListener('click', () => {
    const PS = window.PortfolioSound; if (!PS) return;
    PS.setEnabled(!PS.isEnabled()); syncSound();
    if (PS.isEnabled()) PS.play(get());   // preview the current theme's sound
  });

  const COLORS = { spider: '#790B13', doom: '#0A2A17' };
  function sync() {
    const t = get();
    btns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.themeSet === t)));
    if (sw) sw.dataset.active = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', COLORS[t]);
    if (t === 'doom') buildScenery();
    syncSound();
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  }
  function apply(t) {
    root.dataset.theme = t;
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode */ }
    sync();
  }

  let switching = false;
  async function setTheme(t, origin) {
    if (t === get() || switching || !THEMES.includes(t)) return;
    if (window.PortfolioSound) window.PortfolioSound.play(t);          // the sound of the theme you are switching to
    if (reduce || !fx || !fx.animate) { apply(t); return; }
    switching = true;
    const x = origin ? origin.x : innerWidth - 80, y = origin ? origin.y : 40;
    try {
      if (t === 'doom') {                                        // jagged blade slashes across
        fx.className = 'theme-fx to-doom'; fx.style.visibility = 'visible'; fx.style.opacity = 1;
        await finished(fx.animate([{ clipPath: slashPoly(115, 'right') }, { clipPath: slashPoly(-15, 'right') }], { duration: 620, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        apply(t); await wait(110);
        await finished(fx.animate([{ clipPath: slashPoly(115, 'left') }, { clipPath: slashPoly(-15, 'left') }], { duration: 620, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        fx.style.visibility = 'hidden'; fx.getAnimations().forEach((a) => a.cancel());
      } else {                                                          // spider: round web burst, then fade
        fx.className = 'theme-fx to-spider'; fx.style.visibility = 'visible'; fx.style.opacity = 1;
        await finished(fx.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${farR(x, y)}px at ${x}px ${y}px)` }], { duration: 650, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }));
        apply(t); await wait(90);
        await finished(fx.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, fill: 'forwards' }));
        fx.style.visibility = 'hidden'; fx.getAnimations().forEach((a) => a.cancel());
      }
    } finally {
      if (get() !== t) apply(t);
      fx.style.visibility = 'hidden';
      switching = false;
    }
  }

  btns.forEach((b) => b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    setTheme(b.dataset.themeSet, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }));
  // arrow keys cycle through the themes (radio group behaviour)
  if (sw) sw.addEventListener('keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = THEMES[(THEMES.indexOf(get()) + dir + THEMES.length) % THEMES.length];
    setTheme(next);
    const nb = btns.find((b) => b.dataset.themeSet === next); if (nb) nb.focus();
  });
  sync();
})();
