from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.db.init_db import init_db
from app.db.session import SessionLocal
from app.main import app
from app.models import Category, Transaction, User


def _cleanup_data() -> None:
    init_db()
    with SessionLocal() as db:
        db.execute(delete(Transaction))
        db.execute(delete(Category))
        db.execute(delete(User))
        db.commit()


def _register_and_login(client: TestClient) -> None:
    register_response = client.post(
        "/auth/register",
        json={"email": "budget@example.com", "password": "password123"},
    )
    assert register_response.status_code == 201

    login_response = client.post(
        "/auth/login",
        json={"email": "budget@example.com", "password": "password123"},
    )
    assert login_response.status_code == 200


def test_categories_transactions_and_monthly_report_flow() -> None:
    _cleanup_data()
    with TestClient(app) as client:
        _register_and_login(client)

        category_create = client.post(
            "/categories",
            json={"name": "Groceries", "icon": "cart", "color": "#33aa55"},
        )
        assert category_create.status_code == 201
        category_id = category_create.json()["id"]

        category_list = client.get("/categories")
        assert category_list.status_code == 200
        assert len(category_list.json()) == 1

        category_update = client.put(
            f"/categories/{category_id}",
            json={"name": "Food", "icon": "fork", "color": "#117733"},
        )
        assert category_update.status_code == 200
        assert category_update.json()["name"] == "Food"

        tx_oneoff = client.post(
            "/transactions",
            json={
                "category_id": category_id,
                "amount": "100.00",
                "type": "expense",
                "recurrence": "none",
                "description": "Weekly shopping",
                "transaction_date": "2026-03-10",
            },
        )
        assert tx_oneoff.status_code == 201
        tx_id = tx_oneoff.json()["id"]

        tx_yearly = client.post(
            "/transactions",
            json={
                "category_id": category_id,
                "amount": "120.00",
                "type": "expense",
                "recurrence": "yearly",
                "description": "Insurance",
                "transaction_date": "2025-01-05",
            },
        )
        assert tx_yearly.status_code == 201

        tx_monthly_income = client.post(
            "/transactions",
            json={
                "category_id": None,
                "amount": "2000.00",
                "type": "income",
                "recurrence": "monthly",
                "description": "Salary",
                "transaction_date": "2025-10-01",
            },
        )
        assert tx_monthly_income.status_code == 201

        tx_yearly_march = client.post(
            "/transactions",
            json={
                "category_id": category_id,
                "amount": "60.00",
                "type": "expense",
                "recurrence": "yearly",
                "description": "Membership",
                "transaction_date": "2025-03-15",
            },
        )
        assert tx_yearly_march.status_code == 201

        tx_update = client.put(
            f"/transactions/{tx_id}",
            json={
                "category_id": category_id,
                "amount": "100.00",
                "type": "expense",
                "recurrence": "none",
                "description": "Groceries March",
                "transaction_date": "2026-03-10",
            },
        )
        assert tx_update.status_code == 200
        assert tx_update.json()["description"] == "Groceries March"

        tx_list = client.get("/transactions?month=2026-03")
        assert tx_list.status_code == 200
        assert len(tx_list.json()) == 1

        report = client.get("/reports/monthly?year=2026&month=3")
        assert report.status_code == 200
        payload = report.json()
        assert payload["actual_income"] == "2000.00"
        assert payload["actual_expenses"] == "160.00"
        assert payload["actual_net"] == "1840.00"
        assert payload["normalized_income"] == "2000.00"
        assert payload["normalized_expenses"] == "115.00"
        assert payload["normalized_net"] == "1885.00"

        tx_delete = client.delete(f"/transactions/{tx_id}")
        assert tx_delete.status_code == 200

        category_delete = client.delete(f"/categories/{category_id}")
        assert category_delete.status_code == 200
