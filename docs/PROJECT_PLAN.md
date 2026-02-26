# Project Plan

## 1. Goal

Recreate the core functionality of `family-budget` while building a fully custom UI and running everything locally for zero hosting cost.

## 2. Success criteria

- Feature parity for MVP flows (auth, categories, expenses, dashboard totals).
- Local-only runtime with persistent local data.
- Automated tests for financial calculations and core flows.
- Clear separation: business logic/API independent from frontend design.

## 3. Scope

### In scope (MVP)

- Authentication (local session-based login).
- Categories (create/edit/delete, optional icon/color).
- Expenses/income transactions.
- Monthly overview + totals.
- Annual recurring expense support (normalized monthly view).
- Basic dashboard.

### Out of scope (initially)

- Multi-tenant cloud hosting.
- Bank API integrations.
- Native mobile apps.

## 4. Architecture (target)

- Backend: FastAPI (Python).
- Database: SQLite for local-first start.
- ORM/data layer: SQLAlchemy + Alembic migrations.
- Frontend: custom UI (to be selected), consuming backend APIs.
- Runtime: Docker Compose for local development and local deployment.

## 5. Milestones

## M1: Foundation

- Repository scaffold.
- Backend app skeleton + DB connection + migration setup.
- Auth baseline and protected routes.

## M2: Core budgeting domain

- Categories and transaction models + CRUD.
- Calculation services for totals and monthly views.
- Unit tests for money logic.

## M3: UI + parity flows

- Custom design system and screens.
- Dashboard and transaction workflows.
- End-to-end checks for key user journeys.

## M4: Local operations

- Local backup scripts.
- Restore flow documentation.
- Hardening checklist for local security.

## 6. Delivery approach

- Small vertical slices: model -> service -> API -> UI -> tests.
- Every feature must include acceptance criteria before done.
- Maintain a parity checklist against the reference behavior.
