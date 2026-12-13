# ApplyFlow

**Internship and Job Application Management System**

ApplyFlow gives a single job seeker one place to track submissions, recruitment stages and follow-up dates.

![Dashboard with eight fictional applications](docs/dashboard.png)

## Quick start for local development

From the applyflow folder, use Node 22.23 or later in the 22 series and npm 10.

```sh
npm ci
npm run dev:local
```

Open http://127.0.0.1:5218 and stop the app with Ctrl+C. This starts Vite, Express and a loopback-only MongoDB instance. It ignores Atlas settings and saves records in `~/.applyflow/data`. Keep this folder private. The first run may download MongoDB. On Linux Mint, try `MONGOMS_DISTRO=ubuntu-24.04 npm run dev:local` or set MONGOMS_SYSTEM_BINARY to a trusted local mongod executable. Use the separate server instructions below for Atlas and the seed commands.

## Problem statement

Application details often end up scattered across emails and job portals. This makes it easy to miss a follow-up or lose track of which companies have replied.

## Key features

- View six summary counts, all six stages in a distribution chart, 7/14/30-day application activity, recent submissions and reminders.
- Create, inspect, edit and confirm deletion of applications. Open a company name to see the complete record.
- Combine company or role search with stage and job type filters. Sort by name or date in either direction.
- See overdue and upcoming reminders. Edit a follow-up date or clear it to remove the reminder.
- Use a collapsible mobile menu and a compact list on small screens.

## Typical workflow

1. Choose **Add application**, enter the company, role and application date, then add an optional follow-up.
2. Search **My Applications** by company or role. Filter by stage or job type and open a company to view its details.
3. Edit the stage after an assessment or interview. Use **Follow-ups** to reschedule or clear a reminder.
4. Check dashboard totals and activity. To remove a record, choose **Delete** and confirm the company and role.

## Technology stack and architecture

The Vite client uses JavaScript, React, React Router, React Bootstrap, Bootstrap 5, Axios, Recharts and Lucide. The Node.js API uses Express 5, Helmet, CORS and Mongoose. MongoDB Atlas provides cloud persistence. Local development can use a separate MongoDB instance.

React loads the list and dashboard via Axios and refreshes both after mutations. Express routes call controllers that validate allowed fields and save Mongoose documents. A MongoDB aggregation groups statistics and reminders. The client and server share validation functions. Date-only inputs are stored at UTC midnight. The dashboard sends the browser's local calendar day for the overdue cutoff.

## Folder structure

```text
applyflow/
├── client/
│   ├── src/             React pages, editor, records, API and styles
│   ├── vite.config.js
│   └── vercel.json
├── server/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── app.js           Middleware and routing
│   ├── connect.js       Database connection
│   ├── server.js        HTTP entry point
│   └── seed.js
├── docs/                Browser screenshots
├── shared.js            Validation and enums
├── ui-test.js           Browser integration suite
└── package.json         npm workspaces
```

## Database schema

The Application model writes to applyflow.applications.

| Fields | Type and constraints |
| --- | --- |
| companyName, role | Required trimmed strings, up to 150 characters |
| jobType | Internship (default), Full-time or Part-time |
| location | Optional string, 150 characters |
| appliedDate | Required indexed date |
| status | Applied (default), Assessment, Shortlisted, Interview, Selected or Rejected |
| followUpDate | Optional indexed date on or after appliedDate |
| recruiterEmail | Optional email, 254 characters |
| applicationUrl | Optional HTTP or HTTPS URL, 2,048 characters |
| notes | Optional text, 5,000 characters |
| createdAt, updatedAt | Automatic Mongoose timestamps |

## API documentation

Use JSON request bodies and YYYY-MM-DD for dates. Responses include success and message, plus data on success. Invalid input or IDs return 400, missing resources 404, version conflicts 409, oversized requests 413 and internal failures 500.

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/applications | All records by descending application date |
| POST | /api/applications | Create a record, HTTP 201 |
| GET | /api/applications/:id | One record |
| PUT | /api/applications/:id | Update supplied fields, including status. Set followUpDate to null to clear it |
| DELETE | /api/applications/:id | Delete only this record |
| GET | /api/applications/stats | Total, counts by status and type, five recent records, daily activity, overdue and upcoming lists. Optional today=YYYY-MM-DD defaults to UTC today |

Example request against the local API

```sh
curl -X POST http://localhost:5000/api/applications \
  -H 'Content-Type: application/json' \
  -d '{"companyName":"Example Studio","role":"Design Intern","appliedDate":"2026-12-01"}'
```

## Setup with an external MongoDB server

Use Node.js 22.23 or newer in the Node 22 series, npm 10 and a MongoDB Atlas cluster or running local MongoDB. Run all commands from the repository root.

```sh
npm ci
cp server/.env.example server/.env
cp client/.env.example client/.env
```

## Environment configuration

| File | Variable | Value |
| --- | --- | --- |
| server/.env | MONGODB_URI | Required Atlas connection URI or mongodb://127.0.0.1:27017/applyflow for local development |
| server/.env | PORT | Defaults to 5000 |
| server/.env | CLIENT_ORIGIN | Exact client origin without a trailing slash, default http://localhost:5173 |
| client/.env | VITE_API_URL | Public API base including /api without a trailing slash, default http://localhost:5000/api |

