-- DLBC V3 | testing catalog | schema reference only. Use Alembic for migration.

-- No rows, owners, Supabase internals or profile provisioning.

-- Legacy and Alembic tables included for comparison. Not a restore script.

SET search_path TO public;

CREATE TABLE public.dlbc_profiles (
  "id" character varying NOT NULL,
  "name" character varying NOT NULL,
  "role" character varying NOT NULL,
  CONSTRAINT "dlbc_profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_profiles FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_revision (
  "id" integer NOT NULL,
  "version" bigint NOT NULL,
  CONSTRAINT "dlbc_revision_id_check" CHECK ((id = 1)),
  CONSTRAINT "dlbc_revision_pkey" PRIMARY KEY (id),
  CONSTRAINT "dlbc_revision_version_check" CHECK ((version >= 0))
);

ALTER TABLE public.dlbc_revision ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_revision FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_locations (
  "name" text NOT NULL,
  CONSTRAINT "dlbc_locations_pkey" PRIMARY KEY (name)
);

ALTER TABLE public.dlbc_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_locations FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_service_types (
  "name" text NOT NULL,
  CONSTRAINT "dlbc_service_types_pkey" PRIMARY KEY (name)
);

ALTER TABLE public.dlbc_service_types ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_service_types FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_units (
  "name" text NOT NULL,
  CONSTRAINT "dlbc_units_pkey" PRIMARY KEY (name)
);

ALTER TABLE public.dlbc_units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_units FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_people (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "category" text NOT NULL,
  "fullName" text NOT NULL,
  "title" text,
  "phone" text,
  "address" text,
  "emergencyName" text,
  "emergencyPhone" text,
  "accessRole" text,
  "joinDate" text,
  "status" text,
  "location" text,
  CONSTRAINT "dlbc_people_category_check" CHECK ((category = ANY (ARRAY['Worker'::text, 'Member'::text]))),
  CONSTRAINT "dlbc_people_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_people ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_people FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_person_units (
  "person_id" text NOT NULL,
  "position" integer NOT NULL,
  "unit" text NOT NULL,
  CONSTRAINT "dlbc_person_units_pkey" PRIMARY KEY (person_id, "position")
);

ALTER TABLE public.dlbc_person_units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_person_units FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_weekly_services (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "name" text NOT NULL,
  "schedule" text NOT NULL,
  CONSTRAINT "dlbc_weekly_services_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_weekly_services ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_weekly_services FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_attendance (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "date" date NOT NULL,
  "location" text NOT NULL,
  "serviceType" text NOT NULL,
  "adultMale" bigint NOT NULL,
  "adultFemale" bigint NOT NULL,
  "youthBoys" bigint NOT NULL,
  "youthGirls" bigint NOT NULL,
  "childrenBoys" bigint NOT NULL,
  "childrenGirls" bigint NOT NULL,
  "visitorMale" bigint NOT NULL,
  "visitorFemale" bigint NOT NULL,
  "recordedBy" text NOT NULL,
  CONSTRAINT "dlbc_attendance_adultFemale_check" CHECK (("adultFemale" >= 0)),
  CONSTRAINT "dlbc_attendance_adultMale_check" CHECK (("adultMale" >= 0)),
  CONSTRAINT "dlbc_attendance_childrenBoys_check" CHECK (("childrenBoys" >= 0)),
  CONSTRAINT "dlbc_attendance_childrenGirls_check" CHECK (("childrenGirls" >= 0)),
  CONSTRAINT "dlbc_attendance_pkey" PRIMARY KEY (id),
  CONSTRAINT "dlbc_attendance_visitorFemale_check" CHECK (("visitorFemale" >= 0)),
  CONSTRAINT "dlbc_attendance_visitorMale_check" CHECK (("visitorMale" >= 0)),
  CONSTRAINT "dlbc_attendance_youthBoys_check" CHECK (("youthBoys" >= 0)),
  CONSTRAINT "dlbc_attendance_youthGirls_check" CHECK (("youthGirls" >= 0))
);

