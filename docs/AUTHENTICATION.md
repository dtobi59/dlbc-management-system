# Authentication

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
