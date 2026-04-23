from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from decimal import Decimal
from app.models.account import AccountType, AccountStatus


class AccountCreate(BaseModel):
    account_type: AccountType = AccountType.savings


class AccountResponse(BaseModel):
    id: int
    user_id: int
    account_number: str
    ifsc_code: str
    bank_name: str
    balance: Decimal
    account_type: AccountType
    status: AccountStatus
    created_at: datetime

    model_config = {"from_attributes": True}


class AccountSummary(BaseModel):
    id: int
    account_number: str
    bank_name: str
    balance: Decimal
    account_type: AccountType
    status: AccountStatus

    model_config = {"from_attributes": True}
