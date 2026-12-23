# DLBC Poland frontend

The portal uses React, Vite, Tailwind and Supabase Auth. Run commands from `frontend` with Node 22. Copy the public configuration keys from `.env.example` into `.env` and use the development API. Keep database and service role credentials on the server.

## Local checks

- `npm ci` installs the locked dependencies.
- `npm run dev` starts the portal.
- `npm run lint` checks JSX and undefined or unused references.
- `npx playwright install chromium --only-shell` installs the test browser.
- `npm test` exercises the browser flows with simulated API responses on port 5187. The workspace tests capture example desktop and mobile screens under `test-results`.
- `npm run build` produces static files in `dist`.
- `npm run format` formats source files.

## Code map

| Path inside src | Responsibility |
| --- | --- |
| App.jsx | Auth session lifecycle and remount on identity change |
| app/Shell.jsx | Section registry, role-aware navigation, loading and error states |
| app/PortalContext.jsx | Shared portal state and module write actions |
| app/useRecords.js | Session-aware requests, version checks, refresh and write conflicts |
| app/getPermissions.js | Frontend visibility rules. The backend authorizes each operation. |
| app/usePlan.js | Year and quarter selection shared by notices and plans |
| features | Overview, notices, services, rosters, plans, attendance, newcomers, analytics and directory |
| features/directory | Worker onboarding, people table, permissions and audit history |
| shared/records.js | Normalization, dates and attendance calculations |
| Accounts.jsx, WorkerPicker.jsx, Locations.jsx | Account controls, worker search and location controls |
| styles | Layout, overview, common controls, feedback and responsive rules |

## Adding a section

Register the section in `app/Shell.jsx` with a stable ID, label, icon, component and visibility rule. Load non-overview sections with React.lazy. Read shared state through usePortal and keep form drafts inside the feature. The shell retains visited sections while switching tabs and discards them when access is removed or the signed-in identity changes. A full reload clears unsaved drafts.

Await the relevant module write before resetting form fields. Keep the existing backend revision contract. Use an authenticated API action for operations such as inviting a worker or adding an approved location. Add browser coverage for permitted and restricted roles, mobile and desktop layouts, and failure recovery.
