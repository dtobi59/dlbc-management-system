# V2 → V3 migration

## Before upgrading an existing Supabase database

1. Back up the entire database securely. Verify that restoration works on a staging database. The legacy state can contain private personal data and financial records; do not commit exports or database dumps to GitHub.
2. Stop all V2 API instances and prevent new writes for the migration and verification window. Do not run V2 and V3 concurrently: the old and new storage models do not synchronize.
3. Test the upgrade against a staging clone using the same schema and permissions as the target environment.
4. Configure `backend/.env` with the target database URL. Keep the database password on the backend only. Use a migration account authorized to create tables and revoke access from Supabase `anon` and `authenticated` roles.

From the `backend` directory in PowerShell:

```powershell
uv venv
uv pip install -r requirements.txt
uv run --no-project python -m alembic upgrade head
uv run --no-project python -m alembic current
uv run --no-project uvicorn main:app --reload
```

A new database receives empty tables and the existing three default weekly services. A V2 database is detected by the presence of `dlbc_portal_state`. Migration reads the singleton state record, copies each module to its relational tables, preserves the existing global version and existing `dlbc_profiles` rows, copies audit history, and checks a reconstructed snapshot against the old state. If any record cannot be represented without changing its values, migration fails rather than silently dropping data. The migration is transactional on PostgreSQL; SQLite test initialization also uses explicit transactions. The frozen V3 baseline is under `migrations/snapshots/v0001` and must not be modified for later schema revisions.

## Verification

Use the Supabase SQL Editor or a trusted database client. The following queries show counts only:

```sql
SELECT version FROM public.dlbc_revision WHERE id = 1;
SELECT count(*) FROM public.dlbc_people;
SELECT count(*) FROM public.dlbc_attendance;
SELECT count(*) FROM public.dlbc_offerings;
SELECT count(*) FROM public.dlbc_newcomers;
SELECT count(*) FROM public.dlbc_annual_plans;
SELECT count(*) FROM public.dlbc_rosters;
SELECT count(*) FROM public.dlbc_audit_logs;
```

Compare results with the secure pre-migration snapshot, verify user roles, authenticate with each role, and test the existing frontend flows. For a V2 upgrade, the old `dlbc_portal_state` row remains unchanged as a recovery copy; V3 writes only the new tables. Retain the copy privately only as long as needed for verification and approved retention requirements. Do not delete it before validating the backup and upgrade. The migration does not import data saved only in browser localStorage.

## Rollback and failures

Automatic downgrade is intentionally disabled: reversing the migration after accepting new V3 writes would otherwise lose those changes. If migration fails, inspect the errors in staging and correct the underlying data or permissions; do not bypass the round-trip validation. If rollback is necessary after cutover, stop V3, preserve a secure export of new changes, restore the verified pre-migration backup, and reconcile those new writes separately before resuming V2.

## Local PostgreSQL integration test

CI provisions a disposable PostgreSQL 16 database and runs `tests/test_postgres.py`. To run locally, point `DLBC_TEST_POSTGRES_URL` at a NEW EMPTY disposable PostgreSQL database using an account allowed to create roles. The test creates `anon` and `authenticated` roles if needed, seeds a synthetic V2 state, migrates it, checks RLS and revoked grants, and exercises the API. Never point this variable at a real Supabase database. The test intentionally leaves the disposable test schema in place; discard the test database after the run. Without the variable it is skipped.

## Failure rehearsal

The PostgreSQL fixture first attempts to import an incompatible synthetic field. It checks that failed DDL leaves only the original tables, verifies the source JSON, corrects the synthetic fixture and imports again. It checks the preserved profile and legacy copy, then verifies downgrade refusal and a subsequent write. This is not a disaster recovery exercise. Rehearse restoring a backup and reconciling changes separately in isolated staging before accepting production writes.
