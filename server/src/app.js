'use strict';
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const mongoose = require('mongoose');

const Content = mongoose.model('Content', new mongoose.Schema({
  key: { type: String, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true }));

const Image = mongoose.model('Image', new mongoose.Schema({
  filename: String,
  contentType: String,
  data: Buffer
}, { timestamps: true }));

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function createApp({ adminPassword, jwtSecret, allowedOrigins = [] }) {
  if (!adminPassword || adminPassword.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters');
  if (!jwtSecret || jwtSecret.length < 16) throw new Error('JWT_SECRET must be at least 16 characters');
  const passwordHash = bcrypt.hashSync(adminPassword, 12);

  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin(origin, cb) {
      // allow same-origin/no-origin tools and the configured sites only
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'PUT', 'POST', 'DELETE']
  }));
  app.use(express.json({ limit: '1mb' }));

  const requireAuth = (req, res, next) => {
    const h = req.headers.authorization || '';
    try {
      jwt.verify(h.startsWith('Bearer ') ? h.slice(7) : '', jwtSecret);
      next();
    } catch (e) { res.status(401).json({ error: 'Not signed in' }); }
  };

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // ---- auth ----
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again later.' } });
  app.post('/api/login', loginLimiter, async (req, res) => {
    const pw = typeof req.body.password === 'string' ? req.body.password : '';
    if (!pw || !(await bcrypt.compare(pw, passwordHash))) return res.status(401).json({ error: 'Incorrect password' });
    res.json({ token: jwt.sign({ role: 'admin' }, jwtSecret, { expiresIn: '12h' }) });
  });
  app.get('/api/me', requireAuth, (req, res) => res.json({ ok: true }));

  // ---- content ----
  app.get('/api/content', async (req, res, next) => {
    try {
      const doc = await Content.findOne({ key: 'site' }).lean();
      res.set('Cache-Control', 'no-cache');
      res.json({ content: doc ? doc.data : null, updatedAt: doc ? doc.updatedAt : null });
    } catch (e) { next(e); }
  });

  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  app.put('/api/content', requireAuth, async (req, res, next) => {
    const c = req.body && req.body.content;
    const ok = isObj(c) && isObj(c.profile) && ['experience', 'projects', 'skills', 'education'].every((k) => Array.isArray(c[k]));
    if (!ok) return res.status(400).json({ error: 'Invalid content shape' });
    try {
      const doc = await Content.findOneAndUpdate({ key: 'site' }, { data: c }, { upsert: true, new: true, setDefaultsOnInsert: true });
      res.json({ ok: true, updatedAt: doc.updatedAt });
    } catch (e) { next(e); }
  });

  // ---- images / files ----
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 1 } });
  app.post('/api/upload', requireAuth, upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: 'No file received' });
      if (!ALLOWED_TYPES.includes(req.file.mimetype)) return res.status(400).json({ error: 'Only JPG, PNG, WebP or PDF files are allowed' });
      const doc = await Image.create({ filename: req.file.originalname, contentType: req.file.mimetype, data: req.file.buffer });
      res.status(201).json({ url: `/api/files/${doc._id}` });
    } catch (e) { next(e); }
  });
  app.get('/api/files/:id', async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
      const doc = await Image.findById(req.params.id);
      if (!doc) return res.status(404).end();
      res.set({ 'Content-Type': doc.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
      res.send(doc.data);
    } catch (e) { next(e); }
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 4 MB' : err.message });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });
  return app;
}

module.exports = { createApp };
