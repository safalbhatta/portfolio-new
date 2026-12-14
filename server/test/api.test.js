'use strict';
const test = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');

let mongod, server, base;
const content = { profile: { name: 'T' }, experience: [], projects: [], skills: [], education: [] };

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = createApp({ adminPassword: 'correct-horse-battery', jwtSecret: 'x'.repeat(32), allowedOrigins: ['https://site.test'] });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await mongoose.disconnect(); await mongod.stop(); });

const login = async (password) => fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });

test('content is empty before first save and public to read', async () => {
  const r = await fetch(`${base}/api/content`);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).content, null);
});
test('wrong password is rejected', async () => { assert.equal((await login('nope')).status, 401); });
test('writes require a token', async () => {
  const r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
  assert.equal(r.status, 401);
});
test('admin can save content and visitors read it back', async () => {
  const { token } = await (await login('correct-horse-battery')).json();
  const bad = await fetch(`${base}/api/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ content: { profile: {} } }) });
  assert.equal(bad.status, 400);
  const ok = await fetch(`${base}/api/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ content }) });
  assert.equal(ok.status, 200);
  assert.equal((await (await fetch(`${base}/api/content`)).json()).content.profile.name, 'T');
});
test('image upload: type check, storage and public retrieval', async () => {
  const { token } = await (await login('correct-horse-battery')).json();
  const send = (blob, name) => { const f = new FormData(); f.append('file', blob, name); return fetch(`${base}/api/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: f }); };
  const noAuth = await fetch(`${base}/api/upload`, { method: 'POST', body: new FormData() });
  assert.equal(noAuth.status, 401);
  assert.equal((await send(new Blob(['<script>'], { type: 'text/html' }), 'x.html')).status, 400);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const up = await send(new Blob([png], { type: 'image/png' }), 'a.png');
  assert.equal(up.status, 201);
  const { url } = await up.json();
  const got = await fetch(`${base}${url}`);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal(got.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal((await got.arrayBuffer()).byteLength, png.length);
});
test('CORS only allows configured origins', async () => {
  const a = await fetch(`${base}/api/content`, { headers: { Origin: 'https://site.test' } });
  assert.equal(a.headers.get('access-control-allow-origin'), 'https://site.test');
  const b = await fetch(`${base}/api/content`, { headers: { Origin: 'https://evil.test' } });
  assert.equal(b.headers.get('access-control-allow-origin'), null);
});
