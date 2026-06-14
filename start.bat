@echo off
echo.
echo  =======================================================
echo   Jeevan Healthcare Platform -- Full Startup
echo  =======================================================
echo.
echo  SERVICE MAP:
echo    :5000  jeevan-online-hospital     Hospital portal + Gemini
echo    :5001  jeevan-online-personalized Patient care / vitals
echo    :5002  jeevan-govt               Government dashboard
echo    :8001  jeevan-offline-services   Screening AI + chat
echo    :5173  jeevan-frontend           The UI (all portals)
echo.
echo  NOTE: jeevan-offline-diseases is a CLI only.
echo        Run it with: cd jeevan-offline-diseases ^& python main.py
echo.

echo  [1/5] Hospital Backend (port 5000)...
start "Hospital Backend :5000" cmd /k "cd /d %~dp0jeevan-online-hospital && set PORT=5000 && npm run dev"
timeout /t 2 /nobreak >nul

echo  [2/5] Personalized Care Backend (port 5001)...
start "Personalized Backend :5001" cmd /k "cd /d %~dp0jeevan-online-personalized && set PORT=5001 && npm run dev"
timeout /t 2 /nobreak >nul

echo  [3/5] Government Backend (port 5002)...
start "Govt Backend :5002" cmd /k "cd /d %~dp0jeevan-govt\health-intelligence-backend && set PORT=5002 && npm run dev"
timeout /t 2 /nobreak >nul

echo  [4/5] Offline Screening Service (port 8001)...
start "Offline Services :8001" cmd /k "cd /d %~dp0jeevan-offline-services && (if exist venv\Scripts\activate.bat call venv\Scripts\activate.bat) && uvicorn main:app --host 0.0.0.0 --port 8001 --reload"
timeout /t 2 /nobreak >nul

echo  [5/5] Frontend (port 5173)...
start "Frontend :5173" cmd /k "cd /d %~dp0jeevan-frontend && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo  =======================================================
echo   Frontend     http://localhost:5173
echo   Hospital     http://localhost:5000/api/health
echo   Personalized http://localhost:5001/api/health
echo   Govt         http://localhost:5002/api/health
echo   Screening    http://localhost:8001/health
echo  =======================================================
echo.
echo  Demo login -- Hospital:
echo    Health Worker : hw@jeevan.health / jeevan2025
echo    Doctor        : doctor@jeevan.health / jeevan2025
echo.
echo  Demo login -- Government:
echo    gov@jeevan.health / jeevan2025
echo.
echo  Offline Diseases CLI (no server):
echo    cd jeevan-offline-diseases ^& python main.py
echo.
pause
