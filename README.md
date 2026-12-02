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
