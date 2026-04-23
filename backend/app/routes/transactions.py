from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional, List
from app.core.database import get_db
from app.core.security import require_customer, get_current_user
from app.models.user import User, UserRole
from app.models.account import Account, AccountStatus
from app.models.transaction import Transaction, TransactionType, TransactionStatus
from app.models.fraud_score import FraudScore
from app.schemas.transaction import (
    TransferRequest, UPIPaymentRequest, ATMRequest,
    POSPaymentRequest, TransactionResponse, TransactionListResponse
)
from app.services import ml_service
from app.services.notification_service import notify_high_risk

router = APIRouter(prefix="/transactions", tags=["Transactions"])


def _build_ml_features(txn: Transaction, sender: Account, db: Session) -> dict:
    now = datetime.utcnow()
    one_hour_ago = now - timedelta(hours=1)
    one_day_ago = now - timedelta(hours=24)

    txn_count_1h = db.query(func.count(Transaction.id)).filter(
        Transaction.sender_account_id == sender.id,
        Transaction.created_at >= one_hour_ago
    ).scalar() or 0

    txn_count_24h = db.query(func.count(Transaction.id)).filter(
        Transaction.sender_account_id == sender.id,
        Transaction.created_at >= one_day_ago
    ).scalar() or 0

    # Calculate average amount for deviation
    avg_amount = db.query(func.avg(Transaction.amount)).filter(
        Transaction.sender_account_id == sender.id
    ).scalar() or float(txn.amount)

    amount_deviation = abs(float(txn.amount) - float(avg_amount)) / (float(avg_amount) + 1)

    type_map = {t.value: i for i, t in enumerate(TransactionType)}

    return {
        "amount": float(txn.amount),
        "transaction_type": txn.transaction_type.value,
        "transaction_type_encoded": type_map.get(txn.transaction_type.value, 0),
        "hour_of_day": now.hour,
        "day_of_week": now.weekday(),
        "new_beneficiary": 1 if txn.receiver_account_id and txn_count_24h == 0 else 0,
        "location_mismatch": 0,  # can be enhanced with IP geolocation
        "txn_count_1h": txn_count_1h,
        "txn_count_24h": txn_count_24h,
        "amount_deviation": amount_deviation,
        "merchant_category": txn.merchant_category or "",
        "merchant_category_encoded": hash(txn.merchant_category or "") % 20,
    }


def _score_and_save(txn: Transaction, sender: Account, db: Session):
    features = _build_ml_features(txn, sender, db)
    probability, risk_level, snapshot = ml_service.predict(features)

    fraud_score = FraudScore(
        transaction_id=txn.id,
        fraud_probability=probability,
        risk_level=risk_level,
        feature_snapshot=snapshot,
    )
    db.add(fraud_score)
    db.commit()
    db.refresh(fraud_score)

    # Notify analyst / user if high risk
    if risk_level.value in ("HIGH", "CRITICAL"):
        notify_high_risk(txn, fraud_score, db)

    return fraud_score


