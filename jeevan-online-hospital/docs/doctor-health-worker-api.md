# Doctor Queues and Health Worker Dashboard API

All responses use the shared API envelope:

```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {}
}
```

Errors use:

```json
{
  "success": false,
  "message": "Human-readable error",
  "errors": []
}
```

## Doctor Queue APIs

### High-Risk Queue

`GET /api/doctor/high-risk-queue`

Returns latest high-risk patients sorted by newest risk assessment, then risk score.

Each item includes:

- `patient`
- `latestVisit`
- `latestVitals`
- `riskAssessment`
- `aiSummary`
- `referralStatus`
- `latestReferral`
- `insuranceSchemeStatus`
- `pendingTasks`

Example:

```bash
curl http://localhost:5000/api/doctor/high-risk-queue
```

### Pending Reviews

`GET /api/doctor/pending-reviews`

Returns doctor review work in one queue:

- `REFERRAL_REVIEW`: pending referral requests.
- `AI_SUMMARY_REVIEW`: AI summaries not yet marked `reviewedByDoctor`.

Each item includes patient, latest visit, latest vitals, risk assessment, AI summary, referral if available, insurance/scheme status, and pending tasks.

Example:

```bash
curl http://localhost:5000/api/doctor/pending-reviews
```

### Patient Summary

`GET /api/doctor/patient-summary/:patientId`

Returns a complete doctor-facing patient summary:

- Patient basic details
- Latest visit
- Latest vitals
- Symptoms
- Risk assessment
- AI summary
- Risk reasons
- Possible outcome suggestion
- Referral suggestion
- Insurance/scheme status
- Referral status if any
- Pending tasks

Example:

```bash
curl http://localhost:5000/api/doctor/patient-summary/PATIENT_ID
```

## Health Worker Dashboard APIs

### Daily Dashboard

`GET /api/health-worker/daily-dashboard`

Returns a health-worker dashboard payload for the current day.

Response `data` includes:

- `date`
- `counts.visitsToday`
- `counts.tasksDueToday`
- `counts.overdueTasks`
- `counts.activeReferrals`
- `counts.insurancePendingRecords`
- `counts.highRiskPatients`
- `todayVisits`
- `tasksDueToday`
- `overdueTasks`
- `activeReferrals`
- `insurancePendingRecords`
- `highRiskPatients`

Example:

```bash
curl http://localhost:5000/api/health-worker/daily-dashboard
```

### High-Risk Patients

`GET /api/health-worker/high-risk-patients`

Returns latest high-risk patients with visit, vitals, risk, AI summary, referral status, insurance/scheme status, and pending tasks.

Example:

```bash
curl http://localhost:5000/api/health-worker/high-risk-patients
```

### Overdue Screenings

`GET /api/health-worker/overdue-screenings`

Returns:

- `overdueTasks`: incomplete tasks with a due date before today.
- `screeningDuePatients`: patients created more than 30 days ago with no visit in the last 30 days.

Each screening-due patient includes patient details, latest visit if available, latest vitals if available, insurance/scheme status, and pending tasks.

Example:

```bash
curl http://localhost:5000/api/health-worker/overdue-screenings
```

## Compatibility Mounts

The same routers are also available at the older staff-management prefixes:

- `/api/doctors/...`
- `/api/health-workers/...`

Frontend should prefer the singular workflow prefixes:

- `/api/doctor/...`
- `/api/health-worker/...`
