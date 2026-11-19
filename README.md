# Kopeja

Farm animal management for a single farmer in Kosovo: cows are tracked individually, chickens as flocks.
The interface is entirely in Albanian; code, comments and this README are in English.

**Stack:** Node.js + Express + TypeScript · MySQL 8 + Prisma · React + Vite + TypeScript + Tailwind CSS + shadcn/ui · TanStack Query · react-hook-form · zod (shared by client and server) · Recharts.

## Project layout

```
Kopeja/
├─ shared/   zod schemas, enums, Albanian labels, date/age helpers and API types (used by both sides)
├─ server/   Express API
│  ├─ prisma/    schema.prisma, migrations/, seed.ts
│  ├─ scripts/   create-user.ts, reset-password.ts
│  ├─ uploads/   private files (git-ignored, never served statically)
│  └─ src/       app, routes, middleware, session store, image processing
└─ client/   React app (landing page, login, protected app)
```

This app is built to run **locally on your own computer** (no hosting or deployment).

## Requirements

- Node.js 20.19+ (22+ recommended) and npm 10+
- MySQL 8 (9.x also works), running locally

## First-time setup

```bash
# 1. Install all dependencies (root, shared, server, client)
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

# 6. (optional) Load realistic demo data: ~30 cows and 3 flocks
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
| `npm run create-user` | Interactive: creates a user (email, owner name, farm name, password). Flags: `-- --email a@b.com --password '...' --name 'Owner' --farm 'Farm'` |
| `npm run reset-password` | Interactive: sets a new password and signs the user out everywhere. Flags: `-- --email a@b.com --password '...'` |
| `npm run seed` | Creates/resets the demo user `demo@kopeja.local` (password `Demo12345!`) and fills it with demo cows, flocks, stalls and photos. To fill an existing account instead: `npm run seed -- --email you@example.com --reset` (wipes that account's animals first) |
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
2. Right-click the forwarded port → **Port Visibility** → keep **Private** (you sign in with your Microsoft/GitHub
   account on the phone) or choose **Public** if you accept that anyone with the link can reach the login page.
3. Open the `https://xxxx-5173.euw.devtunnels.ms` address on your phone and log in as usual.
4. Optional: so QR codes open the app on the phone, set `APP_URL="https://xxxx-5173.euw.devtunnels.ms"` (and
   `TUNNEL_URL` to the same value) in `.env`, then restart `npm run dev`. For the same-Wi-Fi case use
   `APP_URL="http://192.168.1.20:5173"`.

Everything works through the one forwarded port: the app only uses relative `/api/...` URLs, Vite accepts
`*.devtunnels.ms` hosts, hot reload works over the tunnel, and photo uploads and downloads go through the same port.

## Security notes

- Passwords are hashed with bcrypt. Sessions live in the `sessions` MySQL table and are sent as `httpOnly`, `SameSite=Lax` cookies.
- Login attempts are rate-limited (10 failed attempts per 15 minutes per client address). Helmet is enabled, and requests that change data must come from the app's own origin (or `APP_URL` / `TUNNEL_URL` / a `*.devtunnels.ms` tunnel).
- Every table (except `users`) has a `user_id` column and every query filters by the logged-in user.
- Uploads (JPG, PNG, HEIC → converted to JPG, max 15 MB) are validated by their real file signature, stored in `server/uploads/<userId>/…` and served **only** through authenticated routes (`/api/files/...`) that check ownership. Thumbnails are generated with sharp.
- Animals are never permanently deleted: sold/dead/slaughtered cows go to the archive ("Arkiva") and flocks can be archived.

## Troubleshooting

- **Blank white page, red `504 (Gateway Timeout)` errors for `/node_modules/.vite/deps/…`** – Vite's dependency cache
  was deleted or is stale (for example after a second Vite process or a config change while the app was running).
  Stop the app and run `npm run dev:clean`, then reload the page (hard reload on the phone).
- **`Can't reach database server`** – check the port in `DATABASE_URL` (`mysql -u root -e "SHOW VARIABLES LIKE 'port'"`).
- **Forgot the password** – run `npm run reset-password`.
- **npm warns about install scripts** – npm 11 asks before running package install scripts. The app works without approving them; Prisma downloads its engine on `prisma generate`.
