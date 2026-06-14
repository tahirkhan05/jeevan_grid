# Health Intelligence Backend

Backend-only hackathon MVP for a digital healthcare platform that turns mock health-call activity into government health intelligence.

The backend provides APIs for call-center case capture, doctor review, public-health dashboards, heat map layers, disease trends, resource pressure, readiness scoring, alerts, and Gemini-powered action recommendations with a safe fallback.

This repository intentionally contains no frontend. A separate frontend app can consume these APIs.

## Tech Stack

- Node.js
- Express
- TypeScript
- Prisma
- MongoDB
- Zod
- CORS
- dotenv
- Gemini API via `@google/generative-ai`

## Data Safety

This project is demo-only. It uses fake/mock patient data for hackathon demonstration.

Do not store real patient data, real phone numbers, real Aadhaar numbers, exact addresses, or real medical records in this backend.

## Setup

```bash
npm install
npx prisma generate
```

Create `.env` from `.env.example`:

```bash
copy .env.example .env
```

## Environment Variables

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/health-intelligence-platform"
PORT=5000
DEMO_MODE=true
USE_MOCK_GOVERNMENT_DATA=true
GEMINI_API_KEY="your_gemini_api_key_here"
```

`GEMINI_API_KEY` is optional for demos. If it is missing or invalid, the backend returns a local fallback recommendation.

## MongoDB Setup

1. Create a MongoDB Atlas database.
2. Add the connection string to `DATABASE_URL` in `.env`.
3. Push the Prisma schema:

```bash
npx prisma db push
```

## Gemini Setup

1. Create a Gemini API key.
2. Add it to `GEMINI_API_KEY` in `.env`.
3. Restart the backend.

The Gemini endpoint sends only aggregated village/PHC-level mock data. It does not send patient names, phone numbers, Aadhaar numbers, or exact addresses.

## Run Backend

```bash
npm run dev
```

Health check:

```http
GET /api/health
```

## Seed Demo Data

After MongoDB is configured:

```bash
npx prisma db push
npm run seed:government-demo
```

The seed script deletes only records where `isDemo=true`, then recreates safe mock demo data.

## API Documentation

Frontend handoff documentation is available at:

[src/docs/frontend-api-contract.md](src/docs/frontend-api-contract.md)

## Common Commands

```bash
npm install
npx prisma generate
npx prisma db push
npm run seed:government-demo
npm run dev
```

## Frontend

Frontend is separate and should consume this backend through the documented REST APIs.
