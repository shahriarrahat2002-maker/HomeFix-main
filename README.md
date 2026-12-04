# HomeFix Dhaka

Find, compare and book verified home-repair technicians and repair shops across Dhaka: AC, fridge, washing machine, Wi-Fi, plumbing, electrical and more. Bilingual (English / বাংলা), with upfront ৳ pricing, real reviews and four role-based dashboards.

| Part | Tech |
| --- | --- |
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite |
| Backend | Express API (`server/`) running as one Vercel serverless function (`api/`) |
| Database | MongoDB (Atlas), via Mongoose |
| Auth | JWT (Bearer token + httpOnly cookie), bcrypt passwords |

---

## Quick start (local)

**Needs:** Node.js 20+ and a MongoDB connection string (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster is fine).

```bash
npm install
cp .env.example .env      # then fill in MONGODB_URI and JWT_SECRET
npm run dev               # API on :4000 + website on http://localhost:3000
```

On first start the database is seeded automatically with services, areas, technicians, shops, sample bookings and demo accounts.

Only want to work on the look of the public pages? `npm run dev:web` starts just the website. It falls back to built-in sample data when the API is not running.

### Demo accounts

| Role | Sign in at | Email | Password |
| --- | --- | --- | --- |
| Customer | `/login` | `tasnim.rahman@dhaka.demo` | `Demo@1234` |
| Technician | `/login` | `kamrul.ac@homefix.demo` | `Demo@1234` |
| Repair shop | `/login` | `ops@dhakacoolair.demo` | `Demo@1234` |
| Admin | `/admin` | your `ADMIN_EMAIL` | your `ADMIN_PASSWORD` |

> Change or remove the demo accounts before real customers use the site.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API + website with hot reload |
| `npm run dev:web` | Website only (sample data) |
| `npm test` | Unit tests (booking engine, directory filters) |
| `npm run typecheck` | TypeScript check |
| `npm run check` | Typecheck + tests + production build: run before pushing |
| `npm start` | Build, then serve website + API from one Node process (for a VPS) |

---

## Deploy to Vercel

The repo is ready for Vercel as-is: `vercel.json` builds the site into `dist/` and serves the whole API from the single function `api/index.ts`.

1. **Import the repo** in Vercel (New Project → pick this GitHub repo). Keep the detected settings.
2. **Add environment variables** (Settings → Environment Variables, for Production and Preview):
   - `MONGODB_URI`: required
   - `JWT_SECRET`: required (the API refuses to run in production without it)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: your admin login
   - `VITE_GOOGLE_MAPS_API_KEY`: optional, for the interactive maps
3. **Allow Vercel to reach MongoDB**: Atlas → Network Access → add `0.0.0.0/0`.
4. **Deploy.** Then open `https://<your-app>.vercel.app/api/health`. You should see `"ok": true` and `"dbState": "connected"`. If not, the `error` field says what is missing.

### Updating the live site

Every `git push` to `main` deploys to production automatically, and every pull request gets its own preview URL. A safe routine:

```bash
npm run check          # typecheck + tests + build must pass
git add -A && git commit -m "describe your change"
git push               # Vercel builds and deploys
```

Visitors with the site already open get the new version smoothly: if a page chunk from the old build is gone, the app reloads itself once.

> Changed an environment variable? Redeploy (Deployments → ⋯ → Redeploy) for it to take effect.

---

## Project structure

```
api/                 Vercel entry: one serverless function wrapping the Express app
server/
  index.ts           Express routes: auth, directory, bookings, dispatch, admin ops
  models.ts          Mongoose schemas
  seed.ts            First-run seeding (idempotent, safe on every cold start)
src/
  pages/             Public pages + dashboards/ (customer, technician, shop, admin)
  components/        Layout, UI kit, dashboard shell, maps
  context/           Auth, app data, directory, i18n (EN/বাংলা)
  services/          API client + directory data service
  utils/             Booking engine (pricing, status machine, dispatch ranking) + tests
  data/              Seed / fallback data
vercel.json          Build, rewrites, security + cache headers
```

## API at a glance

- `GET /api/health`: status and database connectivity
- `GET /api/directory`: public catalogue (services, areas, technicians, shops, reviews), cached briefly at Vercel's edge
- `POST /api/auth/register | login | admin-login | logout`, `GET /api/auth/me`
- `GET /api/ops/bootstrap`: everything the signed-in user's dashboard needs, scoped to their role
- `/api/ops/bookings/...`: create, status changes, quotes, payment, chat (only the booking's customer, assigned technician or shop, or an admin)
- `/api/ops/admin/...`: admin-only operations (dispatch, verification, payouts, coupons, settings)