Replace the server placeholder with the Atlas driver URI. Use a database user with read/write access to applyflow, percent-encode credentials and allow the server IP in Atlas network access. The server explicitly selects applyflow. Keep secrets out of Vite variables and Git.

## Run with an external MongoDB server

Run `npm run check:db -w server` first. This pings the configured database and checks read access without printing credentials or records. For a single-command launch with the configured server database, run `npm run dev:atlas` and open http://127.0.0.1:5219. This starts the API on a dynamic loopback port and configures Vite automatically. The Atlas and local modes use separate databases.

Alternatively, start the API in one terminal and Vite in another.

```sh
npm run dev -w server
```

```sh
npm run dev -w client
```

Open http://localhost:5173. A fresh database starts empty.

### Production configuration

Keep the repository root available to both services for shared.js and the lockfile. For a Render Node service use `npm ci --omit=dev` and `npm start`, configure the server variables and use the host-provided port. For Vercel select client as the project root, include source files outside that directory, use the Vite preset with output dist and set VITE_API_URL before building. The rewrite supports direct navigation. Set CLIENT_ORIGIN to the frontend origin. Protect access at the hosting layer before storing private information. Public hosting has not been verified.

## Sample data setup

```sh
npm run seed -w server
npm run seed -w server -- --clear
```

The first command inserts eight fictional applications with dates relative to the seed machine's local day. Fixed IDs prevent duplicates on repeat runs. The second command deletes only those reserved IDs, including edited samples. Check the configured database before clearing. Refresh the browser after seeding.

### Deployment checklist

1. Install with `npm ci` at the workspace root. Use `npm start` for the API. Configure MONGODB_URI and CLIENT_ORIGIN on the server.
2. Set VITE_API_URL before building. Run `npm run build` and serve `client/dist` with SPA fallback to index.html.
3. Protect the frontend and API with access controls before exposing records. CORS alone leaves the API accessible to other clients.
4. Configure the API readiness probe at `GET /api/health`. It returns 200 after a database ping or 503 if unavailable.
5. On a private staging instance, check direct navigation to /applications, then create, edit and delete a fictional record. Confirm that the dashboard and reminders update.

## Testing instructions

```sh
npm test
npm run test:ui
npm run test:local
npm run build
```

The Node test runner and Supertest exercise CRUD, validation, invalid and missing IDs, deletion isolation and aggregation. The Playwright Core suite runs Vite, Express and Chromium, checks database writes directly, exercises error recovery, empty states, filters, sorting, mobile creation, reminders, edits and deletion, and checks narrow screens. Set UPDATE_SCREENSHOTS=1 to refresh the screenshots. It uses port 5217 and defaults to /usr/bin/chromium. Set CHROMIUM_PATH to another installed Chromium executable if needed.

The local launcher test uses port 5218 and verifies persistence after a restart. All suites launch disposable MongoDB processes. The runner downloads a binary on first use unless MONGOMS_SYSTEM_BINARY points to a local mongod. On Linux Mint, set MONGOMS_DISTRO=ubuntu-24.04 if automatic distribution detection fails. Verification used Node 22.23.4 and local MongoDB 8.0.12 with MONGOMS_SYSTEM_BINARY and MONGOMS_VERSION set. The API, browser and local restart tests and the production build passed.

## Screenshots

[Dashboard](docs/dashboard.png) · [Applications](docs/applications.png) · [Mobile dashboard](docs/mobile.png)

## Known limitations

- No authentication or per-user isolation. Anyone who can reach the API can modify all records.
- Reminders appear in the application only. Interview counts reflect the Interview stage.
- Filtering and sorting use the full list in browser memory. The design targets personal datasets.
- Verification covered local MongoDB, Atlas and Chromium. A temporary Atlas record was created, displayed in the dashboard, updated and deleted. Public hosting and other browsers remain unverified.

## Future enhancements

Consider authenticated workspaces, paginated server-side queries for large datasets and a separate interview calendar.

## AI development experience – Code0

The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) version 2.3.2 supplied the local repository indexer. Codex ran the extension’s bundled indexer directly against commit `1f702fe` and queried its local catalog. This used Code0 for code understanding and test planning. Codex made the edits and ran the checks. There was no Code0 chat session or independent human review.

| Activity | How Code0 helped | Verification outside Code0 | Outcome |
| --- | --- | --- | --- |
| Align form and API validation | The dependency graph showed seven importers of `shared.js`, including Editor, the controller and the schema. | Compared their length checks and tested 5,000 and 5,001 character notes through Supertest. | The form, validation function and schema share one set of limits. The API accepts the boundary and rejects longer notes with a field-specific message. |
| Test dashboard requests | The HTTP catalog linked the Axios base path and the dashboard stats request to the Express stats route. | Traced the date parameter through the controller and sent invalid and repeated dates. | Both cases return HTTP 400. Valid requests still group reminders and stages correctly. |
| Check database isolation | The database catalog identified seed writes, controller reads and the count checks in the browser suite. | Ran the seed twice, created a separate application, cleared the samples and checked MongoDB counts. | Eight samples remained after reseeding. Clearing them preserved the separately created record. |
| Check CRUD route coverage | The route catalog detected the explicit stats route but missed chained Express routes. The symbol list identified the load, save and remove handlers. | Inspected the router and tested GET, PUT and DELETE after a successful deletion. | All three returned 404 for the removed ID. Another record remained readable. |
