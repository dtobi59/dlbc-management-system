"""Relational persistence schema (SQLAlchemy 2.0 Core)."""

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    MetaData,
    Numeric,
    Table,
    Text,
    false,
    func,
    true,
)

metadata = MetaData()


def table(name, *columns):
    return Table("dlbc_" + name, metadata, *columns)


def pk(name="id"):
    return Column(name, Text, primary_key=True)


def txt(name, required=False):
    return Column(name, Text, nullable=not required)


def pos():
    return Column("position", Integer, nullable=False)


profiles = table(
    "profiles",
    pk(),
    txt("name", True),
    txt("role", True),
    Column("permissions", JSON, nullable=False, server_default="[]"),
    Column("active", Boolean, nullable=False, server_default=true()),
    Column("pending", Boolean, nullable=False, server_default=false()),
)
revision = table(
    "revision",
    Column("id", Integer, primary_key=True),
    Column("version", BigInteger, nullable=False),
    CheckConstraint("id = 1"),
    CheckConstraint("version >= 0"),
)
locations = table(
    "locations",
    pk("name"),
    Column("approved", Boolean, nullable=False, server_default=false()),
)
service_types = table("service_types", pk("name"))
units = table("units", pk("name"))
people = table(
    "people",
    pk(),
    pos(),
    Column("email", Text, unique=True),
    Column("profileId", Text, ForeignKey("dlbc_profiles.id"), unique=True),
    txt("category", True),
    txt("fullName", True),
    *[
        txt(k)
        for k in (
            "title",
            "phone",
            "address",
            "emergencyName",
            "emergencyPhone",
            "accessRole",
            "joinDate",
            "status",
        )
    ],
    Column("location", Text, ForeignKey("dlbc_locations.name")),
    CheckConstraint("category IN ('Worker','Member')"),
)
person_units = table(
    "person_units",
    Column(
        "person_id",
        Text,
        ForeignKey("dlbc_people.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("position", Integer, primary_key=True),
    Column("unit", Text, ForeignKey("dlbc_units.name"), nullable=False),
)
weekly_services = table(
    "weekly_services",
    pk(),
    pos(),
    Column("name", Text, ForeignKey("dlbc_service_types.name"), nullable=False),
    txt("schedule", True),
)
counts = (
    "adultMale",
    "adultFemale",
    "youthBoys",
    "youthGirls",
    "childrenBoys",
    "childrenGirls",
    "visitorMale",
    "visitorFemale",
)
attendance = table(
    "attendance",
    pk(),
    pos(),
    Column("date", Date, nullable=False),
    Column("location", Text, ForeignKey("dlbc_locations.name"), nullable=False),
    Column("serviceType", Text, ForeignKey("dlbc_service_types.name"), nullable=False),
    *[Column(k, BigInteger, nullable=False) for k in counts],
    txt("recordedBy", True),
    *[CheckConstraint(f'"{k}" >= 0') for k in counts],
)
Index(
    "dlbc_attendance_session_unique",
    attendance.c.date,
    func.lower(attendance.c.location),
    func.lower(attendance.c.serviceType),
    unique=True,
)
offerings = table(
    "offerings",
    Column(
        "attendance_id",
        Text,
        ForeignKey("dlbc_attendance.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("amount_pln", Numeric(12, 2), nullable=False),
    CheckConstraint("amount_pln >= 0 AND amount_pln <= 100000000"),
)
newcomers = table(
    "newcomers",
    pk(),
    pos(),
    txt("fullName", True),
    Column("visitDate", Date, nullable=False),
    txt("status", True),
    Column("archived", Boolean, nullable=False),
    Column("location", Text, ForeignKey("dlbc_locations.name")),
    *[txt(k) for k in ("phone", "invitedBy", "assignedFollowUp", "notes")],
    CheckConstraint("status IN ('First-Timer','Second Visit','Established')"),
)
plans = table(
    "annual_plans",
    pk("year"),
    pos(),
    txt("theme"),
    txt("bibleReference"),
    txt("themeDescription"),
)
quarters = table(
    "quarters",
    Column(
        "year",
        Text,
        ForeignKey("dlbc_annual_plans.year", ondelete="CASCADE"),
        primary_key=True,
    ),
    pk("label"),
    pos(),
    txt("team"),
)
activities = table(
    "activities",
    pk("year"),
    pk("quarter"),
    pk(),
    pos(),
    txt("activity", True),
    *[txt(k) for k in ("date", "target", "description")],
    txt("executionStatus", True),
    ForeignKeyConstraint(
        ["year", "quarter"],
        ["dlbc_quarters.year", "dlbc_quarters.label"],
        ondelete="CASCADE",
    ),
    CheckConstraint("\"executionStatus\" IN ('executed','not_executed')"),
)
notices = table(
    "notices",
    Column(
        "year",
        Text,
        ForeignKey("dlbc_annual_plans.year", ondelete="CASCADE"),
        primary_key=True,
    ),
    pk(),
    pos(),
    txt("title", True),
    *[txt(k) for k in ("date", "audience", "priority", "body")],
)
rosters = table(
    "rosters",
    pk(),
    pos(),
    Column("date", Date, nullable=False),
    Column("location", Text, ForeignKey("dlbc_locations.name"), nullable=False),
    Column("serviceType", Text, ForeignKey("dlbc_service_types.name"), nullable=False),
)
assignments = table(
    "roster_assignments",
    Column(
        "roster_id",
        Text,
        ForeignKey("dlbc_rosters.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column("position", Integer, primary_key=True),
    *[txt(k, True) for k in ("time", "slot", "worker")],
)
policy = table(
    "fa_policy",
    Column("id", Integer, primary_key=True),
    Column("can_edit", Boolean, nullable=False),
    CheckConstraint("id = 1"),
)
restrictions = table(
    "fa_restrictions", pk("module"), Column("restricted", Boolean, nullable=False)
)
audit = table(
    "audit_logs",
    pk(),
    pos(),
    txt("actorId"),
    *[
        txt(k, True)
        for k in (
            "timestamp",
            "actorName",
            "actorRole",
            "actorRoleLabel",
            "action",
            "moduleName",
            "targetLabel",
            "details",
        )
    ],
)
