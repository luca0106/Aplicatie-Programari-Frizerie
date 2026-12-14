# BarberFlow: Executive Studio Manager

BarberFlow is a premium web-based dashboard designed to streamline appointment scheduling for modern barbershops. It enables professionals to effortlessly track client sessions, manage service queues, and monitor daily workflows, featuring both a Client Portal and a Barber Dashboard.

## Core Data Architecture

The application manages appointment entities. Each record consists of the following attributes:

| Attribute | Data Type | Implementation Details |
| :--- | :--- | :--- |
| **Identifier (`id`)** | Number | Unique numeric ID generated dynamically. |
| **Client Name (`clientName`)** | Text | Required field for the client's full name (max 100 characters). |
| **Service (`serviceName`)** | Text | Selected package from the service catalog (includes price and duration). |
| **Duration (`duration`)** | Number | Minutes occupied on the barber's schedule (e.g., 20, 30, 40, 60, 90). |
| **Assigned Barber (`barber`)** | Relation / Text | Categorizes the appointment by staff (Nicholas Andrei, Madalin Plesa). |
| **Date & Time (`date`, `time`)** | Date / Time | ISO Date string (`YYYY-MM-DD`) and 24h start time (`HH:MM`). |
| **Session Status (`done`)** | Boolean | Indicates if the appointment is completed (`true`) or pending (`false`). |
| **Service Tag (`tag`)** | Text / Enum | Categorization tag: `Haircut`, `Beard`, `Combo`. |

### Initial Dataset
The application persists data in **MariaDB 11.4** (`database/schema.sql`) across three normalized tables (`users`, `barbers`, `appointments`), with 3 seeded specialists (`Nicholas Andrei`, `Madalin Plesa`, `Alexandru Ionescu`), 2 demo accounts (password `parola123`, stored strictly as bcrypt `$2b$10$` hashes with distinct salts), and 5 isolated appointments:
- **Alex Morgan** (`alex@barberflow.local` — `user_id = 1`): *Alexander Pierce*, *Marcus Vance* (Completed), *Julian Mercer*
- **Marcus Reed** (`marcus@barberflow.local` — `user_id = 2`): *Daniel Sterling*, *Sebastian Cole* (`barber_id = NULL`, demonstrating `LEFT JOIN`)

---

## Stage 12: Docker Compose
The whole app runs with one command: Nginx serves the built frontend (`http://localhost:8080`), Node runs the Express API (`http://localhost:3001`), and MariaDB keeps the data privately inside the internal Compose network (`db:3306`) with a persistent volume (`db_data`).

```bash
cp .env.example .env
docker compose up --build
```

App: `http://localhost:8080` · API: `http://localhost:3001`

To stop while keeping data:
```bash
docker compose down
```

To reset the database back to the initial `database/schema.sql` seed data:
```bash
docker compose down -v
docker compose up --build
```

---

