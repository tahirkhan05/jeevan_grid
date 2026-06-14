import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import {
  getDoctorPatientSummary, getPatientAiSummary,
  patchAiSummaryDoctorFeedback,
  approveReferral, rejectReferral, requestMoreInfo,
} from "@/lib/hospital-api";
import {
  Skel, EmptyState, ErrorMessage, RiskBadge, AISummaryCard, InsuranceStatusBadge,
  VitalsCard, ReferralStatusBadge, RiskSummaryBlock, TaskCard, PageHeader,
} from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/dr/patient-summary/$patientId")({
  head: () => ({ meta: [{ title: "Patient Summary — Hospital" }] }),
  component: DoctorPatientSummaryPage,
});

function DoctorPatientSummaryPage() {
  const { patientId } = Route.useParams();
  const user = useHospitalUser();
  const navigate = useNavigate();

  const summaryQ = useQuery({ queryKey: ["dr-patient-summary", patientId], queryFn: () => getDoctorPatientSummary(patientId), staleTime: 30_000 });
  const aiQ      = useQuery({ queryKey: ["patient-ai", patientId], queryFn: () => getPatientAiSummary(patientId), staleTime: 30_000 });

  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState("");

  const feedbackMut = useMutation({
    mutationFn: () => aiQ.data ? patchAiSummaryDoctorFeedback(aiQ.data.id, { reviewedByDoctor: true, doctorFeedback: feedback }) : Promise.reject(),
    onSuccess: () => { setShowFeedback(false); aiQ.refetch(); },
  });

  const d = summaryQ.data;
  const referral = d?.latestReferral;

  if (summaryQ.isLoading) return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skel key={i} h="h-20" />)}</div>;
  if (summaryQ.isError || !d) return <ErrorMessage message="Patient not found." />;

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate({ to: "/hospital/dr/dashboard" })} className="glass-card rounded-xl p-2 text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground truncate">{d.patient?.name ?? "—"}</h1>
          <p className="text-sm text-muted-foreground">
            {d.patient?.age}y · {d.patient?.gender} · {d.patient?.conditionCategory} · {d.patient?.village}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {d.riskAssessment && <RiskBadge riskLevel={d.riskAssessment.riskLevel} riskColor={d.riskAssessment.riskColor} riskScore={d.riskAssessment.riskScore} />}
          {d.insuranceSchemeStatus && <InsuranceStatusBadge eligibilityStatus={d.insuranceSchemeStatus.eligibilityStatus} verificationStatus={d.insuranceSchemeStatus.verificationStatus} />}
          {referral && <ReferralStatusBadge status={referral.status} />}
        </div>
      </div>

      {/* Referral actions */}
      {referral && referral.status === "PENDING" && (
        <div className="glass-card rounded-2xl p-4 flex flex-wrap gap-2 border border-amber-200/40">
          <p className="w-full text-xs text-muted-foreground mb-1">Referral awaiting your decision:</p>
          <button
            onClick={() => navigate({ to: "/hospital/dr/referral-decision/$referralId" as "/hospital/dr/referral-decision/$referralId", params: { referralId: referral.id } })}
            className="rounded-2xl bg-green-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition"
          >
            Make Referral Decision
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Latest visit & vitals */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Latest Visit</p>
          {d.latestVisit ? (
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-sm font-semibold text-foreground">
                {d.latestVisit.visitDate ? new Date(d.latestVisit.visitDate).toLocaleDateString() : "—"}
              </p>
              {(d.symptoms ?? d.latestVisit.symptoms ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {(d.symptoms ?? d.latestVisit.symptoms ?? []).map((s, i) => (
                    <span key={i} className="text-xs glass rounded-full px-2 py-0.5 text-foreground/80">{s}</span>
                  ))}
                </div>
              )}
              {d.latestVisit.notes && <p className="text-xs text-muted-foreground">{d.latestVisit.notes}</p>}
            </div>
          ) : <EmptyState message="No visit recorded." />}

          {d.latestVitals && <VitalsCard vitals={d.latestVitals} />}
        </div>

        {/* Risk & Insurance */}
        <div className="space-y-3">
          {d.riskAssessment && <RiskSummaryBlock risk={d.riskAssessment} />}
          {d.insuranceSchemeStatus && (
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Insurance / Scheme</p>
              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-foreground flex-1">{"schemeName" in d.insuranceSchemeStatus ? (d.insuranceSchemeStatus.schemeName ?? "—") : "—"}</p>
                <InsuranceStatusBadge eligibilityStatus={d.insuranceSchemeStatus.eligibilityStatus} verificationStatus={d.insuranceSchemeStatus.verificationStatus} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI Summary */}
      {(d.aiSummary ?? aiQ.data) && <AISummaryCard summary={(d.aiSummary ?? aiQ.data)!} />}

      {/* Doctor feedback on AI */}
      <div className="flex gap-2">
        <button onClick={() => setShowFeedback(true)}
          className="rounded-2xl glass-card border border-white/50 px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          Add Doctor Feedback
        </button>
      </div>

      {/* Pending tasks */}
      {d.pendingTasks && d.pendingTasks.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pending Tasks</p>
          <div className="space-y-2">
            {d.pendingTasks.map(t => <TaskCard key={t.id} task={t} />)}
          </div>
        </section>
      )}

      {/* Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 z-50 overflow-y-auto" onClick={() => setShowFeedback(false)}>
          <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
          <div className="relative flex min-h-full items-center justify-center p-4 py-8">
          <div className="relative glass-strong rounded-3xl border border-white/50 w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/30">
              <h3 className="font-bold text-foreground">Doctor Feedback on AI Summary</h3>
              <button onClick={() => setShowFeedback(false)} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <textarea value={feedback} onChange={e => setFeedback(e.target.value)}
                placeholder="Add your clinical notes on the AI summary..."
                className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-28" />
              <button onClick={() => feedbackMut.mutate()} disabled={feedbackMut.isPending || !feedback.trim()}
                className="w-full rounded-2xl bg-primary py-3 text-sm font-bold text-primary-foreground shadow-lg hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60">
                {feedbackMut.isPending ? "Saving..." : "Save Feedback"}
              </button>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
