import os
import joblib
import numpy as np
from pathlib import Path
from app.models.fraud_score import RiskLevel

MODEL_PATH = Path(__file__).parent.parent.parent / "ml" / "model.pkl"

_model = None


def load_model():
    global _model
    if MODEL_PATH.exists():
        _model = joblib.load(MODEL_PATH)
    else:
        _model = None  # fallback to rule-based scoring


def get_risk_level(probability: float) -> RiskLevel:
    if probability >= 0.85:
        return RiskLevel.CRITICAL
    elif probability >= 0.60:
        return RiskLevel.HIGH
    elif probability >= 0.30:
        return RiskLevel.MEDIUM
    else:
        return RiskLevel.LOW


def _rule_based_score(features: dict) -> float:
    """Fallback scoring when model is not yet trained."""
    score = 0.05  # base low risk

    amount = features.get("amount", 0)
    if amount > 100000:
        score += 0.35
    elif amount > 50000:
        score += 0.20
    elif amount > 10000:
        score += 0.10

    hour = features.get("hour_of_day", 12)
    if hour < 6 or hour > 23:
        score += 0.20

    if features.get("new_beneficiary", 0):
        score += 0.15

    if features.get("location_mismatch", 0):
        score += 0.20

    velocity = features.get("txn_count_1h", 0)
    if velocity > 5:
        score += 0.25
    elif velocity > 3:
        score += 0.10

    txn_type = features.get("transaction_type", "")
    if txn_type in ["ATM_WITHDRAW"]:
        score += 0.05

    return min(score, 0.99)


def predict(features: dict) -> tuple[float, RiskLevel, dict]:
    """
    Returns (fraud_probability, risk_level, feature_snapshot)
    """
    feature_snapshot = {
        "amount": features.get("amount", 0),
        "transaction_type": features.get("transaction_type", ""),
        "hour_of_day": features.get("hour_of_day", 12),
        "new_beneficiary": features.get("new_beneficiary", 0),
        "location_mismatch": features.get("location_mismatch", 0),
        "txn_count_1h": features.get("txn_count_1h", 0),
        "txn_count_24h": features.get("txn_count_24h", 0),
        "amount_deviation": features.get("amount_deviation", 0),
        "merchant_category": features.get("merchant_category", ""),
    }

    if _model is not None:
        try:
            # Build feature vector matching training order
            feature_vector = np.array([[
                features.get("amount", 0),
                features.get("hour_of_day", 12),
                features.get("day_of_week", 0),
                features.get("new_beneficiary", 0),
                features.get("location_mismatch", 0),
                features.get("txn_count_1h", 0),
                features.get("txn_count_24h", 0),
                features.get("amount_deviation", 0),
                features.get("transaction_type_encoded", 0),
                features.get("merchant_category_encoded", 0),
            ]])
            probability = float(_model.predict_proba(feature_vector)[0][1])
        except Exception:
            probability = _rule_based_score(features)
    else:
        probability = _rule_based_score(features)

    risk_level = get_risk_level(probability)
    return probability, risk_level, feature_snapshot
