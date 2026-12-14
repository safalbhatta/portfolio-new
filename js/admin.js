// ========================================
// ADMIN — edit portfolio content (client-side)
// Drafts live in this browser (localStorage). Publish by downloading
// js/content.js or pushing it to GitHub with a personal access token.
// ========================================
(function () {
  'use strict';
  const app = document.getElementById('app');
  const AUTH_KEY = 'portfolio_admin_auth', DRAFT_KEY = 'portfolio_draft', SESSION = 'portfolio_admin_session';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(msg) { const t = el(`<div class="toast" role="status">${esc(msg)}</div>`); document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }

  // ---------- password (PBKDF2, stored hashed in this browser) ----------
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function derive(pw, salt) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, key, 256));
  }
  const getAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch (e) { return null; } };

  // ---------- editor schema ----------
  const T = { text: 'text', area: 'area', lines: 'lines', csv: 'csv', paras: 'paras', select: 'select', list: 'list' };
  const SCHEMA = {
    profile: { title: 'Profile', lead: 'Name, headline, introduction and contact links.', type: 'object', fields: [
      { key: 'name', label: 'Full name' }, { key: 'headline', label: 'Headline (big hero title)' },
      { key: 'specialization', label: 'Specialization line' }, { key: 'tagline', label: 'Tagline' },
      { key: 'intro', label: 'Introduction', type: T.area }, { key: 'status', label: 'Status badge (empty to hide)' },
      { key: 'pillars', label: 'Hero highlights (one per line, up to 3)', type: T.lines },
      { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone' }, { key: 'location', label: 'Location' },
      { key: 'github', label: 'GitHub URL' }, { key: 'linkedin', label: 'LinkedIn URL' }, { key: 'twitter', label: 'Twitter URL' },
      { key: 'cv', label: 'CV file path', help: 'Default: files/CV_Shafal_Bhatta.pdf' }, { key: 'photo', label: 'Photo path' }
    ] },
    about: { title: 'About', lead: 'Paragraphs (separate with a blank line) and quick facts.', type: 'object', fields: [
      { key: 'paragraphs', label: 'Paragraphs', type: T.paras },
      { key: 'facts', label: 'Quick facts', type: T.list, itemTitle: 'label', fields: [{ key: 'label', label: 'Label' }, { key: 'value', label: 'Value' }] }
    ] },
    experience: { title: 'Experience', lead: 'Work and internship timeline.', type: 'list', itemTitle: 'role', fields: [
      { key: 'role', label: 'Position' }, { key: 'company', label: 'Company' }, { key: 'location', label: 'Location' }, { key: 'duration', label: 'Duration' },
      { key: 'description', label: 'Description', type: T.area },
      { key: 'groups', label: 'Responsibility groups', type: T.list, itemTitle: 'title', fields: [{ key: 'title', label: 'Group title' }, { key: 'items', label: 'Items (one per line)', type: T.lines }] }
    ] },
    projects: { title: 'Projects', lead: 'Featured projects shown as cards with a details dialog. Only add GitHub/demo links that exist and are public.', type: 'list', itemTitle: 'title', fields: [
      { key: 'title', label: 'Title' }, { key: 'id', label: 'ID (no spaces, e.g. school-erp)' },
      { key: 'category', label: 'Category' }, { key: 'type', label: 'Type', type: T.select, options: [['internship', 'Internship work'], ['project', 'Full-stack project'], ['college', 'College project']] },
      { key: 'company', label: 'Company (optional)' },
      { key: 'summary', label: 'Description', type: T.area },
      { key: 'stack', label: 'Technology stack (comma separated)', type: T.csv },
      { key: 'features', label: 'Key features (one per line)', type: T.lines },
      { key: 'contributions', label: 'My contributions (one per line)', type: T.lines },
      { key: 'note', label: 'Note (e.g. confidentiality)', type: T.area },
      { key: 'github', label: 'GitHub URL (empty = hidden)' }, { key: 'demo', label: 'Live demo URL (empty = hidden)' },
      { key: 'images', label: 'Screenshot paths (one per line, e.g. assets/images/pos-1.png)', type: T.lines }
    ] },
    otherProjects: { title: 'More work', lead: 'Smaller projects shown below the featured ones.', type: 'list', itemTitle: 'title', fields: [
      { key: 'title', label: 'Title' }, { key: 'description', label: 'Description' }, { key: 'tags', label: 'Tags (comma separated)', type: T.csv }, { key: 'demo', label: 'Live demo URL' }
    ] },
    skills: { title: 'Skills', lead: 'Grouped skills. Only list technologies you can explain in an interview.', type: 'list', itemTitle: 'title', fields: [
      { key: 'title', label: 'Category' }, { key: 'icon', label: 'Font Awesome icon', help: 'e.g. fa-server, fa-database, fa-brain' }, { key: 'items', label: 'Skills (comma separated)', type: T.csv }
    ] },
    education: { title: 'Education', lead: 'Degrees and institutions.', type: 'list', itemTitle: 'degree', fields: [
      { key: 'degree', label: 'Degree' }, { key: 'institution', label: 'Institution' }, { key: 'university', label: 'University' }, { key: 'note', label: 'Extra note (optional)' }
    ] }
  };
  const TABS = Object.keys(SCHEMA).concat('publish');

  // ---------- field builders ----------
  let draft, onChange = () => {};
  function save() { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); onChange(); }

  function inputFor(field, obj) {
    const v = obj[field.key];
    const id = 'f' + Math.random().toString(36).slice(2, 8);
    const wrap = el(`<div><label class="f" for="${id}">${esc(field.label)}</label></div>`);
    const set = (val) => { obj[field.key] = val; save(); };
    let ctl;
    switch (field.type) {
      case T.area: ctl = el(`<textarea id="${id}">${esc(v)}</textarea>`); ctl.oninput = () => set(ctl.value); break;
      case T.lines: ctl = el(`<textarea id="${id}">${esc((v || []).join('\n'))}</textarea>`); ctl.oninput = () => set(ctl.value.split('\n').map((s) => s.trim()).filter(Boolean)); break;
      case T.paras: ctl = el(`<textarea id="${id}" style="min-height:220px">${esc((v || []).join('\n\n'))}</textarea>`); ctl.oninput = () => set(ctl.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)); break;
      case T.csv: ctl = el(`<input type="text" id="${id}" value="${esc((v || []).join(', '))}">`); ctl.oninput = () => set(ctl.value.split(',').map((s) => s.trim()).filter(Boolean)); break;
      case T.select: ctl = el(`<select id="${id}">${field.options.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`); ctl.onchange = () => set(ctl.value); break;
      default: ctl = el(`<input type="text" id="${id}" value="${esc(v)}">`); ctl.oninput = () => set(ctl.value);
    }
    wrap.appendChild(ctl);
    if (field.help) wrap.appendChild(el(`<small class="help">${esc(field.help)}</small>`));
    return wrap;
  }

  function fieldsEditor(fields, obj) {
    const frag = document.createElement('div');
    let row = null;
    fields.forEach((f) => {
      if (f.type === T.list) {
        obj[f.key] = obj[f.key] || [];
        frag.appendChild(el(`<label class="f" style="margin-top:.6rem">${esc(f.label)}</label>`));
        frag.appendChild(listEditor(f, obj[f.key]));
        row = null;
      } else if (f.type === T.text || !f.type) {
        if (!row) { row = el('<div class="row"></div>'); frag.appendChild(row); }
        row.appendChild(inputFor(f, obj));
        if (row.children.length === 2) row = null;
      } else { frag.appendChild(inputFor(f, obj)); row = null; }
    });
    return frag;
  }

  function listEditor(def, arr) {
    const box = document.createElement('div');
    function draw() {
      box.innerHTML = '';
      arr.forEach((item, i) => {
        const d = el(`<details class="item"><summary><span>${esc(item[def.itemTitle] || 'Untitled')}</span><span class="pill">#${i + 1}</span></summary><div class="body"></div></details>`);
        const body = d.querySelector('.body');
        body.appendChild(fieldsEditor(def.fields, item));
        const tools = el('<div class="tools"></div>');
        const mk = (txt, fn, cls = '') => { const b = el(`<button type="button" class="btn small ${cls}">${txt}</button>`); b.onclick = fn; tools.appendChild(b); };
        mk('↑ Up', () => { if (i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; save(); draw(); } });
        mk('↓ Down', () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; save(); draw(); } });
        mk('Remove', () => { if (confirm('Remove this item?')) { arr.splice(i, 1); save(); draw(); } }, 'danger');
        body.appendChild(tools);
        d.querySelector('summary span').dataset.t = '1';
        body.addEventListener('input', () => { d.querySelector('summary span').textContent = item[def.itemTitle] || 'Untitled'; });
        box.appendChild(d);
      });
      const add = el('<button type="button" class="btn small">＋ Add item</button>');
      add.onclick = () => { const n = {}; def.fields.forEach((f) => { n[f.key] = [T.lines, T.csv, T.paras, T.list].includes(f.type) ? [] : ''; }); if (def.fields.some((f) => f.key === 'type')) n.type = 'project'; arr.push(n); save(); draw(); box.lastElementChild.previousElementSibling.open = true; };
      box.appendChild(add);
    }
    draw();
    return box;
  }

  // ---------- publish helpers ----------
  const serialize = () => `/* Portfolio content — edited through admin.html (or by hand). Loaded by index.html. */\nwindow.PORTFOLIO_CONTENT = ${JSON.stringify(draft, null, 2)};\n`;
  const utf8b64 = (s) => { const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };

  async function publishToGitHub(cfg, status) {
    const base = `https://api.github.com/repos/${cfg.repo}/contents/${cfg.path}`;
    const headers = { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    status('Checking current file…');
    const cur = await fetch(`${base}?ref=${encodeURIComponent(cfg.branch)}`, { headers });
    let sha;
    if (cur.ok) sha = (await cur.json()).sha;
    else if (cur.status !== 404) throw new Error(`GitHub said ${cur.status}. Check the repo name, branch and token permissions (Contents: read & write).`);
    status('Publishing…');
    const res = await fetch(base, { method: 'PUT', headers, body: JSON.stringify({ message: 'Update portfolio content via admin panel', content: utf8b64(serialize()), branch: cfg.branch, sha }) });
    if (!res.ok) throw new Error(`Publish failed (${res.status}). ${(await res.json().catch(() => ({}))).message || ''}`);
    return (await res.json()).commit.html_url;
  }

  // ---------- views ----------
  function authView(mode) {
    const setup = mode === 'setup';
    app.innerHTML = `
    <div class="center"><form class="card" id="authForm" autocomplete="on">
      <h1>${setup ? 'Create admin password' : 'Admin login'}</h1>
      <p>${setup ? 'Choose a password for this admin panel on this device (8+ characters).' : 'Enter your admin password to edit the portfolio.'}</p>
      <label class="f" for="pw">Password</label>
      <input type="password" id="pw" autocomplete="${setup ? 'new-password' : 'current-password'}" required minlength="8" />
      ${setup ? '<label class="f" for="pw2">Confirm password</label><input type="password" id="pw2" autocomplete="new-password" required />' : ''}
      <div class="err" id="err" role="alert"></div>
      <button class="btn primary" type="submit">${setup ? 'Create & continue' : 'Sign in'}</button>
      <a class="btn" href="index.html" style="margin-left:.4rem">View site</a>
      <p class="hint">${setup ? 'This password is stored hashed in this browser only.' : ''}</p>
    </form></div>`;
    const form = document.getElementById('authForm'), err = document.getElementById('err');
    let fails = 0;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!window.crypto || !crypto.subtle) { err.textContent = 'Needs a secure context (https or localhost).'; return; }
      const pw = form.pw.value;
      if (setup) {
        if (pw.length < 8) { err.textContent = 'Use at least 8 characters.'; return; }
        if (pw !== form.pw2.value) { err.textContent = 'Passwords do not match.'; return; }
        const salt = crypto.getRandomValues(new Uint8Array(16));
        localStorage.setItem(AUTH_KEY, JSON.stringify({ salt: b64(salt), hash: await derive(pw, salt) }));
        sessionStorage.setItem(SESSION, '1'); start();
      } else {
        const a = getAuth();
        await new Promise((r) => setTimeout(r, 400 * fails));
        if ((await derive(pw, unb64(a.salt))) === a.hash) { sessionStorage.setItem(SESSION, '1'); start(); }
        else { fails++; err.textContent = 'Incorrect password.'; form.pw.select(); }
      }
    };
  }

  function editorView(tab) {
    app.innerHTML = `
    <div class="shell">
      <aside>
        <h2>Portfolio admin</h2>
        ${TABS.map((t) => `<button class="tab ${t === tab ? 'on' : ''}" data-tab="${t}">${t === 'publish' ? 'Save & publish' : SCHEMA[t].title}</button>`).join('')}
        <div class="grow"></div>
        <a class="btn small" href="index.html?preview=1" target="_blank" rel="noopener">Preview draft ↗</a>
        <button class="btn small" id="logout" style="margin-top:.4rem">Sign out</button>
      </aside>
      <main id="panel"></main>
    </div>`;
    app.querySelectorAll('.tab').forEach((b) => (b.onclick = () => editorView(b.dataset.tab)));
    document.getElementById('logout').onclick = () => { sessionStorage.removeItem(SESSION); start(); };
    const panel = document.getElementById('panel');

    if (tab === 'publish') { publishView(panel); return; }
    const s = SCHEMA[tab];
    panel.appendChild(el(`<div><h1>${esc(s.title)}</h1><p class="lead">${esc(s.lead)}</p><div class="warn">Changes save automatically as a <strong>draft in this browser</strong>. Use “Preview draft” to check, then “Save &amp; publish” to make them live.</div></div>`));
    const box = el('<div class="panel"></div>');
    if (s.type === 'object') { draft[tab] = draft[tab] || {}; box.appendChild(fieldsEditor(s.fields, draft[tab])); }
    else { draft[tab] = draft[tab] || []; box.appendChild(listEditor(s, draft[tab])); }
    panel.appendChild(box);
  }

  function publishView(panel) {
    const saved = JSON.parse(localStorage.getItem('portfolio_publish_cfg') || '{}');
    panel.innerHTML = `
      <h1>Save &amp; publish</h1>
      <p class="lead">Your edits are a draft in this browser. Publish them so every visitor sees them.</p>
      <div class="panel">
        <h3 style="margin-bottom:.6rem">Option 1 — Publish to GitHub</h3>
        <p class="lead" style="margin-bottom:1rem">Commits <code>js/content.js</code> to your repository; GitHub Pages redeploys in about a minute. Create a <em>fine-grained personal access token</em> limited to this one repo with <strong>Contents: Read and write</strong>. The token is kept for this tab only and never saved.</p>
        <div class="row"><div><label class="f" for="repo">Repository (owner/name)</label><input type="text" id="repo" value="${esc(saved.repo || 'safalbhatta/portfolio-new')}"></div>
        <div><label class="f" for="branch">Branch</label><input type="text" id="branch" value="${esc(saved.branch || 'main')}"></div></div>
        <label class="f" for="token">GitHub token</label>
        <input type="password" id="token" autocomplete="off" value="${esc(sessionStorage.getItem('portfolio_gh_token') || '')}">
        <div class="bar"><button class="btn primary" id="pub">Publish now</button><span id="pubStatus" class="pill" role="status"></span></div>
      </div>
      <div class="panel">
        <h3 style="margin-bottom:.6rem">Option 2 — Manual</h3>
        <p class="lead" style="margin-bottom:1rem">Download <code>content.js</code>, replace <code>js/content.js</code> in the project, then commit and push.</p>
        <div class="bar"><button class="btn" id="dl">Download content.js</button>
        <label class="btn" style="cursor:pointer">Import content.js / JSON<input type="file" id="imp" accept=".js,.json" hidden></label>
        <button class="btn danger" id="reset">Discard draft</button></div>
      </div>
      <div class="warn"><strong>About the password.</strong> This site is static, so the admin login only guards this editor in your browser. What actually protects your live site is the GitHub token: nobody can publish without it.</div>`;
    const status = (m) => (document.getElementById('pubStatus').textContent = m);
    document.getElementById('pub').onclick = async () => {
      const cfg = { repo: repo.value.trim(), branch: branch.value.trim() || 'main', path: 'js/content.js', token: token.value.trim() };
      if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) return status('Enter repo as owner/name');
      if (!cfg.token) return status('Paste a GitHub token first');
      localStorage.setItem('portfolio_publish_cfg', JSON.stringify({ repo: cfg.repo, branch: cfg.branch }));
      sessionStorage.setItem('portfolio_gh_token', cfg.token);
      try { const url = await publishToGitHub(cfg, status); status('Published ✓'); toast('Published. The site updates in about a minute.'); console.log(url); }
      catch (e) { status(e.message); }
    };
    document.getElementById('dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([serialize()], { type: 'text/javascript' })); a.download = 'content.js'; a.click(); };
    document.getElementById('reset').onclick = () => { if (confirm('Discard all unpublished edits?')) { localStorage.removeItem(DRAFT_KEY); draft = clone(window.PORTFOLIO_CONTENT); toast('Draft discarded'); editorView('publish'); } };
    document.getElementById('imp').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const txt = await f.text(); const m = txt.match(/PORTFOLIO_CONTENT\s*=\s*([\s\S]*?);?\s*$/);
        const obj = JSON.parse(m ? m[1] : txt);
        if (!obj.profile || !obj.projects) throw new Error('Missing profile/projects');
        draft = obj; save(); toast('Imported as draft');
      } catch (err) { toast('Could not read that file'); }
    };
  }

  function start() {
    draft = (() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch (e) { return null; } })() || clone(window.PORTFOLIO_CONTENT || {});
    const a = getAuth();
    if (!a) return authView('setup');
    if (sessionStorage.getItem(SESSION) !== '1') return authView('login');
    editorView('profile');
  }
  start();
})();
