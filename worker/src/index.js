// Portfolio API — Cloudflare Worker using one KV namespace (no R2, no card needed).
// Endpoints: GET /api/content · POST /api/login · PUT /api/content · POST /api/upload · GET /api/files/:id

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_FILE = 4 * 1024 * 1024;       // 4 MB per upload
const MAX_JSON = 1024 * 1024;           // 1 MB of content
const TOKEN_TTL = 12 * 60 * 60;         // 12 hours
const LOGIN_LIMIT = 10;                 // attempts per IP per 15 minutes
const enc = new TextEncoder();

// ---------- helpers ----------
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hmacKey = (secret, usage) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage);

async function signToken(secret) {
  const head = b64u(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = b64u(enc.encode(JSON.stringify({ role: 'admin', exp: Math.floor(Date.now() / 1000) + TOKEN_TTL })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, ['sign']), enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(sig)}`;
}
async function verifyToken(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return false;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret, ['verify']), unb64u(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return false;
    const { exp } = JSON.parse(new TextDecoder().decode(unb64u(parts[1])));
    return typeof exp === 'number' && exp > Date.now() / 1000;
  } catch (e) { return false; }
}
// constant-time password check (compare SHA-256 digests)
async function passwordMatches(input, expected) {
  const [a, b] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(input)), crypto.subtle.digest('SHA-256', enc.encode(expected))]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { Vary: 'Origin' };
  if (origin && allowed.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    h['Access-Control-Allow-Methods'] = 'GET, PUT, POST, OPTIONS';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', ...extra }
});

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const validContent = (c) => isObj(c) && isObj(c.profile) && ['experience', 'projects', 'skills', 'education'].every((k) => Array.isArray(c[k]));

async function isAuthed(request, env) {
  const h = request.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') && verifyToken(h.slice(7), env.JWT_SECRET);
}

// ---------- routes ----------
async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;

  if (path === '/api/health') return json({ ok: true });

  if (path === '/api/content' && method === 'GET') {
    const doc = await env.PORTFOLIO.get('site', 'json');
    return json({ content: doc ? doc.content : null, updatedAt: doc ? doc.updatedAt : null }, 200, { 'Cache-Control': 'no-cache' });
  }

  if (path === '/api/login' && method === 'POST') {
    if (!env.ADMIN_PASSWORD || !env.JWT_SECRET) return json({ error: 'Server is not configured' }, 500);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rlKey = `rl:${ip}`;
    const tries = parseInt((await env.PORTFOLIO.get(rlKey)) || '0', 10);
    if (tries >= LOGIN_LIMIT) return json({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
    let body = {};
    try { body = await request.json(); } catch (e) { /* ignore */ }
    const pw = typeof body.password === 'string' ? body.password : '';
    if (!pw || !(await passwordMatches(pw, env.ADMIN_PASSWORD))) {
      await env.PORTFOLIO.put(rlKey, String(tries + 1), { expirationTtl: 900 });
      return json({ error: 'Incorrect password' }, 401);
    }
    return json({ token: await signToken(env.JWT_SECRET) });
  }

  if (path === '/api/me' && method === 'GET') {
    return (await isAuthed(request, env)) ? json({ ok: true }) : json({ error: 'Not signed in' }, 401);
  }

  if (path === '/api/content' && method === 'PUT') {
    if (!(await isAuthed(request, env))) return json({ error: 'Not signed in' }, 401);
    const text = await request.text();
    if (text.length > MAX_JSON) return json({ error: 'Content is too large' }, 413);
    let body;
    try { body = JSON.parse(text); } catch (e) { return json({ error: 'Invalid JSON' }, 400); }
    if (!validContent(body && body.content)) return json({ error: 'Invalid content shape' }, 400);
    const updatedAt = new Date().toISOString();
    await env.PORTFOLIO.put('site', JSON.stringify({ content: body.content, updatedAt }));
    return json({ ok: true, updatedAt });
  }

  if (path === '/api/upload' && method === 'POST') {
    if (!(await isAuthed(request, env))) return json({ error: 'Not signed in' }, 401);
    if (parseInt(request.headers.get('Content-Length') || '0', 10) > MAX_FILE + 4096) return json({ error: 'File is larger than 4 MB' }, 413);
    let form;
    try { form = await request.formData(); } catch (e) { return json({ error: 'Expected a file upload' }, 400); }
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'No file received' }, 400);
    if (file.size > MAX_FILE) return json({ error: 'File is larger than 4 MB' }, 413);
    if (!ALLOWED_TYPES.includes(file.type)) return json({ error: 'Only JPG, PNG, WebP or PDF files are allowed' }, 400);
    const id = crypto.randomUUID();
    await env.PORTFOLIO.put(`file:${id}`, await file.arrayBuffer(), { metadata: { contentType: file.type } });
    return json({ url: `/api/files/${id}` }, 201);
  }

  const m = path.match(/^\/api\/files\/([0-9a-f-]{36})$/);
  if (m && method === 'GET') {
    const { value, metadata } = await env.PORTFOLIO.getWithMetadata(`file:${m[1]}`, 'arrayBuffer');
    if (!value) return new Response('Not found', { status: 404 });
    return new Response(value, {
      headers: {
        'Content-Type': (metadata && metadata.contentType) || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'cross-origin'
      }
    });
  }

  return json({ error: 'Not found' }, 404);
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    let res;
    try { res = await handle(request, env); } catch (e) { console.error(e); res = json({ error: 'Server error' }, 500); }
    const out = new Response(res.body, res);
    Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  }
};
