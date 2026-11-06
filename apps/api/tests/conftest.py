import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.dependencies import get_db
from app.core.password_reset_limits import clear_password_reset_limits
from app.db.base import Base
from app.main import _auth_attempts, _resource_attempts, _voice_attempts, app


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(engine)

    def override_get_db():
        with TestingSession() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    _auth_attempts.clear()
    _voice_attempts.clear()
    _resource_attempts.clear()
    clear_password_reset_limits()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def register(client: TestClient, email: str = "person@example.com") -> str:
    response = client.post("/auth/register", json={"email": email, "password": "a-long-test-password-123"})
    assert response.status_code == 201, response.text
    return response.json()["csrf_token"]


def csrf(token: str) -> dict[str, str]:
    return {"X-CSRF-Token": token}

