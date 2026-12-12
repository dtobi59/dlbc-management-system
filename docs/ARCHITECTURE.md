# Backend architecture — V3

The project remains a modular monolith with the existing React client, FastAPI, Supabase Auth and PostgreSQL. Version 3 replaces the persisted portal JSON document with relational tables while retaining the existing API contract.

Request flow: React → portal router → authenticated identity → portal service → permission checks and domain validation → repository → relational SQLAlchemy Core models → PostgreSQL. The state revision and audit entries are written in the same transaction.

- `app/main.py`: application factory and composition root.
- `app/core/models.py`: relational table definitions, primary and foreign keys, indexes and constraints.
- `app/core/database.py`: connection handling; SQLite test migration; PostgreSQL migration verification.
- `app/modules/portal/relational.py`: mapping between relational rows and the existing React record shapes.
- `app/modules/portal/repository.py`: transaction-scoped reads, version check, changed-module writes and append-only application audit events.
- `app/modules/auth/`: Supabase session lookup and server-side profile resolution.
- `app/modules/directory/`, `attendance/`, `newcomers/`, `services/`, `rosters/`, `strategic_plans/`: business validation.
- `migrations/`: Alembic baseline, data migration and frozen migration snapshot.

## Compatibility

GET /health, GET /state, PUT /modules/{module} remain unchanged. The frontend is byte-for-byte unchanged from V2. A global revision row serializes all module writes; PostgreSQL reads take a shared row lock, and SQLite tests use explicit transactions. Each update replaces the rows of the changed module and appends any new audit event, not the entire database. Ordering is maintained with position columns. No active module data is persisted as a JSON document.

## Deferred changes

Independent per-record domain APIs and CRUD repositories, ORM entity mappings, pagination, location-level authorization, detailed immutable audit storage, and component-level frontend refactoring remain outstanding. Analytics remain in the browser. Roster names and plans retain their existing visibility; review these rules before production. A global lock and bulk replacement limit scalability. The retained legacy backup table must not be used by V3 or exposed directly to browsers. See DATABASE_DESIGN.md and MIGRATION.md.
