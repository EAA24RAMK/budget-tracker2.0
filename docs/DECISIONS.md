# Decisions Log

## 2026-02-24 - Local-first deployment

- Decision: Run locally on personal machine as default deployment model.
- Why: zero hosting cost, maximum data privacy.
- Consequence: app availability depends on local machine uptime.

## 2026-02-24 - Parity strategy

- Decision: replicate functionality parity with `family-budget`, not copy UI.
- Why: preserve behavior while enabling custom design and branding.
- Consequence: must maintain explicit parity checklist and acceptance tests.

## 2026-02-24 - Architecture baseline

- Decision: FastAPI + SQLite + Docker Compose.
- Why: simple local setup, fast iteration, easy future migration path.
- Consequence: prepare data layer to allow future Postgres migration.

## 2026-02-25 - Persistence and auth baseline

- Decision: Use SQLAlchemy + Alembic for schema and migrations, plus cookie-based session auth.
- Why: explicit schema versioning and straightforward local auth for MVP.
- Consequence: frontend will rely on session cookie for authenticated API access.

## 2026-02-25 - Monthly summary semantics

- Decision: expose both `actual` and `normalized` monthly totals in reports.
- Why: users need real booked costs and smoothed monthly view for yearly recurring expenses.
- Consequence: yearly recurring transactions count fully in anniversary month for `actual`, and as `amount/12` each active month for `normalized`.

## 2026-02-25 - Frontend architecture and style

- Decision: Next.js + TypeScript + Tailwind with a premium light glass style.
- Why: fast iteration, componentized UI, and design flexibility for custom branding.
- Consequence: frontend runs on port 3000 and uses cookie auth with backend CORS credentials enabled.
