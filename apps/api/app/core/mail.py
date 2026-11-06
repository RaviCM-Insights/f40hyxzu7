import logging
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr

from app.core.config import settings

logger = logging.getLogger(__name__)


def _send_email(recipient: str, subject: str, body: str) -> None:
    if not settings.password_reset_email_configured or settings.smtp_from_email is None:
        logger.error("security_event=password_reset_email_not_configured")
        return

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = formataddr(("Personal AI Workspace", settings.smtp_from_email))
    message["To"] = recipient
    message.set_content(body)
    context = ssl.create_default_context()
    password = settings.smtp_password.get_secret_value() if settings.smtp_password else ""

    try:
        if settings.smtp_use_ssl:
            with smtplib.SMTP_SSL(
                settings.smtp_host,
                settings.smtp_port,
                timeout=settings.smtp_timeout_seconds,
                context=context,
            ) as server:
                server.login(settings.smtp_username, password)
                server.send_message(message)
        else:
            with smtplib.SMTP(
                settings.smtp_host,
                settings.smtp_port,
                timeout=settings.smtp_timeout_seconds,
            ) as server:
                server.ehlo()
                if settings.smtp_starttls:
                    server.starttls(context=context)
                    server.ehlo()
                server.login(settings.smtp_username, password)
                server.send_message(message)
    except Exception:
        # Never log message bodies, tokens, recipient addresses, or SMTP exception text.
        logger.error("security_event=password_reset_email_delivery_failed")


def send_password_reset_email(recipient: str, reset_url: str, expires_minutes: int) -> None:
    _send_email(
        recipient,
        "Reset your Personal AI Workspace password",
        "We received a request to reset the password for your Personal AI Workspace account.\n\n"
        f"Use this one-time link within {expires_minutes} minutes:\n{reset_url}\n\n"
        "If you did not request this, you can ignore this email. Your password will not change.",
    )


def send_password_changed_email(recipient: str) -> None:
    _send_email(
        recipient,
        "Your Personal AI Workspace password was changed",
        "The password for your Personal AI Workspace account was changed.\n\n"
        "All existing sessions have been signed out. If you did not make this change, "
        "contact your account administrator immediately.",
    )
