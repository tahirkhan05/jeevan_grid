import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Sparkles, X, AlertTriangle } from "lucide-react";
import {
  getPatient,
  getPatientVisits,
  getPatientInsuranceSchemes,
  generateGeminiRisk,
  createVisit,
  createReferral,
} from "@/lib/hospital-api";
import type { Vital, GeminiRiskResult } from "@/lib/hospital-api";
import {
  Skel,
  EmptyState,
  RiskBadge,
  InsuranceStatusBadge,
  VitalsCard,
  RiskSummaryBlock,
} from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/hw/patients/$patientId")({
  head: () => ({ meta: [{ title: "Patient Profile — Hospital" }] }),
  component: PatientProfilePage,
});

// ── Gemini result card — full cinematic reveal ────────────────────────────────
function GeminiResultCard({
  result,
  onCreateReferral,
  isPending,
}: {
  result: GeminiRiskResult;
  onCreateReferral: () => void;
  isPending: boolean;
}) {
  const { riskAssessment: risk, aiSummary: ai } = result;
  const isRealGemini = risk.source === "GEMINI" || ai?.source === "GEMINI";

  return (
    <div className="space-y-3 animate-slide-up">
      {/* Source badge — prominent */}
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
          isRealGemini
            ? "bg-violet-100/80 text-violet-700 border border-violet-300/60"
            : "bg-amber-100/80 text-amber-700 border border-amber-300/60"
        }`}>
          <Sparkles className="h-3.5 w-3.5" />
          {isRealGemini ? "Gemini 2.0 Flash Preview — Live analysis" : "Offline fallback — no AI key"}
        </div>
        <RiskBadge riskLevel={risk.riskLevel} riskColor={risk.riskColor} riskScore={risk.riskScore} />
      </div>

      {/* Risk assessment */}
      <RiskSummaryBlock risk={risk} />

      {/* AI summary */}
      {ai && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className={`h-4 w-4 ${isRealGemini ? "text-violet-600" : "text-amber-500"}`} />
              <p className="text-sm font-semibold text-foreground">
                {isRealGemini ? "Gemini Clinical Analysis" : "Fallback Analysis"}
              </p>
            </div>
          </div>

          {ai.summaryText && (
            <p className="text-sm text-foreground/85 leading-relaxed">{ai.summaryText}</p>
          )}

          {/* Risk reasons */}
          {ai.riskReasons && ai.riskReasons.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Identified risk factors</p>
              <ul className="space-y-1.5">
                {ai.riskReasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Possible outcome */}
          {ai.possibleOutcomeSuggestion && (
            <div className="glass rounded-xl px-4 py-3 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">Possible outcome if untreated</p>
              <p className="text-sm text-foreground/80 leading-relaxed">{ai.possibleOutcomeSuggestion}</p>
            </div>
          )}

          {/* Referral suggestion */}
          {ai.referralSuggestion && ai.referralSuggestion !== "NOT_NEEDED" && (
            <div className={`flex items-center gap-2 rounded-xl px-4 py-2.5 ${
              ai.referralSuggestion === "URGENT_REVIEW_SUGGESTED"
                ? "bg-red-50/80 border border-red-200/60"
                : "bg-amber-50/80 border border-amber-200/60"
            }`}>
              <span className={`text-sm font-semibold ${ai.referralSuggestion === "URGENT_REVIEW_SUGGESTED" ? "text-red-700" : "text-amber-700"}`}>
                {ai.referralSuggestion === "URGENT_REVIEW_SUGGESTED"
                  ? "⚡ Urgent review suggested"
                  : "Referral may be considered"}
              </span>
            </div>
          )}

          {/* Follow-up */}
          {ai.followUpSuggestion && (
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold">Follow-up: </span>{ai.followUpSuggestion}
            </p>
          )}

          {/* Insurance reminder */}
          {ai.insuranceSchemeReminder && (
            <p className="text-[11px] text-teal-700 bg-teal-50/60 rounded-xl px-3 py-2">
              {ai.insuranceSchemeReminder}
            </p>
          )}

          {/* Safety disclaimer */}
          <div className="flex items-start gap-2 border-t border-white/30 pt-3">
            <span className="text-sky-400 text-xs shrink-0 mt-0.5">ℹ</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {ai.safetyDisclaimer || "AI-generated clinical support. Doctor review required."}
            </p>
          </div>
        </div>
      )}

      {/* Create referral CTA */}
      {risk.referralSuggestion !== "NOT_NEEDED" && (
        <button
          onClick={onCreateReferral}
          disabled={isPending}
          className="w-full rounded-2xl bg-jeevan py-3 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60"
        >
          {isPending ? "Creating referral..." : "→ Send Referral to Doctor"}
        </button>
      )}
    </div>
  );
}

// ── Gemini loading animation ──────────────────────────────────────────────────
function GeminiLoading() {
  return (
    <div className="glass-card rounded-2xl p-6 space-y-4 border border-violet-200/40">
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="h-8 w-8 rounded-full bg-violet-500/20 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-violet-600 animate-pulse" />
          </div>
          <span className="absolute inset-0 rounded-full bg-violet-400/20 animate-ping" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Gemini 2.0 Flash Preview is analyzing...</p>
          <p className="text-xs text-muted-foreground">Reviewing symptoms, vitals, and patient history</p>
        </div>
      </div>
      <div className="space-y-2">
        {["Analyzing clinical data", "Evaluating risk factors", "Generating assessment"].map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" style={{ animationDelay: `${i * 300}ms` }} />
            <div className="flex-1 h-2 rounded-full bg-white/40 overflow-hidden">
              <div
                className="h-full rounded-full bg-violet-400/60 animate-shimmer"
                style={{ width: `${60 + i * 15}%` }}
              />
            </div>
            <span className="text-[10px] text-muted-foreground">{step}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
function PatientProfilePage() {
  const { patientId } = Route.useParams();
  const user = useHospitalUser();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const patientQ = useQuery({ queryKey: ["patient", patientId], queryFn: () => getPatient(patientId), staleTime: 60_000 });
  const visitsQ = useQuery({ queryKey: ["patient-visits", patientId], queryFn: () => getPatientVisits(patientId), staleTime: 30_000 });
  const insQ = useQuery({ queryKey: ["patient-ins", patientId], queryFn: () => getPatientInsuranceSchemes(patientId), staleTime: 30_000 });

  const [showVisitForm, setShowVisitForm] = useState(false);
  const [geminiResult, setGeminiResult] = useState<GeminiRiskResult | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [vitals, setVitals] = useState<Partial<Vital>>({});
  const [visitErr, setVisitErr] = useState("");

  const visitMut = useMutation({
    mutationFn: async () => {
      // Step 1: save the visit
      const vRes = await createVisit({
        patientId,
        healthWorkerId: user.id,
        visitDate: new Date().toISOString(),
        symptoms: symptoms.split(",").map(s => s.trim()).filter(Boolean),
        notes,
        vitals,
      });
      const visit = vRes.data;
      // Step 2: call real Gemini via backend
      const rRes = await generateGeminiRisk({ patientId, visitId: visit.id });
      return rRes.data;
    },
    onSuccess: (data) => {
      setGeminiResult(data);
      setShowVisitForm(false);
      // Refresh visits list to show new entry
      qc.invalidateQueries({ queryKey: ["patient-visits", patientId] });
    },
    onError: (e: Error) => setVisitErr(e.message),
  });

  const referralMut = useMutation({
    mutationFn: () => createReferral({
      patientId,
      riskAssessmentId: geminiResult?.riskAssessment?.id,
      aiSummaryId: geminiResult?.aiSummary?.id,
      requestedById: user.id,
      reason: `Risk flag: ${geminiResult?.riskAssessment?.riskLevel ?? "HIGH"}. ${geminiResult?.aiSummary?.summaryText?.slice(0, 100) ?? ""}`,
      healthWorkerNotes: notes || undefined,
    }),
    onSuccess: () => navigate({ to: "/hospital/hw/referrals" }),
  });

  const p = patientQ.data;
  const latestVisit = visitsQ.data?.[0];
  const latestVitals = latestVisit?.vitals?.[0];
  const latestIns = insQ.data?.[0];

  if (patientQ.isLoading) {
    return (
      <div className="space-y-3 animate-slide-up">
        {Array.from({ length: 4 }).map((_, i) => <Skel key={i} h="h-20" />)}
      </div>
    );
  }
  if (!p) return <div className="glass-card rounded-2xl p-6 text-center text-muted-foreground">Patient not found.</div>;

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate({ to: "/hospital/hw/patients" })}
          className="glass-card rounded-xl p-2 text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground truncate">{p.name}</h1>
          <p className="text-sm text-muted-foreground">
            {p.age}y · {p.gender} · {p.conditionCategory?.replace(/_/g, " ")} · {p.village}
          </p>
        </div>
      </div>

      {/* Action strip */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setGeminiResult(null); setShowVisitForm(true); }}
          className="inline-flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition"
        >
          <Sparkles className="h-4 w-4" />
          Add Visit &amp; Run Gemini
        </button>
      </div>

      {/* Gemini generating state */}
      {visitMut.isPending && <GeminiLoading />}

      {/* Gemini result — shown after generation */}
      {geminiResult && !visitMut.isPending && (
        <GeminiResultCard
          result={geminiResult}
          onCreateReferral={() => referralMut.mutate()}
          isPending={referralMut.isPending}
        />
      )}

      {/* Patient data grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Latest visit */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Latest Visit</p>
          {visitsQ.isLoading ? (
            <Skel h="h-20" />
          ) : !latestVisit ? (
            <EmptyState message="No visits yet. Add one to generate a Gemini analysis." icon="🩺" />
          ) : (
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-sm font-semibold text-foreground">
                {latestVisit.visitDate ? new Date(latestVisit.visitDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
              </p>
              {latestVisit.symptoms?.length ? (
                <div className="flex flex-wrap gap-1">
                  {latestVisit.symptoms.map((s, i) => (
                    <span key={i} className="glass rounded-full px-2.5 py-1 text-xs text-foreground/80">{s}</span>
                  ))}
                </div>
              ) : null}
              {latestVisit.notes && <p className="text-xs text-muted-foreground">{latestVisit.notes}</p>}
            </div>
          )}
          {latestVitals && <VitalsCard vitals={latestVitals} />}
        </div>

        {/* Insurance */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Insurance / Scheme</p>
          {insQ.isLoading ? (
            <Skel h="h-16" />
          ) : !latestIns ? (
            <EmptyState message="No insurance record." icon="🏥" />
          ) : (
            <div className="glass-card rounded-2xl p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{latestIns.schemeName ?? "—"}</p>
                <p className="text-xs text-muted-foreground">{latestIns.insuranceProvider}</p>
              </div>
              <InsuranceStatusBadge eligibilityStatus={latestIns.eligibilityStatus} verificationStatus={latestIns.verificationStatus} />
            </div>
          )}

          {/* Visit history */}
          {visitsQ.data && visitsQ.data.length > 1 && (
            <div className="space-y-2 mt-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Past Visits</p>
              {visitsQ.data.slice(1, 4).map(v => (
                <div key={v.id} className="glass-card rounded-xl p-3 flex items-center gap-3">
                  <p className="text-xs font-semibold text-foreground">
                    {v.visitDate ? new Date(v.visitDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
                  </p>
                  {v.symptoms?.length ? (
                    <p className="text-xs text-muted-foreground truncate">{v.symptoms.join(", ")}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Add Visit & Vitals Modal ── */}
      {showVisitForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto" onClick={() => setShowVisitForm(false)}>
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          <div className="relative flex min-h-full items-center justify-center p-4 py-8">
            <div
              className="relative glass-strong rounded-3xl border border-white/50 w-full max-w-lg animate-slide-up shadow-[var(--shadow-glass)]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/25 rounded-t-3xl bg-white/20 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  <h3 className="text-base font-bold text-foreground">Add Visit &amp; Run Gemini Analysis</h3>
                </div>
                <button onClick={() => setShowVisitForm(false)} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 py-5 space-y-4">
                {/* Gemini badge */}
                <div className="flex items-center gap-2 glass rounded-xl px-3 py-2 border border-violet-200/40">
                  <Sparkles className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  <p className="text-xs text-violet-700">
                    After saving, Gemini 2.5 Flash will analyze this visit and generate a clinical risk assessment.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Symptoms <span className="text-muted-foreground/50">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    value={symptoms}
                    onChange={e => setSymptoms(e.target.value)}
                    placeholder="severe headache, blurred vision, swelling feet"
                    className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Clinical Notes</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Third trimester pregnancy with warning symptoms..."
                    className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-16"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vitals</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "systolicBp",      label: "Systolic BP",  placeholder: "162" },
                      { key: "diastolicBp",     label: "Diastolic BP", placeholder: "106" },
                      { key: "pulse",           label: "Pulse",        placeholder: "108" },
                      { key: "spo2",            label: "SpO₂ %",       placeholder: "97"  },
                      { key: "temperature",     label: "Temp °C",      placeholder: "37.1"},
                      { key: "respiratoryRate", label: "Resp /min",    placeholder: "22"  },
                      { key: "weight",          label: "Weight kg",    placeholder: "68"  },
                      { key: "muac",            label: "MUAC cm",      placeholder: "28"  },
                      { key: "glucose",         label: "Glucose",      placeholder: "95"  },
                    ].map(({ key, label, placeholder }) => (
                      <div key={key} className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">{label}</label>
                        <input
                          type="number"
                          placeholder={placeholder}
                          onChange={e => setVitals(v => ({ ...v, [key]: e.target.value ? Number(e.target.value) : undefined }))}
                          className="w-full glass-card rounded-lg border border-white/50 px-2.5 py-2 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {visitErr && (
                  <p className="text-xs text-red-600 font-medium">{visitErr}</p>
                )}

                <button
                  onClick={() => { setVisitErr(""); visitMut.mutate(); }}
                  disabled={visitMut.isPending || !symptoms.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-jeevan py-3 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {visitMut.isPending ? "Sending to Gemini..." : "Save Visit & Generate Gemini Analysis"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
