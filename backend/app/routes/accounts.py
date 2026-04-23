from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user, require_customer
from app.models.user import User
from app.models.account import Account
from app.schemas.account import AccountResponse, AccountSummary
from typing import List

router = APIRouter(prefix="/accounts", tags=["Accounts"])


@router.get("/me", response_model=List[AccountSummary])
def get_my_accounts(current_user: User = Depends(require_customer), db: Session = Depends(get_db)):
    accounts = db.query(Account).filter(Account.user_id == current_user.id).all()
    return accounts


@router.get("/{account_id}", response_model=AccountResponse)
def get_account(account_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    # Customer can only see their own account; analyst can see any
    from app.models.user import UserRole
    if current_user.role == UserRole.customer and account.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return account


@router.get("/number/{account_number}", response_model=AccountSummary)
def get_account_by_number(account_number: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.account_number == account_number).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account
