from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.analyst_action import ActionType


class AnalystActionRequest(BaseModel):
    transaction_id: Optional[int] = None
    target_user_id: Optional[int] = None
    action_type: ActionType
    notes: Optional[str] = None


class AlertRequest(BaseModel):
    user_id: int
    transaction_id: Optional[int] = None
    message: str
    subject: Optional[str] = "Security Alert - FraudGuard Bank"


class AnalystActionResponse(BaseModel):
    id: int
    analyst_id: int
    transaction_id: Optional[int]
    target_user_id: Optional[int]
    action_type: ActionType
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_transactions: int
    fraud_transactions: int
    safe_transactions: int
    fraud_percentage: float
    high_risk_count: int
    critical_risk_count: int
    total_amount_transacted: float
    flagged_users: int
    blocked_accounts: int


class LiveFeedItem(BaseModel):
    id: int
    transaction_type: str
    amount: float
    status: str
    risk_level: Optional[str]
    fraud_probability: Optional[float]
    sender_account_id: Optional[int]
    receiver_account_id: Optional[int]
    created_at: datetime

    model_config = {"from_attributes": True}
