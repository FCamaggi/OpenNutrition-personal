# Free-tier deployment: Render (app) + Neon (PostgreSQL)

One Render web service built from this repo's `Dockerfile`; the data lives in a free hosted PostgreSQL
(Neon), so Render's disk being lost on restart does not matter. Unlike openGym there is no mirror:
openNutrition already keeps everything in PostgreSQL (accounts, sessions, passkeys, diary, the web-push
keys).

## 1. Neon (free PostgreSQL)

1. Create a project at neon.tech, PostgreSQL 17, in the region closest to your Render region
   (every request goes to the database, so a different continent makes the app slow). Render has
   no South American region: with Render in `virginia`, Neon's AWS US East 1 is the same place.
2. In **Connect**, turn **Connection pooling off** and copy the connection string:
   `postgresql://USER:PASS@ep-....neon.tech/neondb?sslmode=require&channel_binding=require`.
   It can be pasted as is: `channel_binding` is dropped by the app (`src/db/url.ts`), TLS still comes
   from `sslmode=require`.

Render Postgres also works, but its free database is deleted after 30 days.

## 2. Load the food database (GitHub Actions)

Render's free tier has no shell, so the bundled seed (363 USDA Foundation foods and 14 supplement
labels) is loaded from GitHub:

1. This repo, Settings, Secrets and variables, Actions, **New repository secret**:
   `DATABASE_URL` = the Neon connection string.
2. The **Database jobs** workflow loads it: by itself on a push to `main` that changes `seed/` or the
   workflow, or by hand: Actions, Database jobs (left column), Run workflow, job `seed`. It applies
   the migrations, then the seed, and is safe to run again (`migrate` only applies migrations; the
   app does that itself at start anyway).

Without the seed the app still works: barcodes and online search use Open Food Facts live.

## 3. Render: `opennutrition-personal` (Web Service, Docker)

Quickest: **New, Blueprint**, this repository. `render.yaml` describes the service below; Render only
asks for `DATABASE_URL`. Its region (`virginia`) should be the nearest to the Neon database's
(Neon AWS US East 1 is the same place): change it in `render.yaml` first if Neon is elsewhere (a
service's region cannot be changed later).

By hand instead: New, Web Service, this repository, branch `main`. Language **Docker**, Dockerfile path
`./Dockerfile`, Docker build context `.` (the last stage, `app`, is the one built). No disk needed.
Health check path: `/api/v1/health`.

| Variable | Value |
|---|---|
| `DATABASE_URL` | the Neon connection string |
| `DATABASE_POOL_MAX` | `5` |
| `APP_URL` | leave unset: the app uses the address Render gives the service (`RENDER_EXTERNAL_URL`); set it only for a custom domain |
| `PORT` | `3000` |
| `HOSTNAME` | `0.0.0.0` |
| `TRUST_PROXY` | `true` |
| `REGISTRATION_OPEN` | `false` once your account exists (see below) |
| `OFF_USER_AGENT` | `openNutrition/0.3 (self-hosted; <your contact>)` |
| `OPENGYM_URL` | `https://opengym-web-personal.onrender.com` (your openGym web address) |

`AUTO_MIGRATE=true` is already set by the image: migrations run at every start.

The app's address (`APP_URL`, or Render's own) must be exactly the one in the browser bar: passkeys and
the Secure cookie are bound to it, so decide it before you create the account. A custom domain later
means new passkeys.

### First account

Leave `REGISTRATION_OPEN` unset for the first deploy, open the app and create your account: the first
one becomes admin. Then set `REGISTRATION_OPEN=false` (Render redeploys by itself). Anyone else then
needs an invite code from Settings, Account, Invites.

Optional: `PRIVACY_OPERATOR` / `PRIVACY_CONTACT` for the `/privacy` page, `AI_PROVIDER=anthropic` with
`ANTHROPIC_API_KEY` for meal photos (or set it in the app, Settings, Photo analysis). All variables:
`.env.example` and [CONFIGURATION.md](CONFIGURATION.md).

## 4. Link openGym

Needs openGym 1.4.5 or later on the openGym side (its Sister apps settings); OpenGym-personal is
on 1.4.6.

`OPENGYM_URL` above also allows the openGym web app's origin to call the integration routes
(`INTEGRATION_ORIGINS` defaults to it). Then:

1. openNutrition, Settings, Your data, Connected apps, **Link openGym**: shows an 8-character code
   (10 minutes, single use).
2. openGym, Settings, Integrations, Sister apps, openNutrition: address
   `https://opennutrition-personal.onrender.com` and the code.

The two apps keep separate passkeys: `*.onrender.com` subdomains cannot share one (`RP_ID`), that
needs a shared domain of your own. Details: [integration-opengym.md](integration-opengym.md).

## Known limits

- Render free sleeps after ~15 min without requests; the first request wakes it (about a minute).
  While it sleeps the reminder loops (water, supplements, fasting, weekly summary) do not run, so
  push reminders only arrive while the service is awake.
- Neon free suspends the database after a few idle minutes; the first query after that takes a moment
  longer. Storage is 0.5 GB, plenty for one person.
- Meal photos you choose to keep are written to `/data/uploads` in the container and are lost on every
  restart or deploy (the default is to delete them right after the analysis anyway).

## This fork

openNutrition-personal is upstream openNutrition (github.com/DuarteSantos8/openNutrition) plus a
few changes for this deployment, all on `main` (the only branch; Render deploys it):

- `src/db/url.ts`: drops `channel_binding` and other libpq-only options from `DATABASE_URL`.
- `src/server/config.ts`: without `APP_URL`, the address Render gives the service.
- `render.yaml`, this guide, `.github/workflows/seed.yml`.
- `.github`: `CI` (pushes to `main`, pull requests) and `Database jobs` stay; the upstream Docker
  publishing and iOS workflows and Dependabot are removed.

Last upstream version merged: 0.3.2 (`d49f618`). To update, merge a newer upstream into `main`;
migrations run by themselves when Render starts the new version.
