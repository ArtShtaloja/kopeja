# Kopeja: session summary

Everything that was built, decided, fixed and found in this working session (2026-11-19 to 2026-11-20; written 2026-11-22).
For how to install and run the app, see [README.md](README.md). For the working rules, see [CLAUDE.md](CLAUDE.md).

## At a glance

Kopeja is a local farm-management web app for one farmer in Kosovo: cows are tracked individually, chickens as flocks.
The whole interface is Albanian. All five phases of the spec are built, the landing page now uses the farm's real photos,
and phone access through a VS Code dev tunnel works.

| Date | Request | Result | Commit |
| --- | --- | --- | --- |
| 19 Nov | Step 1: setup, landing page, login, cows, chickens | Done, with a plan approved first | `5a1f181` |
| 19 Nov | Step 2 spec (Phases 1-5) plus 10 approved changes | Done | `0eff577`, `577a52e` |
| 19 Nov | "Whats the progress? Start the servers" / "stop the server" | Progress report, servers started, then stopped | none |
| 20 Nov | Read-only hosting and deployment audit | Report delivered, no files changed | none |
| 20 Nov | Put the WhatsApp photos into the landing page | Done and verified on desktop and mobile | `ccf8c58` |
| 20 Nov | "Why is the forward-a-port tunnel not working?" | Diagnosed (port visibility), fixed by the user, verified | none |
| 22 Nov | This summary, and update the `.md` files | `summary.md` created, `README.md` and `CLAUDE.md` updated | docs commit |

The repo has no remote, so it is **not connected to GitHub**. All commits are local.

## 1. Step 1: setup, landing page, login, cows, chickens (`5a1f181`)

A plan (folder structure and database tables) was shown first and approved with "OK".

- Monorepo with npm workspaces: `shared`, `server`, `client`. One root `.env`. Scripts: `dev`, `create-user`, `reset-password`, `seed`.
- Prisma 6 on MySQL (database `kopeja`), `.env.example`, README.
- Public landing page at `/`: sticky header, hero with phone and laptop mockup, problem section, feature grid, "Si funksionon",
  cow and chicken sections, benefits, FAQ, contact placeholders, footer, scroll animations.
- Login at `/hyr` (show/hide password, "Më mbaj të kyçur", Albanian errors), no sign-up page, all app pages protected.
- Cows (list with search, filters, sorting, server-side pagination; add/edit form; profile with tabs) and chickens as flocks
  (mortality log, automatic current count). Basic dashboard and settings (farm name, password, stalls, breeds).

## 2. Step 2: the full spec, Phases 1-5 (`0eff577`, `577a52e`)

The full spec was pasted and a single plan was approved with ten changes. Phases 2-5 went into one commit because they were
built in parallel (by sub-agents with separate file ownership) and their files overlap too much to split honestly.
Only the main agent edited the Prisma schema and ran migrations, one at a time.

### The ten approved changes

1. **Inactive animals** (cows sold, dead or slaughtered; flocks with 0 hens) are excluded from dashboard reminders, overdue and
   upcoming vaccine lists, withdrawal lists, milk and egg entry, feeding totals, bulk selection and the QR print default.
   A cow leaving "active" automatically ends her feeding assignment.
2. **Chicken withdrawal** is for eggs and meat, not milk. The egg entry screen warns when a flock is under egg withdrawal.
3. **Calves without an ear tag:** the tag is optional in the calf dialog. A temporary tag (`PËRK-0001` style) is generated, a
   "Pa vathë" badge shows, the real tag can be set later, and the dashboard reminds you.
4. **Bulk documents:** one `documents` row per cow, all pointing at one file. The file is deleted only with its last row.
5. **HEIC:** iPhone photos are really converted to JPG (`heic-convert`), tested with a real HEIC file.
6. **Overdue vaccine matching:** by template when set, otherwise by trimmed, case-insensitive name.
7. **Breeding dates** are recalculated after edits and deletes, not only after new events.
8. **Sub-agents** allowed for independent UI pieces; schema and migrations stay with the main agent.
9. **Restore command:** `npm run restore <backup.zip>` restores data and uploaded files, warns that it replaces current data,
   and asks you to type `REPLACE`.
10. **Dev tunnel support** (see section 4).

