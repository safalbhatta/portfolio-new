'use strict';
require('dotenv').config();
const mongoose = require('mongoose');
const { createApp } = require('./app');

const { MONGODB_URI, ADMIN_PASSWORD, JWT_SECRET, ALLOWED_ORIGINS = '', PORT = 4000 } = process.env;
if (!MONGODB_URI) { console.error('MONGODB_URI is required'); process.exit(1); }

const app = createApp({
  adminPassword: ADMIN_PASSWORD,
  jwtSecret: JWT_SECRET,
  allowedOrigins: ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
});

mongoose.connect(MONGODB_URI).then(() => {
  app.listen(PORT, () => console.log(`Portfolio API listening on ${PORT}`));
}).catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
