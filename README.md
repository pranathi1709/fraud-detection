# FraudGuard — Real-Time Banking Fraud Detection System

A full-stack banking platform that uses **machine learning (XGBoost)** to detect fraudulent transactions in real-time, with a customer banking interface and an analyst monitoring dashboard.

---

## Features

### Customer Features
- Secure registration and JWT-based login
- Auto-generated bank account with ₹10,000 opening balance
- Fund transfers (NEFT, IMPS, RTGS, FUND_TRANSFER)
- UPI payments with merchant categorization
- ATM withdrawals and deposits
- POS payments
- Transaction history with risk indicators
- Automatic SMS + Email alerts for high-risk transactions

### Analyst Features
- Real-time dashboard with 5-second auto-refresh
- Live transaction feed with risk levels
- Visual analytics (pie chart, bar chart) using Recharts
- Filter transactions by risk level, type, and status
- Detailed transaction view with fraud probability and feature breakdown
- Action buttons: Mark Fraud, Mark Safe, Block Account, Block Card, Flag User, Send Alert
- Complete audit trail of all analyst actions
- User management with flag/unflag and block/unblock functionality

### ML & Security
- **XGBoost** classifier trained on Kaggle's PaySim dataset
- Rule-based fallback scoring when ML model is unavailable
- 4 risk levels: LOW (<30%), MEDIUM (30-60%), HIGH (60-85%), CRITICAL (85%+)
- 10 behavioral features including velocity, amount deviation, and beneficiary patterns
- bcrypt password hashing
- Role-based access control (customer vs analyst)
- JWT token authentication with 60-minute expiry
- CORS protection

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS 4, Recharts, React Router 7, Axios, Lucide React |
| **Backend** | FastAPI, Uvicorn, SQLAlchemy 2.0, Pydantic, python-jose (JWT), passlib + bcrypt |
| **Machine Learning** | XGBoost, scikit-learn, pandas, NumPy, joblib |
| **Database** | MySQL 8.0+, PyMySQL, Alembic |
| **Notifications** | Twilio (SMS), Gmail SMTP (Email) |
