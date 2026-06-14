# ── Jeevan — Full Platform Startup ───────────────────────────────────────────
# Run from workspace root: .\start.ps1
#
# SERVICE MAP:
#   port 5000 — jeevan-online-hospital   (Hospital portal + Gemini AI)
#   port 5001 — jeevan-online-personalized  (Patient care plans / vitals)
#   port 5002 — jeevan-govt              (Government dashboard)
#   port 8001 — jeevan-offline-services  (Symptom screening AI + chat)
#   port 5173 — jeevan-frontend          (The UI — all portals)
#
# NOTE: jeevan-offline-diseases is a CLI tool (python main.py) — no server.
#       Run it separately in a terminal when needed.

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║     Jeevan Healthcare Platform — Startup     ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── 1. Hospital backend (port 5000) ──────────────────────────────────────────
Write-Host "  [1/5] Hospital Backend         → port 5000" -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\jeevan-online-hospital'; `$env:PORT='5000'; Write-Host '★ Hospital Backend  :5000' -ForegroundColor Cyan; npm run dev"
)
Start-Sleep -Seconds 2

# ── 2. Personalized care backend (port 5001) ──────────────────────────────────
Write-Host "  [2/5] Personalized Care Backend → port 5001" -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\jeevan-online-personalized'; `$env:PORT='5001'; Write-Host '★ Personalized Backend :5001' -ForegroundColor Cyan; npm run dev"
)
Start-Sleep -Seconds 2

# ── 3. Government backend (port 5002) ─────────────────────────────────────────
Write-Host "  [3/5] Government Backend        → port 5002" -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\jeevan-govt\health-intelligence-backend'; `$env:PORT='5002'; Write-Host '★ Govt Backend :5002' -ForegroundColor Cyan; npm run dev"
)
Start-Sleep -Seconds 2

# ── 4. Offline screening service (port 8001) ──────────────────────────────────
Write-Host "  [4/5] Offline Screening         → port 8001" -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\jeevan-offline-services'; Write-Host '★ Offline Services :8001' -ForegroundColor Cyan; if (Test-Path '.\venv\Scripts\Activate.ps1') { .\venv\Scripts\Activate.ps1 }; uvicorn main:app --host 0.0.0.0 --port 8001 --reload"
)
Start-Sleep -Seconds 2

# ── 5. Frontend (port 5173) ───────────────────────────────────────────────────
Write-Host "  [5/5] Frontend                  → port 5173" -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoExit", "-Command",
  "cd '$PSScriptRoot\jeevan-frontend'; Write-Host '★ Frontend :5173' -ForegroundColor Cyan; npm run dev"
)
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "  ┌─────────────────────────────────────────────────────┐" -ForegroundColor White
Write-Host "  │  All services launched. Open:                       │" -ForegroundColor White
Write-Host "  │                                                     │" -ForegroundColor White
Write-Host "  │  Frontend    →  http://localhost:5173               │" -ForegroundColor Green
Write-Host "  │  Hospital    →  http://localhost:5000/api/health    │" -ForegroundColor White
Write-Host "  │  Personalized→  http://localhost:5001/api/health    │" -ForegroundColor White
Write-Host "  │  Govt        →  http://localhost:5002/api/health    │" -ForegroundColor White
Write-Host "  │  Screening   →  http://localhost:8001/health        │" -ForegroundColor White
Write-Host "  └─────────────────────────────────────────────────────┘" -ForegroundColor White
Write-Host ""
Write-Host "  Demo credentials:" -ForegroundColor Yellow
Write-Host "    Hospital HW   : hw@jeevan.health / jeevan2025" -ForegroundColor White
Write-Host "    Hospital Dr   : doctor@jeevan.health / jeevan2025" -ForegroundColor White
Write-Host "    Government    : gov@jeevan.health / jeevan2025" -ForegroundColor White
Write-Host ""
Write-Host "  Offline Diseases CLI (no server needed):" -ForegroundColor Yellow
Write-Host "    cd jeevan-offline-diseases && python main.py" -ForegroundColor White
Write-Host ""
