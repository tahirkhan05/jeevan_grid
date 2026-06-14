# Referral Workflow API

Base URL: `/api/referrals`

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

## Safety Rules

- Gemini may suggest that referral may be considered.
- Gemini does not approve referrals.
- The backend does not auto-approve referrals.
- New referral requests always start as `PENDING`.
- Only a user with role `DOCTOR` can approve, reject, or request more information.
- Rejecting a referral requires a reason.
- Follow-up tasks are created only when a doctor action includes `followUpDate`.

## Referral Status Values

- `PENDING`
- `APPROVED`
- `REJECTED`
- `MORE_INFO_REQUESTED`

## Create Referral

`POST /api/referrals`

Creates a pending referral request from a health worker. The request is allowed only when the linked risk assessment is `HIGH` or the AI referral suggestion is `MAY_BE_CONSIDERED` or `URGENT_REVIEW_SUGGESTED`.

`visitId`, `riskAssessmentId`, and `aiSummaryId` are optional. If omitted, the backend uses the latest matching visit, risk assessment, and AI summary for the patient.

Request:

```json
{
  "patientId": "PATIENT_ID",
  "visitId": "VISIT_ID",
  "riskAssessmentId": "RISK_ASSESSMENT_ID",
  "aiSummaryId": "AI_SUMMARY_ID",
  "requestedById": "HEALTH_WORKER_USER_ID",
  "reason": "High risk score with urgent review suggested",
  "healthWorkerNotes": "Patient reports worsening breathlessness since yesterday."
}
```

Response `data` includes referral fields plus patient, visit, latest vitals, risk assessment, AI summary, requester, reviewer, and insurance/scheme status.

## Pending Referral Queue

`GET /api/referrals/pending`

Returns pending referrals sorted by newest first.

Each item includes:

- Patient details
- Latest visit and symptoms
- Latest vitals for the linked visit
- Risk score, level, reasons, and referral suggestion
- AI summary and possible outcome suggestion
- Insurance/scheme status
- Health worker notes

## Referral Details

`GET /api/referrals/:id`

Returns the same hydrated referral shape as the pending queue for one referral.

## Approve Referral

`PATCH /api/referrals/:id/approve`

Only doctors can call this action. Approval does not happen automatically from Gemini output.

Request:

```json
{
  "reviewedById": "DOCTOR_USER_ID",
  "doctorNotes": "Referral approved for higher-level evaluation.",
  "followUpDate": "2026-06-15T09:00:00.000Z"
}
```

If `followUpDate` is present, a high-priority follow-up task is created for the health worker who requested the referral.

## Reject Referral

`PATCH /api/referrals/:id/reject`

Only doctors can call this action. `rejectionReason` is required.

Request:

```json
{
  "reviewedById": "DOCTOR_USER_ID",
  "rejectionReason": "Referral not indicated based on available clinical details.",
  "doctorNotes": "Continue local monitoring and repeat vitals if symptoms worsen.",
  "followUpDate": "2026-06-17T09:00:00.000Z"
}
```

If `followUpDate` is present, a low-priority follow-up task is created for the health worker who requested the referral.

## Request More Information

`PATCH /api/referrals/:id/request-more-info`

Only doctors can call this action. `doctorNotes` is required and should describe the missing information.

Request:

```json
{
  "reviewedById": "DOCTOR_USER_ID",
  "doctorNotes": "Please add repeat SpO2, respiratory rate, and onset timeline.",
  "followUpDate": "2026-06-15T12:00:00.000Z"
}
```

If `followUpDate` is present, a medium-priority follow-up task is created for the health worker who requested the referral.
