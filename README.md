# Jeevan — AI-Powered Rural Healthcare Platform

> Hackathon project · Three portals · Works offline · Powered by Gemini AI

Jeevan is a full-stack rural healthcare platform connecting patients, health workers, doctors, and government officials. It works **online and offline**, covers **13 disease screening modules**, and uses **Gemini AI** for real-time clinical risk assessment and government health intelligence.

---

## Three Portals

| Portal | Who uses it | What it does |
|--------|-------------|--------------|
| **Patient** | Patients, ASHA workers | Symptom screening, AI health agent, care plans, vitals tracking |
| **Hospital** | Health Workers, Doctors | Patient registration, Gemini risk assessment, referral workflow |
| **Government** | District Health Officers | Heatmap analytics, outbreak detection, Gemini improvement insights |

---

## Architecture

```
jeevan-frontend/          React + Vite + TanStack Router  :5173
jeevan-online-hospital/   Node + Express + Prisma + Gemini :5000  Hospital portal
jeevan-online-personalized/ Node + Express + Prisma        :5001  Patient care plans
jeevan-govt/              Node + Express + Prisma + Gemini :5002  Government dashboard
jeevan-offline-services/  Python + FastAPI                 :8001  Screening AI + chat
jeevan-agents/            Python + FastAPI                 :8000  Voice AI (Twilio)
jeevan-offline-diseases/  Python CLI (no server)           —      Offline triage tool
```

---

## Gemini AI Integration

**Hospital portal — Clinical Risk Assessment**
- Health worker adds patient visit and vitals
- Backend sends clinical data to **Gemini 2.0 Flash** with a structured medical prompt
- Returns: risk score (0-10), risk level (LOW/MEDIUM/HIGH), risk reasons, AI clinical summary, possible outcome if untreated, referral suggestion, follow-up plan
- Doctor reviews, corrects AI findings, and approves or rejects the referral
- Falls back to rule-based engine if Gemini is unavailable

**Government portal — Heatmap Improvement Insights**
- Government officer clicks "Analyze" on any heatmap layer
- Each critical area is sent to **Gemini 2.0 Flash** individually
- Returns: readiness score, resource signal assessment, reason for poor readiness, predicted impact, specific actionable recommendations, timeline, responsible unit
- Falls back to local rule-based analysis if backend is offline

---

## Quick Start

```powershell
# Windows — launches all services in separate terminals
.\start.ps1

# or double-click
start.bat
```

Open `http://localhost:5173`

**Hospital login:**
- Health Worker: `hw@jeevan.health` / `jeevan2025`
- Doctor: `doctor@jeevan.health` / `jeevan2025`

**Government login:**
- `gov@jeevan.health` / `jeevan2025`

---

## Patient Portal Features

- **13 screening modules** — Pregnancy danger signs, maternal emergency, anemia, PCOS, hypertension, diabetes, COPD, childhood pneumonia, newborn danger, malnutrition, dengue/malaria, diarrheal disease, respiratory ILI
- **AI Health Agent** — Conversational screening in any language, voice input/output, offline capable
- **Personalized Care** — Care plans for pregnancy, diabetes, child pneumonia, PCOS
- **Works offline** — All screening modules run without internet via `jeevan-offline-services`

## Hospital Portal Features

- Patient registration and profile management
- Visit and vitals entry (BP, SpO2, temperature, glucose, MUAC, weight)
- **Gemini AI risk assessment** — Live clinical analysis after every visit
- Insurance/scheme tracking (PM-JAY, Janani Suraksha Yojana, etc.)
- Referral workflow — health worker creates, doctor reviews and decides
- Doctor dashboard — active referrals with inline patient report + AI findings + approval

## Government Portal Features

- Overview dashboard with 6 summary cards
- **Live heatmap** — 5 layers: Healthcare Readiness, Disease Risk, Outbreak Clusters, Maternal & Child, Medicine Shortage
- Risk matrix (Impact × Likelihood) per layer
- **Gemini AI improvement insights** — per-area recommendations for critical zones
- Disease trend charts, medicine demand vs stock, ambulance pressure, doctor shortage
- Alerts page with severity badges and suggested actions

---

## Tech Stack

**Frontend:** React 19, Vite 7, TypeScript, TailwindCSS v4, TanStack Router, TanStack Query, Recharts, React Leaflet

**Backend (Hospital):** Node.js, Express, TypeScript, Prisma, MongoDB, Zod, `@google/genai`

**Backend (Government):** Node.js, Express, TypeScript, Prisma, MongoDB, `@google/generative-ai`

**Offline Services:** Python 3, FastAPI, SQLite, Whisper STT, Piper TTS, llama.cpp (MedGemma)

**AI:** Google Gemini 2.0 Flash (clinical risk), Gemini 1.5 Flash (govt readiness), local MedGemma (offline)

---

## Helpline

**+1 586-325-4578** — Available from the floating button on every page

---

## Safety

- AI output is always shown as **clinical decision-support only** — never as diagnosis
- Doctor approval required before any referral is confirmed
- Government data is aggregated and anonymized — no patient identifiers
- All AI responses include a safety disclaimer
