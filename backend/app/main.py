from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.core.database import create_tables
from app.core.config import settings
from app.services import ml_service
from app.routes import auth, accounts, transactions, analyst


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    create_tables()
    ml_service.load_model()
    _seed_analyst()
    yield
    # Shutdown (nothing needed)


def _seed_analyst():
    """Create a default analyst account if none exists."""
    from app.core.database import SessionLocal
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.role == UserRole.analyst).first()
        if not existing:
            analyst = User(
                name="Admin Analyst",
                email="analyst@fraudguard.com",
                phone="+919999999999",
                password_hash=hash_password("analyst@123"),
                role=UserRole.analyst,
            )
            db.add(analyst)
            db.commit()
            print("Default analyst created: analyst@fraudguard.com / analyst@123")
    finally:
        db.close()


app = FastAPI(
    title="FraudGuard Banking API",
    description="Data-Driven Financial Anomaly Detection System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(accounts.router)
app.include_router(transactions.router)
app.include_router(analyst.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "FraudGuard Banking API", "version": "1.0.0"}
