from sqlalchemy import Column, Integer, String, Enum, Boolean, DateTime, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class AccountType(str, enum.Enum):
    savings = "savings"
    current = "current"


class AccountStatus(str, enum.Enum):
    active = "active"
    blocked = "blocked"
    suspended = "suspended"


class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    account_number = Column(String(20), unique=True, nullable=False, index=True)
    ifsc_code = Column(String(15), nullable=False)
    bank_name = Column(String(100), nullable=False, default="FraudGuard Bank")
    balance = Column(Numeric(15, 2), default=0.00)
    account_type = Column(Enum(AccountType), default=AccountType.savings)
    status = Column(Enum(AccountStatus), default=AccountStatus.active)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="accounts")
    cards = relationship("Card", back_populates="account")
    sent_transactions = relationship("Transaction", back_populates="sender_account", foreign_keys="Transaction.sender_account_id")
    received_transactions = relationship("Transaction", back_populates="receiver_account", foreign_keys="Transaction.receiver_account_id")
