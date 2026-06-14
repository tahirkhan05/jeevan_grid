import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle,
  XCircle, Loader2, Heart, Phone, ShieldCheck, BookOpen, Lightbulb,
} from "lucide-react";
import { useNetwork } from "@/hooks/useNetwork";

export const Route = createFileRoute("/patient/screening/$moduleId")({
  head: ({ params }) => ({
    meta: [{ title: `${params.moduleId.replace(/_/g, " ")} — Jeevan` }],
  }),
  component: ScreeningPage,
});

const MODULE_LABELS: Record<string, string> = {
  pregnancy:           "Pregnancy Danger Signs",
  maternal_emergency:  "Maternal Emergency",
  anemia:              "Anemia Screening",
  menstrual_pcos:      "Menstrual / PCOS",
  hypertension_cvd:    "Hypertension / CVD Risk",
  diabetes_risk:       "Diabetes Risk",
  tobacco_copd:        "Tobacco / COPD Support",
  childhood_pneumonia: "Childhood Pneumonia",
  newborn_danger:      "Newborn Danger Signs",
  malnutrition_muac:   "Malnutrition / MUAC",
  dengue_malaria:      "Dengue / Malaria Fever",
  diarrheal_disease:   "Diarrheal Disease",
  respiratory_ili:     "Respiratory / ILI",
};

