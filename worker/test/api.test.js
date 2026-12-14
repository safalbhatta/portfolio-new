import test from 'node:test';
import assert from 'node:assert';
import worker from '../src/index.js';

// minimal in-memory stand-in for a KV namespace
class FakeKV {
  constructor() { this.m = new Map(); }
  async get(k, type) { const e = this.m.get(k); if (!e) return null; return type === 'json' ? JSON.parse(e.v) : e.v; }
  async getWithMetadata(k) { const e = this.m.get(k); return e ? { value: e.v, metadata: e.meta } : { value: null, metadata: null }; }
  async put(k, v, o = {}) { this.m.set(k, { v: v instanceof ArrayBuffer ? v : String(v), meta: o.metadata }); }
}
const env = { PORTFOLIO: new FakeKV(), ADMIN_PASSWORD: 'correct-horse-battery', JWT_SECRET: 'x'.repeat(32), ALLOWED_ORIGINS: 'https://site.test' };
const call = (path, opts = {}) => worker.fetch(new Request(`https://api.test${path}`, opts), env);
const content = { profile: { name: 'T' }, experience: [], projects: [], skills: [], education: [] };
const login = (password, ip = '1.1.1.1') => call('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify({ password }) });
const authHeader = async () => ({ Authorization: `Bearer ${(await (await login('correct-horse-battery', '9.9.9.9')).json()).token}` });

test('content is empty before the first save and public', async () => {
  const r = await call('/api/content');
  assert.equal(r.status, 200);
  assert.equal((await r.json()).content, null);
});
test('wrong password is rejected', async () => { assert.equal((await login('nope')).status, 401); });
test('writes need a token, and forged tokens fail', async () => {
  const body = JSON.stringify({ content });
  assert.equal((await call('/api/content', { method: 'PUT', body })).status, 401);
  assert.equal((await call('/api/content', { method: 'PUT', body, headers: { Authorization: 'Bearer a.b.c' } })).status, 401);
});
test('admin saves content; visitors read it back; bad shape rejected', async () => {
  const h = { 'Content-Type': 'application/json', ...(await authHeader()) };
  assert.equal((await call('/api/content', { method: 'PUT', headers: h, body: JSON.stringify({ content: { profile: {} } }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers: h, body: JSON.stringify({ content }) })).status, 200);
  assert.equal((await (await call('/api/content')).json()).content.profile.name, 'T');
});
test('upload: auth, type check, storage, public retrieval', async () => {
  const send = async (blob, name, auth = true) => { const f = new FormData(); f.append('file', blob, name); return call('/api/upload', { method: 'POST', headers: auth ? await authHeader() : {}, body: f }); };
  assert.equal((await send(new Blob(['x'], { type: 'image/png' }), 'a.png', false)).status, 401);
  assert.equal((await send(new Blob(['<script>'], { type: 'text/html' }), 'x.html')).status, 400);
  assert.equal((await send(new Blob([new Uint8Array(4 * 1024 * 1024 + 10)], { type: 'image/png' }), 'big.png')).status, 413);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const up = await send(new Blob([png], { type: 'image/png' }), 'a.png');
  assert.equal(up.status, 201);
  const { url } = await up.json();
  const got = await call(url);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal(got.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal((await got.arrayBuffer()).byteLength, png.length);
  assert.equal((await call('/api/files/00000000-0000-0000-0000-000000000000')).status, 404);
});
test('CORS allows only configured origins', async () => {
  const a = await call('/api/content', { headers: { Origin: 'https://site.test' } });
  assert.equal(a.headers.get('access-control-allow-origin'), 'https://site.test');
  const b = await call('/api/content', { headers: { Origin: 'https://evil.test' } });
  assert.equal(b.headers.get('access-control-allow-origin'), null);
  assert.equal((await call('/api/content', { method: 'OPTIONS', headers: { Origin: 'https://site.test' } })).status, 204);
});
test('login is rate limited per IP', async () => {
  for (let i = 0; i < 10; i++) await login('bad', '7.7.7.7');
  assert.equal((await login('correct-horse-battery', '7.7.7.7')).status, 429);
});
