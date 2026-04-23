import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.notification import Notification, NotificationChannel, NotificationStatus

logger = logging.getLogger(__name__)


def _send_email(to_email: str, subject: str, body: str) -> bool:
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.EMAIL_FROM
        msg["To"] = to_email

        html_body = f"""
        <html><body>
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #1a1a2e; padding: 20px; text-align: center;">
                <h2 style="color: #e94560;">FraudGuard Bank</h2>
            </div>
            <div style="padding: 20px; background: #f9f9f9;">
                <p>{body}</p>
            </div>
            <div style="padding: 10px; background: #eee; text-align: center; font-size: 12px;">
                This is an automated security message from FraudGuard Bank.
            </div>
        </div>
        </body></html>
        """
        msg.attach(MIMEText(body, "plain"))
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAIL_FROM, to_email, msg.as_string())
        return True
    except Exception as e:
        logger.error(f"Email send failed to {to_email}: {e}")
        return False


def _send_sms(to_phone: str, message: str) -> bool:
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(
            body=message,
            from_=settings.TWILIO_PHONE_NUMBER,
            to=to_phone,
        )
        return True
    except Exception as e:
        logger.error(f"SMS send failed to {to_phone}: {e}")
        return False


def _record_notification(
    db: Session,
    user_id: int,
    transaction_id: Optional[int],
    channel: NotificationChannel,
    subject: str,
    message: str,
    success: bool,
):
    notif = Notification(
        user_id=user_id,
        transaction_id=transaction_id,
        channel=channel,
        subject=subject,
        message=message,
        status=NotificationStatus.sent if success else NotificationStatus.failed,
    )
    db.add(notif)
    db.commit()


def notify_high_risk(txn, fraud_score, db: Session):
    """Auto-notify customer when HIGH/CRITICAL transaction is detected."""
    from app.models.account import Account
    from app.models.user import User

    account = db.query(Account).filter(Account.id == txn.sender_account_id).first()
    if not account:
        return

    user = db.query(User).filter(User.id == account.user_id).first()
    if not user:
        return

    risk = fraud_score.risk_level.value
    prob = round(fraud_score.fraud_probability * 100, 1)
    amount = float(txn.amount)
    txn_type = txn.transaction_type.value

    subject = f"[{risk} RISK] Suspicious Transaction Alert - FraudGuard Bank"
    message = (
        f"Dear {user.name},\n\n"
        f"A {risk} risk transaction has been detected on your account.\n\n"
        f"Transaction Details:\n"
        f"  Type     : {txn_type}\n"
        f"  Amount   : ₹{amount:,.2f}\n"
        f"  Risk     : {risk} ({prob}% fraud probability)\n"
        f"  Time     : {txn.created_at}\n\n"
        f"If this was not you, please contact us immediately.\n\n"
        f"FraudGuard Bank Security Team"
    )
    sms_message = (
        f"[FraudGuard] {risk} RISK alert! ₹{amount:,.0f} {txn_type} detected. "
        f"Fraud probability: {prob}%. Contact us if unauthorized."
    )

    email_ok = _send_email(user.email, subject, message)
    _record_notification(db, user.id, txn.id, NotificationChannel.email, subject, message, email_ok)

    sms_ok = _send_sms(user.phone, sms_message)
    _record_notification(db, user.id, txn.id, NotificationChannel.sms, subject, sms_message, sms_ok)


def send_analyst_alert(user, message: str, subject: str, transaction_id: Optional[int], db: Session) -> dict:
    """Send custom alert from analyst to customer via Email + SMS."""
    email_ok = _send_email(user.email, subject, message)
    _record_notification(db, user.id, transaction_id, NotificationChannel.email, subject, message, email_ok)

    sms_message = f"[FraudGuard Bank] {message[:140]}"
    sms_ok = _send_sms(user.phone, sms_message)
    _record_notification(db, user.id, transaction_id, NotificationChannel.sms, subject, sms_message, sms_ok)

    return {"email": "sent" if email_ok else "failed", "sms": "sent" if sms_ok else "failed"}
