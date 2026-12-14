# Render and Vercel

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
