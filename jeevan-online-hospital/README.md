# Smart Hospital Workflow Backend

Backend-only API for a smart hospital workflow MVP. This repository does not include frontend screens or React components. The frontend should consume the documented REST APIs.

## Tech Stack

- Node.js
- Express
- TypeScript
- Prisma
- MongoDB
- Zod validation
- Google Gemini via `@google/genai`

## Setup

Install dependencies:

```bash
npm install
```

Create an environment file. The project loads both `.env` and `src/.env`; use one local file only and never commit it.

```bash
cp .env.example src/.env
```

Required environment variables:

```env
DATABASE_URL=
PORT=5000
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
GEMINI_ENABLE_FALLBACK=true
```

## Prisma

Generate Prisma client:

```bash
npm run prisma:generate
```

Push schema to the database:

```bash
npm run prisma:push
```

## Seed Demo Data

The seed script resets demo collections and creates a complete workflow dataset with a facility, health worker, doctor, patients, visits, vitals, Gemini-style risk assessments, AI summaries, tasks, referrals, and insurance/scheme records.

```bash
npm run seed
```

## Run Development Server

```bash
npm run dev
```

Health check:

```bash
curl http://localhost:5000/api/health
```

## Build

```bash
npm run build
```

## Main API Groups

Health:

- `GET /api/health`

Patients:

- `POST /api/patients`
- `GET /api/patients`
- `GET /api/patients/:id`
- `PATCH /api/patients/:id`
- `GET /api/patients/:id/visits`
- `GET /api/patients/:id/insurance-schemes`
- `GET /api/patients/:id/ai-summary`

Visits:

- `POST /api/visits`
- `GET /api/visits/:id`

Risk and AI:

- `POST /api/risk-assessments/gemini-calculate`
- `GET /api/risk-assessments/high-risk`
- `POST /api/ai-summary/generate`
- `PATCH /api/ai-summary/:id/doctor-feedback`

Insurance/Schemes:

- `POST /api/insurance-schemes`
- `PATCH /api/insurance-schemes/:id`

Referrals:

- `POST /api/referrals`
- `GET /api/referrals/pending`
- `GET /api/referrals/:id`
- `PATCH /api/referrals/:id/approve`
- `PATCH /api/referrals/:id/reject`
- `PATCH /api/referrals/:id/request-more-info`

Doctor:

- `GET /api/doctor/high-risk-queue`
- `GET /api/doctor/pending-reviews`
- `GET /api/doctor/patient-summary/:patientId`

Health Worker:

- `GET /api/health-worker/daily-dashboard`
- `GET /api/health-worker/high-risk-patients`
- `GET /api/health-worker/overdue-screenings`

Tasks:

- `GET /api/tasks/daily-followups`
- `GET /api/tasks/overdue`
- `PATCH /api/tasks/:id/complete`

## Gemini Usage

Gemini is the main clinical decision-support intelligence layer for risk assessment and AI summaries. The backend sends only minimum clinical data to Gemini:

- Age
- Gender
- Condition category
- Symptoms
- Visit notes
- Vitals
- Previous visit trend, if available
- Insurance/scheme status only

Private identifiers such as phone numbers, addresses, Aadhaar/government IDs, insurance card numbers, and policy numbers must not be sent to Gemini.

If Gemini fails or the API key is missing, fallback output is used as an emergency backup so the backend does not crash.

## Safety Disclaimer

This system provides clinical decision support only. It must not be presented as a final diagnosis, prescription, guaranteed treatment, automatic referral approval, or insurance guarantee. Referral approval or rejection is a doctor action only.

Frontend handoff docs:

- `MODULE_3_FRONTEND_HANDOFF.md`
- `MODULE_3_API_TESTING.md`
- `docs/referral-api.md`
- `docs/doctor-health-worker-api.md`
- `docs/demo-data.md`
