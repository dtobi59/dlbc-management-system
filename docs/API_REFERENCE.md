# HTTP API

Use JSON and an optional Supabase bearer token. Responses contain private data and must never be cached.

| Route | Access and response |
|---|---|
| GET /live | Process alive |
| GET /health | Compatibility database ping |
| GET /ready | Checks the singleton revision row. Database errors return 503 |
| GET /state | Returns version, actor and role-filtered data. Anonymous callers get public state |
| GET /audit?limit=50&offset=0 | Head pastor only. Newest first, 1 to 100 items. Offsets can shift during writes |
| PUT /modules/{module} | Send the complete module in value and integer version from the latest state. Returns refreshed state |

Modules are people, newcomers, attendance, weeklyServices, rosters, plansByYear and faPolicy. Only the head pastor changes policy. Full access follows edit flags and can update execution status without general edit rights. Restricted directory contacts are blanked. Hidden offerings are preserved on edits. Ushers can add attendance and newcomers, retaining existing rows. Audit entries cannot be submitted as a module.

Example request to replace the weekly schedule on a synthetic version-zero database:

```json
{"version":0,"value":[{"id":"s","name":"Example","schedule":"Sunday"}]}
```

Errors use detail. Handle 401 by reauthentication, 403 by checking provisioning and permissions, 404 for unknown modules, 409 by reloading and reconciling, 422 by correcting the request, 429 by waiting and 503 by checking dependencies. Never retry a write blindly. The compatibility snapshot includes all authorized rows. Audit pagination is additive.
