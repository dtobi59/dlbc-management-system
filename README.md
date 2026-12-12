# DLBC Poland Operations Portal

Maintainer: David Tobi Olaboye (@dtobi59)

This platform supports church administration and shared record management. The existing JSX layout, charts, forms, navigation and filters are retained. The browser now reads and writes through FastAPI; Supabase Auth replaces shared passcodes. No source sample personal records or access codes are shipped.

## Windows setup
1. Create a Supabase project. In Connect, copy a PostgreSQL session pooler connection string and replace the scheme with `postgresql+psycopg://`; URL-encode the database password if necessary. Use SSL. Copy the project URL and publishable/anon key from project settings. Never put the DB password or service-role key in the frontend.
2. In PowerShell from the extracted directory:

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env with your project values
uv venv
uv pip install -r requirements.txt
uv run --no-project python -m alembic upgrade head
uv run --no-project uvicorn main:app --reload
```

The API requires the V3 Alembic revision before starting on PostgreSQL. Read [migration instructions](docs/MIGRATION.md) before upgrading an existing deployment. Use only a disposable staging project while reviewing [release gates](docs/PRODUCTION_READINESS.md). Swagger is at http://localhost:8000/docs and readiness at http://localhost:8000/ready.

3. In Supabase Authentication > Users, create individual accounts. Copy their UUIDs. In SQL Editor, provision each account after the migration:

```sql
insert into public.dlbc_profiles (id, name, role)
values ('REPLACE_WITH_AUTH_USER_UUID', 'Head Pastor', 'head_pastor');
```

Other role values: `full_access`, `usher_entry`, `public_member`. Do not grant roles to unverified users. Directory accessRole is informational; only dlbc_profiles grants actual access. Disable public self-registration if not needed.

4. Open another PowerShell terminal:

```powershell
cd frontend
Copy-Item .env.example .env
# Edit .env with Supabase URL and publishable/anon key
npm ci
npm run dev
```

Open http://localhost:5173. Click Special Entry and sign in with email/password. Click Refresh shared records to see changes by another browser. For annual theme/team inputs, leave the field to save. The UI blocks additional main-panel actions while a save is in flight. If a stale edit is rejected, refresh and re-enter it.

## Validation

From backend with Python 3.12:

```powershell
uv pip install -r requirements-dev.txt
uv run --no-project python -m pytest -q
uv run --no-project ruff check app
uv run --no-project ruff format --check app
uv run --no-project mypy app
uv run --no-project python benchmark.py
```

The PostgreSQL test requires a new disposable database as described in [MIGRATION.md](docs/MIGRATION.md). The benchmark starts a temporary SQLite API on localhost port 18587. From frontend with Node 22:

```powershell
npm ci
npx playwright install chromium --only-shell
npm test
npm run build
```

## V3 guide

The React portal uses Supabase sessions and a FastAPI modular monolith with relational SQLAlchemy Core persistence. Run local containers via [deployment instructions](docs/DEPLOYMENT.md). No deployment is automatic.

* [Architecture](docs/ARCHITECTURE.md) and [database](docs/DATABASE_DESIGN.md)
* [API](docs/API_REFERENCE.md), [authentication](docs/AUTHENTICATION.md) and [security](docs/SECURITY.md)
* [Test cases](TEST_CASES.md) and [executed results](TEST_RESULTS.txt)
