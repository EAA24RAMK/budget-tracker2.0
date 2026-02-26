from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.db.init_db import init_db
from app.db.session import SessionLocal
from app.main import app
from app.models import Category, Transaction, User


def _cleanup_users() -> None:
    init_db()
    with SessionLocal() as db:
        db.execute(delete(Transaction))
        db.execute(delete(Category))
        db.execute(delete(User))
        db.commit()


def test_auth_register_login_me_logout_flow() -> None:
    _cleanup_users()
    with TestClient(app) as client:
        register_response = client.post(
            "/auth/register",
            json={"email": "demo@example.com", "password": "password123"},
        )
        assert register_response.status_code == 201
        assert register_response.json()["email"] == "demo@example.com"

        me_before_login = client.get("/auth/me")
        assert me_before_login.status_code == 401

        login_response = client.post(
            "/auth/login",
            json={"email": "demo@example.com", "password": "password123"},
        )
        assert login_response.status_code == 200

        me_after_login = client.get("/auth/me")
        assert me_after_login.status_code == 200
        assert me_after_login.json()["email"] == "demo@example.com"

        logout_response = client.post("/auth/logout")
        assert logout_response.status_code == 200

        me_after_logout = client.get("/auth/me")
        assert me_after_logout.status_code == 401