@router.post("/transfer", response_model=TransactionResponse)
def fund_transfer(payload: TransferRequest, current_user: User = Depends(require_customer), db: Session = Depends(get_db)):
    sender_account = db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.status == AccountStatus.active
    ).first()
    if not sender_account:
        raise HTTPException(status_code=404, detail="No active account found")
    if sender_account.status == AccountStatus.blocked:
        raise HTTPException(status_code=403, detail="Your account is blocked")
    if sender_account.balance < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    receiver_account = db.query(Account).filter(
        Account.account_number == payload.receiver_account_number
    ).first()
    if not receiver_account:
        raise HTTPException(status_code=404, detail="Receiver account not found")
    if receiver_account.id == sender_account.id:
        raise HTTPException(status_code=400, detail="Cannot transfer to same account")

    txn = Transaction(
        sender_account_id=sender_account.id,
        receiver_account_id=receiver_account.id,
        transaction_type=payload.transaction_type,
        amount=payload.amount,
        description=payload.description,
        status=TransactionStatus.pending,
    )
    db.add(txn)
    db.flush()

    fraud_score = _score_and_save(txn, sender_account, db)

    # Complete transaction
    sender_account.balance -= Decimal(str(payload.amount))
    receiver_account.balance += Decimal(str(payload.amount))
    txn.status = TransactionStatus.completed
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/upi", response_model=TransactionResponse)
def upi_payment(payload: UPIPaymentRequest, current_user: User = Depends(require_customer), db: Session = Depends(get_db)):
    sender_account = db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.status == AccountStatus.active
    ).first()
    if not sender_account:
        raise HTTPException(status_code=404, detail="No active account found")
    if sender_account.balance < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    txn = Transaction(
        sender_account_id=sender_account.id,
        transaction_type=TransactionType.UPI,
        amount=payload.amount,
        description=payload.description,
        upi_id=payload.upi_id,
        merchant_name=payload.merchant_name,
        merchant_category=payload.merchant_category,
        status=TransactionStatus.pending,
    )
    db.add(txn)
    db.flush()

    _score_and_save(txn, sender_account, db)

    sender_account.balance -= Decimal(str(payload.amount))
    txn.status = TransactionStatus.completed
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/atm", response_model=TransactionResponse)
def atm_transaction(payload: ATMRequest, current_user: User = Depends(require_customer), db: Session = Depends(get_db)):
    account = db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.status == AccountStatus.active
    ).first()
    if not account:
        raise HTTPException(status_code=404, detail="No active account found")

    if payload.transaction_type == TransactionType.ATM_WITHDRAW:
        if account.balance < payload.amount:
            raise HTTPException(status_code=400, detail="Insufficient balance")

    txn = Transaction(
        sender_account_id=account.id if payload.transaction_type == TransactionType.ATM_WITHDRAW else None,
        receiver_account_id=account.id if payload.transaction_type == TransactionType.DEPOSIT else None,
        transaction_type=payload.transaction_type,
        amount=payload.amount,
        location=payload.location,
        status=TransactionStatus.pending,
    )
    db.add(txn)
    db.flush()

    _score_and_save(txn, account, db)

    if payload.transaction_type == TransactionType.ATM_WITHDRAW:
        account.balance -= Decimal(str(payload.amount))
    else:
        account.balance += Decimal(str(payload.amount))

    txn.status = TransactionStatus.completed
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/pos", response_model=TransactionResponse)
def pos_payment(payload: POSPaymentRequest, current_user: User = Depends(require_customer), db: Session = Depends(get_db)):
    account = db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.status == AccountStatus.active
    ).first()
    if not account:
        raise HTTPException(status_code=404, detail="No active account found")
    if account.balance < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    txn = Transaction(
        sender_account_id=account.id,
        transaction_type=TransactionType.POS,
        amount=payload.amount,
        merchant_name=payload.merchant_name,
        merchant_category=payload.merchant_category,
        location=payload.location,
        status=TransactionStatus.pending,
    )
    db.add(txn)
    db.flush()

    _score_and_save(txn, account, db)

    account.balance -= Decimal(str(payload.amount))
    txn.status = TransactionStatus.completed
    db.commit()
    db.refresh(txn)
    return txn


@router.get("/my-history", response_model=TransactionListResponse)
def my_transactions(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db)
):
    account = db.query(Account).filter(Account.user_id == current_user.id).first()
    if not account:
        return TransactionListResponse(transactions=[], total=0, page=page, page_size=page_size)

    query = db.query(Transaction).filter(
        (Transaction.sender_account_id == account.id) |
        (Transaction.receiver_account_id == account.id)
    ).order_by(Transaction.created_at.desc())

    total = query.count()
    transactions = query.offset((page - 1) * page_size).limit(page_size).all()
    return TransactionListResponse(transactions=transactions, total=total, page=page, page_size=page_size)


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(transaction_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    txn = db.query(Transaction).filter(Transaction.id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if current_user.role == UserRole.customer:
        account = db.query(Account).filter(Account.user_id == current_user.id).first()
        if not account or (txn.sender_account_id != account.id and txn.receiver_account_id != account.id):
            raise HTTPException(status_code=403, detail="Access denied")

    return txn
