# Abebech Tiruye — Portfolio

A bilingual (English / Amharic) personal portfolio built with React and Vite, plus an Express REST API backed by PostgreSQL. Project cards are loaded from the API, and contact form submissions are validated and saved to PostgreSQL.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- A PostgreSQL database (Neon is supported)

## Local setup

1. Install the workspace dependencies from the repository root:

   ```sh
   npm install
   ```

2. Create `backend/.env` from `backend/.env.example` and set `DATABASE_URL` to your PostgreSQL connection string. Keep this file private; it is ignored by Git.

   ```dotenv
   NODE_ENV=development
   PORT=4000
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   CORS_ORIGIN=http://localhost:5173
   ADMIN_EMAIL=your-owner-email@example.com
   ADMIN_PASSWORD_HASH=your-bcrypt-hash
   SESSION_SECRET=your-long-random-secret
   ```

   Set `ADMIN_EMAIL` to the owner's email. Run `npm run admin:hash -w backend` from an interactive terminal to choose a hidden password of at least 12 characters; the command writes its bcrypt hash directly to the ignored `backend/.env` without displaying it. Generate a session secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` and keep it private. Do not put credentials in the frontend or commit them.

3. Create the schema and add the two portfolio projects:

   ```sh
   npm run db:migrate
   npm run db:seed
   ```

   These commands load `backend/.env` automatically. They are safe to rerun: the migration uses `IF NOT EXISTS`, and seeding updates the two records by ID. To edit a project, update its row in the `projects` table. Leave `github_url` and `live_url` null until real links are available.

4. Create `frontend/.env.local` from `frontend/.env.example`:

   ```dotenv
   VITE_API_BASE_URL=http://localhost:4000/api
   ```

5. Start both services from the root:

   ```sh
   npm run dev
   ```

   The frontend is at `http://localhost:5173`; the API listens at `http://localhost:4000`. You can also start each workspace separately with `npm run dev -w backend` and `npm run dev -w frontend`.

## API

