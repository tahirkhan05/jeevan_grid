export type GeminiGender = "MALE" | "FEMALE" | "OTHER";

export type GeminiConditionCategory =
  | "PREGNANCY"
  | "MATERNAL_EMERGENCY"
  | "ANEMIA"
  | "MENSTRUAL_PCOS"
  | "HYPERTENSION_CVD"
  | "DIABETES"
  | "TOBACCO_COPD"
  | "CHILD_PNEUMONIA"
  | "NEWBORN_DANGER_SIGNS"
  | "MALNUTRITION"
  | "DENGUE_MALARIA_FEVER"
  | "COMMON";

export type GeminiEligibilityStatus = "INSURED" | "SCHEME_ELIGIBLE" | "UNINSURED" | "UNKNOWN";

export type GeminiVerificationStatus = "VERIFIED" | "PENDING" | "NOT_VERIFIED";

export interface GeminiClinicalVitalsInput {
  temperature?: number | null;
  systolicBp?: number | null;
  diastolicBp?: number | null;
  pulse?: number | null;
  spo2?: number | null;
  respiratoryRate?: number | null;
  weight?: number | null;
  muac?: number | null;
  glucose?: number | null;
}

export interface GeminiClinicalPromptInput {
  age: number;
  gender: GeminiGender;
  conditionCategory: GeminiConditionCategory;
  symptoms: string[];
  visitNotes?: string | null;
  vitals?: GeminiClinicalVitalsInput | null;
  previousVisitTrend?: string | null;
  missedFollowUp?: boolean | null;
  worseningCondition?: boolean | null;
  insuranceStatus?: {
    eligibilityStatus: GeminiEligibilityStatus;
    verificationStatus?: GeminiVerificationStatus | null;
  } | null;
}

function formatValue(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return "Not entered";
  }

  return String(value);
}

function buildSafeClinicalData(input: GeminiClinicalPromptInput) {
  return {
    age: input.age,
    gender: input.gender,
    conditionCategory: input.conditionCategory,
    symptoms: input.symptoms,
    visitNotes: input.visitNotes || "Not entered",
    previousVisitTrend: input.previousVisitTrend || "Not available",
    missedFollowUp: Boolean(input.missedFollowUp),
    worseningCondition: Boolean(input.worseningCondition),
    vitals: {
      temperature: formatValue(input.vitals?.temperature),
      systolicBp: formatValue(input.vitals?.systolicBp),
      diastolicBp: formatValue(input.vitals?.diastolicBp),
      pulse: formatValue(input.vitals?.pulse),
      spo2: formatValue(input.vitals?.spo2),
      respiratoryRate: formatValue(input.vitals?.respiratoryRate),
      weight: formatValue(input.vitals?.weight),
      muac: formatValue(input.vitals?.muac),
      glucose: formatValue(input.vitals?.glucose),
    },
    insuranceStatus: input.insuranceStatus
      ? {
          eligibilityStatus: input.insuranceStatus.eligibilityStatus,
          verificationStatus: input.insuranceStatus.verificationStatus || "PENDING",
        }
      : {
          eligibilityStatus: "UNKNOWN",
          verificationStatus: "PENDING",
        },
  };
}

export function buildGeminiClinicalPrompt(input: GeminiClinicalPromptInput) {
  const safeClinicalData = buildSafeClinicalData(input);

  return `You are a clinical decision-support assistant for a doctor-facing hospital workflow system.

You are not a doctor.
Do not give a final diagnosis.
Do not prescribe medicine.
Do not approve referral automatically.
Do not guarantee insurance or scheme approval.
Only analyze the entered patient data and provide a risk flag, reasoning, patient summary, possible outcome, referral suggestion, follow-up suggestion, and recommended doctor review suggestion.

Use safe wording:
- Possible risk interpretation
- Doctor review suggested
- Referral may be considered
- Further assessment suggested
- Urgent review suggested
- Follow-up recommended

Avoid unsafe wording:
- Confirmed diagnosis
- Disease confirmed
- Medicine should be given
- Treatment approved
- Referral approved automatically
- Insurance guaranteed

Privacy rules:
- Do not request, infer, or include phone numbers, addresses, Aadhaar numbers, government IDs, full sensitive identifiers, insurance card numbers, or policy numbers.
- Insurance and scheme information must be used only as eligibility or verification status.

Risk scoring rules:
- 0-3 = LOW = GREEN
- 4-6 = MEDIUM = YELLOW
- 7-10 = HIGH = RED

Score based on danger symptoms, abnormal vitals, missed follow-up, worsening condition, child/pregnancy/emergency category, patient condition category, symptoms entered by health worker, visit notes, previous visit trend if available, and insurance/scheme status only as status.

Return only valid JSON. Do not include markdown, comments, or extra text.
The JSON object must exactly match this shape:
{
  "riskScore": number,
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "riskColor": "GREEN" | "YELLOW" | "RED",
  "riskReasons": string[],
  "summaryText": string,
  "possibleOutcomeSuggestion": string,
  "referralSuggestion": "NOT_NEEDED" | "MAY_BE_CONSIDERED" | "URGENT_REVIEW_SUGGESTED",
  "followUpSuggestion": string,
  "insuranceSchemeReminder": string,
  "safetyDisclaimer": string,
  "source": "GEMINI"
}

Safe clinical data:
${JSON.stringify(safeClinicalData, null, 2)}`;
}
