# FraudGuard Banking Platform - Setup Guide

## Prerequisites
- Python 3.10+
- Node.js 18+
- MySQL 8.0+
- Git

---

## Step 1 — MySQL Database

Create the database:
```sql
CREATE DATABASE fraud_detection CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

---

## Step 2 — Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
# Edit .env and fill in:
#   DB_PASSWORD=your_mysql_password
#   TWILIO_ACCOUNT_SID=...
#   TWILIO_AUTH_TOKEN=...
#   TWILIO_PHONE_NUMBER=+1...
#   SMTP_USER=your_email@gmail.com
#   SMTP_PASSWORD=your_app_password
#   SECRET_KEY=any-long-random-string

# Start the server (tables auto-created on first run)
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000
Swagger docs at http://localhost:8000/docs

**Default analyst account (auto-created on first run):**
- Email: `analyst@fraudguard.com`
- Password: `analyst@123`

---

## Step 3 — ML Model Training (Optional but Recommended)

Download the dataset from Kaggle:
- **PaySim** (recommended): https://www.kaggle.com/datasets/ealaxi/paysim1
  - Download `PS_20174392719_1491204439457_log.csv`
  - Rename to `transactions.csv`
  - Place in `backend/ml/data/transactions.csv`

```bash
cd backend
python ml/train.py
```

This will train the XGBoost model and save it to `backend/ml/model.pkl`.
Without the model, the system uses a rule-based fallback scoring system.

---

## Step 4 — Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend will be available at http://localhost:5173

---

## Quick Start (Windows)
Double-click `start.bat` in the project root to launch both servers.

---

## Twilio Setup (SMS Alerts)
1. Create a free account at https://twilio.com
2. Get your Account SID, Auth Token, and a phone number
3. Add them to `backend/.env`

## Gmail SMTP Setup (Email Alerts)
1. Enable 2FA on your Gmail account
2. Go to Google Account → Security → App passwords
3. Generate an app password for "Mail"
4. Use that password as `SMTP_PASSWORD` in `.env`

---

## Project Structure
```
project/
├── backend/
│   ├── app/
│   │   ├── main.py           ← FastAPI entry point
│   │   ├── models/           ← SQLAlchemy DB models
│   │   ├── schemas/          ← Pydantic request/response schemas
│   │   ├── routes/           ← auth, accounts, transactions, analyst
│   │   ├── services/         ← ml_service, notification_service
│   │   └── core/             ← config, security, database, utils
│   ├── ml/
│   │   ├── train.py          ← XGBoost training script
│   │   ├── model.pkl         ← trained model (generated)
│   │   └── data/             ← place Kaggle CSV here
│   └── requirements.txt
│
└── frontend/
    └── src/
        ├── pages/
        │   ├── customer/     ← Dashboard, Transfer, UPI, ATM, History
        │   └── analyst/      ← Dashboard, Transactions, Detail, Users
        ├── components/       ← Navbar, ProtectedRoute, Badges
        ├── context/          ← AuthContext (JWT)
        ├── services/         ← API client (axios)
        └── types/            ← TypeScript interfaces
```