All endpoints are prefixed with `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Checks API and PostgreSQL connectivity |
| `GET` | `/api/projects` | Lists published projects from PostgreSQL |
| `GET` | `/api/projects/:id` | Reads a published project by its ID |
| `POST` | `/api/contact` | Validates and stores a contact message |
| `GET` | `/api/profile` | Reads public bilingual profile content |
| `GET` | `/api/certificates` | Lists published bilingual certificates |
| `POST` | `/api/analytics` | Increments a privacy-friendly aggregate counter |
| `POST` | `/api/admin/login` | Starts a server-side owner session |
| `GET` | `/api/admin/*` | Protected analytics, profile, projects, and messages |
| `POST`, `PUT`, `DELETE` | `/api/admin/*` | Protected owner management actions |

Contact request body:

```json
{
  "name": "Your name",
  "email": "you@example.com",
  "subject": "Project inquiry",
  "message": "A message of at least 10 characters."
}
```

The API enforces field length and email validation, limits contact submissions to five requests per IP per 15 minutes, restricts browser origins via `CORS_ORIGIN`, and returns structured JSON errors. Contact messages are stored in the `contact_messages` table. Project records live in `projects`.

## Private admin dashboard

Open `/admin` on the deployed frontend (or `http://localhost:5173/admin` locally). Admin credentials are server-only settings: `ADMIN_EMAIL`, a bcrypt `ADMIN_PASSWORD_HASH`, and a stable random `SESSION_SECRET` of at least 32 bytes. The API uses a PostgreSQL-backed session store, an eight-hour HttpOnly cookie (SameSite=Strict locally; SameSite=None and Secure in production for cross-origin API calls), login throttling, and same-origin checks for admin mutations. Admin API routes reject unauthenticated requests. Set these variables in the backend deployment environment; never set them in `VITE_*` variables.

Run the latest migrations before using the dashboard:

```sh
npm run db:migrate
npm run db:seed
```

The dashboard can review aggregate traffic and contact messages, create/update/delete projects and certificates with bilingual content, edit the bilingual profile/education/skills/contact details, and upload/replace/remove a profile photo, project screenshot, certificate image/PDF, or PDF CV. Assets are stored in PostgreSQL (JPEG, PNG, WebP or PDF, up to 8 MB), not ephemeral Vercel disk. Certificates are only shown publicly when published; add only credentials actually earned.

Portfolio analytics record only aggregate daily event counts by page path (page views and contact-link clicks). They do not store visitor IDs, IP addresses, device details, referrers, or analytics cookies. Login rate limiting is separate from these analytics counters.

## Neon PostgreSQL

1. Create a Neon project and database in the Neon console.
2. Copy the pooled or direct connection string from **Connect**. Use the connection string as the value of `DATABASE_URL`; Neon connection strings normally include `sslmode=require`.
3. Store the value only in `backend/.env` for local work, or in your deployment provider's environment-variable settings. Do not put database credentials in frontend environment variables.
4. Run `npm run db:migrate` and `npm run db:seed` with that connection string configured.
5. Check `GET /api/health`; a healthy response includes `"database":"connected"`.

## Deploy the backend to Render

Create a **Web Service** for this repository and configure it to run from the repository root (leave **Root Directory** blank). Use:

- **Build Command:** `npm ci --workspace=backend --include-workspace-root=false`
- **Start Command:** `npm run start -w backend`

The backend is an Express app with no compile/build step, so do not use `npm run build` as its Build Command. The root `build` script builds the frontend only. The backend entry point is `backend/src/server.js`, which listens on Render's `PORT` environment variable. It trusts one Render/Vercel proxy hop in deployment so secure cookies work behind TLS termination.

Set `DATABASE_URL`, `NODE_ENV=production`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, and `CORS_ORIGIN` in the Render service's environment. For the current frontend deployment, set `CORS_ORIGIN=https://portfolio-eta-lac-90wv0jy8fa.vercel.app` (no trailing slash, and not the backend URL); the exact production origin is also included as a default, and comma-separated environment origins remain supported. Run `npm run db:migrate -w backend` and `npm run db:seed -w backend` once against the production database, then verify `/api/health`.

## Deploy to Vercel

Deploy the frontend and backend as **two separate Vercel projects** from this repository.

### Frontend project

1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Use the Vite preset. Build command: `npm run build`; output directory: `dist`.
3. The frontend's `vercel.json` proxies `/api/*` to Render and rewrites `/admin` to `index.html`. Static assets are not rewritten.
4. `frontend/.env.production` sets `VITE_API_BASE_URL=/api`, so browser API and session-cookie traffic stays same-origin through Vercel.
5. Deploy and note the resulting frontend origin.

The checked-in `frontend/.env.production` value is used during Vercel production builds, so no Vercel environment variable is required. If `VITE_API_BASE_URL` is already set in Vercel, remove that override or change it to `/api`, then redeploy.

### Backend project

1. Import the same repository as another Vercel project and set **Root Directory** to `backend`.
2. Add `DATABASE_URL` using the Neon PostgreSQL connection string and set `NODE_ENV=production`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and a stable `SESSION_SECRET`.
3. Set `CORS_ORIGIN` to the exact deployed frontend origin (no trailing slash). Multiple explicitly allowed origins can be comma-separated.
4. Deploy. `backend/api/[...path].js` exposes the Express app as a Vercel Function for the API paths.
5. Configure `VITE_API_BASE_URL` in the frontend project to `https://your-api.vercel.app/api` and redeploy the frontend. The public profile image is served from this API's `/api/assets/profile-photo` route; if production uses a different Neon database from local development, upload the photo through the deployed admin dashboard so it is saved to the production database.
6. Run migrations and seed once against the production database from a trusted local environment with the production `DATABASE_URL` set:

   ```sh
   npm run db:migrate -w backend
   npm run db:seed -w backend
   ```

7. Verify `https://your-api.vercel.app/api/health`, `/api/projects`, and the frontend contact form.

For reliable admin cookies, use frontend and API hostnames under the same custom domain (for example `www.example.com` and `api.example.com`) and keep `CORS_ORIGIN` exact. Separate `*.vercel.app` hostnames may be treated as third-party cookies by browsers that block them; if using those temporary hostnames, use a same-origin API proxy or verify cookies in your target browsers. Vercel Functions are stateless; the PostgreSQL pool is deliberately small and reused across warm invocations. Never use a frontend `VITE_` variable for secrets. Do not enable wildcard CORS for a public deployment.

## Personalization

- The verified portrait in `frontend/src/assets/abebech-profile.jpg` is the public fallback; a profile image returned by the configured API takes precedence. Upload a replacement through the deployed admin dashboard to store it in the production database.
- The CV download action stays disabled until a real CV has been uploaded through the admin dashboard.
- Social links are omitted until real profile URLs are configured.
- Project GitHub and live demo controls appear only when their corresponding database URL fields contain a real URL.
- The displayed email address is the address supplied for this portfolio.
- English is the default language. Use the header language control to switch all interface copy between English and Amharic; the selection and light/dark theme are remembered in browser storage.

## Project layout

```text
frontend/
  src/
    components/
    services/
    translations/
    App.jsx
    index.css
    main.jsx
backend/
  api/
  src/
    config/
    controllers/
    middleware/
    migrations/
    routes/
    scripts/
    services/
    app.js
    server.js
```
