# Kopeja

Farm animal management for a single farmer in Kosovo: cows are tracked individually, chickens as flocks.
The interface is entirely in Albanian; code, comments and this README are in English.

**Stack:** Node.js + Express + TypeScript · MySQL 8 + Prisma · React + Vite + TypeScript + Tailwind CSS + shadcn/ui · TanStack Query · react-hook-form · zod (shared by client and server) · Recharts.

## Project layout

```
Kopeja/
├─ shared/   zod schemas, enums, date/age/breeding helpers, API types, and ALL Albanian text (used by both sides)
│  └─ src/i18n/sq.ts   every UI text, validation message, API message and label in one file
├─ server/   Express API
│  ├─ prisma/    schema.prisma, migrations/, seed.ts (+ seed-parts/)
│  ├─ scripts/   create-user, reset-password, restore, audit-routes, make-icons
│  ├─ uploads/   private files (git-ignored, never served statically)
│  └─ src/       app, routes, middleware, session store, images/PDF/Excel/QR, reminders and breeding logic
└─ client/   React app (landing page with farm photos, login, protected app, home-screen manifest)
```

This app is built to run **locally on your own computer** (no hosting or deployment). If you ever want to host it, read
*If you host it later* near the end of this file first.

## What the app does

- **Lopët / Pulat:** profiles, photos (also from the phone camera), search, filters, archive, QR code and a PDF record per animal.
- **Shëndeti:** vaccines, treatments and vet visits with documents (JPG, PNG, iPhone HEIC, PDF), bulk vaccination, withdrawal periods (karenca) and overdue / upcoming vaccine lists.
- **Ushqimi:** feed types, feeding plans (with history), assignment to cows, categories, stalls and flocks, estimated daily and monthly feed needs and cost.
- **Qumështi / Vezët / Pesha:** fast phone entry screens, charts, monthly totals, laying rate, weight gain.
- **Riprodhimi:** heat, insemination, pregnancy check and calving with automatic dates (calving = insemination + 283 days, dry-off 60 days before, next heat 21 days after the last heat or insemination) and one-tap calf profiles.
- **Paneli:** today's reminders (with "done" and "snooze"), today's milk and eggs, quick actions, charts.
- **Cilësimet:** farm profile, password, stalls, breeds, vaccines, feed types, Excel export, full backup.
- **Printo etiketat:** an A4 sheet of QR labels.

## Requirements

- Node.js 20.19+ (22+ recommended) and npm 10+
- MySQL 8 (9.x also works), running locally

## First-time setup

Make sure MySQL is running, then:

```bash
npm install      # installs everything (root, shared, server, client) and generates the Prisma client
npm run setup    # asks for the MySQL connection, then creates .env, the database, the tables and the demo data
npm run dev
```

Open <http://localhost:5173>, press **Hyr** and log in with the demo account `demo@kopeja.local` / `Demo12345!`.
To create your own account (there is no public sign-up): `npm run create-user`.

`npm run setup` tells you which MySQL server it uses (`host:port`) and is safe to run again: it keeps an existing `.env` and
never changes existing data. Options:

- `npm run setup -- --yes`: no questions, use the defaults (127.0.0.1:3306, user root, no password, database kopeja)
- `npm run setup -- --port 3307 --user root --password '...' --database kopeja`: give the connection directly
- `npm run setup -- --reset`: reload the demo account's data (other accounts are never touched)

If two MySQL servers run on the computer (for example XAMPP on 3306 and Homebrew MySQL on 3307), check the port.

### Manual setup (what `npm run setup` does)

```bash
# 1. Install all dependencies (root, shared, server, client); this also generates the Prisma client
npm install

# 2. Configure the environment
cp .env.example .env
#    - set DATABASE_URL (database name: kopeja; check your MySQL port, e.g. 3306)
#    - set SESSION_SECRET to a long random string:
#      node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Create the database (once)
mysql -u root -e "CREATE DATABASE kopeja CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

# 4. Apply the database migrations
npm run db:deploy        # or `npm run db:migrate` while developing schema changes

# 5. Create the owner account (there is no public sign-up)
npm run create-user

# 6. (optional) Load realistic demo data (demo@kopeja.local / Demo12345!): ~30 cows across all categories with family
#    links, pregnant / dry / in heat / sold cows, 3 flocks, overdue and upcoming vaccines, a treatment under withdrawal,
#    feeding plans, and months of milk, eggs and weights, so every page and every dashboard reminder has something to show
npm run seed
```

## Running

```bash
npm run dev
```

