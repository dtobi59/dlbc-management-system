# Test cases derived from App.jsx

| ID | Scenario | Expected | Status |
|---|---|---|---|
| T01 | Health | Healthy database response | Passed |
| T02 | Attendance create | Counts and quarter recomputed; actor from identity | Passed |
| T03–08 | Negative/fractional/boolean counts, bad date, negative/overprecision offering | 422 | Passed (6 cases) |
| T09 | Duplicate attendance | 409 | Passed |
| T10 | Usher creates attendance with offering | Create allowed; offering hidden and not stored | Passed |
| T11 | Usher edits/deletes attendance | 403 | Passed |
| T12 | Public reads/writes | Private records hidden; write denied | Passed |
| T13 | FA executes plan, edits theme | Status allowed; theme denied | Passed |
| T14 | HP toggles FA rights | FA cannot modify policy; module restrictions enforced | Passed |
| T15 | FA edits attendance without offering permission | Existing offering preserved | Passed |
| T16 | Newcomer register/archive/restore/delete | Usher create; HP manages lifecycle | Passed |
| T17 | Member classification | Member accessRole forced to member | Passed |
| T18 | Roster create/edit/delete | Assignments persisted | Passed |
| T19 | Weekly service editing | Schedule persisted | Passed |
| T20 | Stale write / audit | 409; authenticated audit actor | Passed |
| T21 | Anonymous and malformed authorization | Public access; malformed header 401 | Passed |

## Manual acceptance / integration cases (not executed)
- Actual Supabase login for each role; expired/revoked token; sign-out; unprovisioned account; direct DB REST access denied.
- Directory search, category switch, edit, CSV export and restricted contact visibility.
- Attendance daily/monthly view, all gender/category counts, growth charts, location/service filters and offering visibility.
- Newcomer monthly/quarterly filters; archive and restore; follow-up fields.
- Annual theme, custom quarters, notices and execution state; field blur persistence.
- Roster builder, worker autocomplete, week/month/program filters.
- Two browser sessions: refresh, edit collision, permission revocation and rejected requests.
- Restart against hosted Supabase and verify persistence; browser visual comparison and responsive layout.

Historical V2 source mapping (line numbers have shifted): App.jsx permission functions around 288–350; newcomer handlers 570–609; directory 635–705; plans 731–859; attendance 861–960; rosters after 960. API tests use temporary SQLite files and dependency overrides, not real identity tokens.

## V3 regression groups

| Source | Assertions |
|---|---|
| test_relational.py | Fresh initialization, legacy equality, ordering, foreign keys, rollback and monetary constraints |
| test_postgres.py | Transactional import, downgrade refusal, roles and grants, preserved copy, post-upgrade write |
| test_hardening.py | Invalid envelope, concurrent version winner, filtered queries, audit permission and database outage |
| test_auth_security.py | Simulated provider failures, malformed bearer, role removal, untrusted metadata, ordering, CORS and throttling |
| frontend/tests/portal.spec.js | Synthetic Chromium sessions, public modal at 390 and 1280 pixels, exit and expiry |
| backend/locustfile.py | Read-only synthetic public state and readiness mix |

Playwright intercepts API and provider traffic. It does not certify live login, all module workflows, browser compatibility or accessibility. Manual checks above remain required.
