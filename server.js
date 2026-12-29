// Habit tracker server: serves the app and a small sync API backed by MongoDB.
// Multi-user: anyone can create an account (email + password), unless signups are closed or need an invite code.
// Every habit and log is stored with its owner's user id, and every query is filtered by it.
'use strict';
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const express = require('express');
const { MongoClient } = require('mongodb');
const reminders = require('./reminders');

const scrypt = promisify(crypto.scrypt);

const {
  MONGODB_URI,
  SESSION_SECRET,
  DB_NAME = 'habit_tracker',
  PORT = 3000,
  NODE_ENV = 'development',
  SIGNUPS = 'open', // open | invite | closed
  INVITE_CODE = '',
} = process.env;

for (const [k, v] of Object.entries({ MONGODB_URI, SESSION_SECRET })) {
  if (!v) { console.error(`Missing environment variable ${k}. See .env.example.`); process.exit(1); }
}
if (SESSION_SECRET.length < 32) { console.error('SESSION_SECRET must be at least 32 characters.'); process.exit(1); }
if (SIGNUPS === 'invite' && !INVITE_CODE) { console.error('SIGNUPS=invite needs INVITE_CODE.'); process.exit(1); }

const PROD = NODE_ENV === 'production';
const COOKIE = 'ht_session';
const SESSION_DAYS = 180;
const COLLECTIONS = new Set(['habits', 'logs']);
const ID_RE = /^[\w-]{1,100}$/;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;

/* ---------- passwords: scrypt with a per-user salt ---------- */
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
async function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const want = Buffer.from(k, 'base64');
  const got = await scrypt(String(pw), Buffer.from(s, 'base64'), want.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(want, got);
}
const DUMMY_HASH = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');

