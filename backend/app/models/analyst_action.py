from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class ActionType(str, enum.Enum):
    mark_fraud = "mark_fraud"
    mark_safe = "mark_safe"
    block_account = "block_account"
    unblock_account = "unblock_account"
    block_card = "block_card"
    flag_user = "flag_user"
    unflag_user = "unflag_user"
    send_alert = "send_alert"


class AnalystAction(Base):
    __tablename__ = "analyst_actions"

    id = Column(Integer, primary_key=True, index=True)
    analyst_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), nullable=True)
    target_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action_type = Column(Enum(ActionType), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    analyst = relationship("User", back_populates="analyst_actions", foreign_keys=[analyst_id])
    transaction = relationship("Transaction", back_populates="analyst_actions")
