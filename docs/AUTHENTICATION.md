# Authentication

Head Pastors grant per-account permissions in User Management. Directory entries never create accounts or send invitations. The API checks the active profile on every authenticated request. Disabling access blocks portal requests while leaving the Supabase identity intact.

| Endpoint | Required access |
|---|---|
| POST /users | user.create invites a public member. Elevated roles also require user.assign_role. |
| GET /users | user.read lists profiles and enables the existing-account controls. |
| PATCH /users/{id} | user.update changes names, user.assign_role changes roles and user.deactivate disables or restores access. Only Head Pastors can grant permissions. |
| POST /users/{id}/reset | user.reset_password emails a link to the address held by Supabase. |
| PUT /me/password | A verified pending user submits their own password over HTTPS. The API forwards it to Supabase with the user's token. Disable request body logging. |

Delegated managers can administer ordinary members and ushers without management permissions. Only Head Pastors can assign Full Access or manage privileged accounts. Self-administration and changes to Head Pastor accounts are blocked. Provision Head Pastors separately. Pending profiles receive HTTP 428 on portal routes until password setup succeeds.

```mermaid
sequenceDiagram
    participant UI as React
    participant Auth as Supabase Auth
    participant API as FastAPI
    participant DB as PostgreSQL
    UI->>Auth: Sign in with email and password
    Auth-->>UI: Session
    UI->>API: Bearer access token
    API->>Auth: GET /auth/v1/user over HTTPS
    Auth-->>API: Verified user ID
    API->>DB: Look up profile by ID
    DB-->>API: Role and name
    API-->>UI: Filtered state or error
    Auth-->>UI: SDK session refresh event
    UI->>Auth: Sign out and discard portal state
```

Only the backend profile grants authority. A missing header selects public access. Invalid credentials return 401, missing or unsupported profiles return 403 and provider outages return 503. The SDK manages session persistence and refresh. Changing users remounts the portal. A failed sign-out can leave SDK storage behind. Clear site data before sharing a device. Previously issued access tokens can remain valid until expiry. Test expiry, multi-tab sign-out and revoked roles in staging.

Retain remote verification for compatibility with existing project signing modes. Local verification could reduce network latency after confirming asymmetric signing. Pin the project issuer, supported algorithms and intended audience, verify expiry and subject, cache only trusted project JWKS with bounded refresh for rotation, fail closed and keep profile lookup. Do not copy a signing secret into React. See [Supabase JWT guidance](https://supabase.com/docs/guides/auth/jwts).