### What each phase delivered

- **Phase 1 (review and gaps):** all "today" logic in Europe/Belgrade; flock timeline; bulk selection bar and badges on the cow list;
  temporary ear tags; dev server reachable on the Wi-Fi.
- **Phase 2 (health):** vaccines, treatments and vet visits with templates and withdrawal periods; overdue and upcoming lists;
  documents (JPG, PNG, HEIC, PDF) with viewer and download; bulk vaccination in one transaction.
- **Phase 3 (production):** feeding plans with dated history and assignments; fast milk and egg entry screens (with a farm-total
  mode for milk); weights with daily gain; charts.
- **Phase 4 (breeding and reports):** breeding dates (calving = insemination + 283 days, dry-off 60 days before, next heat 21 days after
  the last heat or insemination), recalculated on every create, edit and delete; calf profiles; full dashboard with live
  reminders (done and snooze); global search; QR codes and A4 label printing; PDF per animal; Excel export; ZIP backup and restore.
- **Phase 5 (polish):** all Albanian text in one file, `shared/src/i18n/sq.ts`, proofread; route security audit; performance
  check with about 1,500 cows; Albanian 404 and friendly errors; 375 px mobile pass; web app manifest and icons; realistic demo seed
  (about 30 cows, 3 flocks).

### Verification numbers

- Typecheck of `shared`, `server` and `client`: 0 errors. `npm run build` passes. `npm run dev` starts with no errors or warnings.
- `npm run audit`: all 115 API routes require login (except `/api/ping`), none lets one user touch another user's data,
  every write route rejects invalid input, and `/uploads` is not reachable.
- Performance with about 1,500 cows: list pages about 17 ms, dashboard about 140 ms.
- Crawl of all 30 pages at 375, 768 and 1280 px: no horizontal overflow and no English text.
- Backup and restore round trip on a throwaway account: 2,049 records and 34 files came back; the cancel path changed nothing.
- Database: 25 models, 6 migrations, every table except `users` has `user_id`.

## 3. Small decisions and wording

- **One text file:** the spec example said `client/src/i18n/sq.ts`. It lives in `shared/src/i18n/sq.ts` instead, because the server uses
  the same texts for API errors, PDF and Excel. It has no runtime imports, so there are no import cycles.
- **Your wording wins over proofreading.** A proofreader pass changed some phrases; they were restored to yours:
  "Mos e shit qumështin deri më ...", "Mos i shit vezët ..." (plural), status values "Ngordhur" and "Therur".
  Still open: "Pozitive / Negative" and "Më mbaj të kyçur" were left as written (a proofreader suggested alternatives).
- **A fifth breeding state:** a cow inseminated but without a pregnancy check shows "E inseminuar", so her expected calving date
  still reaches the dashboard.
- **Coop name in the demo data** is "Koteci" (was "Kokoshnjarja").
- **Database rule fixed:** deleting a user was blocked by a foreign key from feeding plan items to feed types. It is now
  `ON DELETE CASCADE`, in migration `20261119211725_feed_type_cascade`.

## 4. Remote phone access (VS Code dev tunnel)

Requirement 10: only port 5173 is forwarded; the app must work through `https://xxxx-5173.euw.devtunnels.ms`.

What exists:

- The client uses only relative `/api/...` URLs. Vite proxies `/api` to the API (`xfwd: true`).
- Vite `server.host: true`, `strictPort`, and `allowedHosts: ['.devtunnels.ms', <TUNNEL_URL host>, <APP_URL host>]`.
- Express `trust proxy` is `loopback`, so the rate limiter sees each real client.
- The origin check accepts `APP_URL`, `TUNNEL_URL` and, in development, any `*.devtunnels.ms`.
- Cookies work over the tunnel's https (`COOKIE_SECURE=false`, `SameSite=Lax`).
- The startup message prints the localhost URL, the Wi-Fi URL and the tunnel reminder. The README has "Phone access from anywhere".

### Problem 1: blank page through the tunnel (fixed)

Screenshots showed `504` errors for `/node_modules/.vite/deps/*`. Vite's dependency cache folder had disappeared while the server ran,
so every library request failed. Fixes: clean restart, `optimizeDeps.include` lists every dependency so Vite never re-bundles at
runtime, `npm run dev:clean`, and a troubleshooting entry. Add every new client dependency to that list.

