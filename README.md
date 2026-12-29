# Habit tracker

A private, phone-first habit and skill tracker. It runs as a small Node/Express server with MongoDB Atlas storage and installs on your phone like an app.

- **Icons.** Pick one of 48 icons for each habit, or none: the badge then shows letters from the habit's name.
- **Accounts for anyone.** People sign up with email and password, and each account's habits are completely separate: every record is stored with its owner's id and every query is filtered by it. Passwords are hashed with scrypt, and a session lasts 180 days per device.
- **You control sign-ups.** `SIGNUPS=open` lets anyone sign up, `invite` requires `INVITE_CODE`, and `closed` allows existing accounts only.
- **Account controls (Me tab).** Change password (signs out your other devices), sign out everywhere, and delete account (removes all of that person's data).
- **Works offline.** The app keeps a copy of your data on each device and queues changes made offline, then sends them when you're back online.
- **No silent overwrites.** Every write carries the version it was based on. If another device changed the same item first, the newer version wins and you're told.
- **Free hosting sleeps.** On Render's free plan the server sleeps after 15 minutes idle and takes about a minute to wake. The app still opens instantly from its cached copy and syncs once the server is up.

## Deploy (about 10 minutes)

### 1. MongoDB Atlas (free cluster)
1. Create a free cluster at https://cloud.mongodb.com.
2. **Database Access** → add a user with a password and read/write access.
3. **Network Access** → add `0.0.0.0/0`. Render's free plan has no fixed IP addresses, and the database user's password still protects it.
4. **Connect → Drivers** → copy the connection string and put the user's password into it.

### 2. Render (free web service)
1. At https://render.com, choose **New → Blueprint** and pick this repo. `render.yaml` sets everything up.
2. When asked, enter `MONGODB_URI` (from Atlas). `SESSION_SECRET` is generated for you, and `SIGNUPS` starts as `open`. To require an invite code instead, set `SIGNUPS=invite` and `INVITE_CODE`.
3. Deploy. Your app will be at `https://habit-tracker-XXXX.onrender.com`.

### 3. Phone
Open the Render URL, create your account, then add it to your home screen:
- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ → Install app (or Add to Home screen).

To bring in data from the single-file version, use **Me → Download backup** there, then **Me → Import a backup** here.

## Daily reminders (optional)
At a time each person picks (Me → Reminders), the app sends one notification listing habits still open that day, for example "3 habits still open today: Kannada, Running and 1 more". Habits that are done, on a rest day, set to Anytime, or a quit habit are never listed, and nothing is sent when everything is done.

**One-time setup:**
1. Generate notification keys on your laptop: `npx web-push generate-vapid-keys`.
2. On Render, under the service's **Environment** tab, set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:` plus your email). `CRON_SECRET` is generated for you, so copy its value.
3. In this GitHub repo, go to **Settings → Secrets and variables → Actions** and add `APP_URL` (your Render URL, without a trailing slash) and `CRON_SECRET` (the same value as on Render).
4. In the **Actions** tab, enable workflows if GitHub asks. The **Daily reminders** workflow runs every 15 minutes and wakes the server when it's asleep.

**On each phone:**
- **iPhone (iOS 16.4 or later):** add the app to the Home Screen, open it from there, then Me → Reminders → turn it on and allow notifications. Safari tabs can't receive web notifications.
- **Android (Chrome):** Me → Reminders → turn it on and allow notifications.

Reminders can arrive a few minutes after the chosen time, because GitHub runs scheduled jobs on a best-effort basis and a sleeping server takes about a minute to wake. The server sends at most one reminder per person per day, and still sends one up to 4 hours late.

## Develop
```sh
cp .env.example .env   # fill in values
npm install
npm run dev            # http://localhost:3000
```
The front end lives in `src/`. Run `./build.sh` after editing to regenerate `public/index.html` and `public/app.js`.

## API
All routes except config, signup and login need the session cookie. Every POST, PUT and DELETE must be JSON from the app's own origin.
- `GET /api/config` returns the sign-up mode and the public notification key
- `GET`/`POST /api/reminder` with `{on, time: "HH:MM", tz}`, `POST /api/push/subscribe` and `/api/push/unsubscribe` (this device's push subscription), `POST /api/push/test`
- `GET /api/cron/reminders` with header `Authorization: Bearer <CRON_SECRET>`: sends reminders that are due (called by the GitHub workflow)
- `POST /api/signup` with `{email, password, name?, invite?}`, `POST /api/login` with `{email, password}`, and `POST /api/logout`
- `GET /api/me`, `POST /api/password` with `{current, password}`, `POST /api/signout-everywhere`, and `POST /api/delete-account` with `{password}`
- `GET /api/sync?since=<ms>` returns habits and logs changed since that time, deletions included
- `PUT /api/:coll/:id` with `{data, base}` writes only if the stored version is still `base` (0 means new). A mismatch returns `409` with the current version.
- `DELETE /api/:coll/:id` with `{base}` works the same way and leaves a deletion marker that other devices pick up

## Not included yet
- **Password reset by email:** this needs an email service. For now, a user who forgets their password needs you to delete their account (the `users` collection in Atlas) so they can sign up again.
- **Free-tier limits:** Atlas's free cluster holds 512 MB, enough for a lot of people logging daily. Render's free server is shared by everyone using the app, and still sleeps when idle.

## Single-file version
`standalone/index.html` is the no-server version: one HTML file that keeps data in the browser and backs up to JSON. It has everything except accounts, sync and reminders.
