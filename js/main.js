// ========================================
// PORTFOLIO — renders from data/content.js
// ========================================
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- content (published, or the admin draft when ?preview=1) ----------
  let C = window.PORTFOLIO_CONTENT || {};
  if (new URLSearchParams(location.search).get('preview') === '1') {
    try {
      const draft = JSON.parse(localStorage.getItem('portfolio_draft') || 'null');
      if (draft) C = draft;
    } catch (e) { /* ignore bad draft */ }
  }
  const P = C.profile || {};

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|files\/|assets\/|\/|#)/i.test(u || '') ? esc(u) : '');
  const list = (a) => (Array.isArray(a) ? a : []);
  const chips = (a, cls = 'chip') => list(a).map((t) => `<span class="${cls}">${esc(t)}</span>`).join('');

  const SECTIONS = [
    { id: 'home', label: 'Home', nav: true },
    { id: 'about', label: 'About', nav: true },
    { id: 'experience', label: 'Experience', nav: true },
    { id: 'projects', label: 'Projects', nav: true },
    { id: 'skills', label: 'Skills', nav: true },
    { id: 'education', label: 'Education', nav: false },
    { id: 'contact', label: 'Contact', nav: true }
  ];

  // ---------- spider-web geometry ----------
  function webPath(cx, cy, R, spokes = 12, rings = 6) {
    let d = '';
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      d += `M${cx} ${cy}L${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)}`;
    }
    for (let r = 1; r <= rings; r++) {
      const rad = (R / rings) * r;
      for (let i = 0; i < spokes; i++) {
        const a1 = (i / spokes) * Math.PI * 2, a2 = ((i + 1) / spokes) * Math.PI * 2, am = (a1 + a2) / 2;
        const sag = rad * 0.86;
        d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a1) * rad).toFixed(1)} ${(cy + Math.sin(a1) * rad).toFixed(1)}`;
        d += `Q${(cx + Math.cos(am) * sag).toFixed(1)} ${(cy + Math.sin(am) * sag).toFixed(1)} ${(cx + Math.cos(a2) * rad).toFixed(1)} ${(cy + Math.sin(a2) * rad).toFixed(1)}`;
      }
    }
    return d;
  }
  const webSvg = (cls, cx, cy, R, vb = 800) =>
    `<svg class="${cls}" viewBox="0 0 ${vb} ${vb}" aria-hidden="true" focusable="false"><path d="${webPath(cx, cy, R)}"/></svg>`;

  // ---------- renderers ----------
  function renderHero() {
    const [first, ...rest] = String(P.headline || 'Software Developer').toUpperCase().split(' ');
    const pillars = list(P.pillars);
    const icons = ['fa-bolt', 'fa-layer-group', 'fa-wave-square'];
    return `
    <section id="home" class="slide hero" data-label="Home">
      ${webSvg('hero-web', 800, 0, 760)}
      <div class="hero-grid">
        <div class="hero-text">
          ${P.status ? `<span class="status-pill"><span class="dot"></span>${esc(P.status)}</span>` : ''}
          <div class="eyebrow"><span>${esc(P.name)}</span><i></i></div>
          <h1 class="hero-title"><span>${esc(first)}</span><span>${esc(rest.join(' '))}</span></h1>
          <p class="hero-spec">${esc(P.specialization)}</p>
          <p class="hero-tagline">${esc(P.tagline)}</p>
          <p class="hero-intro">${esc(P.intro)}</p>
          <div class="hero-buttons">
            <a href="#projects" class="btn btn-ivory">View Projects <span class="btn-arrow"><i class="fas fa-arrow-right"></i></span></a>
            <a href="${safeUrl(P.cv)}" download class="btn btn-outline"><i class="fas fa-download"></i> Download CV</a>
            <a href="#contact" class="btn btn-ghost">Contact Me</a>
          </div>
        </div>
        <div class="hero-visual">
          <div class="orb"><div class="orb-ring"></div>
            <img src="${safeUrl(P.photo)}" alt="Portrait of ${esc(P.name)}" fetchpriority="high" />
          </div>
        </div>
        <ul class="hero-pillars">
          ${pillars.map((t, i) => `<li><span class="pillar-icon"><i class="fas ${icons[i % icons.length]}"></i></span><span>${esc(t)}</span></li>`).join('')}
        </ul>
      </div>
      <div class="hero-links">
        ${P.github ? `<a href="${safeUrl(P.github)}" target="_blank" rel="noopener" aria-label="GitHub"><i class="fab fa-github"></i></a>` : ''}
        ${P.linkedin ? `<a href="${safeUrl(P.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>` : ''}
        ${P.twitter ? `<a href="${safeUrl(P.twitter)}" target="_blank" rel="noopener" aria-label="Twitter"><i class="fab fa-twitter"></i></a>` : ''}
        ${P.email ? `<a href="mailto:${esc(P.email)}" aria-label="Email"><i class="fas fa-envelope"></i></a>` : ''}
      </div>
    </section>`;
  }

  const heading = (kicker, title, sub) => `
    <header class="sec-head reveal">
      <span class="eyebrow"><span>${esc(kicker)}</span><i></i></span>
      <h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}
    </header>`;

  function renderAbout() {
    const A = C.about || {};
    return `
    <section id="about" class="slide section" data-label="About">
      <div class="container">
        ${heading('01 — About', 'About me')}
        <div class="about-grid">
          <div class="about-copy reveal">${list(A.paragraphs).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
          <dl class="facts reveal">
            ${list(A.facts).map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
          </dl>
        </div>
      </div>
    </section>`;
  }

  function renderExperience() {
    return `
    <section id="experience" class="slide section light" data-label="Experience">
      <div class="container">
        ${heading('02 — Experience', 'Professional experience')}
        <ol class="timeline">
          ${list(C.experience).map((x) => `
          <li class="tl-item reveal">
            <span class="tl-node" aria-hidden="true"></span>
            <article class="tl-card">
              <div class="tl-top">
                <div>
                  <h3>${esc(x.role)}</h3>
                  <p class="tl-company">${esc(x.company)}</p>
                </div>
                <div class="tl-meta"><span><i class="far fa-calendar"></i> ${esc(x.duration)}</span><span><i class="fas fa-location-dot"></i> ${esc(x.location)}</span></div>
              </div>
              <p class="tl-desc">${esc(x.description)}</p>
              <div class="tl-groups">
                ${list(x.groups).map((g) => `
                <div class="tl-group"><h4>${esc(g.title)}</h4>
                  <ul>${list(g.items).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
                </div>`).join('')}
              </div>
            </article>
          </li>`).join('')}
        </ol>
      </div>
    </section>`;
  }

  function renderProjects() {
    const label = { internship: 'Internship work', project: 'Full-stack project', college: 'College project' };
    const icon = { 'school-erp': 'fa-school', 'pharmacy-pos': 'fa-prescription-bottle-medical', 'restaurant-management': 'fa-utensils', safechat: 'fa-comments' };
    const cards = list(C.projects).map((p, i) => `
      <article class="project-card reveal">
        <button class="project-open" data-project="${i}" aria-label="View details: ${esc(p.title)}">
          <div class="project-visual ${p.type === 'internship' ? 'is-internship' : ''}">
            ${webSvg('pv-web', 400, 400, 380)}
            <span class="pv-icon"><i class="fas ${icon[p.id] || 'fa-code'}"></i></span>
            <span class="pv-num">${String(i + 1).padStart(2, '0')}</span>
            <span class="badge ${p.type === 'internship' ? 'badge-solid' : ''}">${esc(label[p.type] || 'Project')}</span>
          </div>
          <div class="project-body">
            <p class="project-cat">${esc(p.category)}</p>
            <h3>${esc(p.title)}</h3>
            <p class="project-sum">${esc(p.summary)}</p>
            <div class="chips">${chips(list(p.stack).slice(0, 5))}${list(p.stack).length > 5 ? `<span class="chip chip-more">+${list(p.stack).length - 5}</span>` : ''}</div>
            <span class="project-more">View details <i class="fas fa-arrow-right"></i></span>
          </div>
        </button>
        ${(p.github || p.demo) ? `<div class="project-actions">
          ${p.github ? `<a href="${safeUrl(p.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i> GitHub</a>` : ''}
          ${p.demo ? `<a href="${safeUrl(p.demo)}" target="_blank" rel="noopener"><i class="fas fa-up-right-from-square"></i> Live demo</a>` : ''}
        </div>` : ''}
      </article>`).join('');
    const others = list(C.otherProjects);
    return `
    <section id="projects" class="slide section" data-label="Projects">
      <div class="container">
        ${heading('03 — Projects', 'Featured projects', 'Backend, full-stack and ML work — select a card for details.')}
        <div class="project-grid">${cards}</div>
        ${others.length ? `
        <h3 class="sub-title reveal">More work</h3>
        <div class="other-grid">
          ${others.map((o) => `
          <a class="other-card reveal" ${o.demo ? `href="${safeUrl(o.demo)}" target="_blank" rel="noopener"` : ''}>
            <h4>${esc(o.title)} ${o.demo ? '<i class="fas fa-up-right-from-square"></i>' : ''}</h4>
            <p>${esc(o.description)}</p>
            <div class="chips">${chips(o.tags)}</div>
          </a>`).join('')}
        </div>` : ''}
      </div>
    </section>`;
  }

  function renderSkills() {
    return `
    <section id="skills" class="slide section" data-label="Skills">
      <div class="container">
        ${heading('04 — Skills', 'Technical skills')}
        <div class="skills-grid">
          ${list(C.skills).map((s) => `
          <div class="skill-card reveal">
            <div class="skill-head"><span class="skill-icon"><i class="fas ${esc(s.icon || 'fa-code')}"></i></span><h3>${esc(s.title)}</h3></div>
            <div class="chips">${chips(s.items)}</div>
          </div>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderEducation() {
    return `
    <section id="education" class="slide section tight" data-label="Education">
      <div class="container">
        ${heading('05 — Education', 'Education')}
        <div class="edu-list">
          ${list(C.education).map((e) => `
          <div class="edu-card reveal">
            <span class="edu-icon"><i class="fas fa-graduation-cap"></i></span>
            <div><h3>${esc(e.degree)}</h3><p>${esc(e.institution)}</p><p class="muted">${esc(e.university)}</p>${e.note ? `<p class="muted">${esc(e.note)}</p>` : ''}</div>
          </div>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function renderContact() {
    const items = [
      P.email && ['fa-envelope', 'Email', `<a href="mailto:${esc(P.email)}">${esc(P.email)}</a>`],
      P.phone && ['fa-phone', 'Phone', `<a href="tel:${esc(String(P.phone).replace(/\s+/g, ''))}">${esc(P.phone)}</a>`],
      P.location && ['fa-location-dot', 'Location', `<span>${esc(P.location)}</span>`],
      P.github && ['fa-brands fa-github', 'GitHub', `<a href="${safeUrl(P.github)}" target="_blank" rel="noopener">${esc(P.github.replace(/^https?:\/\//, ''))}</a>`],
      P.linkedin && ['fa-brands fa-linkedin-in', 'LinkedIn', `<a href="${safeUrl(P.linkedin)}" target="_blank" rel="noopener">${esc(P.linkedin.replace(/^https?:\/\//, ''))}</a>`]
    ].filter(Boolean);
    return `
    <section id="contact" class="slide section" data-label="Contact">
      <div class="container">
        ${heading('06 — Contact', "Let's build something together", "Open to internships, junior roles and collaborations. Send a message and I'll get back to you.")}
        <div class="contact-grid">
          <div class="contact-list reveal">
            ${items.map(([ic, lab, val]) => `<div class="contact-item"><span class="contact-icon"><i class="${ic.startsWith('fa-brands') ? ic : 'fas ' + ic}"></i></span><div><small>${lab}</small>${val}</div></div>`).join('')}
          </div>
          <form id="contactForm" class="contact-form reveal" novalidate>
            <div class="field"><label for="name">Name</label><input type="text" id="name" name="name" autocomplete="name" required /></div>
            <div class="field"><label for="email">Email</label><input type="email" id="email" name="email" autocomplete="email" required /></div>
            <div class="field"><label for="subject">Subject</label><input type="text" id="subject" name="subject" required /></div>
            <div class="field"><label for="message">Message</label><textarea id="message" name="message" rows="5" required></textarea></div>
            <button type="submit" class="btn btn-ivory">Send message <span class="btn-arrow"><i class="fas fa-paper-plane"></i></span></button>
          </form>
        </div>
      </div>
    </section>`;
  }

  function renderFooter() {
    return `
    ${webSvg('footer-web', 800, 800, 700)}
    <div class="footer-inner">
      <div><strong class="footer-name">${esc(P.name)}</strong><p>${esc(P.headline)} · ${esc(P.location)}</p></div>
      <div class="footer-links">${SECTIONS.filter((s) => s.nav).map((s) => `<a href="#${s.id}">${s.label}</a>`).join('')}</div>
      <div class="hero-links">
        ${P.github ? `<a href="${safeUrl(P.github)}" target="_blank" rel="noopener" aria-label="GitHub"><i class="fab fa-github"></i></a>` : ''}
        ${P.linkedin ? `<a href="${safeUrl(P.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>` : ''}
        ${P.email ? `<a href="mailto:${esc(P.email)}" aria-label="Email"><i class="fas fa-envelope"></i></a>` : ''}
      </div>
    </div>
    <p class="footer-bottom">© ${new Date().getFullYear()} ${esc(P.name)}. All rights reserved.</p>`;
  }

  // ---------- mount ----------
  $('#main').innerHTML = [renderHero(), renderAbout(), renderExperience(), renderProjects(), renderSkills(), renderEducation(), renderContact()].join('');
  $('#siteFooter').innerHTML = renderFooter();
  $('#webBg').innerHTML = webSvg('bg-web bg-web-a', 400, 400, 390) + webSvg('bg-web bg-web-b', 400, 400, 390);
  $('#logoText').textContent = (P.name || '').toUpperCase();
  $('#navLinks').innerHTML = SECTIONS.filter((s) => s.nav).map((s) => `<li><a class="nav-link" href="#${s.id}">${s.label}</a></li>`).join('');
  $('#slideDots').innerHTML = SECTIONS.map((s) => `<a href="#${s.id}" aria-label="${s.label}" data-label="${s.label}"></a>`).join('');
  document.title = `${P.name || 'Portfolio'} | ${P.headline || ''}`;
  if (new URLSearchParams(location.search).get('preview') === '1') document.body.classList.add('is-preview');

  // ---------- project details dialog ----------
  const dlg = document.createElement('dialog');
  dlg.className = 'project-dialog';
  dlg.setAttribute('aria-labelledby', 'dlgTitle');
  document.body.appendChild(dlg);

  function openProject(i) {
    const p = list(C.projects)[i];
    if (!p) return;
    const typeLabel = { internship: 'Internship work', college: 'College project' }[p.type] || 'Full-stack project';
    const imgs = list(p.images).filter(Boolean);
    dlg.innerHTML = `
      <div class="dlg-inner">
        <button class="dlg-close" aria-label="Close details"><i class="fas fa-xmark"></i></button>
        <span class="badge ${p.type === 'internship' ? 'badge-solid' : ''}">${esc(typeLabel)}</span>
        <p class="project-cat">${esc(p.category)}${p.company ? ' · ' + esc(p.company) : ''}</p>
        <h3 id="dlgTitle">${esc(p.title)}</h3>
        <p class="dlg-sum">${esc(p.summary)}</p>
        <div class="chips">${chips(p.stack)}</div>
        <div class="dlg-cols">
          ${list(p.features).length ? `<div><h4>Key features</h4><ul>${list(p.features).map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
          ${list(p.contributions).length ? `<div><h4>${p.type === 'internship' ? 'My contributions' : 'My contributions'}</h4><ul>${list(p.contributions).map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
        </div>
        ${p.note ? `<p class="dlg-note"><i class="fas fa-lock"></i> ${esc(p.note)}</p>` : ''}
        <h4>Preview</h4>
        ${imgs.length
          ? `<div class="shots">${imgs.map((src) => `<img loading="lazy" src="${safeUrl(src)}" alt="${esc(p.title)} screenshot" />`).join('')}</div>`
          : `<div class="shot-placeholder">${webSvg('pv-web', 400, 400, 380)}<span><i class="fas fa-image"></i> Screenshots coming soon</span></div>`}
        ${(p.github || p.demo) ? `<div class="dlg-actions">
          ${p.github ? `<a class="btn btn-ivory" href="${safeUrl(p.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i> GitHub</a>` : ''}
          ${p.demo ? `<a class="btn btn-outline" href="${safeUrl(p.demo)}" target="_blank" rel="noopener"><i class="fas fa-up-right-from-square"></i> Live demo</a>` : ''}
        </div>` : ''}
      </div>`;
    dlg.showModal();
    document.body.classList.add('no-scroll');
  }
  $$('.project-open').forEach((b) => b.addEventListener('click', () => openProject(+b.dataset.project)));
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.dlg-close')) dlg.close(); });
  dlg.addEventListener('close', () => document.body.classList.remove('no-scroll'));

  // ---------- reveal on scroll ----------
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;
  $$('.reveal').forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 70}ms`); io ? io.observe(el) : el.classList.add('in'); });

  // ---------- scroll state: progress, header, active section ----------
  const header = $('#siteHeader'), bar = $('#scrollProgress');
  const secEls = SECTIONS.map((s) => document.getElementById(s.id));
  const navLinks = $$('.nav-link'), dots = $$('#slideDots a');
  const shooter = $('#webShooter'), shooterLabel = $('#shooterLabel');
  let current = 0;

  const themeLabel = (last) => (window.PORTFOLIO_THEME ? window.PORTFOLIO_THEME.label(last) : (last ? 'Back to top' : 'Swing to next'));
  function setShooterLabel(last) { shooterLabel.textContent = themeLabel(last); }
  window.addEventListener('themechange', () => setShooterLabel(current === SECTIONS.length - 1));

  function onScroll() {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    header.classList.toggle('scrolled', y > 40);
    let idx = 0;
    secEls.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) idx = i; });
    if (y + innerHeight >= document.documentElement.scrollHeight - 4) idx = secEls.length - 1;
    if (idx !== current || !onScroll.init) {
      current = idx; onScroll.init = true;
      const id = SECTIONS[idx].id;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
      dots.forEach((a, i) => a.classList.toggle('active', i === idx));
      const last = idx === SECTIONS.length - 1;
      shooter.classList.toggle('is-last', last);
      setShooterLabel(last);
      shooter.setAttribute('aria-label', last ? 'Back to top' : 'Swipe to next section');
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();


  // card spotlight follows the pointer
  $$('.project-card').forEach((card) => card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
    card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
  }));

  // ---------- web swipe transition ----------
  const strand = $('#webStrand'), strandPath = $('#strandPath'), wipe = $('#webWipe');
  let busy = false;

  function targetTop(el) {
    return el.id === 'home' ? 0 : Math.max(0, el.getBoundingClientRect().top + window.scrollY - 70);
  }

  // Doom's strike is a jagged bolt of green energy instead of a web strand
  function boltPath(x1, y1, x2, y2) {
    const n = 9, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    let d = `M${x1} ${y1}`;
    for (let i = 1; i < n; i++) {
      const t = i / n, j = (Math.random() - 0.5) * 70;
      d += `L${(x1 + dx * t + nx * j).toFixed(1)} ${(y1 + dy * t + ny * j).toFixed(1)}`;
    }
    return d + `L${x2} ${y2}`;
  }

  const FX = () => window.PORTFOLIO_FX;
  const themeNow = () => document.documentElement.dataset.theme || 'spider';
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const done = (a) => a.finished.catch(() => {});

  async function swipeTo(el) {
    if (!el || busy) return;
    if (reduceMotion || !wipe.animate) { window.scrollTo({ top: targetTop(el), behavior: 'auto' }); return; }
    busy = true;
    const theme = themeNow();
    const r = shooter.getBoundingClientRect();
    const x1 = r.left + r.width / 2, y1 = r.top + r.height / 2;
    const jump = () => window.scrollTo({ top: targetTop(el), behavior: 'instant' });
    shooter.classList.add('firing');
    try {
      if (theme === 'doom' && FX()) {
        // Doctor Doom: a bolt of energy strikes, the screen shakes, a jagged blade slashes across
        const x2 = innerWidth * 0.32, y2 = Math.max(40, innerHeight * 0.14);
        strand.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
        strandPath.setAttribute('d', boltPath(x1, y1, x2, y2));
        const len = strandPath.getTotalLength();
        strandPath.style.strokeDasharray = len; strand.style.opacity = 1;
        await done(strandPath.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 180, easing: 'steps(6,end)', fill: 'forwards' }));
        const mainEl = $('#main');
        if (mainEl && mainEl.animate) mainEl.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,4px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-5px,-3px)' }, { transform: 'translate(0,0)' }], { duration: 300 });
        wipe.style.visibility = 'visible'; wipe.style.transform = 'none';
        await done(wipe.animate([{ clipPath: FX().slashPoly(115, 'right') }, { clipPath: FX().slashPoly(-15, 'right') }], { duration: 380, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        jump(); await sleep(60);
        await done(wipe.animate([{ clipPath: FX().slashPoly(115, 'left') }, { clipPath: FX().slashPoly(-15, 'left') }], { duration: 420, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        wipe.style.visibility = 'hidden'; wipe.style.transform = ''; wipe.getAnimations().forEach((a) => a.cancel());
        await done(strand.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }));
        strand.style.opacity = 0;
      } else {
        // Spider-Man: a web strand is shot, then a web-patterned panel swipes across
        const x2 = innerWidth * 0.32, y2 = Math.max(40, innerHeight * 0.14);
        strand.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
        strandPath.setAttribute('d', `M${x1} ${y1} Q ${(x1 + x2) / 2 + 40} ${(y1 + y2) / 2 - 90} ${x2} ${y2}`);
        const len = strandPath.getTotalLength();
        strandPath.style.strokeDasharray = len; strand.style.opacity = 1;
        await done(strandPath.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }));
        wipe.style.visibility = 'visible';
        await done(wipe.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: 340, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        jump(); await sleep(60);
        await done(wipe.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], { duration: 420, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }));
        wipe.style.visibility = 'hidden';
        await done(strand.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
        strand.style.opacity = 0;
      }
    } finally {
      shooter.classList.remove('firing');
      busy = false;
    }
  }

  shooter.addEventListener('click', () => swipeTo(secEls[(current + 1) % secEls.length]));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    closeMenu();
    swipeTo(t);
  });

  // ---------- mobile menu ----------
  const burger = $('#hamburger'), nav = $('#navLinks');
  function closeMenu() { burger.classList.remove('active'); nav.classList.remove('active'); burger.setAttribute('aria-expanded', 'false'); document.body.classList.remove('no-scroll'); }
  burger.addEventListener('click', () => {
    const open = !nav.classList.contains('active');
    nav.classList.toggle('active', open); burger.classList.toggle('active', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  // contact form (Formspree) — the form exists only after rendering, so init it here
  if (typeof window.formspree === 'function') window.formspree('initForm', { formElement: '#contactForm', formId: 'xzdyrebr' });
})();