### Problem 2: tunnel "not working" (port visibility, not the app)

- Cause: VS Code forwarded 5173 as **Private**. A request without your GitHub login is redirected to a GitHub sign-in page, and never reaches Vite.
- Evidence: VS Code's Port Forwarding log showed `stopped forwarding http port 5173 at Public`, then `forwarding http port 5173 at Private`.
  The forward is dropped when the dev server stops, and VS Code re-forwards it as Private when the server starts again.
- Fix: Ports tab, right-click 5173, Port Visibility, **Public** (done by you; it then worked).
- Verification: the public URL was loaded in headless Chrome. The first visit shows Microsoft's "You are about to connect to a developer
  tunnel" page (tap Continue once). After that: 106 requests, none stalled, Vite hot reload connected, `/api/auth/me` returned
  `{"user":null}`, and the `/hyr` deep link rendered. No login was attempted through the public URL.
- Not a cause: the periodic "Tunnel exited unexpectedly but gracefully, reconnecting" log lines (it reconnects within 5 seconds).
  VS Code runs from a temporary macOS location (`AppTranslocation`); moving it to `/Applications` is a good idea but unrelated.

## 5. Hosting and deployment audit (read-only, 20 Nov)

No files were changed and no secrets were printed.

- **The project is not Next.js.** It is an Express 5 API plus a Vite React single-page app (React 19, Vite 8, Prisma 6.19, MySQL).
- **It has no production mode:** it runs through `tsx`, needs devDependencies, there is no root `start` script, and the API does not serve
  `client/dist` or an SPA fallback.
- **Local assumptions:** uploads on local disk, in-process timers and rate limiters, `trust proxy` fixed to `loopback`, Node 26 tested only.
- **Recommendation:** a Hostinger **VPS** first (runs the repo as is, with nginx or Caddy and MySQL; KVM 2 comfortable, KVM 1 minimum).
  Hostinger Cloud Startup second (needs small code changes: serve `client/dist`, make `trust proxy` configurable, add a start script).
  Vercel is not suitable. Prices and some Hostinger limits were not verified; see the open questions below.
- **Never run `npm run seed` in production:** it creates a demo account with a known password.

## 6. Landing page photos (`ccf8c58`)

Source: seven JPEGs from a WhatsApp zip in `~/Downloads` (Farma Imas, Cermjan). Each image went where its content fits.

| Image | Used as |
| --- | --- |
| Barn interior with cows feeding | Background of the hero panel, under a green wash so the app mockups stay readable |
| Crop of the same photo (two Simmental cows) | Photo of the sample cow "Bora" in the feature card and cow section |
| Aerial photo, night yard, square gold logo | New section "Ndërtuar për një fermë të vërtetë" between the chicken section and the benefits. Overlapping collage on desktop, tidy grid on phones and tablets |
| Geese on a hillside (206 px) | Only the 56 px avatar of the sample flock "Tufa 1" |
| Wide cream and dark logos | Not used (the square one suits the collage) |

How it is built:

- Photos are resized to WebP variants (640 / 960 / 1448 px and so on) in `client/src/assets/landing/` (about 980 KB in total),
  imported through `client/src/pages/landing/images.ts` and rendered by `Photo` and `PhotoThumb` (`Photo.tsx`).
- `srcset` and `sizes` per image, intrinsic `width` and `height` (no layout shift), lazy loading except the hero image
  (`eager`, `fetchPriority="high"`, about 180 KB at 1x). Decorative avatars have `alt=""` and `aria-hidden`.
- New section `Farm.tsx` (id `ferma`, not in the header nav). All new text is in `sq.landing.farm` and `sq.landing.images`.
- Verified at 375, 768, 1280 and 1440 px: no horizontal overflow, no English text, no console errors; images load; production build passes.

Things to know about the photos:

- The text and the credit line "Fotografitë: Farma Imas, Cermjan" assume the photos and logo belong to that farm (taken from the logo and the sign in the
  aerial photo). It does not claim the farm uses Kopeja. Edit it in `sq.ts` if wrong.
- The aerial photo is only 1096 px wide and looks soft; replace it with a larger original if one exists.
- The geese photo is not chickens and is too small for anything but the avatar.

