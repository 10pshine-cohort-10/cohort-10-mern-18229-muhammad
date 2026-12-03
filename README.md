# Notes App — cohort-10-mern-18229-muhammad

Cohort 10 — MERN (NodeJS + ReactJS) assignment for Muhammad Zain ul Abideen.

A full-stack notes application where users can sign up, log in, and create, edit, and delete their own notes. It uses a rich text editor and has logging, global exception handling, unit tests, and SonarQube analysis.

## Tech Stack

| Layer      | Technology                                                       |
| ---------- | ---------------------------------------------------------------- |
| Backend    | Node.js, Express, TypeScript, Sequelize (MySQL / PostgreSQL)      |
| Frontend   | React, TypeScript, Vite, React Router                             |
| Logging    | Pino (`pino`, `pino-http`, `pino-pretty` in development)          |
| Testing    | Mocha + Chai + Sinon + Supertest (backend), Jest + RTL (frontend) |
| Quality    | SonarQube                                                         |
| VCS        | Git with feature branches and pull requests                       |

## Project Structure

```
.
├── backend/      # Express REST API (TypeScript)
└── frontend/     # React SPA (TypeScript + Vite)
```

## Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8 (or PostgreSQL 14+)

### Backend

```bash
cd backend
cp .env.example .env     # then fill in your DB credentials and JWT secret
npm install
npm run dev              # http://localhost:5000/api/health
```

### Frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173 (proxies /api to the backend)
```

### Database

Create an empty MySQL database (e.g. `CREATE DATABASE notes_app;`) and set the
`DB_*` values in `backend/.env`. Tables are created automatically on startup.
The schema is documented in [backend/database/schema.sql](backend/database/schema.sql).
To use PostgreSQL instead, set `DB_DIALECT=postgres` and `DB_PORT=5432`.

## API

All responses use the shape `{ success: boolean, data?, message?, details? }`.

| Method | Endpoint            | Auth | Description                     |
| ------ | ------------------- | ---- | ------------------------------- |
| GET    | `/api/health`       | –    | Health check                    |
| POST   | `/api/auth/signup`  | –    | Register `{ name, email, password }` |
| POST   | `/api/auth/login`   | –    | Log in `{ email, password }` → JWT |
| POST   | `/api/auth/logout`  | JWT  | Log out                          |
| GET    | `/api/auth/me`      | JWT  | Current user profile             |
| PUT    | `/api/auth/me`      | JWT  | Update profile `{ name }`        |

| GET    | `/api/notes`        | JWT  | List notes. Query: `search`, `pinned`, `sortBy` (`updatedAt`/`createdAt`/`title`), `order`, `page`, `limit` |
| POST   | `/api/notes`        | JWT  | Create `{ title, content, pinned? }` |
| GET    | `/api/notes/:id`    | JWT  | Get one note                     |
| PUT    | `/api/notes/:id`    | JWT  | Update any of `{ title, content, pinned }` |
| DELETE | `/api/notes/:id`    | JWT  | Delete a note                    |
| GET    | `/api/notes/export` | JWT  | Download all notes as JSON       |
| POST   | `/api/notes/import` | JWT  | Import `{ notes: [...] }` (export file format) |

Authenticated requests send `Authorization: Bearer <token>`. Note content is
rich text HTML and is sanitized on the server to prevent XSS.

### Real-time updates (Socket.IO)

Clients connect with `io({ auth: { token } })` and receive `note:created`,
`note:updated`, `note:deleted` and `notes:imported` events for their own notes,
so open tabs and devices stay in sync.

### Tests

```bash
cd backend && npm test          # Mocha/Chai
cd frontend && npm test         # Jest
```

## Git Branching Strategy

- `main` holds production-ready code. It only receives merges from `develop`.
- `develop` is the integration branch, and every feature is merged here through a pull request.
- `feature/<name>` is a short-lived branch created from `develop` for a single feature.

Workflow: `git checkout develop` → `git checkout -b feature/x` → commit → push → open a PR into `develop` → review (CodeRabbit) → merge.
