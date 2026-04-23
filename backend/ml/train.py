"""
XGBoost Fraud Detection Model Training Script
=============================================
Dataset: Indian Financial Transactions (Kaggle)
Run: python ml/train.py

Place the downloaded Kaggle CSV at: ml/data/transactions.csv
Expected columns (adapt in COLUMN_MAP below if different):
  - step, type, amount, nameOrig, oldbalanceOrg, newbalanceOrig,
    nameDest, oldbalanceDest, newbalanceDest, isFraud
"""

import pandas as pd
import numpy as np
import joblib
import os
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, roc_auc_score, confusion_matrix
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier

DATA_PATH = Path(__file__).parent / "data" / "transactions.csv"
MODEL_PATH = Path(__file__).parent / "model.pkl"

# Mapping from dataset column names to our feature names
# Adjust these if your Kaggle dataset has different column names
COLUMN_MAP = {
    "type": "transaction_type",
    "amount": "amount",
    "isFraud": "is_fraud",
    "step": "hour_of_day",  # step maps loosely to hour
}

TRANSACTION_TYPE_MAP = {
    "PAYMENT": 0,
    "TRANSFER": 1,
    "CASH_OUT": 2,
    "DEBIT": 3,
    "CASH_IN": 4,
    "UPI": 5,
    "NEFT": 6,
    "IMPS": 7,
    "RTGS": 8,
    "ATM_WITHDRAW": 9,
    "DEPOSIT": 10,
    "POS": 11,
    "FUND_TRANSFER": 12,
}


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    # Rename columns
    df = df.rename(columns={v: k for k, v in COLUMN_MAP.items() if v in df.columns})

    # Encode transaction type
    if "transaction_type" in df.columns:
        df["transaction_type_encoded"] = df["transaction_type"].map(
            lambda x: TRANSACTION_TYPE_MAP.get(str(x).upper(), 0)
        )
    else:
        df["transaction_type_encoded"] = 0

    # Hour from step (step = 1 hour in PaySim)
    if "step" in df.columns:
        df["hour_of_day"] = df["step"] % 24
        df["day_of_week"] = (df["step"] // 24) % 7
    else:
        df["hour_of_day"] = 12
        df["day_of_week"] = 0

    # Balance deviation features (if columns exist)
    if "oldbalanceOrg" in df.columns and "newbalanceOrig" in df.columns:
        df["balance_change"] = df["oldbalanceOrg"] - df["newbalanceOrig"]
        df["expected_new_balance"] = df["oldbalanceOrg"] - df["amount"]
        df["balance_discrepancy"] = (df["newbalanceOrig"] - df["expected_new_balance"]).abs()
    else:
        df["balance_change"] = df["amount"]
        df["balance_discrepancy"] = 0

    # Synthetic velocity & deviation features (not available in raw data, set to 0)
    df["txn_count_1h"] = 0
    df["txn_count_24h"] = 0
    df["amount_deviation"] = 0
    df["new_beneficiary"] = 0
    df["location_mismatch"] = 0
    df["merchant_category_encoded"] = 0

    return df


FEATURE_COLUMNS = [
    "amount",
    "hour_of_day",
    "day_of_week",
    "new_beneficiary",
    "location_mismatch",
    "txn_count_1h",
    "txn_count_24h",
    "amount_deviation",
    "transaction_type_encoded",
    "merchant_category_encoded",
]


def train():
    if not DATA_PATH.exists():
        print(f"Dataset not found at {DATA_PATH}")
        print("Please download the Kaggle dataset and place it at ml/data/transactions.csv")
        print("\nRecommended datasets:")
        print("  1. PaySim: https://www.kaggle.com/datasets/ealaxi/paysim1")
        print("  2. UPI Fraud: https://www.kaggle.com/datasets/nehaprabhavalkar/av-healthcare-analytics-ii")
        print("  3. Credit Card Fraud (Indian): search 'indian credit card fraud kaggle'")
        return

    print(f"Loading dataset from {DATA_PATH}...")
    df = pd.read_csv(DATA_PATH)
    print(f"Dataset shape: {df.shape}")
    print(f"Columns: {df.columns.tolist()}")

    if "isFraud" not in df.columns and "is_fraud" not in df.columns:
        print("ERROR: Dataset must have an 'isFraud' or 'is_fraud' column")
        return

    df = engineer_features(df)
    target_col = "isFraud" if "isFraud" in df.columns else "is_fraud"

    print(f"\nFraud distribution:\n{df[target_col].value_counts()}")

    X = df[FEATURE_COLUMNS].fillna(0)
    y = df[target_col]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    print(f"\nTraining XGBoost model...")
    scale_pos_weight = (y_train == 0).sum() / (y_train == 1).sum()
    print(f"scale_pos_weight (class imbalance): {scale_pos_weight:.2f}")

    model = XGBClassifier(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        scale_pos_weight=scale_pos_weight,
        use_label_encoder=False,
        eval_metric="auc",
        random_state=42,
        n_jobs=-1,
    )

    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=50)

    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    print("\n=== Model Performance ===")
    print(classification_report(y_test, y_pred, target_names=["Legitimate", "Fraud"]))
    print(f"ROC-AUC Score: {roc_auc_score(y_test, y_prob):.4f}")
    print(f"\nConfusion Matrix:\n{confusion_matrix(y_test, y_pred)}")

    print(f"\nSaving model to {MODEL_PATH}...")
    joblib.dump(model, MODEL_PATH)
    print("Model saved successfully!")

    # Save feature importance
    importance = pd.Series(model.feature_importances_, index=FEATURE_COLUMNS)
    print(f"\nFeature Importance:\n{importance.sort_values(ascending=False)}")


if __name__ == "__main__":
    train()
