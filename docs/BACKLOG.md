# Backlog

Status legend: `todo`, `in_progress`, `blocked`, `done`

## Epic 1: Project foundation

- [x] `done` Initialize Python project structure (`app/`, `tests/`, tooling).
- [x] `done` Add FastAPI app entrypoint and health route.
- [x] `done` Add Dockerfile + docker-compose for local runtime.
- [x] `done` Add `.env.example` and config loading.

## Epic 2: Data + auth

- [x] `done` Define DB schema: users, categories, transactions.
- [x] `done` Add Alembic migration setup.
- [x] `done` Implement password hashing and login session.
- [x] `done` Add auth middleware/dependency for protected endpoints.

## Epic 3: Core budgeting logic

- [x] `done` Category CRUD API.
- [x] `done` Transaction CRUD API (expense/income/recurring metadata).
- [x] `done` Monthly totals service.
- [x] `done` Annual-to-month normalized cost calculation.
- [x] `done` Unit tests for money math and rounding edge cases.

## Epic 4: UI implementation

- [x] `done` Choose frontend stack and create UI skeleton.
- [x] `done` Implement auth screens.
- [x] `done` Implement categories screen.
- [x] `done` Implement transaction list + add/edit form.
- [x] `done` Implement dashboard totals + month filters.

## Epic 5: New features
- [x] `done` Make it possible to delete categories
- [x] `done` Make it possible to delete an expense
- [x] `done` Make a table Year recap table in the bottom of the overview site showing yearly total by category for every month
- [x] `done` Edit the Income section/page, so it's not by person. You just have to put the income for the month you're in and the program will calculate the rest.
- [x] `done` Make it possible to delete an income
- [x] `done` Make a pie chart above the year recap table
- [x] `done` Make a graph up and down symbol for income and expense cards
- [x] `done` Make the for free use pr. month a modern see-through green color
- [x] `done` Make income and exprense card clickable, so income will redirect til income page, and expense will redirect to expense page
- [x] `done` List all categories on the overview site
- [x] `done` Make it possible to fold each category out to view every single expense under that category

## Epic 6: Local operations

- [ ] `todo` Fix: categories card on the overview page does not change when switching to year view
- [ ] `todo` Make a dropdown filter on the category card so the user can sort by highest, lowest a-z, or z-a
- [ ] `todo` Make it possible to edit categories on the category page
- [ ] `todo` Make it possible to edit incomes on the income page
- [ ] `todo` Make a list above the category card on the overview page showing a list of all incomes

## Epic 7: Local operations

- [ ] `todo` Add local backup script for SQLite DB.
- [ ] `todo` Add restore script and docs.
- [ ] `todo` Add Makefile/dev scripts for run/test/migrate/backup.

## Current sprint proposal

- [x] `done` Foundation setup (Epic 1 complete).
- [x] `done` DB schema + first migration.
- [x] `done` Auth baseline.
- [x] `done` Core budgeting logic baseline (Epic 3 complete).
- [x] `done` Frontend baseline (Epic 4 complete).
