PYTHON ?= python3
VENV ?= .venv

.PHONY: env install run test migrate stamp makemigration frontend-install frontend-run up down

env:
	cp -n .env.example .env || true

install:
	$(PYTHON) -m venv $(VENV)
	$(VENV)/bin/pip install --upgrade pip
	$(VENV)/bin/pip install -e .[dev]

run:
	$(VENV)/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test:
	$(VENV)/bin/pytest

migrate:
	$(VENV)/bin/alembic upgrade head

stamp:
	$(VENV)/bin/alembic stamp head

makemigration:
	$(VENV)/bin/alembic revision --autogenerate -m "$(m)"

frontend-install:
	cd frontend && npm install

frontend-run:
	cd frontend && npm run dev

up:
	docker compose up --build

down:
	docker compose down
