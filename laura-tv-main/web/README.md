# LauraTV Web

The web version of LauraTV: movies, series and anime, in the same amber-on-dark look as the app.

## What it uses
- **Your API** (`ibrax`) for TMDB data, anime (Jikan/AniList) and the MAL → TMDB mapping.
- **Your Supabase** project for announcements, maintenance mode, active-user counts (`app_heartbeat`) and watch-room realtime. No new tables or SQL are needed.
- Nothing else. There are no third-party backends and no hard-coded keys.

## Run it
```bash
npm install
cp .env.example .env     # then paste your anon key
npm run dev              # http://localhost:3173
npm run build            # type-checks, then builds to dist/
```

## Deploy on Vercel
1. Import the project (framework: Vite, build `npm run build`, output `dist`).
2. Add the three variables from `.env.example` under Settings → Environment Variables.
3. Redeploy. `vercel.json` already rewrites every route to `index.html`.

## Features
- Home, Movies, TV, Anime with a hero carousel and rows; genre browsing with "load more".
- Details pages with seasons, episodes, cast, trailer and "more like this".
- Anime via your server (`/anime/home`, `/anime/:id/episodes`, `/anime/:malId/tmdb`) with clear messages when a title has no stream source.
- Watch page: server picker (remembered per title), progress and resume, in-app auto-next with a countdown, Next/Previous, Retry and "Try another server". No automatic server switching.
- Continue watching (with mark-as-watched / remove), My List, Watch later, recent searches, profile (device only).
- Notices bell and maintenance screen driven by `app_announcements`. Active web visitors count in LauraAdmin as platform `web`.
- Watch rooms: invite code, shared title and server, live chat, presence. Apollo mirrors play/pause across the room.
- "Waking up the server" banner for Render's cold start, offline banner, 404 page, error boundary, code-split routes.

## Notes
- Players are third-party embeds. Progress and resume depend on what each player reports (Nyx, Erebus, Apollo, Hermes, Helios, Poseidon, Zeus, Hades each use their own messages).
- Embeds run in a sandbox that blocks pop-ups and redirects. Poseidon refuses to run sandboxed, so it is unsandboxed and the page warns about that.
- Everything personal (history, lists, profile) lives in the browser's local storage.

## v1.1
- `/` is now an info page (what LauraTV is, features, Android download, install steps, FAQ). The app lives at `/home`.
- **Android download button.** It uses the active Android row in your Supabase `app_releases` table (the one LauraAdmin manages): its download URL, version, notes and size. If there is no row, it falls back to `VITE_APK_URL` (for example a GitHub release asset link) and `VITE_APK_VERSION`.
- Live search dropdown in the navbar (press `/` to focus it; arrows and Enter work).
- Player iframes no longer use a sandbox.
- New button system, display typography, tabbed movie/TV/anime info pages with episode cards.

## v1.3
- Servers on the web: Apollo is the default, then Nyx, Selene (BingeAPI), Hermes, Poseidon, Zeus and Hades. Helios is app-only.
- **Shield** toggle under the player (and in rooms): turns the iframe sandbox on or off per server and reloads the player. The slow-start card also offers "Retry without shield".
- About page redesigned (phone preview built from real artwork, APK section, no FAQ). Home has a Top 10 row, wide rows and a floating navbar.
- **APK:** drop your build at `public/downloads/LauraTV.apk` (served as `/downloads/LauraTV.apk`) and set `VITE_APK_VERSION`. Priority: active `app_releases` row, then `VITE_APK_URL`, then the bundled file.

## v1.4.4

- Added site-wide accent and background themes with local persistence and a one-tap return to the original amber-on-black look.
- Reordered playback providers to Nyx, Hades, Apollo, followed by the remaining providers in their prior relative order.
- Removed Erebus and made the last-used available provider the preferred default, with a safe fallback.
- Refined profile theme controls and dynamic accent styling across the interface.

## v1.4.3
- Fixed the shared SVG Icon `fill` prop typing that blocked TypeScript builds.
- Fixed invite-link copying to use `window.location.origin` rather than React Router’s location object.
- Removed an incompatible `manualChunks` object from the Vite 8 build configuration.
- Refreshed the Profile page with a responsive profile hero, clearer library stats, avatar picker, and local-data controls.

## v1.4

- Owner details and contact updated; new **Copyright / Terms / Privacy** pages at `/legal/copyright|terms|privacy`, linked from every footer.
- The Download button defaults to `https://github.com/Hckexx/apk-release/releases/latest/download/LauraTV.apk`. The release must have an asset named exactly `LauraTV.apk` or the link returns 404. Override with `VITE_APK_URL`.
- **Wake-server toast**: the API is pinged at startup; a toast shows while Render wakes, confirms when ready, or offers Retry.
- Feedback toasts for My List, Watch later, share link, profile and room invite.
- UI: redesigned Watch-together page (6-box code entry), profile stats, floating pill bottom nav, back-to-top button, themed scrollbars, Theater mode on the Watch page (desktop).

## v1.4.1

- Download button now points at the direct asset: `.../releases/download/laura/LauraTV-1.15.0-vc17-release.apk` (default version 1.15.0). A new release needs this constant in `src/lib/release.ts` updated, or set `VITE_APK_URL`/`VITE_APK_VERSION`, or add a row to `app_releases`.
- Home redesign: framed hero with an up-next rail, quick-jump tiles, in-feed app download band, accent section headers.

## v1.4.2

- New favicon and home-screen icons from the LauraTV logo (`public/favicon.ico`, `favicon-*.png`, `apple-touch-icon.png`, `icon-*.png`). To change the icon later, replace those files in `public/`.