Starts the API on <http://localhost:3001> and the web app on <http://localhost:5173> (Vite proxies `/api` to the API).
Open <http://localhost:5173>, press **Hyr**, and log in.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API + web app with hot reload (phones can use the printed Wi-Fi address) |
| `npm run dev:clean` | Same, after deleting Vite's dependency cache (use it if the page is blank) |
| `npm run setup` | First-time setup: asks for the MySQL connection, creates `.env`, the database and the tables, and loads the demo data (skipped if the database already has accounts). Flags: `-- --yes`, `-- --port 3307 --user root --password '...' --database kopeja`, `-- --reset` |
| `npm run create-user` | Interactive: creates a user (email, owner name, farm name, password). Flags: `-- --email a@b.com --password '...' --name 'Owner' --farm 'Farm'` |
| `npm run reset-password` | Interactive: sets a new password and signs the user out everywhere. Flags: `-- --email a@b.com --password '...'` |
| `npm run seed` | Creates/resets the demo user `demo@kopeja.local` (password `Demo12345!`) and fills it with demo cows, flocks, stalls and photos. To fill an existing account instead: `npm run seed -- --email you@example.com --reset` (wipes that account's animals first) |
| `npm run seed -- --large` | Creates a separate account `large@kopeja.local` (password `Demo12345!`) with ~1,500 cows, 40 flocks and months of milk/egg data, to check that everything stays fast. The demo account is not touched |
| `npm run restore <backup.zip>` | Restores a backup made in Cilësimet → "Shkarko kopjen rezervë" (data + uploaded files). **Replaces** the current data of that account; it asks you to type `REPLACE` first (add `-- --yes` to skip) |
| `npm run audit` | Security audit: every API route must require login, and no route may touch another user's data |
| `npm run db:migrate` | Create + apply a Prisma migration after editing `server/prisma/schema.prisma` |
| `npm run db:deploy` | Apply existing migrations (use on a fresh database) |
| `npm run typecheck` | TypeScript check for shared, server and client |
| `npm run build` | Type-checks and builds the client (a quick way to find errors) |

Every schema change goes through a Prisma migration. Never edit the database by hand.

## Phone access

The API only listens on this computer. Your phone always talks to the web app on **port 5173**, which forwards
`/api` requests to the API. Login cookies work over plain http (`COOKIE_SECURE=false`).

### Same Wi-Fi
`npm run dev` prints the address, e.g. `http://192.168.1.20:5173`. Open it on your phone (same Wi-Fi network).

### Phone access from anywhere (VS Code dev tunnel)
1. In VS Code open the **Ports** tab, click **Forward a Port** and enter **5173** (only this port; never 3001).
2. Right-click the forwarded port → **Port Visibility**:
   - **Private** (VS Code's default): only a browser that is signed in to *your* GitHub/Microsoft account can open it. Anyone else
     is redirected to a GitHub sign-in page and never reaches the app.
   - **Public**: anyone with the link can reach the app's login page. Use it for a phone that is not signed in, and remove the
     forward when you are done.
3. Open the `https://xxxx-5173.euw.devtunnels.ms` address on your phone and log in as usual. The first visit from a new device
   shows Microsoft's "You are about to connect to a developer tunnel" page: tap **Continue** (shown once per tunnel).
4. Optional: so QR codes open the app on the phone, set `APP_URL="https://xxxx-5173.euw.devtunnels.ms"` (and
   `TUNNEL_URL` to the same value) in `.env`, then restart `npm run dev`. For the same-Wi-Fi case use
   `APP_URL="http://192.168.1.20:5173"`.

Everything works through the one forwarded port: the app only uses relative `/api/...` URLs, Vite accepts
`*.devtunnels.ms` hosts, hot reload works over the tunnel, and photo uploads and downloads go through the same port.

**Restarting resets the visibility.** VS Code drops an automatically detected forward when the dev server stops and forwards it
again (as Private) when the server starts. After every restart, check the Ports tab and set the port to Public again if you need
it. A port added by hand with **Forward a Port** normally stays in the list between restarts.

## QR codes

QR codes open the animal's profile at `APP_URL` (the person scanning still has to log in). Set `APP_URL` in `.env` to an address
your phone can open: your computer's Wi-Fi address (printed when you run `npm run dev`) or your dev tunnel address.
While `APP_URL` points to `localhost`, the print page warns you that phones cannot use the codes.

## Backup and restore

Cilësimet → **Shkarko kopjen rezervë** downloads one ZIP with all data and all uploaded files. To restore it:

```bash
npm run restore ~/Downloads/kopeja-kopje-rezerve-2026-11-19.zip
```

This **replaces** all current data of that account, so it asks you to type `REPLACE`. It restores into the account whose email is
in the backup (created if missing; set its password with `npm run reset-password`). Restore into the same database the backup came from
or an empty one.

## Albanian text

All user-facing text lives in **one file**: `shared/src/i18n/sq.ts` (UI, labels, validation messages, API messages, PDF/Excel
texts). Fix a word there and it changes everywhere. Components read it as `sq.health.xyz`; the server uses the same file for
its error messages.

## Landing page

The public page at `/` lives in `client/src/pages/landing/`; every text on it is under `sq.landing` in `shared/src/i18n/sq.ts`.
Its farm photos are in `client/src/assets/landing/` as WebP files in several widths (about 980 KB in total). They are listed
once in `client/src/pages/landing/images.ts` and shown through the `Photo` component, which sets `srcset`, the real width and height
(so the page does not jump while loading) and lazy loading (the hero image loads first).

To replace a photo, export it as WebP in the same widths under the same file names (or edit `images.ts`), keep `width` and
`height` in `images.ts` equal to the largest file, and change its alt text in `sq.landing.images`. The aerial photo is only 1096 px
wide, so a larger original would look sharper. The line "Fotografitë: Farma Imas, Cermjan" is `sq.landing.farm.credit`.

## Add to the phone's home screen

Open the app on your phone, then in Safari choose *Share → Add to Home Screen*, or in Chrome *⋮ → Add to Home screen*.
The app has a manifest and icons (name "Kopeja") and opens like a normal app, with shortcuts for recording milk and eggs.

## Time zone

All "today" logic (reminders, withdrawal periods, due dates, ages, the greeting) uses **Europe/Belgrade**, whatever time zone the
computer or phone is set to.

## Security notes

- Passwords are hashed with bcrypt. Sessions live in the `sessions` MySQL table and are sent as `httpOnly`, `SameSite=Lax` cookies.
- Login attempts are rate-limited (10 failed attempts per 15 minutes per client address). Helmet is enabled, and requests that change data must come from the app's own origin (or `APP_URL` / `TUNNEL_URL` / a `*.devtunnels.ms` tunnel).
- Every table (except `users`) has a `user_id` column and every query filters by the logged-in user.
- Uploads (JPG, PNG, HEIC → converted to JPG, and PDF; max 15 MB) are validated by their real file signature, stored in `server/uploads/<userId>/…` and served **only** through authenticated routes (`/api/files/...`, `/api/documents/...`) that check ownership. Thumbnails are generated with sharp. A document attached to many records (bulk vaccination) is stored once and deleted only with its last record.
- `npm run audit` proves it: every API route answers 401 without a login, no route lets one user read or change another user's data, every write route rejects invalid input, and `/uploads` is not reachable.
- Animals are never permanently deleted: sold/dead/slaughtered cows go to the archive ("Arkiva") and flocks can be archived.

## If you host it later

The app is built for local use. A read-only audit found that it has **no production mode yet**:

- It runs through `tsx` (needs devDependencies), the root has no `start` script, and the API does **not** serve `client/dist` or an
  `index.html` fallback, so a web server such as nginx or Caddy must serve the built client and proxy `/api` to the API.
- Uploads are stored on local disk (`UPLOAD_DIR`), and the login rate limiter and session cleanup run inside the one Node process.
- `trust proxy` is fixed to `loopback`, so it only suits a proxy on the same machine. Behind another kind of proxy, every visitor
  looks like one client and `COOKIE_SECURE=true` can stop sessions from sticking.
- The proxy must allow request bodies of about 16 MB (uploads) and give PDF, Excel and backup downloads enough time.
- Use `npm run create-user` on a server, never `npm run seed` (the demo account has a known password).
- Only MySQL 9.6 and Node 26 were tested; MySQL 8.0, MariaDB and Node 22/24 are untested.

The simplest fit is a small Linux VPS where you run Node, MySQL and a web server yourself. Managed Node.js plans need a few code
changes first. Vercel does not fit (a long-running server with local-disk uploads). More detail is in `summary.md`.

## Troubleshooting

- **The tunnel address opens a GitHub sign-in page, or a phone that is not signed in cannot open it** – the forwarded port is
  **Private**. In VS Code's Ports tab, right-click port 5173 → Port Visibility → Public. This resets whenever the dev server restarts.
- **The tunnel address shows "You are about to connect to a developer tunnel"** – that is Microsoft's one-time warning page. Tap
  **Continue**.
- **Blank white page, red `504 (Gateway Timeout)` errors for `/node_modules/.vite/deps/…`** – Vite's dependency cache
  was deleted or is stale (for example after a second Vite process or a config change while the app was running).
  Stop the app and run `npm run dev:clean`, then reload the page (hard reload on the phone).
- **`Can't reach database server`** – check the port in `DATABASE_URL` (`mysql -u root -e "SHOW VARIABLES LIKE 'port'"`).
- **Port 5173 is already in use** – another copy of the app is running. Stop it (or the other program); the app uses a fixed port so that phones and tunnels always find it.
- **QR codes do not open on the phone** – set `APP_URL` in `.env` to the Wi-Fi or tunnel address (see *QR codes*) and restart.
- **Forgot the password** – run `npm run reset-password`.
- **npm warns about install scripts** – npm 11 asks before running package install scripts. The app works without approving them; Prisma downloads its engine on `prisma generate`.
