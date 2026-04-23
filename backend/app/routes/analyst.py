from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, desc
from typing import Optional, List
from app.core.database import get_db
from app.core.security import require_analyst
from app.models.user import User, UserRole
from app.models.account import Account, AccountStatus
from app.models.card import Card, CardStatus
from app.models.transaction import Transaction, TransactionStatus
from app.models.fraud_score import FraudScore, RiskLevel
from app.models.analyst_action import AnalystAction, ActionType
from app.schemas.analyst import (
    AnalystActionRequest, AlertRequest, AnalystActionResponse,
    DashboardStats, LiveFeedItem
)
from app.schemas.transaction import TransactionResponse, TransactionListResponse
from app.schemas.user import UserResponse
from app.services.notification_service import send_analyst_alert

router = APIRouter(prefix="/analyst", tags=["Analyst"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(analyst: User = Depends(require_analyst), db: Session = Depends(get_db)):
    total = db.query(func.count(Transaction.id)).scalar() or 0

    fraud_txn_ids = db.query(FraudScore.transaction_id).filter(
        FraudScore.fraud_probability >= 0.60
    ).subquery()
    fraud_count = db.query(func.count(Transaction.id)).filter(
        Transaction.id.in_(fraud_txn_ids)
    ).scalar() or 0

    high_risk = db.query(func.count(FraudScore.id)).filter(FraudScore.risk_level == RiskLevel.HIGH).scalar() or 0
    critical = db.query(func.count(FraudScore.id)).filter(FraudScore.risk_level == RiskLevel.CRITICAL).scalar() or 0

    total_amount = db.query(func.sum(Transaction.amount)).scalar() or 0
    flagged_users = db.query(func.count(User.id)).filter(User.is_flagged == True).scalar() or 0
    blocked_accounts = db.query(func.count(Account.id)).filter(Account.status == AccountStatus.blocked).scalar() or 0

    return DashboardStats(
        total_transactions=total,
        fraud_transactions=fraud_count,
        safe_transactions=total - fraud_count,
        fraud_percentage=round((fraud_count / total * 100) if total else 0, 2),
        high_risk_count=high_risk,
        critical_risk_count=critical,
        total_amount_transacted=float(total_amount),
        flagged_users=flagged_users,
        blocked_accounts=blocked_accounts,
    )


@router.get("/feed", response_model=List[LiveFeedItem])
def get_live_feed(limit: int = 20, analyst: User = Depends(require_analyst), db: Session = Depends(get_db)):
    transactions = (
        db.query(Transaction)
        .options(joinedload(Transaction.fraud_score))
        .order_by(desc(Transaction.created_at))
        .limit(limit)
        .all()
    )
    result = []
    for t in transactions:
        result.append(LiveFeedItem(
            id=t.id,
            transaction_type=t.transaction_type.value,
            amount=float(t.amount),
            status=t.status.value,
            risk_level=t.fraud_score.risk_level.value if t.fraud_score else None,
            fraud_probability=t.fraud_score.fraud_probability if t.fraud_score else None,
            sender_account_id=t.sender_account_id,
            receiver_account_id=t.receiver_account_id,
            created_at=t.created_at,
        ))
    return result


@router.get("/transactions", response_model=TransactionListResponse)
def get_all_transactions(
    page: int = 1,
    page_size: int = 20,
    risk_level: Optional[str] = None,
    transaction_type: Optional[str] = None,
    status: Optional[str] = None,
    analyst: User = Depends(require_analyst),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).options(joinedload(Transaction.fraud_score))

    if risk_level:
        fraud_ids = db.query(FraudScore.transaction_id).filter(
            FraudScore.risk_level == risk_level.upper()
        ).subquery()
        query = query.filter(Transaction.id.in_(fraud_ids))

    if transaction_type:
        query = query.filter(Transaction.transaction_type == transaction_type.upper())

    if status:
        query = query.filter(Transaction.status == status.lower())

    query = query.order_by(desc(Transaction.created_at))
    total = query.count()
    transactions = query.offset((page - 1) * page_size).limit(page_size).all()
    return TransactionListResponse(transactions=transactions, total=total, page=page, page_size=page_size)


@router.get("/transactions/{transaction_id}", response_model=TransactionResponse)
def get_transaction_detail(transaction_id: int, analyst: User = Depends(require_analyst), db: Session = Depends(get_db)):
    txn = db.query(Transaction).options(joinedload(Transaction.fraud_score)).filter(Transaction.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return txn


@router.post("/actions", response_model=AnalystActionResponse)
def take_action(
    payload: AnalystActionRequest,
    analyst: User = Depends(require_analyst),
    db: Session = Depends(get_db)
):
    # Validate targets exist
    if payload.transaction_id:
        txn = db.query(Transaction).filter(Transaction.id == payload.transaction_id).first()
        if not txn:
            raise HTTPException(status_code=404, detail="Transaction not found")

    if payload.target_user_id:
        target_user = db.query(User).filter(User.id == payload.target_user_id).first()
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found")

    # Apply action
    if payload.action_type == ActionType.mark_fraud and payload.transaction_id:
        txn.status = TransactionStatus.flagged

    elif payload.action_type == ActionType.mark_safe and payload.transaction_id:
        txn.status = TransactionStatus.completed

    elif payload.action_type == ActionType.block_account and payload.target_user_id:
        account = db.query(Account).filter(Account.user_id == payload.target_user_id).first()
        if account:
            account.status = AccountStatus.blocked

    elif payload.action_type == ActionType.unblock_account and payload.target_user_id:
        account = db.query(Account).filter(Account.user_id == payload.target_user_id).first()
        if account:
            account.status = AccountStatus.active

    elif payload.action_type == ActionType.block_card and payload.target_user_id:
        account = db.query(Account).filter(Account.user_id == payload.target_user_id).first()
        if account:
            db.query(Card).filter(Card.account_id == account.id).update({"status": CardStatus.blocked})

    elif payload.action_type == ActionType.flag_user and payload.target_user_id:
        target_user.is_flagged = True

    elif payload.action_type == ActionType.unflag_user and payload.target_user_id:
        target_user.is_flagged = False

    action = AnalystAction(
        analyst_id=analyst.id,
        transaction_id=payload.transaction_id,
        target_user_id=payload.target_user_id,
        action_type=payload.action_type,
        notes=payload.notes,
    )
    db.add(action)
    db.commit()
    db.refresh(action)
    return action


@router.post("/alert")
def send_alert(payload: AlertRequest, analyst: User = Depends(require_analyst), db: Session = Depends(get_db)):
    target_user = db.query(User).filter(User.id == payload.user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    results = send_analyst_alert(
        user=target_user,
        message=payload.message,
        subject=payload.subject or "Security Alert - FraudGuard Bank",
        transaction_id=payload.transaction_id,
        db=db,
    )

    action = AnalystAction(
        analyst_id=analyst.id,
        transaction_id=payload.transaction_id,
        target_user_id=payload.user_id,
        action_type=ActionType.send_alert,
        notes=payload.message,
    )
    db.add(action)
    db.commit()

    return {"message": "Alert sent", "results": results}


@router.get("/users", response_model=List[UserResponse])
def get_all_users(
    is_flagged: Optional[bool] = None,
    analyst: User = Depends(require_analyst),
    db: Session = Depends(get_db)
):
    query = db.query(User).filter(User.role == UserRole.customer)
    if is_flagged is not None:
        query = query.filter(User.is_flagged == is_flagged)
    return query.all()


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user_detail(user_id: int, analyst: User = Depends(require_analyst), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
