import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getReferral, approveReferral, rejectReferral, requestMoreInfo } from "@/lib/hospital-api";
import {
  Skel, ErrorMessage, ReferralStatusBadge, RiskBadge,
  AISummaryCard, InsuranceStatusBadge, RiskSummaryBlock, PageHeader,
} from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/dr/referral-decision/$referralId")({
  head: () => ({ meta: [{ title: "Referral Decision — Hospital" }] }),
  component: ReferralDecisionPage,
});

type Action = "approve" | "reject" | "more-info";

function ReferralDecisionPage() {
  const { referralId } = Route.useParams();
  const user = useHospitalUser();
  const navigate = useNavigate();

  const refQ = useQuery({
    queryKey: ["referral", referralId],
    queryFn: () => getReferral(referralId),
    staleTime: 30_000,
  });

  const [action, setAction] = useState<Action | null>(null);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const mut = useMutation({
    mutationFn: async () => {
      if (action === "approve") {
        return approveReferral(referralId, { reviewedById: user.id, doctorNotes, followUpDate: followUpDate || undefined });
      } else if (action === "reject") {
        return rejectReferral(referralId, { reviewedById: user.id, rejectionReason, doctorNotes, followUpDate: followUpDate || undefined });
      } else {
        return requestMoreInfo(referralId, { reviewedById: user.id, doctorNotes, followUpDate: followUpDate || undefined });
      }
    },
    onSuccess: () => setDone(true),
    onError: (e: Error) => setErr(e.message),
  });

  const ref = refQ.data;

  if (refQ.isLoading) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-20" />)}</div>;
  if (refQ.isError || !ref) return <ErrorMessage message="Referral not found." />;

  if (done) {
    return (
      <div className="space-y-6 animate-slide-up">
        <div className="glass-card rounded-3xl p-8 text-center space-y-4">
          <div className="text-4xl">✓</div>
          <p className="text-lg font-bold text-foreground">Decision recorded</p>
          <ReferralStatusBadge status={action === "approve" ? "APPROVED" : action === "reject" ? "REJECTED" : "MORE_INFO_REQUESTED"} />
          <button onClick={() => navigate({ to: "/hospital/dr/dashboard" })}
            className="inline-flex items-center gap-2 rounded-full bg-jeevan px-6 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate({ to: "/hospital/dr/pending-referrals" })} className="glass-card rounded-xl p-2 text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">Referral Decision</h1>
          <p className="text-sm text-muted-foreground">{ref.patient?.name ?? "—"}</p>
        </div>
        <ReferralStatusBadge status={ref.status} />
      </div>

      {/* Patient + risk info */}
      <div className="glass-card rounded-2xl p-4 space-y-2">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm font-bold text-foreground">{ref.patient?.name ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{ref.patient?.age}y · {ref.patient?.conditionCategory} · {ref.patient?.village}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {ref.riskAssessment && <RiskBadge riskLevel={ref.riskAssessment.riskLevel} riskColor={ref.riskAssessment.riskColor} riskScore={ref.riskAssessment.riskScore} />}
            {ref.insuranceSchemeStatus && <InsuranceStatusBadge eligibilityStatus={ref.insuranceSchemeStatus.eligibilityStatus} verificationStatus={ref.insuranceSchemeStatus.verificationStatus} />}
          </div>
        </div>
        {ref.healthWorkerNotes && (
          <div className="glass rounded-xl px-3 py-2">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">Health Worker Notes</p>
            <p className="text-xs text-foreground/80">{ref.healthWorkerNotes}</p>
          </div>
        )}
      </div>

      {ref.riskAssessment && <RiskSummaryBlock risk={ref.riskAssessment} />}
      {ref.aiSummary && <AISummaryCard summary={ref.aiSummary} />}

      {/* Decision form */}
      <div className="glass-card rounded-3xl p-5 space-y-4">
        <p className="text-sm font-bold text-foreground">Make Decision</p>

        {/* Action selector */}
        <div className="flex gap-2 flex-wrap">
          {([
            { value: "approve", label: "Approve", color: "bg-green-500" },
            { value: "reject", label: "Reject", color: "bg-red-500" },
            { value: "more-info", label: "Request More Info", color: "bg-sky-500" },
          ] as { value: Action; label: string; color: string }[]).map(({ value, label, color }) => (
            <button key={value} onClick={() => setAction(value)}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold text-white transition hover:scale-[1.02] ${action === value ? color : "bg-white/20 text-foreground hover:bg-white/30"}`}>
              {label}
            </button>
          ))}
        </div>

        {action && (
          <div className="space-y-3">
            {action === "reject" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Rejection Reason (required)</label>
                <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} required
                  placeholder="Referral not indicated based on available clinical details."
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-20" />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                {action === "more-info" ? "Missing Information (required)" : "Doctor Notes"}
              </label>
              <textarea value={doctorNotes} onChange={e => setDoctorNotes(e.target.value)}
                placeholder={action === "approve"
                  ? "Referral approved for higher-level evaluation."
                  : action === "reject"
                  ? "Continue local monitoring and repeat vitals."
                  : "Please add repeat SpO₂, respiratory rate, and symptom onset timeline."}
                className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-20" />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Schedule Follow-up (optional)</label>
              <input type="datetime-local" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)}
                className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40" />
              <p className="text-[10px] text-muted-foreground">A follow-up task will be created for the health worker if a date is set.</p>
            </div>

            {err && <p className="text-xs text-red-600 font-medium">{err}</p>}

            <button
              onClick={() => { setErr(""); mut.mutate(); }}
              disabled={mut.isPending || (action === "reject" && !rejectionReason.trim()) || (action === "more-info" && !doctorNotes.trim())}
              className={`w-full rounded-2xl py-3 text-sm font-bold shadow-lg hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60 ${
                action === "approve"
                  ? "bg-jeevan text-green-900 shadow-[var(--shadow-glow-sm)]"
                  : action === "reject"
                  ? "bg-red-500 text-white"
                  : "bg-sky-500 text-white"
              }`}
            >
              {mut.isPending ? "Processing..." : action === "approve" ? "Confirm Approval" : action === "reject" ? "Confirm Rejection" : "Send Request"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
