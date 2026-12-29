# Habit tracker

A private, phone-first habit and skill tracker. It runs as a small Node/Express server with MongoDB Atlas storage and installs on your phone like an app.

- **One password, one user.** Signing in sets a 180-day cookie on that device. Changing `APP_PASSWORD` signs out every device.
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
2. When asked, enter `MONGODB_URI` (from Atlas) and `APP_PASSWORD` (your sign-in password). `SESSION_SECRET` is generated for you.
3. Deploy. Your app will be at `https://habit-tracker-XXXX.onrender.com`.

### 3. Phone
Open the Render URL, sign in, then add it to your home screen:
- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** ⋮ → Install app (or Add to Home screen).

To bring in data from the single-file version, use **Me → Download backup** there, then **Me → Import a backup** here.

## Develop
```sh
cp .env.example .env   # fill in values
npm install
npm run dev            # http://localhost:3000
```
The front end lives in `src/`. Run `./build.sh` after editing to regenerate `public/index.html` and `public/app.js`.

## API
All routes except login need the session cookie.
- `POST /api/login` with `{password}`, and `POST /api/logout`
- `GET /api/sync?since=<ms>` returns habits and logs changed since that time, deletions included
- `PUT /api/:coll/:id` with `{data, base}` writes only if the stored version is still `base` (0 means new). A mismatch returns `409` with the current version.
- `DELETE /api/:coll/:id` with `{base}` works the same way and leaves a deletion marker that other devices pick up

## Single-file version
`standalone/index.html` is the no-server version: one HTML file that keeps data in the browser and backs up to JSON.
