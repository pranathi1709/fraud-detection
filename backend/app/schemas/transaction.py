from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime
from decimal import Decimal
from app.models.transaction import TransactionType, TransactionStatus


class TransferRequest(BaseModel):
    receiver_account_number: str
    amount: Decimal
    description: Optional[str] = None
    transaction_type: TransactionType = TransactionType.FUND_TRANSFER

    @field_validator("amount")
    @classmethod
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("Amount must be positive")
        return v


class UPIPaymentRequest(BaseModel):
    upi_id: str
    amount: Decimal
    description: Optional[str] = None
    merchant_name: Optional[str] = None
    merchant_category: Optional[str] = None

    @field_validator("amount")
    @classmethod
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("Amount must be positive")
        return v


class ATMRequest(BaseModel):
    amount: Decimal
    transaction_type: TransactionType  # ATM_WITHDRAW or DEPOSIT
    location: Optional[str] = None

    @field_validator("amount")
    @classmethod
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError("Amount must be positive")
        return v


class POSPaymentRequest(BaseModel):
    amount: Decimal
    merchant_name: str
    merchant_category: Optional[str] = None
    location: Optional[str] = None


class FraudScoreResponse(BaseModel):
    fraud_probability: float
    risk_level: str
    model_version: str

    model_config = {"from_attributes": True}


class TransactionResponse(BaseModel):
    id: int
    sender_account_id: Optional[int]
    receiver_account_id: Optional[int]
    transaction_type: TransactionType
    amount: Decimal
    description: Optional[str]
    upi_id: Optional[str]
    merchant_name: Optional[str]
    merchant_category: Optional[str]
    status: TransactionStatus
    location: Optional[str]
    created_at: datetime
    fraud_score: Optional[FraudScoreResponse] = None

    model_config = {"from_attributes": True}


class TransactionListResponse(BaseModel):
    transactions: list[TransactionResponse]
    total: int
    page: int
    page_size: int
