# Render and Vercel

## Shared locations

Apply Alembic revision 0004_locations before deploying the updated API and frontend. It enables Warsaw and Gliwice in the location dropdowns and preserves historical references. The Head Pastor can add locations under Workers, Access & Audit > Manage locations. Other open sessions can use Refresh shared records to get the updated list.

## Enable user invitations

1. Back up the development database. From backend with the virtual environment active and DATABASE_URL verified, run `python -m alembic upgrade head` before releasing the API. Revision 0003_worker_login adds unique worker email and profile links. Existing people are preserved without sending mail. Use Set up login on each existing worker to invite them or link a verified existing account. Deploy the backend before the frontend.
2. In the existing Render service set PORTAL_ORIGIN to `https://dlbc-dtobi59-development.vercel.app` and include it in CORS_ORIGINS. Store the project's Supabase server secret or legacy service role key as SUPABASE_SERVICE_ROLE_KEY on the API only. Never put this in Vite, the repository or a support message.
3. In Supabase Authentication URL Configuration allow `https://dlbc-dtobi59-development.vercel.app/?setup=password`. Set the Site URL to the development portal. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for recipients outside the project team. Disable public signup for invitation-only access.
4. In the Invite user email template keep the Supabase confirmation URL and use wording such as `<p>Welcome to DLBC Poland.</p><a href="{{ .ConfirmationURL }}">Set your password for first sign-in</a>`. Keep the confirmation link in the recovery template too.
5. Release the API and frontend together. Test with an authorized mailbox. Verify the link opens password setup, a fresh sign-in works, and the assigned role matches. A successful invite request indicates provider acceptance, not delivery. Check Supabase Auth and SMTP logs for bounces.

Invitations and PostgreSQL writes are separate operations. If a request times out or the profile write fails, check both Supabase Auth and portal accounts before retrying. A missing profile denies portal access. Reconcile a verified orphan using the bootstrap instructions in README and mark it pending until password setup. Use Send password reset for an expired link on an existing active profile.

Development pairs https://dlbc-management-system.onrender.com with
https://dlbc-dtobi59-development.vercel.app. Use the existing Render service
on develop. The Docker Blueprint is for a separate installation only.
Set CORS_ORIGINS to the frontend origin above. Enter DATABASE_URL,
SUPABASE_URL and SUPABASE_ANON_KEY from
backend/.env in the protected Render settings. Never commit the values.
The database must already be at Alembic head. Render redeploys on backend
changes. Check /ready and verify the assigned hostname in Render.

From a clean checkout with frontend dependencies installed, set
RENDER_API_URL to the assigned HTTPS origin if Render added a suffix.
Publish the frontend manually after the API is ready.

```powershell
backend\.venv\Scripts\python.exe deploy.py development https://dlbc-dtobi59-development.vercel.app
```

Production stays offline. The Blueprint creates only development. Before
releasing main, provision separate Supabase and Render services, configure
backend/.env.production and allow only https://dlbc-dtobi59-production.vercel.app
on the production API. Use production in both script arguments.

---

# Local development and earlier Container Apps proposal

```mermaid
flowchart LR
    Client[Browser] --> Gate[HTTPS ingress]
    Gate --> Web[Azure Container Apps static React image]
    Gate --> API[Azure Container Apps FastAPI image]
    Client --> Auth[Supabase Auth]
    API --> Auth
    API --> DB[(Supabase PostgreSQL)]
    Vault[Key Vault] --> API
    Migration[One-off Alembic job] --> DB
```

## Local development

Use Docker Compose with a fresh project name and a randomly generated alphanumeric LOCAL_DB_PASSWORD. In PowerShell:

```powershell
$env:LOCAL_DB_PASSWORD = [guid]::NewGuid().ToString('N')
docker compose -p dlbcdev up --build
```

Keep the same local password for the lifetime of the development volume. Do not point Compose at hosted data. Open http://127.0.0.1:15877 and check http://127.0.0.1:18087/ready. Defaults support public mode. For authenticated staging-style tests supply the URL and publishable key of a dedicated test Supabase project as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before building. Provision synthetic profiles on the local database. Stop with docker compose -p dlbcdev stop.

## Azure staging and production proposal

1. Use separate environments, databases and Supabase projects. Restrict staging ingress. Select an approved region and review contracts and backup locations. Publish reviewed images to a private registry only after approval. Pin image digests for a release.
2. Build the React image with VITE_API_URL (HTTPS API origin without trailing slash), VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. All are public. Never use an elevated key. Serve on port 8080.
3. Configure API port 8000 and runtime SUPABASE_URL, SUPABASE_ANON_KEY, CORS_ORIGINS (comma-separated exact HTTPS web origins), REQUESTS_PER_MINUTE (default 120) and DATABASE_URL (secret PostgreSQL psycopg URL with TLS, preferably certificate verification). Use a session-compatible endpoint, URL-encode credentials and verify connection options with the selected pooler. Limit replicas according to database capacity. Each worker can open ten connections.
4. Back up, rehearse restore and stop writes. Run alembic upgrade head once with migration credentials using the backend image. Follow MIGRATION.md. Provision application profiles. Confirm backend privileges without granting browser roles access. Never run Compose bootstrap SQL on Supabase.
5. Check /live and /ready, run synthetic role tests and verify allowed origins, proxy IP handling, timeouts, redaction and alerts for latency, pool saturation, 429 and 5xx. Keep external access closed until privacy sign-off. Roll back compatible code by image digest. For incompatible schema changes use the verified restoration plan.
6. CI validates changes only. No infrastructure or deployment job is configured.
