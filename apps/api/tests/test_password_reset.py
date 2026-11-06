from urllib.parse import urlsplit

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api import password_reset
from app.core import mail
from app.core.config import settings
from app.core.security import SESSION_COOKIE


def configure_mail(monkeypatch) -> None:
    monkeypatch.setattr(settings, "app_public_url", "http://localhost:3000")
    monkeypatch.setattr(settings, "password_reset_token_ttl_minutes", 30)
    monkeypatch.setattr(settings, "smtp_host", "smtp.example.com")
    monkeypatch.setattr(settings, "smtp_port", 587)
    monkeypatch.setattr(settings, "smtp_username", "assistant-mailer")
    monkeypatch.setattr(settings, "smtp_password", SecretStr("test-only-smtp-secret"))
    monkeypatch.setattr(settings, "smtp_from_email", "no-reply@example.com")
    monkeypatch.setattr(settings, "smtp_use_ssl", False)
    monkeypatch.setattr(settings, "smtp_starttls", True)


def create_account(client: TestClient) -> None:
    response = client.post(
        "/auth/register",
        json={"email": "person@example.com", "password": "original-password-123"},
    )
    assert response.status_code == 201, response.text


def test_password_reset_changes_password_revokes_sessions_and_consumes_token(
    client: TestClient,
    monkeypatch,
) -> None:
    configure_mail(monkeypatch)
    reset_emails: list[tuple[str, str, int]] = []
    changed_emails: list[str] = []
    monkeypatch.setattr(
        password_reset,
        "send_password_reset_email",
        lambda recipient, url, minutes: reset_emails.append((recipient, url, minutes)),
    )
    monkeypatch.setattr(
        password_reset,
        "send_password_changed_email",
        lambda recipient: changed_emails.append(recipient),
    )
    create_account(client)
    old_session = client.cookies.get(SESSION_COOKIE)
    assert old_session

    requested = client.post("/auth/password-reset/request", json={"email": "PERSON@example.com"})
    assert requested.status_code == 202
    assert requested.json() == {
        "message": "If an account exists for that email, password reset instructions will be sent."
    }
    assert len(reset_emails) == 1
    recipient, reset_url, expiry = reset_emails[0]
    assert recipient == "person@example.com"
    assert expiry == 30
    parsed_reset_url = urlsplit(reset_url)
    assert parsed_reset_url.query == ""
    assert parsed_reset_url.fragment.startswith("reset_token=")
    token = parsed_reset_url.fragment.removeprefix("reset_token=")
    assert token not in requested.text

    confirmed = client.post(
        "/auth/password-reset/confirm",
        json={
            "token": token,
            "password": "replacement-password-456",
            "confirm_password": "replacement-password-456",
        },
    )
    assert confirmed.status_code == 200, confirmed.text
    assert changed_emails == ["person@example.com"]
    assert client.get("/auth/me").status_code == 401
    assert client.cookies.get(SESSION_COOKIE) == old_session
    assert client.post(
        "/auth/login",
        json={"email": "person@example.com", "password": "original-password-123"},
    ).status_code == 401
    assert client.post(
        "/auth/login",
        json={"email": "person@example.com", "password": "replacement-password-456"},
    ).status_code == 200

    reused = client.post(
        "/auth/password-reset/confirm",
        json={
            "token": token,
            "password": "another-replacement-password-789",
            "confirm_password": "another-replacement-password-789",
        },
    )
    assert reused.status_code == 400


def test_password_reset_request_does_not_disclose_account_existence(client: TestClient, monkeypatch) -> None:
    configure_mail(monkeypatch)
    sent: list[str] = []
    monkeypatch.setattr(password_reset, "send_password_reset_email", lambda *args: sent.append(args[0]))
    create_account(client)

    existing = client.post("/auth/password-reset/request", json={"email": "person@example.com"})
    unknown = client.post("/auth/password-reset/request", json={"email": "missing@example.com"})
    assert existing.status_code == unknown.status_code == 202
    assert existing.json() == unknown.json()
    assert sent == ["person@example.com"]


def test_password_reset_request_is_rate_limited_even_for_unknown_accounts(client: TestClient, monkeypatch) -> None:
    configure_mail(monkeypatch)
    monkeypatch.setattr(password_reset, "send_password_reset_email", lambda *_args: None)
    payload = {"email": "not-registered@example.com"}
    responses = [client.post("/auth/password-reset/request", json=payload) for _ in range(4)]
    assert [response.status_code for response in responses] == [202, 202, 202, 429]
    assert all("not-registered@example.com" not in response.text for response in responses)


def test_password_reset_requires_smtp_configuration_without_looking_up_account(
    client: TestClient,
    monkeypatch,
) -> None:
    monkeypatch.setattr(settings, "smtp_host", None)
    response = client.post("/auth/password-reset/request", json={"email": "missing@example.com"})
    assert response.status_code == 503
    assert "SMTP settings" in response.json()["detail"]


def test_password_reset_rejects_mismatched_passwords_and_invalid_tokens(client: TestClient) -> None:
    mismatched = client.post(
        "/auth/password-reset/confirm",
        json={"token": "A" * 43, "password": "replacement-password-456", "confirm_password": "different-password-456"},
    )
    assert mismatched.status_code == 422
    assert "replacement-password-456" not in mismatched.text

    invalid = client.post(
        "/auth/password-reset/confirm",
        json={"token": "A" * 43, "password": "replacement-password-456", "confirm_password": "replacement-password-456"},
    )
    assert invalid.status_code == 400


def test_password_reset_token_expires(client: TestClient, monkeypatch) -> None:
    configure_mail(monkeypatch)
    now = [1_800_000_000]
    reset_emails: list[tuple[str, str, int]] = []
    monkeypatch.setattr(password_reset.time, "time", lambda: now[0])
    monkeypatch.setattr(
        password_reset,
        "send_password_reset_email",
        lambda recipient, url, minutes: reset_emails.append((recipient, url, minutes)),
    )
    create_account(client)
    assert client.post("/auth/password-reset/request", json={"email": "person@example.com"}).status_code == 202
    token = urlsplit(reset_emails[0][1]).fragment.removeprefix("reset_token=")
    now[0] += 31 * 60

    expired = client.post(
        "/auth/password-reset/confirm",
        json={"token": token, "password": "replacement-password-456", "confirm_password": "replacement-password-456"},
    )
    assert expired.status_code == 400


def test_reset_email_uses_starttls_and_sends_the_fragment_link(monkeypatch) -> None:
    configure_mail(monkeypatch)
    events: list[str] = []
    messages = []

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            assert (host, port, timeout) == ("smtp.example.com", 587, 10)
            events.append("connect")

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            events.append("close")

        def ehlo(self):
            events.append("ehlo")

        def starttls(self, context):
            assert context is not None
            events.append("starttls")

        def login(self, username, password):
            assert username == "assistant-mailer"
            assert password == "test-only-smtp-secret"
            events.append("login")

        def send_message(self, message):
            messages.append(message)
            events.append("send")

    monkeypatch.setattr(mail.smtplib, "SMTP", FakeSMTP)
    mail.send_password_reset_email(
        "person@example.com",
        "http://localhost:3000/reset-password#reset_token=sample-one-time-token",
        30,
    )

    assert events == ["connect", "ehlo", "starttls", "ehlo", "login", "send", "close"]
    assert len(messages) == 1
    assert messages[0]["To"] == "person@example.com"
    assert "#reset_token=sample-one-time-token" in messages[0].get_content()
    assert "within 30 minutes" in messages[0].get_content()
