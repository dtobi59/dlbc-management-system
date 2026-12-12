# Relational database design — V3

All application tables use the `dlbc_` prefix. SQLAlchemy Core table definitions are in `backend/app/core/models.py`. PostgreSQL is the intended deployment target; SQLite is used for local automated tests.

| Table | Responsibility |
|---|---|
| `dlbc_profiles` | Supabase user UUID stored as text, display name and application role |
| `dlbc_revision` | Single global version used by existing bulk API |
| `dlbc_locations` | Shared location-name references |
| `dlbc_service_types` | Shared service-name references |
| `dlbc_units` | Shared church-unit names |
| `dlbc_people` | Worker/member records and contact fields |
| `dlbc_person_units` | Ordered worker/member-to-unit relationship |
| `dlbc_weekly_services` | Scheduled service names and times |
| `dlbc_attendance` | Service date, location, eight nonnegative attendance counts, recorder |
| `dlbc_offerings` | One offering record per attendance record, `NUMERIC(12,2)` |
| `dlbc_newcomers` | Visitor date, contact and follow-up fields, status and archive flag |
| `dlbc_annual_plans` | Annual theme and description |
| `dlbc_quarters` | Ordered quarter labels and teams belonging to a plan |
| `dlbc_activities` | Activities belonging to a quarter; execution status |
| `dlbc_notices` | Notices belonging to an annual plan |
| `dlbc_rosters` | Date, location and service type |
| `dlbc_roster_assignments` | Ordered time slots and assigned worker names |
| `dlbc_fa_policy` | Global Full Access edit policy |
| `dlbc_fa_restrictions` | Individual module restriction flags |
| `dlbc_audit_logs` | Application-generated audit events and actor identity where known |

`alembic_version` tracks database migrations. `dlbc_portal_state` is retained only when migrating an existing V2 database; it is not created in fresh databases and V3 does not read or write it after migration.

## Main relationships

```mermaid
erDiagram
    LOCATIONS |o--o{ PEOPLE : location
    PEOPLE ||--o{ PERSON_UNITS : membership
    UNITS ||--o{ PERSON_UNITS : unit
    LOCATIONS ||--o{ ATTENDANCE : location
    SERVICE_TYPES ||--o{ ATTENDANCE : service
    SERVICE_TYPES ||--o{ WEEKLY_SERVICES : schedule
    ATTENDANCE ||--|| OFFERINGS : amount
    LOCATIONS |o--o{ NEWCOMERS : location
    LOCATIONS ||--o{ ROSTERS : location
    SERVICE_TYPES ||--o{ ROSTERS : service
    ROSTERS ||--o{ ROSTER_ASSIGNMENTS : slots
    ANNUAL_PLANS ||--o{ QUARTERS : contains
    QUARTERS ||--o{ ACTIVITIES : contains
    ANNUAL_PLANS ||--o{ NOTICES : contains
```

A directory/newcomer location may be omitted. An attendance record requires a date, location and service. A case-insensitive unique index rejects duplicate date/location/service combinations; the application also checks Unicode case-folded names. Counts and offering amounts have database constraints. Parent/child tables use foreign keys and cascade deletion; the repository additionally deletes children explicitly before rewriting a module. Monetary amounts are fixed precision in storage and converted to JSON numbers for the existing frontend. Attendance aggregates and quarter are derived from source counts and date.

## Compatibility decisions

The original UI uses freely entered location, unit, service and worker labels. Locations, units and services use names as keys to preserve existing values, rather than inventing location IDs or merging names. Worker and follow-up labels remain text because the source accepts arbitrary names. Some optional date fields remain text (notably activity date ranges). Profile roles are separate from the informational directory accessRole; they are not inferred from a person's record. The unit join table preserves duplicates and ordering allowed by V2. Additional arbitrary JSON properties accepted by V2 are not accepted by V3; incompatible legacy data aborts migration rather than being silently lost. This is a normalized core schema, not a claim that every free-text field is fully normalized.

RLS and revoked `PUBLIC`, `anon`, `authenticated` table grants prevent direct browser access under those roles. These are deny-by-default tables accessed by a trusted backend; no browser CRUD policies or location-specific authorization have been introduced. The database owner retains administrative control. The revision and audit event are committed atomically with the module change. Audit records are not tamper-proof against database administrators.

## Integrity review

The attendance expression index enforces one session per date and lowercased location and service. Composite keys identify quarter children. Deleting a parent cascades to its dependent assignments, plan children, memberships or offering. Shared labels remain after removals. Revision, policy and audit are independent tables. The API validates roles independently of directory labels. The audit actor is historical text, not a cascading profile reference.

Check query plans before adding indexes to frequently rewritten tables. The current snapshot reads scan complete modules. PostgreSQL integration checks failed import rollback, profile and legacy data preservation, grants and the intentional downgrade refusal. A database owner can bypass RLS. Review inherited privileges and existing policies separately in staging.