## 7. Problems met and how they were solved

| Problem | Fix |
| --- | --- |
| Blank page and 504 errors through the tunnel | Pre-bundle all dependencies, `dev:clean`, README note (section 4) |
| `/api/health` was shadowed by the ping route | Ping renamed to `/api/ping` |
| `archiver` v8 has no default export; API crash after the fix | `import { ZipArchive } from 'archiver'`, restart of `tsx watch` |
| Root `seed` script did not forward arguments, and reseeded the demo user by mistake | `npm run seed -w server --` |
| PDF footer created blank pages | Bottom margin set to 0 before drawing footers |
| Photo preview URLs were revoked under React StrictMode | Create and revoke in a single effect |
| Deleting test users blocked by a foreign key | `ON DELETE CASCADE` migration |
| QA crawl collided with proofreader saves (API and Vite restarted) | Waited for the proofreader to finish, then re-ran |
| Proofreader changed the user's own wording | Restored; recorded as a rule in `CLAUDE.md` |
| Landing screenshots had blank scroll-reveal sections | Test script scrolls each section into view and waits |
| Cow avatar crop was cluttered; night caption wrapped on phones; tablet collage misaligned | Re-cropped, caption shortened, alignment fixed |
| Private tunnel port gave a login redirect | Set the port to Public (section 4) |

## 8. Open items and things to do

- **QR codes** point to `APP_URL`, which is still `localhost` in `.env`. Set it to your Wi-Fi or tunnel address, then restart.
- **Tunnel visibility resets** to Private whenever the dev server restarts (unless the port was forwarded by hand). Re-check the Ports tab.
- **Wording to decide:** "Pozitive / Negative" and "Më mbaj të kyçur".
- **Photos:** a larger aerial photo; confirm the farm name and credit line.
- **If you host it later:** answer the audit's questions (number of users, Hostinger plan, comfort with a Linux server, a private GitHub
  repository for auto-deploy, domain and Cloudflare, uptime and backup expectations, budget) and then make the small code changes listed in section 5.
- **Automatic backups do not exist.** The in-app ZIP backup is manual.
- **Untested:** MySQL 8.0 and Node 22 and 24 (only MySQL 9.6 and Node 26 locally). MariaDB 10.4 (XAMPP) accepted all migrations and the
  demo data in one accidental test on 7 Dec, but the app itself was never run against it.
- **Local environment state:** the dev servers were left running (`http://localhost:5173`). Stop them with Ctrl+C in their terminal.
  The `large@kopeja.local` test account was deleted; recreate it with `npm run seed -- --large` if you want the performance test.

## 9. Where things are

- Texts: `shared/src/i18n/sq.ts`. Landing page: `client/src/pages/landing/`; its photos: `client/src/assets/landing/`.
- API routes: `server/src/routes/`; schema and migrations: `server/prisma/`; scripts: `server/scripts/`.
- Dev environment notes (MySQL on port 3307, Prisma pinned to 6.x, Vite cache pitfalls) are in the assistant's memory file for this project
  and summarised in `CLAUDE.md` under "Conventions learned while building".

## 10. GitHub and one-command setup (7 Dec)

- The project is on GitHub (public).
- A fresh clone did not work, although the original folder did. Two fixes (`4261888`):
  - Root `postinstall` runs `prisma generate`. npm 11 skips dependency install scripts, so a fresh clone had no generated Prisma client.
  - The `db:*` scripts call `dotenv-cli`. Both `dotenv@18` and `dotenv-cli` install a `dotenv` command; on a fresh install the wrong one won.
- `npm run setup` (`server/scripts/setup.ts`) does the whole first-time setup: it asks for the MySQL connection, checks it before
  writing `.env` (with a new `SESSION_SECRET`), creates the database (`utf8mb4_unicode_ci`), applies the migrations and loads the demo
  data. If the database already has accounts, it skips the demo data unless `--reset` is given. It prints the `host:port` it uses,
  because a computer can run two MySQL servers.
- Setup for someone else: `git clone`, `npm install`, `npm run setup`, `npm run dev`. The real data (database contents and uploads) and
  `.env` are never in the repository. To share real data, send the in-app backup ZIP privately and load it with `npm run restore`.
