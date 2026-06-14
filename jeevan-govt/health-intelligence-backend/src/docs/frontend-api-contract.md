# Frontend API Contract

Base URL for local development:

```text
http://localhost:5000
```

Frontend disclaimer:

> Demo Mode Active — All data shown is mock data created for hackathon demonstration.

Additional disclaimer:

> This dashboard uses mock demo data. In real deployment, insights are generated from consent-based, secured, and aggregated health-call records.

## Screens Frontend Should Build

- Overview cards
- Heat map with 5 selectable layers
- Disease trend line chart
- Condition distribution bar chart
- Medicine stock vs demand chart
- Ambulance pressure chart
- Doctor shortage chart
- Readiness score card
- Alert severity donut chart
- Gemini action recommendation cards
- Demo case drilldown page

## Heat Map Layers

- Disease Risk Heat Map: `disease-risk`
- Outbreak Heat Map: `outbreak`
- Maternal & Child Risk Heat Map: `maternal-child`
- Medicine Shortage Heat Map: `medicine-shortage`
- Healthcare Readiness Heat Map: `readiness`

## Health

Endpoint URL: `/api/health`

Method: `GET`

Purpose: Check whether the backend is running.

Frontend screen: Dev status indicator or app bootstrap check.

Example response:

```json
{
  "status": "ok",
  "service": "health-intelligence-backend",
  "demoMode": true
}
```

## Calls

Endpoint URL: `/api/calls`

Method: `GET`

Purpose: Return mock call cases.

Frontend screen: Call-center case list or demo data inspection page.

Example response:

```json
{
  "data": []
}
```

Endpoint URL: `/api/calls`

Method: `POST`

Purpose: Create a fake patient and linked call case.

Frontend screen: Call-center intake form.

Example request:

```json
{
  "patient": {
    "name": "Demo Patient 901",
    "phone": "9000000901",
    "aadhaarLast4": "0901",
    "age": 32,
    "gender": "FEMALE",
    "villageId": "village_id_here",
    "addressText": "Demo Address, Village A",
    "consentGiven": true
  },
  "callCase": {
    "phcId": "phc_id_here",
    "symptoms": ["fever", "body pain", "weakness"],
    "conditionCategory": "FEVER",
    "riskLevel": "ORANGE",
    "emergency": false,
    "referredToDoctor": true,
    "medicineNeedCategory": "PARACETAMOL_ORS",
    "followUpNeeded": true
  }
}
```

Example response:

```json
{
  "message": "Mock patient and call case created",
  "data": {
    "patient": {},
    "callCase": {}
  }
}
```

Endpoint URL: `/api/calls/referred`

Method: `GET`

Purpose: Return mock call cases referred to doctors.

Frontend screen: Doctor referral queue or call-center follow-up panel.

Example response:

```json
{
  "data": []
}
```

## Doctor

Endpoint URL: `/api/doctor/referred-cases`

Method: `GET`

Purpose: Return demo cases where `referredToDoctor=true`.

Frontend screen: Doctor referred-cases dashboard.

Example response:

```json
{
  "data": []
}
```

Endpoint URL: `/api/doctor/cases/:id/notes`

Method: `PATCH`

Purpose: Add doctor notes and optionally update risk/follow-up status.

Frontend screen: Doctor case details.

Example request:

```json
{
  "doctorNotes": "Demo note: follow up in 48 hours.",
  "riskLevel": "YELLOW",
  "followUpNeeded": true
}
```

Example response:

```json
{
  "message": "Doctor notes updated",
  "data": {}
}
```

## Government Dashboard

Endpoint URL: `/api/government/dashboard`

Method: `GET`

Purpose: Return top-level overview metrics and top alerts.

Frontend screen: Overview cards and top alert list.

Example response:

```json
{
  "demoMode": true,
  "summary": {
    "totalMockCalls": 0,
    "highRiskVillages": 0,
    "criticalReadinessZones": 0,
    "medicineShortageAlerts": 0,
    "ambulancePressureAlerts": 0,
    "doctorShortageAlerts": 0
  },
  "topAlerts": [],
  "topReadinessZones": [],
  "disclaimer": "Demo Mode Active - All data shown is mock data created for hackathon demonstration."
}
```

