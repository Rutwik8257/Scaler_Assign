@echo off
echo Starting Route53 Clone Backend...
cd backend
start cmd /k "python -m uvicorn main:app --reload --port 8000"
cd ..
echo.
echo Backend starting at http://localhost:8000
echo Backend docs at http://localhost:8000/docs
echo.
echo Starting Frontend...
cd frontend
start cmd /k "npm run dev"
cd ..
echo.
echo Frontend starting at http://localhost:3000
echo.
echo Press any key to exit (servers will keep running in new windows)...
pause > nul
