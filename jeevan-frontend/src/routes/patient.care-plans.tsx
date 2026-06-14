import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import {
  ArrowLeft, Heart, Baby, Activity, Stethoscope,
  AlertTriangle, CheckCircle2, Loader2, ShieldCheck,
  ChevronRight, Info, ArrowRight,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  submitPregnancyIntake,
  getPregnancyDashboard,
  submitDiabetesIntake,
  getDiabetesDashboard,
  submitPneumoniaIntake,
  getPneumoniaDashboard,
  submitMenstrualPcosIntake,
  getMenstrualPcosDashboard,
  type ApiUser,
} from "@/lib/api";

export const Route = createFileRoute("/patient/care-plans")({
  head: () => ({ meta: [{ title: "Care Plans — Jeevan" }] }),
  component: CarePlansPage,
});

const CONDITIONS = [
  { id: "pregnancy",     label: "Pregnancy",         icon: Heart,       color: "text-rose-600",    bg: "bg-rose-100/70",    desc: "Antenatal care, warning signs, vitals" },
  { id: "diabetes",      label: "Diabetes",           icon: Activity,    color: "text-amber-600",   bg: "bg-amber-100/70",   desc: "Blood sugar monitoring and care" },
  { id: "pneumonia",     label: "Child Pneumonia",    icon: Baby,        color: "text-sky-600",     bg: "bg-sky-100/70",     desc: "Respiratory health for children" },
  { id: "menstrual_pcos",label: "Menstrual / PCOS",   icon: Stethoscope, color: "text-fuchsia-600", bg: "bg-fuchsia-100/70", desc: "Cycle tracking and hormonal health" },
] as const;

type ConditionId = typeof CONDITIONS[number]["id"];
type PageState = "picker" | "intake" | "dashboard";

// ── Risk level styling ────────────────────────────────────────────────────────
const RISK_STYLE: Record<string, { border: string; text: string; bg: string; label: string }> = {
  RED:    { border: "border-red-300/70",    text: "text-red-700",    bg: "bg-red-50/80",    label: "Urgent — seek care now" },
  ORANGE: { border: "border-orange-300/70", text: "text-orange-700", bg: "bg-orange-50/80", label: "Prompt doctor review needed" },
  YELLOW: { border: "border-amber-300/70",  text: "text-amber-700",  bg: "bg-amber-50/80",  label: "Follow up recommended" },
  GREEN:  { border: "border-emerald-300/70",text: "text-emerald-700",bg: "bg-emerald-50/80",label: "Looking good" },
};