// Educational context per module — explains why symptoms happen and what to expect
const MODULE_EDUCATION: Record<string, { why: string; reassure: string; watch: string[] }> = {
  pregnancy: {
    why: "During pregnancy, your body goes through major hormonal and physical changes. Increased blood volume, pressure on organs, and hormonal shifts can cause many common symptoms like fatigue, nausea, mild swelling, and back pain. These are often normal parts of pregnancy.",
    reassure: "Most pregnancies progress safely with regular check-ups. Knowing the danger signs helps you act quickly when needed, and that's exactly what you've done by checking today.",
    watch: ["Heavy bleeding", "Severe headache or vision changes", "No fetal movement for 12+ hours", "High fever", "Severe abdominal pain"],
  },
  maternal_emergency: {
    why: "After delivery, your body begins healing and hormonal levels shift rapidly. Mild cramping, lochia (postpartum bleeding), fatigue, and emotional changes are normal. However, certain signs can indicate complications that need prompt care.",
    reassure: "The postpartum period is a time of recovery. With proper rest, nutrition, and timely check-ups, most mothers recover well. You've taken the right step by monitoring your health.",
    watch: ["Heavy bleeding (soaking more than 1 pad/hour)", "High fever above 38°C", "Severe abdominal pain", "Signs of infection"],
  },
  anemia: {
    why: "Anemia occurs when your blood has fewer red blood cells than needed, reducing oxygen delivery to your body. Common causes in rural India include iron deficiency from diet, blood loss, or repeated pregnancies. This explains tiredness, pale skin, and weakness.",
    reassure: "Anemia is very common and highly treatable. Iron-rich foods (green vegetables, dal, jaggery) and iron supplements prescribed by a doctor can restore your energy significantly within weeks.",
    watch: ["Extreme tiredness or shortness of breath", "Pale lips, nails, or inner eyelids", "Rapid heartbeat", "Dizziness or fainting"],
  },
  menstrual_pcos: {
    why: "Hormonal imbalances, stress, nutritional deficiencies, or PCOS (polycystic ovary syndrome) can cause irregular periods, pain, and other symptoms. These are increasingly common and affect many women.",
    reassure: "Most menstrual issues respond well to lifestyle changes, proper nutrition, and medication when prescribed. You are not alone — this affects millions of women and is very manageable.",
    watch: ["Periods absent for 3+ months", "Very heavy bleeding (soaking multiple pads a day)", "Severe pelvic pain", "Unusual discharge"],
  },
  hypertension_cvd: {
    why: "High blood pressure often has no symptoms at first — that's why it's called a 'silent condition'. Over time, factors like salt intake, stress, weight, and genetics raise blood pressure, putting strain on the heart and blood vessels.",
    reassure: "With lifestyle changes (less salt, more activity, stress reduction) and medication if needed, blood pressure can be well controlled. Many people with hypertension live long, healthy lives.",
    watch: ["Severe headache", "Blurred vision", "Chest pain or tightness", "Shortness of breath", "Readings above 160/100"],
  },
  diabetes_risk: {
    why: "Diabetes happens when the body can't use or produce insulin properly, causing blood sugar to rise. Early signs include excessive thirst, frequent urination, fatigue, and slow wound healing. Genetics and lifestyle both play a role.",
    reassure: "Diabetes is very manageable. With diet changes, regular physical activity, and medication when needed, most people with diabetes maintain healthy, active lives. Early detection — like what you're doing — is the key.",
    watch: ["Excessive thirst and urination", "Unexplained weight loss", "Slow-healing wounds", "Blurred vision", "Tingling in hands or feet"],
  },
  tobacco_copd: {
    why: "Years of tobacco use damage the airways and lung tissue, reducing their ability to expand and exchange oxygen. This causes progressive breathlessness, chronic cough, and reduced stamina. The damage is gradual but quitting significantly slows it.",
    reassure: "It's never too late to benefit from quitting tobacco. Within weeks, breathing improves. Your lungs have remarkable resilience. Quit-support programs and medications are available at PHCs.",
    watch: ["Breathlessness at rest or during mild activity", "Coughing up blood", "Bluish lips or fingernails", "Severe chest tightness"],
  },
  childhood_pneumonia: {
    why: "Children's immune systems are still developing, making them more vulnerable to respiratory infections. Pneumonia causes lung inflammation, making breathing harder. Fast breathing and chest indrawing are the most reliable signs to watch for.",
    reassure: "With timely treatment, most children with pneumonia recover fully. The fact that you're monitoring your child's breathing carefully gives them the best chance of getting the right care at the right time.",
    watch: ["Breathing faster than 50 breaths/min (under 1 year) or 40/min (over 1 year)", "Chest indrawing", "Grunting sounds while breathing", "Refusing to feed", "Very lethargic"],
  },
  newborn_danger: {
    why: "Newborns are in a critical transition period. Their organs, immune systems, and temperature regulation are still maturing. Danger signs in newborns can escalate quickly, which is why early recognition matters.",
    reassure: "Most newborn danger signs, when caught early, respond well to medical treatment. Your vigilance as a caregiver is the most important factor in your baby's health.",
    watch: ["Not feeding or very weak suck", "Yellow skin spreading to palms/soles", "Fast or difficult breathing", "Convulsions", "Very cold or very hot body temperature"],
  },
  malnutrition_muac: {
    why: "When a child doesn't get enough calories, protein, or micronutrients during key growth periods, it affects their development, immunity, and energy. The mid-upper arm circumference (MUAC) is a reliable indicator of nutrition status.",
    reassure: "With proper nutritional support — including therapeutic foods available at PHCs and Anganwadis — children can recover remarkably well. Early intervention makes the biggest difference.",
    watch: ["MUAC below 11.5 cm", "Visible wasting (loss of muscle)", "Swollen feet or face", "Not interested in food or play", "Repeated infections"],
  },
  dengue_malaria: {
    why: "Dengue is spread by Aedes mosquitoes and causes high fever, severe joint/muscle pain, and rash. Malaria is spread by Anopheles mosquitoes and causes cyclical fever with chills. Both are treatable when identified early.",
    reassure: "With timely diagnosis and treatment, both dengue and malaria are fully curable in most cases. Staying hydrated and resting are important. Blood tests at PHCs can confirm which it is.",
    watch: ["Fever with sudden onset above 39°C", "Bleeding from gums, nose, or in urine/stool", "Severe abdominal pain", "Rapid breathing", "Confusion or difficulty waking"],
  },
  diarrheal_disease: {
    why: "Diarrhea is usually caused by bacteria, viruses, or parasites from contaminated water or food. The body loses fluids and salts rapidly. Dehydration is the main danger, especially in children and the elderly.",
    reassure: "Most diarrheal illness resolves within 2-3 days with proper hydration. ORS (Oral Rehydration Solution) is the single most important treatment and is available free at PHCs.",
    watch: ["No urine for 6+ hours", "Sunken eyes or dry mouth", "Blood in stool", "Fever above 39°C", "Unable to drink or keep fluids down"],
  },
  respiratory_ili: {
    why: "Respiratory infections are very common, especially during seasonal changes. They range from simple cold/flu to more serious infections. Symptoms like cough, runny nose, and mild fever are often the body's immune response fighting the infection.",
    reassure: "Most respiratory infections resolve on their own within 7-10 days with rest, fluids, and supportive care. Your immune system is doing its job. Watch for the warning signs that indicate a more serious issue.",
    watch: ["Breathing difficulty or chest pain", "Fever lasting more than 5 days", "Coughing up blood", "Confusion", "SpO₂ below 94%"],
  },
};

