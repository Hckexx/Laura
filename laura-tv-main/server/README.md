# LauraTV cowatch server v2

Watch-together server for the Android app and the website. Fully in memory: no database, nothing is saved.
Rooms, chat and playback disappear when a room closes (or the server restarts). Only Apollo is supported.

## Deploy (replaces the old server in the `Hckexx/Laura` repo, folder `laura-tv-main/server`)
1. Delete the old files in that folder and copy these in (`package.json`, `src/index.js`).
2. Render service settings: Build Command `npm install && npm run build`, Start Command `npm start`.
3. You can delete the old Supabase environment variables (SUPABASE_URL, SERVICE_ROLE key). They are no longer used.
4. Optional env vars: `CORS_ORIGIN` (comma-separated, default `*`), `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` (for voice/video behind strict networks).
5. Open `https://laura-cowatch.onrender.com/health`. It should answer `{"ok":true,...}`.

## Stop it sleeping (recommended)
Render's free tier sleeps after 15 minutes without traffic, and a sleeping server loses every room.
Create a free monitor at cron-job.org or UptimeRobot that opens `/health` every 10 minutes. Rooms then survive.

## Behaviour
- A dropped connection keeps its seat for 90 s; the app/site re-joins automatically.
- A room with nobody connected stays alive for 30 min, then closes.
- Room codes are 6 characters; custom links (3-24 letters/numbers/dashes) still work.
- Up to 8 people per room, voice/video for 4.