CREATE UNIQUE INDEX dlbc_attendance_session_unique ON public.dlbc_attendance USING btree (date, lower(location), lower("serviceType"));

ALTER TABLE public.dlbc_attendance ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_attendance FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_offerings (
  "attendance_id" text NOT NULL,
  "amount_pln" numeric(12,2) NOT NULL,
  CONSTRAINT "dlbc_offerings_amount_pln_check" CHECK (((amount_pln >= (0)::numeric) AND (amount_pln <= (100000000)::numeric))),
  CONSTRAINT "dlbc_offerings_pkey" PRIMARY KEY (attendance_id)
);

ALTER TABLE public.dlbc_offerings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_offerings FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_newcomers (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "fullName" text NOT NULL,
  "visitDate" date NOT NULL,
  "status" text NOT NULL,
  "archived" boolean NOT NULL,
  "location" text,
  "phone" text,
  "invitedBy" text,
  "assignedFollowUp" text,
  "notes" text,
  CONSTRAINT "dlbc_newcomers_pkey" PRIMARY KEY (id),
  CONSTRAINT "dlbc_newcomers_status_check" CHECK ((status = ANY (ARRAY['First-Timer'::text, 'Second Visit'::text, 'Established'::text])))
);

ALTER TABLE public.dlbc_newcomers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_newcomers FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_annual_plans (
  "year" text NOT NULL,
  "position" integer NOT NULL,
  "theme" text,
  "bibleReference" text,
  "themeDescription" text,
  CONSTRAINT "dlbc_annual_plans_pkey" PRIMARY KEY (year)
);

ALTER TABLE public.dlbc_annual_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_annual_plans FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_quarters (
  "year" text NOT NULL,
  "label" text NOT NULL,
  "position" integer NOT NULL,
  "team" text,
  CONSTRAINT "dlbc_quarters_pkey" PRIMARY KEY (year, label)
);

ALTER TABLE public.dlbc_quarters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_quarters FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_activities (
  "year" text NOT NULL,
  "quarter" text NOT NULL,
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "activity" text NOT NULL,
  "date" text,
  "target" text,
  "description" text,
  "executionStatus" text NOT NULL,
  CONSTRAINT "dlbc_activities_executionStatus_check" CHECK (("executionStatus" = ANY (ARRAY['executed'::text, 'not_executed'::text]))),
  CONSTRAINT "dlbc_activities_pkey" PRIMARY KEY (year, quarter, id)
);

ALTER TABLE public.dlbc_activities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_activities FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_notices (
  "year" text NOT NULL,
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "title" text NOT NULL,
  "date" text,
  "audience" text,
  "priority" text,
  "body" text,
  CONSTRAINT "dlbc_notices_pkey" PRIMARY KEY (year, id)
);

ALTER TABLE public.dlbc_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_notices FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_rosters (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "date" date NOT NULL,
  "location" text NOT NULL,
  "serviceType" text NOT NULL,
  CONSTRAINT "dlbc_rosters_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_rosters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_rosters FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_roster_assignments (
  "roster_id" text NOT NULL,
  "position" integer NOT NULL,
  "time" text NOT NULL,
  "slot" text NOT NULL,
  "worker" text NOT NULL,
  CONSTRAINT "dlbc_roster_assignments_pkey" PRIMARY KEY (roster_id, "position")
);

ALTER TABLE public.dlbc_roster_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_roster_assignments FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_fa_policy (
  "id" integer NOT NULL,
  "can_edit" boolean NOT NULL,
  CONSTRAINT "dlbc_fa_policy_id_check" CHECK ((id = 1)),
  CONSTRAINT "dlbc_fa_policy_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_fa_policy ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_fa_policy FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_fa_restrictions (
  "module" text NOT NULL,
  "restricted" boolean NOT NULL,
  CONSTRAINT "dlbc_fa_restrictions_pkey" PRIMARY KEY (module)
);