function RiskBadge({ level }: { level: string }) {
  const s = RISK_STYLE[level] ?? RISK_STYLE.GREEN;
  const Icon = level === "RED" || level === "ORANGE" ? AlertTriangle : ShieldCheck;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${s.bg} ${s.text}`}>
      <Icon className="h-3.5 w-3.5" /> {s.label}
    </span>
  );
}

// ── Dashboard Section ─────────────────────────────────────────────────────────
function DashboardSection({ title, icon: Icon, color, children }: {
  title: string;
  icon: React.ElementType;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-card rounded-3xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Icon className={`h-5 w-5 ${color}`} />
        <h3 className="font-bold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function TaskList({ tasks, label }: { tasks: string[] | any[]; label?: string }) {
  if (!tasks?.length) return <p className="text-xs text-muted-foreground italic">None recorded.</p>;
  return (
    <ul className="space-y-2">
      {tasks.map((t, i) => {
        const text = typeof t === "string" ? t : t?.text ?? JSON.stringify(t);
        const isAi = text.toLowerCase().startsWith("ai ");
        const isSys = text.toLowerCase().startsWith("system ");
        return (
          <li key={i} className={`flex items-start gap-2 text-sm rounded-xl px-3 py-2 ${
            isAi || isSys ? "bg-violet-50/60 text-violet-700" : "bg-white/30 text-foreground/85"
          }`}>
            <span className="mt-0.5 shrink-0">
              {isAi || isSys ? <Info className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
            </span>
            {text}
          </li>
        );
      })}
    </ul>
  );
}

// ── Condition Dashboard ───────────────────────────────────────────────────────
function ConditionDashboard({ data, conditionId }: { data: any; conditionId: ConditionId }) {
  const health = data?.myHealthStatus;
  const tasks = data?.todaysCareTasks;
  const treatment = data?.myTreatmentPlan;
  const help = data?.findHelp;
  const progress = data?.progress;

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Health Status */}
      {health && (
        <DashboardSection title="My Health Status" icon={Heart} color="text-rose-500">
          <div className="flex flex-wrap items-center gap-3">
            <RiskBadge level={health.riskLevel} />
            {health.mainCondition && (
              <span className="text-sm text-muted-foreground">{health.mainCondition}</span>
            )}
          </div>
          {health.nextAction && (
            <p className="text-sm text-foreground/80 bg-white/30 rounded-xl px-3 py-2">{health.nextAction}</p>
          )}
          {health.warningSigns?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-amber-600 mb-1.5">Warning signs detected:</p>
              <ul className="space-y-1">
                {health.warningSigns.map((w: string, i: number) => (
                  <li key={i} className="text-xs text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="h-3 w-3 shrink-0" />{w}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {health.latestVitals && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 pt-1">
              {health.latestVitals.bp && <VitalChip label="BP" value={health.latestVitals.bp} />}
              {health.latestVitals.temperature && <VitalChip label="Temp" value={`${health.latestVitals.temperature}°C`} />}
              {health.latestVitals.spo2 && <VitalChip label="SpO₂" value={`${health.latestVitals.spo2}%`} />}
              {health.latestVitals.glucose && <VitalChip label="Sugar" value={`${health.latestVitals.glucose} mg/dL`} />}
            </div>
          )}
        </DashboardSection>
      )}

      {/* Today's Care Tasks */}
      {tasks && (
        <DashboardSection title="Today's Care Tasks" icon={CheckCircle2} color="text-emerald-500">
          {tasks.doctorPrescribedTasks && (
            <div className="space-y-3">
              {tasks.doctorPrescribedTasks.medicineTasks?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-foreground/60 mb-1.5 uppercase tracking-wider">Medicines</p>
                  <TaskList tasks={tasks.doctorPrescribedTasks.medicineTasks} />
                </div>
              )}
              {tasks.doctorPrescribedTasks.testTasks?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-foreground/60 mb-1.5 uppercase tracking-wider">Tests</p>
                  <TaskList tasks={tasks.doctorPrescribedTasks.testTasks} />
                </div>
              )}
              {tasks.doctorPrescribedTasks.dietRestTasks?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-foreground/60 mb-1.5 uppercase tracking-wider">Diet & Rest</p>
                  <TaskList tasks={tasks.doctorPrescribedTasks.dietRestTasks} />
                </div>
              )}
            </div>
          )}
          {tasks.aiSuggestedDailyTasks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-violet-600/80 mb-1.5 uppercase tracking-wider">AI Suggestions (not prescribed)</p>
              <TaskList tasks={tasks.aiSuggestedDailyTasks} />
            </div>
          )}
        </DashboardSection>
      )}

      {/* Treatment Plan */}
      {treatment && (
        <DashboardSection title="My Treatment Plan" icon={Stethoscope} color="text-sky-500">
          {treatment.pendingSystemSuggestions?.length > 0 && (
            <div className="glass-card rounded-2xl p-3 border border-violet-200/60">
              <p className="text-xs font-semibold text-violet-600 mb-2">Pending doctor review:</p>
              <TaskList tasks={treatment.pendingSystemSuggestions} />
            </div>
          )}
          {treatment.doctorApprovedMedicines?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-emerald-700 mb-1.5 uppercase tracking-wider">Doctor-approved medicines</p>
              <TaskList tasks={treatment.doctorApprovedMedicines} />
            </div>
          )}
          {treatment.followUpDate && (
            <p className="text-sm text-foreground/80 bg-teal-50/60 rounded-xl px-3 py-2">
              Next follow-up: {new Date(treatment.followUpDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          )}
          {!treatment.doctorApprovedMedicines?.length && !treatment.pendingSystemSuggestions?.length && (
            <p className="text-xs text-muted-foreground italic">No treatment plan yet. Submit intake to generate.</p>
          )}
        </DashboardSection>
      )}

      {/* Find Help */}
      {help && (
        <DashboardSection title="Find Help" icon={AlertTriangle} color="text-amber-500">
          {help.aiHelpGuidance && (
            <p className="text-sm text-foreground/80 bg-amber-50/60 rounded-xl px-3 py-2">{help.aiHelpGuidance}</p>
          )}
          {help.assignedDoctor && (
            <div className="flex items-center gap-3 text-sm bg-white/30 rounded-xl px-3 py-2">
              <Stethoscope className="h-4 w-4 text-sky-500 shrink-0" />
              <span className="font-medium">{help.assignedDoctor.name}</span>
              <span className="text-muted-foreground">{help.assignedDoctor.email}</span>
            </div>
          )}
          <a
            href="tel:+15863254578"
            className="inline-flex items-center gap-2 rounded-full bg-jeevan px-5 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.02]"
          >
            Call Helpline — +1 586-325-4578
          </a>
        </DashboardSection>
      )}
    </div>
  );
}

function VitalChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white/30 rounded-xl px-3 py-2 text-center">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-bold text-foreground mt-0.5">{value}</p>
    </div>
  );
}

// ── Pregnancy Intake Form ─────────────────────────────────────────────────────
function PregnancyIntake({ onSubmit, loading }: { onSubmit: (d: any) => void; loading: boolean }) {
  const [data, setData] = useState({
    pregnancyDetails: { pregnant: true, gestationalAgeWeeks: "", firstPregnancy: false, previousCSection: false, twinPregnancy: false },
    ancVisitDetails: { ancVisitCompleted: false },
    pregnancyVitals: { bpSystolic: "", bpDiastolic: "", temperature: "", spo2: "", weight: "" },
    pregnancyWarningSigns: {
      vaginalBleeding: false, fluidLeakage: false, severeHeadache: false, blurredVision: false,
      convulsions: false, severeAbdominalPain: false, fever: false, faceHandSwelling: false,
      severeVomiting: false, dizzinessOrFainting: false, chestPain: false, breathlessness: false,
      reducedFetalMovement: false, extremeWeakness: false,
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      pregnancyDetails: {
        pregnant: data.pregnancyDetails.pregnant,
        gestationalAgeWeeks: data.pregnancyDetails.gestationalAgeWeeks ? Number(data.pregnancyDetails.gestationalAgeWeeks) : undefined,
        firstPregnancy: data.pregnancyDetails.firstPregnancy,
        previousCSection: data.pregnancyDetails.previousCSection,
        twinPregnancy: data.pregnancyDetails.twinPregnancy,
      },
      ancVisitDetails: { ancVisitCompleted: data.ancVisitDetails.ancVisitCompleted },
      pregnancyVitals: {
        bpSystolic: data.pregnancyVitals.bpSystolic ? Number(data.pregnancyVitals.bpSystolic) : undefined,
        bpDiastolic: data.pregnancyVitals.bpDiastolic ? Number(data.pregnancyVitals.bpDiastolic) : undefined,
        temperature: data.pregnancyVitals.temperature ? Number(data.pregnancyVitals.temperature) : undefined,
        spo2: data.pregnancyVitals.spo2 ? Number(data.pregnancyVitals.spo2) : undefined,
        weight: data.pregnancyVitals.weight ? Number(data.pregnancyVitals.weight) : undefined,
      },
      pregnancyWarningSigns: data.pregnancyWarningSigns,
    };
    onSubmit(payload);
  }

  const setField = (section: string, key: string, val: any) =>
    setData((prev: any) => ({ ...prev, [section]: { ...prev[section], [key]: val } }));

  const WARNING_SIGNS = [
    ["vaginalBleeding", "Vaginal bleeding"], ["fluidLeakage", "Fluid leakage"],
    ["severeHeadache", "Severe headache"], ["blurredVision", "Blurred vision"],
    ["convulsions", "Convulsions"], ["severeAbdominalPain", "Severe abdominal pain"],
    ["fever", "Fever"], ["faceHandSwelling", "Face / hand swelling"],
    ["severeVomiting", "Severe vomiting"], ["dizzinessOrFainting", "Dizziness or fainting"],
    ["chestPain", "Chest pain"], ["breathlessness", "Breathlessness"],
    ["reducedFetalMovement", "Reduced fetal movement"], ["extremeWeakness", "Extreme weakness"],
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Pregnancy Details */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h3 className="font-bold text-foreground">Pregnancy Details</h3>
        <IntakeNumber label="Gestational age (weeks)" value={data.pregnancyDetails.gestationalAgeWeeks} onChange={(v) => setField("pregnancyDetails", "gestationalAgeWeeks", v)} />
        <div className="grid grid-cols-2 gap-3">
          {[["firstPregnancy","First pregnancy"],["previousCSection","Previous C-section"],["twinPregnancy","Twin pregnancy"]].map(([k, l]) => (
            <ToggleField key={k} label={l} checked={(data.pregnancyDetails as any)[k]} onChange={(v) => setField("pregnancyDetails", k, v)} />
          ))}
          <ToggleField label="ANC visit completed" checked={data.ancVisitDetails.ancVisitCompleted} onChange={(v) => setField("ancVisitDetails", "ancVisitCompleted", v)} />
        </div>
      </div>

      {/* Vitals */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h3 className="font-bold text-foreground">Vitals <span className="text-sm font-normal text-muted-foreground">(optional)</span></h3>
        <div className="grid grid-cols-2 gap-3">
          <IntakeNumber label="Systolic BP (mmHg)" value={data.pregnancyVitals.bpSystolic} onChange={(v) => setField("pregnancyVitals", "bpSystolic", v)} />
          <IntakeNumber label="Diastolic BP (mmHg)" value={data.pregnancyVitals.bpDiastolic} onChange={(v) => setField("pregnancyVitals", "bpDiastolic", v)} />
          <IntakeNumber label="Temperature (°C)" value={data.pregnancyVitals.temperature} onChange={(v) => setField("pregnancyVitals", "temperature", v)} />
          <IntakeNumber label="SpO₂ (%)" value={data.pregnancyVitals.spo2} onChange={(v) => setField("pregnancyVitals", "spo2", v)} />
          <IntakeNumber label="Weight (kg)" value={data.pregnancyVitals.weight} onChange={(v) => setField("pregnancyVitals", "weight", v)} />
        </div>
      </div>

      {/* Warning Signs */}
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <h3 className="font-bold text-foreground">Warning Signs</h3>
        <div className="grid grid-cols-2 gap-2">
          {WARNING_SIGNS.map(([k, l]) => (
            <ToggleField key={k} label={l} checked={(data.pregnancyWarningSigns as any)[k]} onChange={(v) => setField("pregnancyWarningSigns", k, v)} />
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3.5 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" /> Submit & View Dashboard</>}
      </button>
    </form>
  );
}

// ── Simple intake form for other conditions ───────────────────────────────────
function SimpleIntake({ conditionId, onSubmit, loading }: { conditionId: ConditionId; onSubmit: (d: any) => void; loading: boolean }) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (conditionId === "diabetes") {
      onSubmit({ diabetesDetails: { hasDiabetes: true, onInsulin: false, onOralMedication: false, hasGlucometer: false, checksSugarAtHome: false } });
    } else if (conditionId === "pneumonia") {
      onSubmit({ childDetails: { ageMonths: 12, weight: 8, recentDoctorVisit: false }, illnessDetails: { cough: false, coughDays: 0, fever: false, feverDays: 0, difficultyBreathing: false, poorFeeding: false, reducedUrination: false } });
    } else if (conditionId === "menstrual_pcos") {
      onSubmit({ menstrualDetails: { irregularPeriods: false, periodsMissedMonths: 0 } });
    }
  }

  const labels: Record<string, string> = {
    diabetes: "Submit basic diabetes check-in to generate your care dashboard.",
    pneumonia: "Submit child health check-in to generate care guidance.",
    menstrual_pcos: "Submit menstrual / PCOS check-in to generate your care dashboard.",
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-7 text-center space-y-4">
      <p className="text-sm text-muted-foreground">{labels[conditionId]}</p>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-jeevan px-8 py-3 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" /> Generate Dashboard</>}
      </button>
    </form>
  );
}

// ── Intake field helpers ──────────────────────────────────────────────────────
function IntakeNumber({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="glass w-full rounded-xl px-3 py-2.5 text-sm bg-transparent placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
        placeholder="—"
      />
    </label>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${checked ? "bg-emerald-50/80 text-emerald-700" : "bg-white/30 text-foreground/80"}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
      {label}
    </label>
  );
}

// ── Demo fallback dashboards (used when backend is offline) ──────────────────
const DEMO_DASHBOARDS: Record<string, any> = {
  pregnancy: {
    myHealthStatus: {
      riskLevel: "YELLOW",
      mainCondition: "Pregnancy — 28 weeks",
      nextAction: "Schedule your next ANC visit within 2 weeks. Monitor for swelling, headache, or blurred vision.",
      warningSigns: [],
      latestVitals: { bp: "118/76", temperature: 36.8, spo2: 98 },
    },
    todaysCareTasks: {
      doctorPrescribedTasks: {
        medicineTasks: ["Iron + Folic Acid tablet — 1 daily after breakfast", "Calcium tablet — 1 daily after dinner"],
        testTasks: ["Blood sugar (fasting) — due this week", "Urine routine — due this week"],
        dietRestTasks: ["Eat green leafy vegetables daily", "Drink at least 8 glasses of water", "Rest for 30 minutes after lunch"],
      },
      aiSuggestedDailyTasks: ["AI suggestion: Light walking for 20 minutes is safe and beneficial in second trimester", "AI suggestion: Sleep on your left side to improve circulation"],
    },
    myTreatmentPlan: {
      doctorApprovedMedicines: ["Iron + Folic Acid — 100mg daily", "Calcium 500mg — daily"],
      followUpDate: new Date(Date.now() + 14 * 86400000).toISOString(),
      pendingSystemSuggestions: [],
    },
    findHelp: {
      aiHelpGuidance: "Your nearest PHC has a dedicated ANC clinic every Tuesday and Friday. Bring your ANC card and last blood report.",
      assignedDoctor: { name: "Dr. Meena Sharma", email: "meena.sharma@phc.gov.in" },
    },
  },
  diabetes: {
    myHealthStatus: {
      riskLevel: "YELLOW",
      mainCondition: "Type 2 Diabetes — monitoring phase",
      nextAction: "Check fasting blood sugar tomorrow morning. Target: below 126 mg/dL.",
      warningSigns: [],
      latestVitals: { bp: "130/84", glucose: 148 },
    },
    todaysCareTasks: {
      doctorPrescribedTasks: {
        medicineTasks: ["Metformin 500mg — 1 tablet after breakfast and dinner"],
        testTasks: ["Fasting blood sugar — tomorrow morning", "HbA1c — due next month"],
        dietRestTasks: ["Avoid rice and sugar in the evening", "30-minute walk after dinner", "Eat small meals every 3–4 hours"],
      },
      aiSuggestedDailyTasks: ["AI suggestion: Drinking bitter gourd juice in the morning may help lower blood sugar naturally", "AI suggestion: Track your meals in a diary to identify sugar spikes"],
    },
    myTreatmentPlan: {
      doctorApprovedMedicines: ["Metformin 500mg — twice daily"],
      followUpDate: new Date(Date.now() + 30 * 86400000).toISOString(),
      pendingSystemSuggestions: [],
    },
    findHelp: {
      aiHelpGuidance: "Free diabetes checkup camps are held at your PHC on the 1st and 3rd Saturday of each month.",
      assignedDoctor: { name: "Dr. Rajesh Patil", email: "rajesh.patil@phc.gov.in" },
    },
  },
  pneumonia: {
    myHealthStatus: {
      riskLevel: "GREEN",
      mainCondition: "Child respiratory health — monitoring",
      nextAction: "Continue prescribed course. Return to clinic if breathing rate exceeds 40/min or fever persists after 3 days.",
      warningSigns: [],
      latestVitals: { temperature: 37.2, spo2: 97 },
    },
    todaysCareTasks: {
      doctorPrescribedTasks: {
        medicineTasks: ["Amoxicillin syrup — 5ml twice daily for 5 days (finish the full course)", "Paracetamol syrup — only if fever above 38°C"],
        testTasks: ["No tests required today"],
        dietRestTasks: ["Keep child warm and well-rested", "Offer fluids frequently — water, ORS, breast milk", "Keep away from smoke and dust"],
      },
      aiSuggestedDailyTasks: ["AI suggestion: Count breathing rate for 60 seconds when the child is calm — should be below 40 breaths/min"],
    },
    myTreatmentPlan: {
      doctorApprovedMedicines: ["Amoxicillin 125mg/5ml — 5 days course"],
      followUpDate: new Date(Date.now() + 5 * 86400000).toISOString(),
      pendingSystemSuggestions: [],
    },
    findHelp: {
      aiHelpGuidance: "Emergency signs: blue lips, fast breathing at rest, or child cannot drink. Go to hospital immediately if any of these occur.",
      assignedDoctor: { name: "Dr. Anita Desai", email: "anita.desai@phc.gov.in" },
    },
  },
  menstrual_pcos: {
    myHealthStatus: {
      riskLevel: "YELLOW",
      mainCondition: "PCOS — hormonal management",
      nextAction: "Track your next period start date. Follow the low-carb diet plan and take prescribed supplements.",
      warningSigns: [],
      latestVitals: {},
    },
    todaysCareTasks: {
      doctorPrescribedTasks: {
        medicineTasks: ["Inositol supplement — 1 capsule daily with breakfast", "Vitamin D3 1000 IU — daily"],
        testTasks: ["Thyroid function test (TSH) — due this month", "Fasting insulin level — due this month"],
        dietRestTasks: ["Low glycemic diet — avoid white rice, maida, sugar", "30-minute walk or yoga daily", "Sleep by 10pm to regulate hormones"],
      },
      aiSuggestedDailyTasks: ["AI suggestion: Spearmint tea once a day may help reduce androgen levels in PCOS", "AI suggestion: Stress management through breathing exercises can help regulate cycles"],
    },
    myTreatmentPlan: {
      doctorApprovedMedicines: ["Inositol 2g daily", "Vitamin D3 1000 IU daily"],
      followUpDate: new Date(Date.now() + 45 * 86400000).toISOString(),
      pendingSystemSuggestions: [],
    },
    findHelp: {
      aiHelpGuidance: "Your nearest district hospital has a gynaecology OPD every Monday and Wednesday morning.",
      assignedDoctor: { name: "Dr. Priya Nair", email: "priya.nair@district.gov.in" },
    },
  },
};

// ── Main page ─────────────────────────────────────────────────────────────────
function CarePlansPage() {
  const { user } = useAuth();
  const [page, setPage] = useState<PageState>("picker");
  const [condition, setCondition] = useState<ConditionId | null>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingDemo, setUsingDemo] = useState(false);

  const apiUser: ApiUser | null = user ? { id: user.id, role: user.role } : null;

  async function handleIntakeSubmit(data: any) {
    if (!condition) return;
    setLoading(true);
    setError(null);
    setUsingDemo(false);
    try {
      if (!apiUser) throw new Error("offline");
      if (condition === "pregnancy") {
        await submitPregnancyIntake(apiUser, data);
        const dash = await getPregnancyDashboard(apiUser);
        setDashboard(dash);
      } else if (condition === "diabetes") {
        await submitDiabetesIntake(apiUser, data);
        const dash = await getDiabetesDashboard(apiUser);
        setDashboard(dash);
      } else if (condition === "pneumonia") {
        await submitPneumoniaIntake(apiUser, data);
        const dash = await getPneumoniaDashboard(apiUser);
        setDashboard(dash);
      } else if (condition === "menstrual_pcos") {
        await submitMenstrualPcosIntake(apiUser, data);
        const dash = await getMenstrualPcosDashboard(apiUser);
        setDashboard(dash);
      }
      setPage("dashboard");
    } catch {
      // Backend offline — use demo data so the page still works
      const demo = DEMO_DASHBOARDS[condition];
      if (demo) {
        setDashboard(demo);
        setUsingDemo(true);
        setPage("dashboard");
      } else {
        setError("Could not connect to care service. Please try again when online.");
      }
    } finally {
      setLoading(false);
    }
  }

  function selectCondition(id: ConditionId) {
    setCondition(id);
    setDashboard(null);
    setError(null);
    setUsingDemo(false);
    setPage("intake");
  }

  const selectedCond = CONDITIONS.find((c) => c.id === condition);

  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">

        {/* Back nav */}
        <div className="flex items-center gap-3">
          {page !== "picker" ? (
            <button
              onClick={() => { setPage(page === "dashboard" ? "intake" : "picker"); }}
              className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          ) : (
            <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          )}
        </div>

        {/* Header */}
        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-200/20 to-transparent pointer-events-none" />
          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 mb-1">Personalized</p>
            <h1 className="font-display text-3xl text-foreground">
              {page === "picker" ? "My Care Plans" : page === "intake" ? `${selectedCond?.label} Intake` : `${selectedCond?.label} Dashboard`}
            </h1>
            {page === "picker" && <p className="text-sm text-muted-foreground mt-1">Choose a condition to view your care pathway.</p>}
          </div>
        </div>

        {/* Demo banner — shown when using offline fallback */}
        {usingDemo && (
          <div className="glass-card rounded-2xl border border-amber-200/50 px-4 py-3 flex items-center gap-2">
            <span className="text-amber-500 text-sm shrink-0">ℹ</span>
            <p className="text-xs text-amber-700">
              Showing demo care plan — connect to the care service for your personalized data.
            </p>
          </div>
        )}

        {/* Error — only shown when no fallback is available */}
        {error && (
          <div className="glass-card rounded-2xl border border-red-200/60 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">Could not load care plan</p>
              <p className="text-xs text-red-600 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Condition picker */}
        {page === "picker" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CONDITIONS.map((cond) => {
              const Icon = cond.icon;
              return (
                <button
                  key={cond.id}
                  onClick={() => selectCondition(cond.id)}
                  className="glass-card group rounded-2xl border border-white/60 p-5 flex items-start gap-4 text-left transition hover:scale-[1.02] hover:shadow-[var(--shadow-glow-sm)] active:scale-[0.97]"
                >
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${cond.bg}`}>
                    <Icon className={`h-6 w-6 ${cond.color}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-foreground">{cond.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{cond.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1 group-hover:text-muted-foreground transition" />
                </button>
              );
            })}
          </div>
        )}

        {/* Intake form */}
        {page === "intake" && condition && (
          condition === "pregnancy"
            ? <PregnancyIntake onSubmit={handleIntakeSubmit} loading={loading} />
            : <SimpleIntake conditionId={condition} onSubmit={handleIntakeSubmit} loading={loading} />
        )}

        {/* Dashboard */}
        {page === "dashboard" && dashboard && condition && (
          <>
            <ConditionDashboard data={dashboard} conditionId={condition} />
            <button
              onClick={() => setPage("intake")}
              className="w-full glass-strong rounded-full py-3 text-sm font-semibold text-foreground/80 transition hover:scale-[1.01]"
            >
              Update intake
            </button>
          </>
        )}

      </div>
    </main>
  );
}
