# Notes App — cohort-10-mern-18229-muhammad

Cohort 10 — MERN (NodeJS + ReactJS) assignment for Muhammad Zain ul Abideen.

A full-stack notes application where users can sign up, log in, and create, edit, and delete their own notes with a rich text editor. It also has logging, global exception handling, unit tests, SonarQube analysis, and real-time sync across tabs.

## Features

- **Authentication and authorization:** sign up, log in and log out with JWT. Each note belongs to one user and other users can't access it.
- **Note management:** create, edit and delete notes with a rich text editor (TipTap). You can pin notes to keep them at the top.
- **Dashboard:** the user's notes, plus search, a pinned filter, sorting and pagination.
- **User profile:** view your details, change your name, and log out.
- **Application logging:** structured Pino logs for requests, auth events and note operations. Passwords and tokens are masked.
- **Exception handling:** global Express error middleware returns consistent JSON errors, with field-level validation messages.
- **Database:** MySQL (or PostgreSQL) through Sequelize. Schema is in [backend/database/schema.sql](backend/database/schema.sql).
- **Security:** bcrypt password hashing, Helmet, CORS, server-side HTML sanitization against XSS, and per-user data isolation.
- **Optional features (all implemented):**
  - Real-time updates with Socket.IO
  - Export notes to a JSON file and import them back
  - Search and filter

## Tech Stack

| Layer    | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Backend  | Node.js, Express 5, TypeScript, Sequelize (MySQL / PostgreSQL), Socket.IO   |
| Frontend | React 19, TypeScript, Vite, React Router, TipTap, Axios                     |
| Logging  | Pino (`pino`, `pino-http`, `pino-pretty` in development)                    |
| Testing  | Mocha + Chai + Sinon + Supertest, c8 coverage (backend); Jest + React Testing Library (frontend) |
| Quality  | SonarQube, GitHub Actions CI, CodeRabbit reviews                            |
| VCS      | Git with feature branches and pull requests                                 |

## Project Structure

```
.
├── backend/
│   ├── database/schema.sql      # MySQL schema
│   ├── src/
│   │   ├── config/              # env + database (Sequelize)
│   │   ├── controllers/         # HTTP layer
│   │   ├── middleware/          # auth (JWT), validation (Zod), global error handler
│   │   ├── models/              # User, Note
│   │   ├── repositories/        # data access layer
│   │   ├── routes/
│   │   ├── services/            # business logic
│   │   ├── socket/              # Socket.IO (real-time updates)
│   │   ├── utils/               # logger (Pino), AppError, JWT, HTML sanitizer
│   │   ├── validators/          # Zod request schemas
│   │   ├── app.ts               # Express app
│   │   └── server.ts            # entry point
│   └── test/                    # unit + integration tests (Mocha/Chai)
├── frontend/
│   └── src/
│       ├── api/                 # Axios client + API modules
│       ├── components/          # Layout, NoteCard, RichTextEditor, guards, ...
│       ├── context/             # AuthContext
│       ├── hooks/               # useAuth, useNotesSocket, useDebounce
│       ├── pages/               # Login, Signup, Dashboard, NoteEditor, Profile
│       └── utils/
├── sonar-project.properties
├── docker-compose.sonarqube.yml
└── .github/workflows/ci.yml
```

## Getting Started

### Prerequisites

- Node.js 18+ (CI uses 22)
- MySQL 8, or PostgreSQL 14+

### 1. Database

Create an empty database:

```sql
CREATE DATABASE notes_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The tables are created automatically when the backend starts. To use PostgreSQL instead, set `DB_DIALECT=postgres` and `DB_PORT=5432`.

### 2. Backend

```bash
cd backend
cp .env.example .env     # set DB_USER / DB_PASSWORD and a long random JWT_SECRET
npm install
npm run dev              # http://localhost:5000/api/health
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

During development, the Vite dev server forwards `/api` and `/socket.io` to the backend on port 5000.

## Application Screens

| Screen             | Route                       | What it does                                               |
| ------------------ | --------------------------- | ---------------------------------------------------------- |
| Sign Up / Log In   | `/signup`, `/login`         | Register or log in, then go to the dashboard               |
| Dashboard          | `/`                         | Your notes with search, filter, sort, pin, delete, import/export |
| Note Editor        | `/notes/new`, `/notes/:id`  | Rich text editor with Save and Cancel                      |
| User Profile       | `/profile`                  | Your details, edit name, log out                           |

