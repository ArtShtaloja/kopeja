# Kopeja – Farm animal management system

## What this is
A web app for one farmer in Kosovo to manage his cows (tracked individually) and chickens (tracked as flocks). The farm has MANY animals, so search, filters, pagination and performance matter.

## Stack
- Monorepo: /server and /client, with a root package.json that runs both (npm run dev)
- Backend: Node.js + Express + TypeScript
- Database: MySQL 8 with Prisma ORM (migrations in /server/prisma)
- Frontend: React + Vite + TypeScript + Tailwind CSS + shadcn/ui, React Router, TanStack Query, react-hook-form, Recharts for charts
- Validation: zod on both client and server

## Auth & security
- Email + password, passwords hashed with bcrypt
- Sessions in httpOnly cookies, session store in MySQL
- NO public sign-up page. The owner account is created with `npm run create-user` and the password is reset with `npm run reset-password` (CLI scripts in /server)
- Rate-limit login attempts, use helmet
- Every table has a user_id column, and every query must filter by the logged-in user's id (more users may be added later)
- All secrets in .env; provide .env.example

## File uploads
- Use multer, store files in /server/uploads, which must NOT be publicly served
- Serve files only through an authenticated route that checks the file belongs to the user
- Accept JPG, PNG, HEIC (convert to JPG) and PDF, max 15 MB
- Generate compressed thumbnails for images with sharp

## Language: Albanian only
The entire interface is in standard Albanian: buttons, labels, errors, empty states. No English visible to the user. Date format DD.MM.YYYY, units kg / litra, currency €. Code, comments and README stay in English.
Glossary (use consistently):
- Dashboard = Paneli, Animals = Kafshët, Settings = Cilësimet
- Cows = Lopët (cow = lopë, heifer = mëshqerrë, calf = viç, bull = dem)
- Chickens = Pulat, flock = tufë
- Ear tag number = Numri i vathës
- Vaccines = Vaksinat, Health = Shëndeti, Feeding = Ushqimi, Documents = Dokumentet
- Log in = Hyr, Log out = Dil, Save = Ruaj, Delete = Fshij, Edit = Ndrysho

## Design
Modern, clean and trustworthy with a farm feeling, not old-fashioned. Colors: deep green (primary), warm cream/beige backgrounds, earthy brown accents. Rounded cards, soft shadows, good spacing. MOBILE-FIRST: the farmer uses it on his phone in the barn, so big touch-friendly buttons, bottom navigation on mobile, sidebar on desktop. Every page has loading states, helpful empty states, confirmation before deleting, and form validation.

## Working rules
- Before each new step, show a short plan (files + database changes) and wait for my OK
- After each step: make sure `npm run dev` starts with no errors and TypeScript compiles
- Every schema change goes through a Prisma migration
- Keep `npm run seed` working with realistic demo data (about 30 cows and 3 flocks) for testing
- Animals are never permanently deleted by default; use status/archive instead
- After each step, make a git commit and give me a short summary of what changed
- Only the main agent edits `server/prisma/schema.prisma` and runs migrations, one at a time (sub-agents may build independent UI pieces)

## Conventions learned while building
Facts about how this project works that are easy to get wrong. The full history is in `summary.md`.
- **One text file:** all Albanian text (UI, labels, validation, API messages, PDF/Excel) lives in `shared/src/i18n/sq.ts`, read as `sq.<area>.<key>`
  by client and server. Never hard-code Albanian in a component or route. The file has no runtime imports. My own wording wins over proofreading
  suggestions (e.g. "Mos e shit qumështin deri më …", "Ngordhur", "Therur", "Më mbaj të kyçur").
- **Ports and phones:** only port 5173 is exposed (Wi-Fi or a VS Code dev tunnel). The API listens on 127.0.0.1:3001 behind the Vite `/api`
  proxy, so the client uses relative `/api` URLs only (no localhost or LAN address in client code). VS Code resets a forwarded port to
  Private when the dev server restarts; set it to Public again for a phone that is not signed in.
- **Vite:** every client dependency must be in `optimizeDeps.include` in `client/vite.config.ts`. A blank page with `504` errors for
  `/node_modules/.vite/deps/*` means the cache is stale: run `npm run dev:clean`.
- **Time zone:** all "today" logic uses Europe/Belgrade through `shared/src/time.ts`, whatever the computer's time zone is.
- **Seed:** `npm run seed` wipes and recreates the demo user's data and changes every id. Do not reseed while something else is testing against it.
  `-- --large` creates a separate `large@kopeja.local` account (about 1,500 cows) for performance checks. Never seed in production.
- **Landing photos:** WebP variants in `client/src/assets/landing/`, declared in `client/src/pages/landing/images.ts`, shown with the `Photo` component
  (`srcset`, real width/height, lazy loading except the hero). Their texts are under `sq.landing.farm` and `sq.landing.images`.
- **Checks before a commit:** `npm run typecheck`, `npm run build` and `npm run audit` (every route needs login and filters by user).
- **Not production-ready by design:** the app has no production start mode and does not serve `client/dist`. See "If you host it later" in the README.