/* ---------- sessions: HMAC-signed cookie {uid, sv, exp}. Bumping a user's sv signs out all their devices. ---------- */
const sign = (s) => crypto.createHmac('sha256', SESSION_SECRET).update(s).digest('base64url');
function makeToken(user) {
  const body = Buffer.from(JSON.stringify({ uid: user._id, sv: user.sv || 0, exp: Date.now() + SESSION_DAYS * 864e5 })).toString('base64url');
  return body + '.' + sign(body);
}
function readToken(t) {
  if (typeof t !== 'string' || !t.includes('.')) return null;
  const [body, sig] = t.split('.');
  const good = sign(body);
  if (!sig || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}
function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function setSession(res, token, maxAgeSec) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${PROD ? '; Secure' : ''}`);
}

/* ---------- rate limits (in memory, per IP) ---------- */
function limiter(max, windowMs) {
  const m = new Map();
  return {
    blocked(ip) { const t = m.get(ip); return !!t && Date.now() - t.start < windowMs && t.n >= max; },
    hit(ip) { const now = Date.now(), t = m.get(ip); if (!t || now - t.start > windowMs) m.set(ip, { start: now, n: 1 }); else t.n++; },
    reset(ip) { m.delete(ip); },
  };
}
const loginLimit = limiter(10, 15 * 60e3);   // failed sign-ins
const signupLimit = limiter(5, 60 * 60e3);   // new accounts

const publicUser = (u) => ({ id: u._id, email: u.email, name: u.name || '', created: u.created });

async function main() {
  const client = new MongoClient(MONGODB_URI, { maxPoolSize: 10, serverSelectionTimeoutMS: 15000 });
  await client.connect();
  const db = client.db(DB_NAME);
  const col = (name) => db.collection(name);
  const users = col('users');
  await users.createIndex({ email: 1 }, { unique: true });
  // Data documents: { _id: "<uid>:<id>", uid, id, data, v, updatedAt, deleted }
  for (const c of COLLECTIONS) await col(c).createIndex({ uid: 1, updatedAt: 1 });
  console.log(`Connected to MongoDB database "${DB_NAME}" (signups: ${SIGNUPS}, reminders: ${reminders.enabled ? 'on' : 'off — set VAPID keys'})`);

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:", "connect-src 'self'",
      "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'",
    ].join('; '));
    if (PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    next();
  });
  app.use(express.json({ limit: '2mb' }));
  // Writes must come from our own pages (blocks cross-site form posts riding on the cookie).
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET') return next();
    if (!req.is('application/json')) return res.status(415).json({ error: 'json_only' });
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'bad_origin' });
    next();
  });

  app.get('/healthz', (req, res) => res.json({ ok: true }));
  app.get('/api/config', (req, res) => res.json({ signups: SIGNUPS, push: reminders.enabled ? reminders.VAPID_PUBLIC_KEY : null }));

  app.post('/api/signup', async (req, res, next) => {
    try {
      const ip = req.ip || 'x';
      if (SIGNUPS === 'closed') return res.status(403).json({ error: 'signups_closed' });
      if (signupLimit.blocked(ip)) return res.status(429).json({ error: 'too_many_tries' });
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');
      const name = String(req.body.name || '').trim().slice(0, 60);
      if (SIGNUPS === 'invite') {
        const a = crypto.createHash('sha256').update(String(req.body.invite || '')).digest();
        const b = crypto.createHash('sha256').update(INVITE_CODE).digest();
        if (!crypto.timingSafeEqual(a, b)) return res.status(403).json({ error: 'bad_invite' });
      }
      if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'bad_email' });
      if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'weak_password' });
      const user = { _id: crypto.randomUUID(), email, name, pw: await hashPassword(password), sv: 0, created: Date.now() };
      try { await users.insertOne(user); } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'email_taken' }); throw e; }
      signupLimit.hit(ip);
      setSession(res, makeToken(user), SESSION_DAYS * 86400);
      res.json({ user: publicUser(user) });
    } catch (e) { next(e); }
  });

  app.post('/api/login', async (req, res, next) => {
    try {
      const ip = req.ip || 'x';
      if (loginLimit.blocked(ip)) return res.status(429).json({ error: 'too_many_tries' });
      const email = String(req.body.email || '').trim().toLowerCase();
      const user = EMAIL_RE.test(email) ? await users.findOne({ email }) : null;
      const ok = await checkPassword(req.body.password, user ? user.pw : DUMMY_HASH); // same work either way
      if (!user || !ok) { loginLimit.hit(ip); return res.status(401).json({ error: 'wrong_login' }); }
      loginLimit.reset(ip);
      setSession(res, makeToken(user), SESSION_DAYS * 86400);
      res.json({ user: publicUser(user) });
    } catch (e) { next(e); }
  });
  app.post('/api/logout', (req, res) => { setSession(res, '', 0); res.json({ ok: true }); });

  // Everything else under /api needs a valid session for a user that still exists.
  async function requireUser(req, res, next) {
    try {
      const t = readToken(readCookie(req, COOKIE));
      const user = t && await users.findOne({ _id: t.uid });
      if (!user || (user.sv || 0) !== t.sv) return res.status(401).json({ error: 'signed_out' });
      req.user = user;
      next();
    } catch (e) { next(e); }
  }
  reminders.mount(app, { users, col, requireUser }); // its cron route uses a shared secret instead of a session
  app.use('/api', requireUser);

  app.get('/api/me', (req, res) => res.json({ user: publicUser(req.user) }));

  app.post('/api/password', async (req, res, next) => {
    try {
      if (!(await checkPassword(req.body.current, req.user.pw))) return res.status(401).json({ error: 'wrong_password' });
      const pw = String(req.body.password || '');
      if (pw.length < 8 || pw.length > 200) return res.status(400).json({ error: 'weak_password' });
      const sv = (req.user.sv || 0) + 1; // signs out every other device
      await users.updateOne({ _id: req.user._id }, { $set: { pw: await hashPassword(pw), sv } });
      setSession(res, makeToken({ ...req.user, sv }), SESSION_DAYS * 86400);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  app.post('/api/signout-everywhere', async (req, res, next) => {
    try { await users.updateOne({ _id: req.user._id }, { $inc: { sv: 1 } }); setSession(res, '', 0); res.json({ ok: true }); } catch (e) { next(e); }
  });

  app.post('/api/delete-account', async (req, res, next) => {
    try {
      if (!(await checkPassword(req.body.password, req.user.pw))) return res.status(401).json({ error: 'wrong_password' });
      for (const c of COLLECTIONS) await col(c).deleteMany({ uid: req.user._id });
      await users.deleteOne({ _id: req.user._id });
      setSession(res, '', 0);
      res.json({ ok: true });
    } catch (e) { next(e); }
  });

  // This user's changes since a server timestamp (0 = everything). Deletions come back as tombstones.
  app.get('/api/sync', async (req, res, next) => {
    try {
      const uid = req.user._id, since = Math.max(0, Number(req.query.since) || 0), now = Date.now();
      const q = since ? { uid, updatedAt: { $gt: since - 2000 } } : { uid, deleted: { $ne: true } };
      const out = { now, user: publicUser(req.user) };
      for (const c of COLLECTIONS) {
        const docs = await col(c).find(q).toArray();
        out[c] = docs.map((d) => ({ id: d.id, v: d.v, deleted: !!d.deleted, data: d.deleted ? null : d.data }));
      }
      res.json(out);
    } catch (e) { next(e); }
  });

  function target(req, res) {
    const { coll, id } = req.params;
    if (!COLLECTIONS.has(coll) || !ID_RE.test(id)) { res.status(400).json({ error: 'bad_path' }); return null; }
    const base = Number(req.body && req.body.base);
    if (!Number.isInteger(base) || base < 0) { res.status(400).json({ error: 'bad_base' }); return null; }
    const uid = req.user._id;
    return { c: col(coll), coll, id, uid, key: `${uid}:${id}`, base };
  }
  async function conflict(res, k) {
    const cur = await k.c.findOne({ _id: k.key, uid: k.uid });
    res.status(409).json({ error: 'conflict', current: cur ? { id: k.id, v: cur.v, deleted: !!cur.deleted, data: cur.deleted ? null : cur.data } : { id: k.id, v: 0, deleted: true, data: null } });
  }

  // Write only if the stored version is still the one the client last saw (base; 0 = new).
  app.put('/api/:coll/:id', async (req, res, next) => {
    try {
      const k = target(req, res); if (!k) return;
      const data = req.body.data;
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.id !== k.id) return res.status(400).json({ error: 'bad_data' });
      if (k.coll === 'logs' && (typeof data.d !== 'string' || typeof data.h !== 'string' || k.id !== `${data.d}_${data.h}`)) return res.status(400).json({ error: 'bad_log' });
      const now = Date.now();
      if (k.base === 0) {
        try { await k.c.insertOne({ _id: k.key, uid: k.uid, id: k.id, data, v: 1, updatedAt: now, deleted: false }); return res.json({ v: 1 }); }
        catch (e) { if (e.code === 11000) return conflict(res, k); throw e; }
      }
      const r = await k.c.findOneAndUpdate({ _id: k.key, uid: k.uid, v: k.base }, { $set: { data, updatedAt: now, deleted: false }, $inc: { v: 1 } }, { returnDocument: 'after' });
      if (!r) return conflict(res, k);
      res.json({ v: r.v });
    } catch (e) { next(e); }
  });

  app.delete('/api/:coll/:id', async (req, res, next) => {
    try {
      const k = target(req, res); if (!k) return;
      if (k.base === 0) { const cur = await k.c.findOne({ _id: k.key, uid: k.uid }); if (!cur || cur.deleted) return res.json({ v: cur ? cur.v : 0 }); return conflict(res, k); }
      const r = await k.c.findOneAndUpdate({ _id: k.key, uid: k.uid, v: k.base }, { $set: { data: null, updatedAt: Date.now(), deleted: true }, $inc: { v: 1 } }, { returnDocument: 'after' });
      if (!r) return conflict(res, k);
      res.json({ v: r.v });
    } catch (e) { next(e); }
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

  // Static app. index.html, app.js and sw.js are revalidated on every load so updates show up at once.
  const pub = path.join(__dirname, 'public');
  app.use(express.static(pub, {
    setHeaders(res, file) {
      res.setHeader('X-App', 'habit-tracker'); // lets the service worker cache only real app files
      const f = path.basename(file);
      res.setHeader('Cache-Control', ['index.html', 'sw.js', 'app.js', 'theme.js'].includes(f) || f.endsWith('.webmanifest') ? 'no-cache' : 'public, max-age=604800');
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
