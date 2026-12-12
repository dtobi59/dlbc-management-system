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
uv run --no-project uvicorn main:app --reload
```

The API initializes its two tables on first launch. Swagger: http://localhost:8000/docs ; health: http://localhost:8000/health . Use one API process for initial schema creation. The database user must be allowed to create tables and revoke access from Supabase's anon/authenticated roles. The application uses the trusted database connection; direct browser access to these tables is revoked and RLS enabled.

3. In Supabase Authentication > Users, create individual accounts. Copy their UUIDs. In SQL Editor, provision each account after the API has initialized tables:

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
npm install
npm run dev
```

Open http://localhost:5173. Click Special Entry and sign in with email/password. Click Refresh shared records to see changes by another browser. For annual theme/team inputs, leave the field to save. The UI blocks additional main-panel actions while a save is in flight. If a stale edit is rejected, refresh and re-enter it.

## Tests
```powershell
cd backend
uv run --no-project python -m pytest -q
```
21 API test instances passed in a local test environment using SQLite and injected identities; actual Supabase Auth, hosted PostgreSQL, npm build and browser flows have not been verified. See TEST_CASES.md.

## Architecture and limitations
- FastAPI uses a versioned module-document model (SQLAlchemy JSON in PostgreSQL), **not** the previously proposed normalized relational tables. This preserves React record shapes and supports a small installation; it serializes writes globally and is not suitable for large-scale workloads. Production evolution: normalized schemas, per-record APIs, migrations, pagination and location-scoped permissions.
- GET /state returns role-filtered records; PUT /modules/{module} checks current version, role, allowed changes and validation. Offering values are preserved when a user lacks access. Audit entries are generated server-side with authenticated names, but are module-level only, not a detailed immutable audit ledger.
- Analytics and CSV remain frontend computations. Public plans and roster names remain public as in the original UI. Restricted FA directory contact fields are redacted; public/usher member directory is omitted. Usher can append attendance/newcomers but not change existing records. No location-specific authorization yet.
- Duplicate attendance per date/location/service is rejected, which is an added rule; if multiple services share these keys, revise the rule. Attendance location/service must be nonempty. Data starts empty apart from weekly service defaults; there is no automatic browser data migration. Export existing records securely before changing systems.
- No live Supabase credentials were supplied. This is a runnable migration candidate, not a production-certified release. Validate all browser workflows, authentication and database security in a staging environment; implement retention, backups, privacy controls, and location permissions before using real church data. UI is based only on the supplied App.jsx; original surrounding project files were not provided.
