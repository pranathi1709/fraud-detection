from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Numeric, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class TransactionType(str, enum.Enum):
    UPI = "UPI"
    NEFT = "NEFT"
    IMPS = "IMPS"
    RTGS = "RTGS"
    ATM_WITHDRAW = "ATM_WITHDRAW"
    DEPOSIT = "DEPOSIT"
    POS = "POS"
    FUND_TRANSFER = "FUND_TRANSFER"


class TransactionStatus(str, enum.Enum):
    pending = "pending"
    completed = "completed"
    failed = "failed"
    flagged = "flagged"
    reversed = "reversed"


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    sender_account_id = Column(Integer, ForeignKey("accounts.id"), nullable=True)
    receiver_account_id = Column(Integer, ForeignKey("accounts.id"), nullable=True)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    description = Column(String(255), nullable=True)
    upi_id = Column(String(100), nullable=True)
    merchant_name = Column(String(100), nullable=True)
    merchant_category = Column(String(50), nullable=True)
    status = Column(Enum(TransactionStatus), default=TransactionStatus.pending)
    location = Column(String(100), nullable=True)
    device_id = Column(String(100), nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    sender_account = relationship("Account", back_populates="sent_transactions", foreign_keys=[sender_account_id])
    receiver_account = relationship("Account", back_populates="received_transactions", foreign_keys=[receiver_account_id])
    fraud_score = relationship("FraudScore", back_populates="transaction", uselist=False)
    analyst_actions = relationship("AnalystAction", back_populates="transaction")
    notifications = relationship("Notification", back_populates="transaction")
