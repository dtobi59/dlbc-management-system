# Production review at d3884e7

**Hold release.** Static review of V3 and its V2 parent, local synthetic tests and the deployment checklist serve different purposes. No production data was inspected. Severity reflects potential impact, not evidence of exploitation.

| Priority | Finding | Resolution and acceptance evidence |
|---|---|---|
| Critical privacy decision | Anonymous state includes assigned worker names, notices and plan text. Ushers see newcomer contacts across locations. This matches documented behavior but can reveal affiliation. | Require controller approval before publishing. Until approved keep the site private with synthetic records. Consider role-specific projections and assigned locations after agreement. |
| High | Logout can leave private form state or late API results in memory. | Reset the whole React tree at session boundaries, test with delayed responses and failed refresh. |
| High | Bulk authorization happens after reading private data. Usher comparisons by ID permit reordering. Auth outages look like invalid tokens and malformed upstream replies can raise exceptions. | Deny disallowed roles before loading, preserve relative order, validate Supabase responses and test failures. |
| High | Default validation responses can echo submitted fields. Database exceptions may include bound values. Unbounded public requests reconstruct all modules. | Suppress inputs, hide SQL parameters, cap request rate, project public state and set edge body limits. |
| High | README describes automatic V2 setup. CI omits the documented PostgreSQL test. | Require Alembic before startup, rehearse restore and enable disposable PostgreSQL CI. |
| Medium | Every write serializes on one revision, queries references per row, rewrites a module and reloads state. Audit history grows without bound. | Batch references, benchmark synthetic workloads, add bounded audit reads and retain bulk compatibility. |
| Medium | App.jsx combines navigation, analysis, forms and session lifecycle. No browser tests. | Separate session handling and add browser regression tests before wider refactoring. |
| Low | backend/app.py duplicates V2. main.py imports the package factory and tests import its exports. No tracked launcher references the file. | Verify import path at runtime and remove obsolete module. Preserve frozen migration snapshots. |

## Architecture and release gates

The active relational schema, SQLAlchemy Core transactions, Supabase profile roles and API shape match the V3 design. Directory role labels grant no permissions. The global version prevents stale writes. Preserve offering redaction, plan execution rights and append-only usher entry. Retained V2 data and backups need their own retention deadlines.

Before release verify real role provisioning, token lifecycle, provider outage handling, browser isolation, direct database access denial, backup restoration and expected peak load in staging. Record controller decisions, incident owner and retention periods. No automatic downgrade is available. See the final test record for executed checks.

## Remediation review

The table above records the initial audit. The release remains on hold for the public visibility decision, staging checks and operational sign-off.

| Commit | Verified change |
|---|---|
| a416d5e | Retired duplicate V2 entry point, isolated public reads, batched reference lookups, added strict envelopes and paginated audit access |
| 72cfd0e | Provider error classification, usher order protection, exact origin checks and bounded process-local throttling |
| 2fce7e8 | PostgreSQL rollback and legacy preservation tests |
| 2ee9494 and 11dc32b | React session reset and synthetic browser and role tests |
| 4830fcf | Readiness, liveness and local read benchmark |
| 0335581 | Automated PostgreSQL, Chromium, Ruff, mypy and advisory checks |

The local container smoke test at 654f7d0 verified the public React flow against a newly migrated database. It did not authenticate against Supabase.

Remaining engineering limits include global write serialization, reference table scans, full module rewrites, unbounded authorized snapshot size, a large React bundle and provider round trips. Set gateway payload limits before exposure. Test identities and recovery procedures in a separate environment. [Test results](../TEST_RESULTS.txt) record scope and limitations.
