@echo off
echo Starting FraudGuard Banking Platform...

REM Start Backend
echo.
echo [1/2] Starting FastAPI Backend on port 8000...
start "FraudGuard Backend" cmd /k "cd /d %~dp0backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak > nul

REM Start Frontend
echo [2/2] Starting React Frontend on port 5173...
start "FraudGuard Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ============================================
echo  FraudGuard is starting up!
echo  Frontend:  http://localhost:5173
echo  Backend:   http://localhost:8000
echo  API Docs:  http://localhost:8000/docs
echo ============================================
echo.
echo Default Analyst Login:
echo   Email:    analyst@fraudguard.com
echo   Password: analyst@123
echo.
pause