## Stage 11: authentication
Register and login with bcrypt-hashed passwords (`cost 10`) and signed JWT tokens (`Authorization: Bearer <token>`). Every appointment belongs to a user, and `user_id` always comes exclusively from the verified JWT (`req.user.id`), never from the request body or query parameters. Protected routes enforce ownership (returning `404` for another user's appointment), and the React frontend provides `AuthContext`, `ProtectedRoute`, `LoginPage`, `RegisterPage`, and session persistence via `/auth/me`.

Demo accounts (password `parola123`):
- `alex@barberflow.local` (Alex Morgan)
- `marcus@barberflow.local` (Marcus Reed)

---

## Stage 10: MariaDB and full CRUD
MariaDB runs in Docker (`docker-compose.yml`). Data lives in three relational tables (`users`, `barbers`, `appointments`) with primary keys, foreign keys (`ON DELETE CASCADE`, `ON DELETE SET NULL`), `ENUM`, `BOOLEAN`, parameterized SQL queries (`mysql2/promise` connection pool), and a `LEFT JOIN` that brings `barber_name` with every appointment. Editing and deleting are available directly from the detail page (`/appointments/:id`), reusing `AppointmentForm`.

## How to run (Production Stack via Docker Compose)
```bash
cp .env.example .env
docker compose up --build
```
Then open `http://localhost:8080` in your browser (API runs on `http://localhost:3001`).

### Testing authentication & ownership (`curl`)
```bash
# 1. Unauthenticated request -> 401
curl -s -w ' -> %{http_code}\n' http://localhost:3001/appointments

# 2. Login as Alex Morgan -> JWT token
TOKEN=$(curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@barberflow.local","parola":"parola123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# 3. Authenticated list -> only Alex's 3 appointments (200)
curl -s -w ' -> %{http_code}\n' -H "Authorization: Bearer $TOKEN" http://localhost:3001/appointments

# 4. Accessing/deleting Marcus's appointment #4 -> 404 (not 403)
curl -s -w ' -> %{http_code}\n' -H "Authorization: Bearer $TOKEN" http://localhost:3001/appointments/4
curl -s -w ' -> %{http_code}\n' -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3001/appointments/4
```

## Status
- [x] Stage 5: local state and events
- [x] Stage 6: data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [x] Stage 12: Docker Compose
- [ ] Stage 13: final presentation

---

## Stage 9: own backend
`json-server` is gone. The API is an Express 5 server in `backend/`, with REST routes for `/appointments`, server-side whitelist validation (including studio working hours and 10-minute collision checks), centralized error handling, `/health` endpoint, and CORS configured for `http://localhost:5173`.

---

## Stage 8: routing and detail page
Three pages behind React Router: the list, a detail page at `/appointments/:id`,
and an about page, plus a 404 page. Component styles moved to CSS Modules.

---

## Stage 7: form and validation
The application features a controlled form component (`AppointmentForm.jsx`) for booking new appointments with instant client-side validation. Creating a new appointment persists to the mock REST API (`POST /appointments`) and automatically updates the studio queue. Toggling and deleting appointments issue persistent `PATCH` and `DELETE` requests so modifications survive browser reloads.

---

## Stage 6: data from a mock API
The list is served by json-server from `db.json`. The app fetches it on load and shows a loading state and an error state.

---

## Stage 5: local state and events
The list lives in React state. Checking and deleting work from the page, and the counters in the header follow automatically. A button in the header switches between light and dark mode. Changes are lost on refresh, which is what stage 6 and stage 10 fix.

---

## Stage 4: components
The list is rendered from the data, through two components:
- `AppointmentList` receives the whole array and renders one card per item (handling the empty list state).
- `AppointmentCard` receives a single item through props and displays it.

---

## Stage 3: Vite and React project
The app lives in `frontend/`, built with Vite.

To build the frontend for production:
```bash
cd frontend
npm run build
```

---

## Stage 2 Archive
The vanilla HTML/CSS/JS mockups and initial implementation from previous stages have been preserved in the `mockup/` folder for historical verification (`mockup/index.html`, `mockup/style.css`, `mockup/appointments.js`).

---

## Artificial Intelligence Integration

| Tool Utilized | Application Area |
| :--- | :--- |
| **Google Gemini** | Assisted in architecting CSS Grid and Flexbox responsive dashboard layout for Stage 1, pure JavaScript data logic and algorithms for Stage 2, Vite + React scaffolding in Stage 3, component-based UI rendering with props and conditional states in Stage 4, local state management with immutable updates and CSS theme switching in Stage 5, mock REST API integration with json-server, useEffect data loading, and loading/error states handling in Stage 6, controlled form inputs with client-side validation, full REST API persistence (POST, PATCH, DELETE), and automated testid contracts in Stage 7, multi-page SPA routing with React Router (`Layout`, `Outlet`, `NavLink`, `useParams`), dynamic detail page, 404 route handling, and CSS Modules architecture in Stage 8, custom Node.js + Express 5 REST backend (`backend/`), server-side whitelist & schedule validation, CORS configuration, centralized error handling, and `json-server` removal in Stage 9, MariaDB 11.4 containerization with Docker Compose, normalized 3-table relational schema (`users`, `barbers`, `appointments`), `mysql2` connection pooling, parameterized SQL queries with `LEFT JOIN`, foreign-key error translation (`ER_NO_REFERENCED_ROW_2` -> `400`), and full frontend CRUD with reusable `AppointmentForm` in Stage 10, JWT authentication (`bcryptjs` cost 10 hashing, `jsonwebtoken` signing & `requireAuth` middleware, fail-fast `JWT_SECRET` check, multi-tenant ownership isolation via `req.user.id`, `AuthContext`, `ProtectedRoute`, `LoginPage`, and `RegisterPage`) in Stage 11, and full-stack containerization with Docker Compose (`backend/Dockerfile` non-root Alpine image + DB startup retry loop, multi-stage `frontend/Dockerfile` with Nginx SPA `try_files` & immutable asset caching, internal DB network isolation, and single-command zero-start deployment) in Stage 12. |

*For comprehensive transcripts and prompting details, please refer to `ai-log/etapa-01.md` through `ai-log/etapa-12.md`.*

---

## Development Status & Verification Matrix

- [x] **Stage 1: Static UI Mockup**
- [x] **Stage 2: JavaScript Data Logic & Interactive Interface**
- [x] **Stage 3: Vite and React project**
- [x] **Stage 4: components rendered from data**
- [x] **Stage 5: local state and events**
- [x] **Stage 6: data from a mock API**
- [x] **Stage 7: form and validation**
- [x] **Stage 8: routing and detail page**
- [x] **Stage 9: own backend with Express**
- [x] **Stage 10: MariaDB and full CRUD**
- [x] **Stage 11: authentication with JWT**
- [x] **Stage 12: Docker Compose**
- [ ] **Stage 13: Final Presentation**

### Stage 12 Verification Table

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S12-R1** | on a clean clone, `docker compose up --build` starts all three services (`db`, `backend`, `frontend`) | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` | clone, `cp .env.example .env`, `docker compose up --build` |
| **S12-R2** | app opens on port `8080` and authentication works | `docker-compose.yml#L29-L55` (`CORS_ORIGIN`, `VITE_API_URL`) | open `http://localhost:8080` and sign in |
| **S12-R3** | refresh on a detail page (`/appointments/1`) is not a `404` | `frontend/nginx.conf#L8-L10` (`try_files`) | open `http://localhost:8080/appointments/1` and press `F5` |
| **S12-R4** | data survives `docker compose down` + `up` | `docker-compose.yml#L15-L17` (`db_data`) | add item, `docker compose down && docker compose up -d`, refresh |
| **S12-R5** | `.env.example` in the repo, `.env` not committed | `.env.example`, `.gitignore` | check `git status` and repository file list |
| **S12-R6** | `package-lock.json` committed for both `backend/` and `frontend/` | `backend/package-lock.json`, `frontend/package-lock.json` | check repository file list |
| **S12-R7** | README Stage 12 section + AI log | `README.md`, `ai-log/etapa-12.md` | read files in repository |
| **S12-R8** | commit "Stage 12" pushed | Git commit history | `git log -1` |

---

### Stage 11 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S11-R1** | register creates an account; password stored only as a bcrypt `$2b$` hash | `backend/src/routes/auth.js#L31-L65` | `SELECT id, email, parola_hash FROM users` |
| **S11-R2** | wrong login returns `401` with identical message for wrong password / unknown email | `backend/src/routes/auth.js#L68-L85` | test wrong password & unknown email on `/auth/login` |
| **S11-R3** | protected route returns `401` without token or with invalid token | `backend/src/app.js#L22`, `backend/src/middleware/auth.js#L1-L21` | `curl http://localhost:3001/appointments` |
| **S11-R4** | two users see completely separate lists | `backend/src/routes/appointments.js#L86-L185` | log in as `alex@barberflow.local`, then `marcus@barberflow.local` |
| **S11-R5** | another user's item returns `404` on read, update and delete | `backend/src/routes/appointments.js#L62-L74` | `curl` with Alex's token on Marcus's appointment `#4` |
| **S11-R6** | `user_id` comes exclusively from `req.user.id` | `backend/src/routes/appointments.js` | search for `DEMO_USER_ID` or `req.body.user_id` (none exist) |
| **S11-R7** | refresh keeps the session (`/auth/me`), Log Out closes it | `frontend/src/auth/AuthContext.jsx#L1-L43`, `frontend/src/components/Layout.jsx#L26-L60` | refresh page (`F5`), then click `Log Out` |
| **S11-R8** | README Stage 11 section + AI log | `README.md`, `ai-log/etapa-11.md` | read files in repository |
| **S11-R9** | commit "Stage 11" pushed | Git commit history | `git log -1` |

---

### Stage 10 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S10-R1** | three tables with primary and foreign keys | `database/schema.sql#L18-L50` | inspect `SHOW TABLES` and `information_schema` |
| **S10-R2** | data survives server and container restart | `docker-compose.yml#L16-L31` | restart Node & `docker compose down && up -d`, refresh UI |
| **S10-R3** | list shows the specialist (`barber_name`) via `LEFT JOIN` | `backend/src/routes/appointments.js#L28-L45` | open `/` and `GET /barbers` |
| **S10-R4** | add, edit, toggle, delete from the UI | `frontend/src/pages/AppointmentDetailPage.jsx#L52-L163`, `frontend/src/components/AppointmentForm.jsx` | create, toggle, edit (`detail-edit`), delete (`detail-delete`) |
| **S10-R5** | no SQL built from client values | `backend/src/routes/appointments.js` | all values passed via `?`; SQL injection saved as plain text, `GET /appointments/1 OR 1=1` returns `400` |
| **S10-R6** | `.env` not on GitHub, app user is not `root` | `.gitignore`, `.env.example`, `backend/.env.example`, `backend/src/db.js` | check `git status` and repository files |
| **S10-R7** | `docker compose up -d` starts DB, `down -v` resets it | `docker-compose.yml#L1-L31` | run `docker compose down -v && docker compose up -d` |
| **S10-R8** | README Stage 10 section + AI log | `README.md`, `ai-log/etapa-10.md` | read files in repository |
| **S10-R9** | commit "Stage 10" pushed | Git commit history | `git log -1` |

---

### Stage 9 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S9-R1** | `npm run dev` in `backend/` starts the API on 3001 | `backend/package.json#L6-L10`, `backend/src/server.js#L1-L7` | run `npm run dev` in `backend/`, open `http://localhost:3001/health` |
| **S9-R2** | all five routes answer with the right codes | `backend/src/routes/appointments.js#L80-L142` | run the `curl` commands from README (`200, 201, 200, 200, 204, 404`) |
| **S9-R3** | invalid data returns 400 with a clear message | `backend/src/validation.js#L64-L246` | `POST /appointments` with `{}` and `{"clientName":""}` |
| **S9-R4** | React app works with `json-server` removed | `frontend/package.json`, `frontend/src/api.js#L11-L15` | stop everything except Express backend + Vite, verify CRUD and server error display |
| **S9-R5** | no CORS errors in the browser console | `backend/src/app.js#L8` | inspect `Access-Control-Allow-Origin: http://localhost:5173` and browser console |
| **S9-R6** | README Stage 9 section + AI log | `README.md`, `ai-log/etapa-09.md` | read files in repository |
| **S9-R7** | commit "Stage 9" pushed | Git commit history | `git log -1` |

---

### Stage 8 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S8-R1** | header navigation changes page without reload | `frontend/src/App.jsx#L10-L20`, `frontend/src/components/Layout.jsx#L33-L40` | click links, watch Network |
| **S8-R2** | click on an item opens its detail page | `frontend/src/components/AppointmentCard.jsx#L56-L62`, `frontend/src/pages/AppointmentDetailPage.jsx` | click a title |
| **S8-R3** | refresh on the detail URL works; missing id shows an error | `frontend/src/pages/AppointmentDetailPage.jsx#L18-L60` | refresh `/appointments/1`, open `/appointments/999` |
| **S8-R4** | unknown URL shows the app 404 page | `frontend/src/App.jsx#L18` (`path="*"`), `frontend/src/pages/NotFoundPage.jsx` | open `/ceva` |
| **S8-R5** | each component has its .module.css; index.css only shared styles | `frontend/src/components/`, `frontend/src/pages/`, `frontend/src/index.css` | read |
| **S8-R6** | data-testid attributes from tables 7.3 and 8.2; detail route `/<resource>/:id` | `frontend/src/components/Layout.jsx`, `frontend/src/components/AppointmentCard.jsx`, `frontend/src/pages/AppointmentDetailPage.jsx`, `frontend/src/pages/NotFoundPage.jsx` | `querySelector` in the console |
| **S8-R7** | README Stage 8 section + AI log | `README.md`, `ai-log/etapa-08.md` | read |
| **S8-R8** | commit "Stage 8" pushed | Git commit history | `git log -1` |

---

### Stage 7 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S7-R1** | Controlled form (value + onChange on title input) | `frontend/src/components/AppointmentForm.jsx#L92-L107` | Inspect code, type into input |
| **S7-R2** | Client-side validation: empty and >100 chars blocked with inline error | `frontend/src/components/AppointmentForm.jsx#L18-L27`, `frontend/src/components/AppointmentForm.jsx#L125-L133` | Submit empty form, enter >100 characters |
| **S7-R3** | Submission & reset: onAdd called via POST, item added to list, form cleared | `frontend/src/components/AppointmentForm.jsx#L69-L73`, `frontend/src/App.jsx#L42-L46` | Fill name, click Book Appointment, check list and reset |
| **S7-R4** | Testing attributes: all 12 data-testid present per Table 7.3 | `frontend/src/components/*.jsx`, `frontend/src/App.jsx` | Inspect DOM in DevTools for `data-testid` |
| **S7-R5** | Automated validator configuration in tw.json | `tw.json` | Verify JSON resource, title, done, and sample fields |
| **S7-R6** | Server persistence for toggle and delete | `frontend/src/App.jsx#L48-L72`, `frontend/src/api.js#L33-L45` | Toggle/delete item, refresh page (`F5`), state is retained |
| **S7-R7** | README Stage 7 section + AI log | `README.md`, `ai-log/etapa-07.md` | Read repository documentation |
| **S7-R8** | Git commit with exact message pushed to main | Git commit history | `git log -1` |

---

### Stage 6 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S6-R1** | npm run api starts, route shows JSON | `frontend/package.json#L8`, `frontend/db.json` | open `http://localhost:3001/appointments` |
| **S6-R2** | data no longer in React code | `frontend/src/App.jsx#L12` (`useState([])`) | read |
| **S6-R3** | loading message while waiting | `frontend/src/App.jsx#L116` | test with `--delay 4000` |
| **S6-R4** | error message when API is down | `frontend/src/App.jsx#L118-L122` | stop npm run api, refresh |
| **S6-R5** | fetch only in api.js, URL from env | `frontend/src/api.js#L2-L13`, `frontend/.env.example` | search for fetch |
| **S6-R6** | README Stage 6 section + AI log | `README.md`, `ai-log/etapa-06.md` | read |
| **S6-R7** | commit "Stage 6: data from a mock API" pushed | Git commit history | `git log` |

---

### Stage 5 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S5-R1** | list kept in useState, in App | `frontend/src/App.jsx` | read |
| **S5-R2** | toggling changes state and card look | `frontend/src/App.jsx`, `frontend/src/components/AppointmentCard.jsx` | click a checkbox |
| **S5-R3** | delete removes the item | `frontend/src/App.jsx`, `frontend/src/components/AppointmentCard.jsx` | click Delete |
| **S5-R4** | header counter derived, not in state | `frontend/src/App.jsx` | toggle, watch header |
| **S5-R5** | immutable updates (no push, splice, assignment) | `frontend/src/App.jsx` | read |
| **S5-R6** | light / dark toggle: state + data-theme on html | `frontend/src/App.jsx`, `frontend/src/App.css` | click the button, both system themes |
| **S5-R7** | no console warnings; README + AI log | `README.md`, `ai-log/etapa-05.md` | F12, Console |
| **S5-R8** | commit "Stage 5: local state and events" pushed | Git commit history | `git log` |

---

### Stage 4 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S4-R1** | 2+ components in src/components/ | `frontend/src/components/` | open folder |
| **S4-R2** | card receives data through props | `frontend/src/components/AppointmentCard.jsx` | read code |
| **S4-R3** | map + key={id}, no console warnings | `frontend/src/components/AppointmentList.jsx` | F12, Console |
| **S4-R4** | message for empty list | `frontend/src/components/AppointmentList.jsx` | set array to `[]` in App.jsx |
| **S4-R5** | state changes the card look | `frontend/src/components/AppointmentCard.jsx` | toggle a `done` flag |
| **S4-R6** | README Stage 4 section + AI log | `README.md`, `ai-log/etapa-04.md` | read files in repository |
| **S4-R7** | commit "Stage 4: components rendered from data" pushed | Git commit history | `git log` |

---

### Stage 3 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S3-R1** | npm run dev starts without errors | `frontend/package.json` | `cd frontend`, `npm install`, `npm run dev` |
| **S3-R2** | app name and counter computed from data | `frontend/src/App.jsx` | edit data, save, check browser |
| **S3-R3** | data from README, not from the example | `frontend/src/App.jsx` | compare with README dataset |
| **S3-R4** | stage 1 styles reused | `frontend/src/App.css` | check layout and styles in browser |
| **S3-R5** | node_modules ignored, build passes | `frontend/.gitignore` | `cd frontend`, `npm run build` |
| **S3-R6** | README Stage 3 section + AI log | `README.md`, `ai-log/etapa-03.md` | read files in repository |
| **S3-R7** | commit "Stage 3: Vite and React project" pushed | Git commit history | `git log` |

---

### Stage 2 Verification Table (Historical Reference)

| ID | Requirement | Where | How to check |
| :--- | :--- | :--- | :--- |
| **S2-R1** | JS file linked, logs on page load | `mockup/index.html#L141` | Open in browser, press F12 Console |
| **S2-R2** | 3+ items with id, name, state, tag | `mockup/appointments.js#L21-L25` | Inspect `INITIAL_APPOINTMENTS` |
| **S2-R3** | list, count, search, add, toggle, delete | `mockup/appointments.js#L57-L142` | Console output & live UI interaction |
| **S2-R4** | add rejects empty name and overlapping slots | `mockup/appointments.js#L103-L138` | Console test group & UI Toast alerts |
| **S2-R5** | original array unchanged after add | `mockup/appointments.js#L530-L542` | Console immutability check |
| **S2-R6** | README Stage 2 section + AI log | `README.md`, `ai-log/etapa-02.md` | Read files in repository |
| **S2-R7** | commit "Stage 2" pushed | Git commit history | Run `git log` |