## v1.5.0 (phase 1 of the three-part upgrade)

- **Explore** (`/explore`): 13 genre and mood categories, a "Surprise me" button, and a page per category (`/explore/:slug`) with Movies/Series tabs and Popular / Top rated / New / Hidden gems sorting. Uses ibrax's `/discover/*/filter` endpoints.
- **Home**: a categories strip and seven genre rows that load only as you scroll to them.
- **Navigation**: Explore added to the top bar and the mobile dock.
- **Download fix**: the site now reads the `apk_path` column LauraAdmin saves, so releases published in the admin appear on the Download button.
- **Remote settings** (`app_config` table, rows `global`/`web`): the admin will be able to switch servers off and reorder them for the website without a redeploy. Falls back to built-in defaults if unreachable.
- **Announcements**: honour the new audience field (everyone / app / web).
- **Maintenance screen**: redesigned with a countdown to the end time, automatic re-check every 45 seconds, and it disappears on its own when maintenance ends.
- **DevTools guard**: opening DevTools sends visitors to `/nothing-here.html`, a joke page. It is a speed bump, not security. Disable it from the admin (`devtools_guard: false`), on localhost it is off, and `?dev=1` turns it off in your own browser (`?dev=0` turns it back on).

**Run `supabase/migration_005_web_control.sql`** in Supabase (after migrations 002-004) for the audience field and settings table. The site works without it, those features just stay idle.

## v1.9.3
- Watch rooms: only the host controls play, pause, seeking and the title (same rules as the Android app). Viewers are put back in line if they try.
- The host pressing Leave ends the room for everyone (with a confirmation).
- Playback timing no longer depends on the device clock matching the server clock, which removes a source of drift.
- A room that is on Selene or Nyx (picked in the Android app) shows a note: the website cannot keep those in sync.

## v1.9.2
- Servers on the site are now Selene, Nyx, Helios, Apollo and Hermes (Poseidon, Zeus and Hades removed).
- The server order is fixed: it no longer changes by itself when a server is slow.
- "Switch server automatically" is off by default. It is still available in Profile for anyone who wants it.

## v1.9.1
- Iris removed from the site: it detects the sandbox and shows ads when Shield is off. Order is now Selene, Nyx, Helios, Apollo, Hermes, Poseidon, Zeus, Hades. A saved Iris choice falls back to the first server.

## v1.6.4
- Helios (VidBolt) is on the site now, with anime played straight from the MAL id. Order: Iris, Selene, Helios, Apollo, Nyx, Hermes, Poseidon, Zeus, Hades.

## v1.6.3
- Shield gets a Balanced level between Strict and Relaxed (dialogs allowed, still no pop-ups). Iris starts on Balanced.

## v1.6.2
- Shield now has three levels (Strict, Relaxed, Off), remembered per server. Iris starts on Relaxed, because it refuses to play inside a strict sandbox.
- Hermes, Poseidon, Zeus and Hades are back: Iris, Selene, Apollo, Nyx, Hermes, Poseidon, Zeus, Hades.

## v1.6.1
- Nyx is back on the site: Iris, Selene, Apollo, Nyx.

## v1.6.0
- New server Iris (vidly.pro). Anime plays straight from the MAL id, with a Sub / Dub switch.
- The site now offers three servers: Iris, Selene (BingeAPI) and Apollo. Hermes, Poseidon, Zeus and Hades are retired (kept in the code, not shown).
- Cloudflare Pages support: `public/_redirects` and `public/_headers`.

## v1.5.3
- Watch rooms talk to the new in-memory cowatch server (v2) and only offer Apollo.
- The site wakes the room server as soon as you open Watch rooms and waits up to 45 s.

## v1.5.2
- Watch rooms now use the same server as the Android app (`VITE_COWATCH_URL`), so one room code works on phone and laptop.
- Rooms only offer sync-capable servers: Apollo (full play/pause/seek sync) and Hermes.
- Re-joins automatically after a connection drop; chat is memory-only and deleted when the room closes.
- Anime rooms use the TMDB mapping, same as the app.

## v1.5.1

- Fixed the production build: removed an unused constant in `providers.ts` that `tsc` rejected.

## Install as an app (iPhone, iPad, Android)
The site is an installable web app (`public/manifest.webmanifest`, icons, Apple meta tags in `index.html`). Phones that have not installed it see a dismissible
"Add LauraTV to your Home Screen" card, and the About page has an `#install` section with the steps. Android/Chrome shows a real Install button; iPhone Safari has no
install prompt, so the steps are shown instead. There is no service worker, so nothing is cached and updates reach everyone as soon as you deploy.

## Servers and Shield
Default order: Selene, Nyx, then the rest (Iris is retired on the site) (LauraAdmin → Servers can still reorder or hide them; that order wins). Shield is just On or Off per server.
On blocks pop-ups and redirects; Off removes the sandbox for players that refuse to run inside one. Old saved levels are converted automatically.

## 1.9.0

- **Sync code** (Profile): one 12-character code keeps Continue Watching and My List the same on phone, TV and website. Needs `migration_010_sync_and_health.sql` from LauraAdmin run in Supabase.
- **Shared server health**: servers that are failing for several people right now move to the end of the list.
- **Switch server automatically** (Profile): if a server does not start in 15 seconds, the next one is tried (twice at most per title).
- **Report a problem** under the player goes to LauraAdmin > Reports.
- **New episodes** row on Home for shows in Continue Watching or My List (needs the API to pass TMDB `last_episode_to_air`).
- **Link previews**: WhatsApp, Telegram and Discord show the poster and title for `/movie/ID` and `/tv/ID` links (`api/share.js`).
