// Daily reminders: a push notification at the time each person picks, listing habits still open that day.
// Sent by /api/cron/reminders, which an outside scheduler calls every few minutes (see README). A timer
// inside the server can't do this on Render's free plan, because the server sleeps when no one is using it.
'use strict';
const webpush = require('web-push');

const { VAPID_PUBLIC_KEY = '', VAPID_PRIVATE_KEY = '', VAPID_SUBJECT = 'mailto:admin@example.com', CRON_SECRET = '' } = process.env;
const enabled = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (enabled) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const CATCH_UP_MIN = 4 * 60; // if the scheduler is late, still send up to 4 hours after the chosen time

function validTz(tz) { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; } }
/** the user's local date (YYYY-MM-DD), minutes since midnight and weekday (0 = Monday) right now */
function localNow(tz, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(now).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday);
  return { date, min: Number(p.hour) * 60 + Number(p.minute), dow };
}
function addDays(date, n) { const [y, m, d] = date.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); }

/** habits that are due today and not yet done (or below their daily target) */
async function openHabits(col, uid, tz) {
  const { date, dow } = localNow(tz);
  const habits = (await col('habits').find({ uid, deleted: { $ne: true } }).toArray()).map((d) => d.data).filter((h) => h && !h.archived && h.kind !== 'quit');
  if (!habits.length) return [];
  const weekStart = addDays(date, -dow);
  const logs = (await col('logs').find({ uid, deleted: { $ne: true }, 'data.d': { $gte: weekStart, $lte: date } }).toArray()).map((d) => d.data);
  const byKey = new Map(logs.map((l) => [l.d + '_' + l.h, l]));
  const out = [];
  for (const h of habits) {
    if (h.created && h.created > date) continue;
    const t = h.target || { t: 'daily' };
    const today = byKey.get(date + '_' + h.id);
    if (today && today.v && today.v._skip) continue; // rest day
    let done = !!today;
    if (today && h.goal && h.goal.op === '>=' && Number(h.goal.v) > 0) {
      const f = (h.fields || []).find((x) => x.id === h.goal.f);
      let x = today.v ? today.v[h.goal.f] : null;
      if (f && f.type === 'dur') x = Number(x) / 60;
      else if (f && f.type === 'sets') x = (Array.isArray(x) ? x : []).reduce((a, e) => a + (e.s || []).reduce((b, s) => b + (+s.r || 0) * (+s.w || 0), 0), 0);
      done = Number(x) >= Number(h.goal.v);
    }
    if (done) continue;
    if (t.t === 'any') continue; // casual habits are never "due"
    if (t.t === 'days' && !(t.days || []).includes(dow)) continue;
    if (t.t === 'weekly') {
      let c = 0, skips = 0;
      for (let i = 0; i <= dow; i++) { const l = byKey.get(addDays(weekStart, i) + '_' + h.id); if (l) { if (l.v && l.v._skip) skips++; else c++; } }
      if (c >= Math.max(0, (t.n || 1) - skips)) continue;
    }
    out.push(h.name);
  }
  return out;
}
function message(names) {
  const list = names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
  return { title: names.length === 1 ? '1 habit still open today' : `${names.length} habits still open today`, body: `${list}. Tap to log.` };
}
async function sendTo(users, user, payload) {
  let sent = 0;
  const dead = [];
  for (const s of user.subs || []) {
    try { await webpush.sendNotification(s, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'normal' }); sent++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) dead.push(s.endpoint); else console.error('push failed', e.statusCode || e.message); }
  }
  if (dead.length) await users.updateOne({ _id: user._id }, { $pull: { subs: { endpoint: { $in: dead } } } });
  return sent;
}

function mount(app, { users, col, requireUser }) {
  // Called by the scheduler with the shared secret. Sends each due user's reminder at most once per local day.
  app.get('/api/cron/reminders', async (req, res, next) => {
    try {
      if (!enabled || !CRON_SECRET) return res.status(503).json({ error: 'reminders_not_configured' });
      if ((req.headers.authorization || '') !== `Bearer ${CRON_SECRET}`) return res.status(401).json({ error: 'bad_secret' });
      const list = await users.find({ 'reminder.on': true, 'subs.0': { $exists: true } }).toArray();
      let checked = 0, sent = 0;
      for (const u of list) {
        const r = u.reminder, tz = validTz(r.tz) ? r.tz : 'UTC';
        const { date, min } = localNow(tz);
        const [hh, mm] = r.time.split(':').map(Number), at = hh * 60 + mm;
        if (r.last === date || min < at || min > at + CATCH_UP_MIN) continue;
        checked++;
        await users.updateOne({ _id: u._id }, { $set: { 'reminder.last': date } }); // once a day, even if nothing is open
        const names = await openHabits(col, u._id, tz);
        if (names.length && await sendTo(users, u, { ...message(names), tag: 'daily-reminder', url: '/' })) sent++;
      }
      res.json({ ok: true, users: list.length, due: checked, sent });
    } catch (e) { next(e); }
  });

  app.get('/api/reminder', requireUser, (req, res) => {
    const r = req.user.reminder || {};
    res.json({ available: enabled, on: !!r.on, time: r.time || '20:00', tz: r.tz || '', devices: (req.user.subs || []).length });
  });
  app.post('/api/reminder', requireUser, async (req, res, next) => {
    try {
      const time = String(req.body.time || ''), tz = String(req.body.tz || '');
      if (!TIME_RE.test(time) || !validTz(tz)) return res.status(400).json({ error: 'bad_time' });
      const r = req.user.reminder || {};
      // Moving the time to later today lets today's reminder go out again at the new time.
      const last = r.time === time ? r.last : null;
      await users.updateOne({ _id: req.user._id }, { $set: { reminder: { on: !!req.body.on, time, tz, last: last || null } } });
      res.json({ ok: true });
    } catch (e) { next(e); }
  });
  app.post('/api/push/subscribe', requireUser, async (req, res, next) => {
    try {
      const s = req.body.subscription;
      if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return res.status(400).json({ error: 'bad_subscription' });
      const sub = { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
      const subs = (req.user.subs || []).filter((x) => x.endpoint !== sub.endpoint).concat(sub).slice(-10);
      await users.updateOne({ _id: req.user._id }, { $set: { subs } });
      res.json({ ok: true, devices: subs.length });
    } catch (e) { next(e); }
  });
  app.post('/api/push/unsubscribe', requireUser, async (req, res, next) => {
    try { await users.updateOne({ _id: req.user._id }, { $pull: { subs: { endpoint: String(req.body.endpoint || '') } } }); res.json({ ok: true }); } catch (e) { next(e); }
  });
  app.post('/api/push/test', requireUser, async (req, res, next) => {
    try {
      if (!enabled) return res.status(503).json({ error: 'reminders_not_configured' });
      const tz = validTz(req.body.tz) ? req.body.tz : (req.user.reminder && req.user.reminder.tz) || 'UTC';
      const names = await openHabits(col, req.user._id, tz);
      const payload = names.length ? message(names) : { title: 'All caught up', body: 'Nothing open today — this is how your reminder will look.' };
      const sent = await sendTo(users, req.user, { ...payload, tag: 'daily-reminder', url: '/' });
      res.json({ ok: true, sent });
    } catch (e) { next(e); }
  });
}

module.exports = { mount, enabled, VAPID_PUBLIC_KEY, openHabits, localNow };