## Government Heat Map

Endpoint URL: `/api/government/heatmap`

Method: `GET`

Purpose: Return map points for selectable public-health layers.

Query params:

- `layer`: `disease-risk`, `outbreak`, `maternal-child`, `medicine-shortage`, or `readiness`

Frontend screen: Heat map with 5 selectable layers.

Example response:

```json
{
  "layer": "readiness",
  "points": []
}
```

## Government Trends

Endpoint URL: `/api/government/trends`

Method: `GET`

Purpose: Return disease trends and condition distribution.

Frontend screen: Disease trend line chart and condition distribution bar chart.

Example response:

```json
{
  "diseaseTrends": [],
  "conditionDistribution": []
}
```

## Readiness Score

Endpoint URL: `/api/government/readiness-score`

Method: `GET`

Purpose: Return readiness score records.

Frontend screen: Readiness score card and high-risk zone table.

Example response:

```json
{
  "items": [],
  "explanation": "Higher readiness score means higher risk and lower healthcare readiness."
}
```

## Medicine Demand

Endpoint URL: `/api/government/medicine-demand`

Method: `GET`

Purpose: Return medicine stock and predicted demand.

Frontend screen: Medicine stock vs demand chart.

Example response:

```json
{
  "items": []
}
```

## Ambulance Pressure

Endpoint URL: `/api/government/ambulance-pressure`

Method: `GET`

Purpose: Return ambulance availability and emergency call pressure.

Frontend screen: Ambulance pressure chart.

Example response:

```json
{
  "items": []
}
```

## Doctor Shortage

Endpoint URL: `/api/government/doctor-shortage`

Method: `GET`

Purpose: Return doctor availability and specialist shortage risk.

Frontend screen: Doctor shortage chart.

Example response:

```json
{
  "items": []
}
```

## Government Alerts

Endpoint URL: `/api/government/alerts`

Method: `GET`

Purpose: Return government alert cards.

Frontend screen: Alert list and alert severity donut chart.

Example response:

```json
{
  "alerts": []
}
```

## Case Drilldown

Endpoint URL: `/api/government/case-drilldown`

Method: `GET`

Purpose: Return fake/demo cases for a village or PHC area.

Query params:

- `areaId`: village id or PHC id

Frontend screen: Demo case drilldown page.

Example response:

```json
{
  "demoWarning": "These are fake demo patient records.",
  "cases": []
}
```

## Gemini Readiness Recommendation

Endpoint URL: `/api/government/gemini/analyze-readiness`

Method: `POST`

Purpose: Return Gemini or fallback public-health readiness recommendation from aggregated area-level mock data.

Frontend screen: Gemini action recommendation cards.

Example request:

```json
{
  "demoMode": true,
  "areaName": "Village A Cluster",
  "timeWindow": "Last 7 days",
  "healthCallSummary": {
    "feverCalls": 42,
    "diabetesCalls": 18,
    "hypertensionCalls": 15,
    "maternalRiskCalls": 11,
    "malnutritionCalls": 8,
    "respiratoryCalls": 21,
    "emergencyCalls": 14
  },
  "resourceSummary": {
    "orsStock": 40,
    "predictedOrsDemand": 95,
    "paracetamolStock": 55,
    "predictedParacetamolDemand": 120,
    "availableAmbulances": 1,
    "availableDoctors": 2,
    "nearestGynecologistKm": 42
  }
}
```

Example response:

```json
{
  "readinessScore": 84,
  "status": "CRITICAL",
  "diseasePressure": "HIGH",
  "medicineAvailability": "LOW",
  "ambulanceAvailability": "WEAK",
  "doctorAvailability": "LIMITED",
  "summary": "Village A Cluster shows rising fever calls with weak medicine and ambulance readiness.",
  "reason": "Fever calls and emergency calls are high while ORS/paracetamol stock and ambulance coverage are limited.",
  "predictedImpact": "The PHC may face medicine shortage and emergency transport delays within 72 hours.",
  "suggestedAction": "Move ORS/paracetamol stock, assign one ambulance, and schedule doctor camp within 48 hours.",
  "timeline": "Within 48 hours",
  "responsibleUnit": "District Health Officer and PHC Medical Officer",
  "source": "fallback"
}
```