## API

All responses use the shape `{ success: boolean, data?, message?, details? }`.
Authenticated requests send `Authorization: Bearer <token>`.

| Method | Endpoint            | Auth | Description                                   |
| ------ | ------------------- | ---- | --------------------------------------------- |
| GET    | `/api/health`       | –    | Health check                                  |
| POST   | `/api/auth/signup`  | –    | Register `{ name, email, password }`          |
| POST   | `/api/auth/login`   | –    | Log in `{ email, password }` → JWT            |
| POST   | `/api/auth/logout`  | JWT  | Log out                                       |
| GET    | `/api/auth/me`      | JWT  | Current user profile                          |
| PUT    | `/api/auth/me`      | JWT  | Update profile `{ name }`                     |
| GET    | `/api/notes`        | JWT  | List notes. Query: `search`, `pinned`, `sortBy` (`updatedAt`/`createdAt`/`title`), `order`, `page`, `limit` |
| POST   | `/api/notes`        | JWT  | Create `{ title, content, pinned? }`          |
| GET    | `/api/notes/:id`    | JWT  | Get one note                                  |
| PUT    | `/api/notes/:id`    | JWT  | Update any of `{ title, content, pinned }`    |
| DELETE | `/api/notes/:id`    | JWT  | Delete a note                                 |
| GET    | `/api/notes/export` | JWT  | Download all notes as JSON                    |
| POST   | `/api/notes/import` | JWT  | Import `{ notes: [...] }` (export file format)|

Note content is rich text HTML, and the server sanitizes it to prevent XSS.

### Real-time updates (Socket.IO)

Clients connect with `io({ auth: { token } })`. They receive `note:created`, `note:updated`, `note:deleted` and `notes:imported` events for their own notes only, so other open tabs and devices stay in sync.

## Testing

```bash
npm run test:coverage            # from the repo root: backend + frontend

cd backend  && npm test          # Mocha/Chai/Sinon/Supertest
cd frontend && npm test          # Jest + React Testing Library
```

- **Backend:** unit tests for controllers, services, middleware and the error handler, with dependencies stubbed by Sinon. Integration tests cover the auth API, notes API, data access layer (repositories) and Socket.IO. They run against an in-memory SQLite database, so no MySQL is needed to run the tests.
- **Frontend:** tests for every page, the auth context, route guards, components, hooks, the API client and utilities.
- **Coverage thresholds:** the build fails below 80% lines, and both suites are currently around 96%. Reports go to `backend/coverage/lcov.info` and `frontend/coverage/lcov.info`.

## SonarQube

The configuration is in [sonar-project.properties](sonar-project.properties). It analyses `backend/src` and `frontend/src` as TypeScript, imports both lcov coverage reports, and uses the **Sonar way** quality profile. The only exceptions are two narrow rule exclusions for test files, each documented in the file.

```bash
# 1. Start a local SonarQube server (or use your organisation's server)
docker compose -f docker-compose.sonarqube.yml up -d     # http://localhost:9000

# 2. In SonarQube, create a project with key "cohort-10-mern-18229-muhammad" and generate a token

# 3. Generate coverage, then run the scanner from the repo root
npm run test:coverage
SONAR_HOST_URL=http://localhost:9000 SONAR_TOKEN=<token> npm run sonar
```

In CI, the `sonarqube` job runs automatically once the `SONAR_TOKEN` and `SONAR_HOST_URL` repository secrets are set.

## Continuous Integration

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every push and every pull request to `main` and `develop`. It type-checks, tests (with coverage) and builds both apps, then runs the SonarQube analysis.

## Git Branching Strategy

- `main` holds production-ready code. It only receives merges from `develop`.
- `develop` is the integration branch, and every feature is merged here through a pull request.
- `feature/<name>` is a short-lived branch created from `develop` for a single feature.

Workflow: `git checkout develop` → `git checkout -b feature/x` → commit → push → open a PR into `develop` → review (CodeRabbit + CI) → merge.

This project was built in these feature branches:
`feature/project-setup` → `feature/auth-api` → `feature/notes-api` → `feature/frontend-ui` → `feature/tests-sonarqube`.
