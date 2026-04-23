from sqlalchemy import Column, Integer, String, Enum, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class CardType(str, enum.Enum):
    debit = "debit"
    credit = "credit"


class CardStatus(str, enum.Enum):
    active = "active"
    blocked = "blocked"


class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    card_number_masked = Column(String(20), nullable=False)  # last 4 digits stored
    card_type = Column(Enum(CardType), default=CardType.debit)
    expiry_month = Column(Integer, nullable=False)
    expiry_year = Column(Integer, nullable=False)
    status = Column(Enum(CardStatus), default=CardStatus.active)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    account = relationship("Account", back_populates="cards")