const OFFLINE_API = "http://localhost:8001";

interface ScreeningResult {
  case_id: string;
  emergency_level: string;
  referral_needed: boolean;
  flags: { code: string; label: string; is_red_flag: boolean }[];
  first_aid_steps: string[];
  referral_slip: string;
  disclaimer: string;
}

type Step = "register" | "vitals" | "symptoms" | "result";

function ScreeningPage() {
  const { moduleId } = Route.useParams();
  const { isOnline } = useNetwork();
  const label = MODULE_LABELS[moduleId] ?? moduleId;

  const [step, setStep] = useState<Step>("register");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Patient registration fields
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("female");
  const [village, setVillage] = useState("");
  const [phone, setPhone] = useState("");
  const [patientId, setPatientId] = useState<string | null>(null);

  // Vitals
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [temp, setTemp] = useState("");
  const [spo2, setSpo2] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");

  // Symptoms — generic yes/no map filled dynamically
  const [symptoms, setSymptoms] = useState<Record<string, boolean>>({
    fever: false,
    cough: false,
    breathlessness: false,
    vomiting: false,
    headache: false,
    swelling: false,
    bleeding: false,
    reduced_fetal_movement: false,
    chest_pain: false,
    unconscious: false,
  });

  async function registerPatient() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${OFFLINE_API}/patients/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, age: Number(age), gender, village, phone, language: "en",
        }),
      });
      if (!res.ok) throw new Error("Failed to register patient");
      const data = await res.json();
      setPatientId(data.id);
      setStep("vitals");
    } catch (e: any) {
      setError(e.message ?? "Could not reach offline service");
    } finally {
      setLoading(false);
    }
  }

  async function submitScreening() {
    if (!patientId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${OFFLINE_API}/session/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          module_id: moduleId,
          vitals: {
            systolic: systolic ? Number(systolic) : null,
            diastolic: diastolic ? Number(diastolic) : null,
            temp_c: temp ? Number(temp) : null,
            spo2: spo2 ? Number(spo2) : null,
            weight_kg: weight ? Number(weight) : null,
            height_cm: height ? Number(height) : null,
          },
          symptom_answers: symptoms,
        }),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        throw new Error(detail?.detail ?? "Screening failed");
      }
      const data: ScreeningResult = await res.json();
      setResult(data);
      setStep("result");
    } catch (e: any) {
      setError(e.message ?? "Could not reach offline service");
    } finally {
      setLoading(false);
    }
  }

  const emergencyColor =
    result?.emergency_level === "RED"
      ? "text-red-600"
      : result?.emergency_level === "ORANGE"
      ? "text-orange-500"
      : "text-emerald-600";

  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-xl">
        <Link to="/patient" className="mb-6 inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <h1 className="font-display text-3xl mb-2">{label}</h1>
        <p className="text-sm text-muted-foreground mb-8">
          AI-assisted symptom screening. Results are for guidance only — always consult a health worker.
        </p>

        {error && (
          <div className="mb-5 glass-card rounded-2xl border border-red-200/60 p-4 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Step: register */}
        {step === "register" && (
          <div className="glass rounded-3xl p-7 animate-slide-up space-y-5">
            <h2 className="font-semibold text-lg">Patient Details</h2>
            <InputField label="Full name" value={name} onChange={setName} placeholder="e.g. Anita Devi" required />
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Age" value={age} onChange={setAge} type="number" placeholder="25" required />
              <div>
                <label className="block text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="glass w-full rounded-2xl px-4 py-3 text-sm bg-transparent focus:outline-none"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <InputField label="Village" value={village} onChange={setVillage} placeholder="e.g. Rampura" />
            <InputField label="Phone" value={phone} onChange={setPhone} placeholder="e.g. 9876543210" type="tel" />
            <button
              onClick={registerPatient}
              disabled={!name || !age || loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" /> Next: Vitals</>}
            </button>
          </div>
        )}

        {/* Step: vitals */}
        {step === "vitals" && (
          <div className="glass rounded-3xl p-7 animate-slide-up space-y-5">
            <h2 className="font-semibold text-lg">Vitals <span className="text-muted-foreground font-normal text-sm">(optional)</span></h2>
            <div className="grid grid-cols-2 gap-4">
              <InputField label="Systolic BP (mmHg)" value={systolic} onChange={setSystolic} type="number" placeholder="120" />
              <InputField label="Diastolic BP (mmHg)" value={diastolic} onChange={setDiastolic} type="number" placeholder="80" />
              <InputField label="Temperature (°C)" value={temp} onChange={setTemp} type="number" placeholder="37.0" />
              <InputField label="SpO₂ (%)" value={spo2} onChange={setSpo2} type="number" placeholder="98" />
              <InputField label="Weight (kg)" value={weight} onChange={setWeight} type="number" placeholder="60" />
              <InputField label="Height (cm)" value={height} onChange={setHeight} type="number" placeholder="158" />
            </div>
            <button
              onClick={() => setStep("symptoms")}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01]"
            >
              <ArrowRight className="h-4 w-4" /> Next: Symptoms
            </button>
          </div>
        )}

        {/* Step: symptoms */}
        {step === "symptoms" && (
          <div className="glass rounded-3xl p-7 animate-slide-up">
            <h2 className="font-semibold text-lg mb-5">Symptom Checklist</h2>
            <div className="space-y-3">
              {Object.keys(symptoms).map((sym) => (
                <label key={sym} className="glass-card flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 transition hover:scale-[1.01]">
                  <input
                    type="checkbox"
                    checked={symptoms[sym]}
                    onChange={(e) => setSymptoms((prev) => ({ ...prev, [sym]: e.target.checked }))}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="text-sm font-medium capitalize">{sym.replace(/_/g, " ")}</span>
                </label>
              ))}
            </div>
            <button
              onClick={submitScreening}
              disabled={loading}
              className="mt-7 w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CheckCircle2 className="h-4 w-4" /> Submit Screening</>}
            </button>
          </div>
        )}

        {/* Step: result */}
        {step === "result" && result && (() => {
          const level = result.emergency_level;
          const isLow = level === "LOW";
          const isMod = level === "MODERATE";
          const isHigh = level === "HIGH" || level === "CRITICAL" || level === "RED" || level === "ORANGE";
          const edu = MODULE_EDUCATION[moduleId];

          return (
            <div className="animate-slide-up space-y-4">

              {/* ── Hero outcome card ── */}
              <div className={`glass rounded-3xl p-7 border-2 relative overflow-hidden ${
                isLow ? "border-emerald-300/60" :
                isMod ? "border-amber-300/60" :
                "border-red-300/60"
              }`}>
                {/* soft background wash */}
                <div className={`absolute inset-0 opacity-20 ${
                  isLow ? "bg-gradient-to-br from-emerald-200 to-teal-100" :
                  isMod ? "bg-gradient-to-br from-amber-200 to-yellow-100" :
                  "bg-gradient-to-br from-red-200 to-orange-100"
                }`} aria-hidden="true" />

                <div className="relative">
                  {/* Icon + level */}
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                      isLow ? "bg-emerald-100" : isMod ? "bg-amber-100" : "bg-red-100"
                    }`}>
                      {isLow
                        ? <ShieldCheck className="h-7 w-7 text-emerald-600" />
                        : isMod
                        ? <AlertTriangle className="h-7 w-7 text-amber-600" />
                        : <XCircle className="h-7 w-7 text-red-600" />
                      }
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-0.5">
                        Screening Result
                      </p>
                      <p className={`text-3xl font-bold ${
                        isLow ? "text-emerald-700" : isMod ? "text-amber-700" : "text-red-700"
                      }`}>
                        {isLow ? "All Clear" : isMod ? "Monitor Closely" : "Needs Attention"}
                      </p>
                    </div>
                  </div>

                  {/* Outcome message */}
                  <p className="text-sm leading-relaxed text-foreground/80">
                    {isLow
                      ? `Based on your answers, no immediate danger signs were detected for ${label}. Your responses suggest things are manageable right now.`
                      : isMod
                      ? `Your screening found some things worth monitoring. This doesn't mean something is seriously wrong — but it's important to follow up with a health worker soon.`
                      : `Your screening has identified signs that need prompt medical attention. Please visit a health centre or call +1 586-325-4578 as soon as possible.`
                    }
                  </p>

                  {result.referral_needed && (
                    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-red-50/80 border border-red-200/60 px-4 py-3">
                      <Phone className="h-4 w-4 text-red-600 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-red-700">Please visit a health centre</p>
                        <p className="text-xs text-red-600 mt-0.5">Or call the helpline: +1 586-325-4578</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Why you feel this way ── */}
              {edu && (
                <div className="glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    <h3 className="font-bold text-foreground">Why you may be feeling this</h3>
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed">{edu.why}</p>

                  {isLow && (
                    <>
                      <div className="flex items-center gap-2 mt-4 mb-1">
                        <Heart className="h-5 w-5 text-emerald-500" />
                        <h3 className="font-bold text-foreground">You're doing the right thing</h3>
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{edu.reassure}</p>
                    </>
                  )}
                </div>
              )}

              {/* ── Flags detected ── */}
              {result.flags.length > 0 && (
                <div className="glass-card rounded-3xl p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <h3 className="font-bold text-foreground">What was found</h3>
                  </div>
                  <ul className="space-y-2">
                    {result.flags.map((f) => (
                      <li
                        key={f.code}
                        className={`flex items-start gap-2.5 text-sm rounded-xl px-3 py-2.5 ${
                          f.is_red_flag
                            ? "bg-red-50/80 text-red-700 border border-red-200/50"
                            : "bg-amber-50/80 text-amber-700 border border-amber-200/50"
                        }`}
                      >
                        {f.is_red_flag
                          ? <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                          : <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        }
                        <span>{f.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ── What to do now ── */}
              {result.first_aid_steps.length > 0 && (
                <div className="glass-card rounded-3xl p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <h3 className="font-bold text-foreground">What to do now</h3>
                  </div>
                  <ol className="space-y-2">
                    {result.first_aid_steps.map((s, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-foreground/85">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold mt-0.5">
                          {i + 1}
                        </span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* ── Warning signs to watch ── */}
              {edu && (
                <div className="glass-card rounded-3xl p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen className="h-4 w-4 text-sky-500" />
                    <h3 className="font-bold text-foreground">Signs to watch for</h3>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Go to a health centre immediately if you experience any of these:
                  </p>
                  <ul className="space-y-2">
                    {edu.watch.map((w) => (
                      <li key={w} className="flex items-center gap-2 text-sm text-foreground/80">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ── Helpline + disclaimer ── */}
              <div className="glass rounded-3xl p-5 flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                  <Phone className="h-5 w-5 text-emerald-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Free health helpline</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Call <strong>+1 586-325-4578</strong> anytime — our agents are here to help.
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground text-center px-4 leading-relaxed">
                {result.disclaimer}
              </p>

              <button
                onClick={() => { setStep("register"); setResult(null); setError(null); }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01]"
              >
                New Screening
              </button>
            </div>
          );
        })()}
      </div>
    </main>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="glass w-full rounded-2xl px-4 py-3 text-sm bg-transparent placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
      />
    </label>
  );
}