ALTER TABLE public.dlbc_fa_restrictions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_fa_restrictions FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_audit_logs (
  "id" text NOT NULL,
  "position" integer NOT NULL,
  "actorId" text,
  "timestamp" text NOT NULL,
  "actorName" text NOT NULL,
  "actorRole" text NOT NULL,
  "actorRoleLabel" text NOT NULL,
  "action" text NOT NULL,
  "moduleName" text NOT NULL,
  "targetLabel" text NOT NULL,
  "details" text NOT NULL,
  CONSTRAINT "dlbc_audit_logs_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_audit_logs FROM PUBLIC, anon, authenticated;

CREATE TABLE public.alembic_version (
  "version_num" character varying(32) NOT NULL,
  CONSTRAINT "alembic_version_pkc" PRIMARY KEY (version_num)
);

ALTER TABLE public.alembic_version ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.alembic_version FROM PUBLIC, anon, authenticated;

CREATE TABLE public.dlbc_portal_state (
  "id" integer NOT NULL,
  "version" integer NOT NULL,
  "data" json NOT NULL,
  CONSTRAINT "dlbc_portal_state_pkey" PRIMARY KEY (id)
);

ALTER TABLE public.dlbc_portal_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.dlbc_portal_state FROM PUBLIC, anon, authenticated;

ALTER TABLE public.dlbc_people ADD CONSTRAINT "dlbc_people_location_fkey" FOREIGN KEY (location) REFERENCES dlbc_locations(name);

ALTER TABLE public.dlbc_person_units ADD CONSTRAINT "dlbc_person_units_person_id_fkey" FOREIGN KEY (person_id) REFERENCES dlbc_people(id) ON DELETE CASCADE;

ALTER TABLE public.dlbc_person_units ADD CONSTRAINT "dlbc_person_units_unit_fkey" FOREIGN KEY (unit) REFERENCES dlbc_units(name);

ALTER TABLE public.dlbc_weekly_services ADD CONSTRAINT "dlbc_weekly_services_name_fkey" FOREIGN KEY (name) REFERENCES dlbc_service_types(name);

ALTER TABLE public.dlbc_attendance ADD CONSTRAINT "dlbc_attendance_location_fkey" FOREIGN KEY (location) REFERENCES dlbc_locations(name);

ALTER TABLE public.dlbc_attendance ADD CONSTRAINT "dlbc_attendance_serviceType_fkey" FOREIGN KEY ("serviceType") REFERENCES dlbc_service_types(name);

ALTER TABLE public.dlbc_offerings ADD CONSTRAINT "dlbc_offerings_attendance_id_fkey" FOREIGN KEY (attendance_id) REFERENCES dlbc_attendance(id) ON DELETE CASCADE;

ALTER TABLE public.dlbc_newcomers ADD CONSTRAINT "dlbc_newcomers_location_fkey" FOREIGN KEY (location) REFERENCES dlbc_locations(name);

ALTER TABLE public.dlbc_quarters ADD CONSTRAINT "dlbc_quarters_year_fkey" FOREIGN KEY (year) REFERENCES dlbc_annual_plans(year) ON DELETE CASCADE;

ALTER TABLE public.dlbc_activities ADD CONSTRAINT "dlbc_activities_year_quarter_fkey" FOREIGN KEY (year, quarter) REFERENCES dlbc_quarters(year, label) ON DELETE CASCADE;

ALTER TABLE public.dlbc_notices ADD CONSTRAINT "dlbc_notices_year_fkey" FOREIGN KEY (year) REFERENCES dlbc_annual_plans(year) ON DELETE CASCADE;

ALTER TABLE public.dlbc_rosters ADD CONSTRAINT "dlbc_rosters_location_fkey" FOREIGN KEY (location) REFERENCES dlbc_locations(name);

ALTER TABLE public.dlbc_rosters ADD CONSTRAINT "dlbc_rosters_serviceType_fkey" FOREIGN KEY ("serviceType") REFERENCES dlbc_service_types(name);

ALTER TABLE public.dlbc_roster_assignments ADD CONSTRAINT "dlbc_roster_assignments_roster_id_fkey" FOREIGN KEY (roster_id) REFERENCES dlbc_rosters(id) ON DELETE CASCADE;
