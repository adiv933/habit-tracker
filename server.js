// Habit tracker server: serves the app and a tiny sync API backed by MongoDB.
// Single user. One password (APP_PASSWORD) unlocks a signed, long-lived session cookie.
'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { MongoClient } = require('mongodb');

const {
  MONGODB_URI,
  APP_PASSWORD,
  SESSION_SECRET,
  DB_NAME = 'habit_tracker',
  PORT = 3000,
  NODE_ENV = 'development',
} = process.env;

for (const [k, v] of Object.entries({ MONGODB_URI, APP_PASSWORD, SESSION_SECRET })) {
  if (!v) { console.error(`Missing environment variable ${k}. See .env.example.`); process.exit(1); }
}
if (SESSION_SECRET.length < 32) { console.error('SESSION_SECRET must be at least 32 characters.'); process.exit(1); }

const PROD = NODE_ENV === 'production';
const COOKIE = 'ht_session';
const SESSION_DAYS = 180;
const COLLECTIONS = new Set(['habits', 'logs']);
const ID_RE = /^[\w-]{1,100}$/;

/* ---------- sessions: HMAC-signed cookie, no server-side state ---------- */
const sign = (s) => crypto.createHmac('sha256', SESSION_SECRET).update(s).digest('base64url');
// The password's own hash is part of the token, so changing APP_PASSWORD signs out every device.
const pwTag = crypto.createHash('sha256').update('pw:' + APP_PASSWORD).digest('base64url').slice(0, 16);
function makeToken() {
  const body = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_DAYS * 864e5, pw: pwTag })).toString('base64url');
  return body + '.' + sign(body);
}
function validToken(t) {
  if (typeof t !== 'string' || !t.includes('.')) return false;
  const [body, sig] = t.split('.');
  const good = sign(body);
  if (!sig || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() && p.pw === pwTag; } catch { return false; }
}
function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function setSession(res, token, maxAgeSec) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${PROD ? '; Secure' : ''}`);
}
const samePassword = (given) => {
  const a = crypto.createHash('sha256').update(String(given ?? '')).digest();
  const b = crypto.createHash('sha256').update(APP_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
};

/* ---------- login rate limit: 10 failed tries per IP per 15 minutes ---------- */
const tries = new Map();
function limited(ip) {
  const now = Date.now(), t = tries.get(ip);
  if (!t || now - t.start > 15 * 60e3) return false;
  return t.n >= 10;
}
function failed(ip) {
  const now = Date.now(), t = tries.get(ip);
  if (!t || now - t.start > 15 * 60e3) tries.set(ip, { start: now, n: 1 }); else t.n++;
}

async function main() {
  const client = new MongoClient(MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 15000 });
  await client.connect();
  const db = client.db(DB_NAME);
  const col = (name) => db.collection(name);
  // Each document: { _id, data, v (version, starts at 1), updatedAt (ms), deleted }
  for (const c of COLLECTIONS) await col(c).createIndex({ updatedAt: 1 });
  console.log(`Connected to MongoDB database "${DB_NAME}"`);

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'none'",
      "form-action 'self'",
    ].join('; '));
    if (PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    next();
  });
  app.use(express.json({ limit: '2mb' }));

  app.get('/healthz', (req, res) => res.json({ ok: true }));

  app.post('/api/login', (req, res) => {
    const ip = req.ip || 'x';
    if (limited(ip)) return res.status(429).json({ error: 'too_many_tries' });
    if (!samePassword(req.body && req.body.password)) { failed(ip); return res.status(401).json({ error: 'wrong_password' }); }
    tries.delete(ip);
    setSession(res, makeToken(), SESSION_DAYS * 86400);
    res.json({ ok: true });
  });
  app.post('/api/logout', (req, res) => { setSession(res, '', 0); res.json({ ok: true }); });

  // Everything else under /api needs a session.
  app.use('/api', (req, res, next) => (validToken(readCookie(req, COOKIE)) ? next() : res.status(401).json({ error: 'signed_out' })));

  // Changes since a server timestamp (0 = everything). Deleted items come back as tombstones.
  app.get('/api/sync', async (req, res, next) => {
    try {
      const since = Math.max(0, Number(req.query.since) || 0);
      const now = Date.now();
      // Small overlap so a write landing in the same millisecond is never missed.
      const q = since ? { updatedAt: { $gt: since - 2000 } } : { deleted: { $ne: true } };
      const out = { now };
      for (const c of COLLECTIONS) {
        const docs = await col(c).find(q).toArray();
        out[c] = docs.map((d) => ({ id: d._id, v: d.v, deleted: !!d.deleted, data: d.deleted ? null : d.data }));
      }
      res.json(out);
    } catch (e) { next(e); }
  });

  function check(req, res) {
    const { coll, id } = req.params;
    if (!COLLECTIONS.has(coll) || !ID_RE.test(id)) { res.status(400).json({ error: 'bad_path' }); return null; }
    const base = Number(req.body && req.body.base);
    if (!Number.isInteger(base) || base < 0) { res.status(400).json({ error: 'bad_base' }); return null; }
    return { c: col(coll), coll, id, base };
  }
  async function conflict(res, c, id) {
    const cur = await c.findOne({ _id: id });
    res.status(409).json({ error: 'conflict', current: cur ? { id, v: cur.v, deleted: !!cur.deleted, data: cur.deleted ? null : cur.data } : { id, v: 0, deleted: true, data: null } });
  }

  // Write a document only if it is still at the version the client last saw (base; 0 = new).
  app.put('/api/:coll/:id', async (req, res, next) => {
    try {
      const k = check(req, res); if (!k) return;
      const data = req.body.data;
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.id !== k.id) return res.status(400).json({ error: 'bad_data' });
      if (k.coll === 'logs' && (typeof data.d !== 'string' || typeof data.h !== 'string' || k.id !== `${data.d}_${data.h}`)) return res.status(400).json({ error: 'bad_log' });
      const now = Date.now();
      if (k.base === 0) {
        try { await k.c.insertOne({ _id: k.id, data, v: 1, updatedAt: now, deleted: false }); return res.json({ v: 1 }); }
        catch (e) { if (e.code === 11000) return conflict(res, k.c, k.id); throw e; }
      }
      const r = await k.c.findOneAndUpdate({ _id: k.id, v: k.base }, { $set: { data, updatedAt: now, deleted: false }, $inc: { v: 1 } }, { returnDocument: 'after' });
      if (!r) return conflict(res, k.c, k.id);
      res.json({ v: r.v });
    } catch (e) { next(e); }
  });

  // Deleting leaves a tombstone so other devices learn about it on their next sync.
  app.delete('/api/:coll/:id', async (req, res, next) => {
    try {
      const k = check(req, res); if (!k) return;
      if (k.base === 0) { const cur = await k.c.findOne({ _id: k.id }); if (!cur || cur.deleted) return res.json({ v: cur ? cur.v : 0 }); return conflict(res, k.c, k.id); }
      const r = await k.c.findOneAndUpdate({ _id: k.id, v: k.base }, { $set: { data: null, updatedAt: Date.now(), deleted: true }, $inc: { v: 1 } }, { returnDocument: 'after' });
      if (!r) return conflict(res, k.c, k.id);
      res.json({ v: r.v });
    } catch (e) { next(e); }
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

  // Static app. index.html and sw.js are never cached so updates show up on the next open.
  const pub = path.join(__dirname, 'public');
  app.use(express.static(pub, {
    setHeaders(res, file) {
      res.setHeader('X-App', 'habit-tracker'); // lets the service worker cache only real app files
      const f = path.basename(file);
      if (f === 'index.html' || f === 'sw.js' || f === 'app.js' || f.endsWith('.webmanifest')) res.setHeader('Cache-Control', 'no-cache');
      else res.setHeader('Cache-Control', 'public, max-age=604800');
    },
  }));
  app.get('*', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.setHeader('X-App', 'habit-tracker'); res.sendFile(path.join(pub, 'index.html')); });

  app.use((err, req, res, _next) => { console.error(err); res.status(500).json({ error: 'server_error' }); });

  const server = app.listen(PORT, () => console.log(`Habit tracker listening on port ${PORT}`));
  const stop = () => server.close(() => client.close().then(() => process.exit(0)));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((e) => { console.error('Failed to start:', e.message); process.exit(1); });
