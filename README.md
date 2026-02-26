# Budget Tracker 2.0

Local-first, privacy-focused budget tracker inspired by `saabendtsen/family-budget` functionality, with a custom UI and design.

## Quick start (local Python)

```bash
make env
make install
make migrate
make run
```

API health check: `http://localhost:8000/health`

## Migration note

If you already have tables from earlier local runs and `make migrate` says tables already exist:

```bash
make stamp
```

Then continue with:

```bash
make test
make run
```

## Auth endpoints (Epic 2)

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me` (requires active session cookie)

## Budgeting endpoints (Epic 3)

- `GET/POST /categories`
- `GET/PUT/DELETE /categories/{category_id}`
- `GET/POST /transactions`
- `GET/PUT/DELETE /transactions/{transaction_id}`
- `GET /reports/monthly?year=YYYY&month=MM`

## Frontend (Epic 4)

Stack: Next.js + TypeScript + Tailwind in `frontend/`.

```bash
cp frontend/.env.local.example frontend/.env.local
make frontend-install
make frontend-run
```

Then open `http://localhost:3000`.

## Quick start (Docker)

```bash
make up
```

## Project docs

- `docs/PROJECT_PLAN.md`: scope, architecture, milestones, and delivery strategy.
- `docs/BACKLOG.md`: prioritized tasks with status.
- `docs/DECISIONS.md`: architecture/implementation decisions (ADR-style log).

## Working model

1. Keep functionality parity as the target.
2. Build backend/domain logic first with tests.
3. Build custom frontend UI on top of stable APIs.
4. Run local-only by default (Docker + local DB volume).
