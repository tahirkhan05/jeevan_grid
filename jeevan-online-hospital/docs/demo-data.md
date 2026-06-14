# Demo Seed Data

Run:

```bash
npm run seed
```

The seed resets the demo database collections and creates a complete backend-only hospital workflow dataset.

## Seeded Core Records

- Facility: `Smart Community Health Centre`
- Health worker: `health.worker@example.com`
- Doctor: `doctor@example.com`

## Patient Scenarios

### MVP Pregnancy Referral Scenario

Patient: `Sunita Jadhav`

Workflow represented in saved data:

- Health worker entered abnormal BP and danger symptoms.
- Gemini-style risk assessment is saved with `riskLevel: HIGH` and `riskColor: RED`.
- Gemini-style AI summary is saved with risk reasons and possible outcome suggestion.
- Insurance/scheme status is `SCHEME_ELIGIBLE` with verification pending.
- Referral was created by the health worker.
- Doctor approved the referral.
- Follow-up task was created for referral coordination.

Useful APIs:

```bash
curl http://localhost:5000/api/doctor/high-risk-queue
curl http://localhost:5000/api/doctor/patient-summary/PATIENT_ID
curl http://localhost:5000/api/health-worker/daily-dashboard
```

### Pending Pediatric Referral Scenario

Patient: `Aarav Patil`

- Child pneumonia category.
- Gemini-style high-risk RED assessment.
- Pending referral request visible in doctor pending reviews.
- Insurance/scheme status is `UNKNOWN`.

Useful APIs:

```bash
curl http://localhost:5000/api/referrals/pending
curl http://localhost:5000/api/doctor/pending-reviews
```

### Chronic Disease Follow-Up Scenario

Patient: `Mahesh Kulkarni`

- Diabetes category with high glucose and elevated BP.
- Medium-risk YELLOW assessment.
- Referral was rejected by doctor with local follow-up requested.
- Follow-up task exists.
- Last visit is older than 30 days, so this helps demonstrate overdue screening behavior.

Useful API:

```bash
curl http://localhost:5000/api/health-worker/overdue-screenings
```

### Routine Overdue Screening Scenario

Patient: `Lata More`

- Low-risk anemia follow-up.
- No recent visit in the last 30 days.
- Overdue routine screening task exists.

Useful API:

```bash
curl http://localhost:5000/api/health-worker/overdue-screenings
```

## Notes For Frontend

- Seeded risk and summary records are deterministic Gemini-style records using `source: GEMINI`.
- The seed does not call the live Gemini API.
- Live Gemini calculation is still available through:

```bash
curl -X POST http://localhost:5000/api/risk-assessments/gemini-calculate \
  -H "Content-Type: application/json" \
  -d "{\"patientId\":\"PATIENT_ID\",\"visitId\":\"VISIT_ID\"}"
```
