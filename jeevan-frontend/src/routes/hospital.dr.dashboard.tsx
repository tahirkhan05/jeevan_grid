import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronUp, CheckCircle, XCircle, MessageSquare, Sparkles } from "lucide-react";
import {
  getPendingReferrals,
  approveReferral,
  rejectReferral,
  requestMoreInfo,
  patchAiSummaryDoctorFeedback,
} from "@/lib/hospital-api";
import type { Referral } from "@/lib/hospital-api";
import {
  Skel,
  EmptyState,
  RiskBadge,
  ReferralStatusBadge,
  InsuranceStatusBadge,
  VitalsCard,
  PageHeader,
} from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/dr/dashboard")({
  head: () => ({ meta: [{ title: "Doctor — Hospital" }] }),
  component: DoctorDashboard,
});

// ── Inline referral card ──────────────────────────────────────────────────────
function ReferralCard({
  ref: r,
  doctorId,
  onDone,
}: {
  ref: Referral;
  doctorId: string;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [correction, setCorrection] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [finalStatus, setFinalStatus] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const approveMut = useMutation({
    mutationFn: () => approveReferral(r.id, { reviewedById: doctorId, doctorNotes, followUpDate: followUpDate || undefined }),
    onSuccess: () => { setFinalStatus("APPROVED"); onDone(); },
    onError: (e: Error) => setErr(e.message),
  });

  const rejectMut = useMutation({
    mutationFn: () => rejectReferral(r.id, { reviewedById: doctorId, rejectionReason, doctorNotes, followUpDate: followUpDate || undefined }),
    onSuccess: () => { setFinalStatus("REJECTED"); onDone(); },
    onError: (e: Error) => setErr(e.message),
  });

  const moreInfoMut = useMutation({
    mutationFn: () => requestMoreInfo(r.id, { reviewedById: doctorId, doctorNotes, followUpDate: followUpDate || undefined }),
    onSuccess: () => { setFinalStatus("MORE_INFO_REQUESTED"); onDone(); },
    onError: (e: Error) => setErr(e.message),
  });

  const feedbackMut = useMutation({
    mutationFn: () =>
      r.aiSummary
        ? patchAiSummaryDoctorFeedback(r.aiSummary.id, { reviewedByDoctor: true, doctorFeedback: correction })
        : Promise.reject(new Error("No AI summary")),
  });

  const isBusy = approveMut.isPending || rejectMut.isPending || moreInfoMut.isPending;
  const patient = r.patient;
  const ai = r.aiSummary;
  const risk = r.riskAssessment;
  const vitals = r.latestVitals;
  const symptoms = r.visit?.symptoms ?? [];
  const isGemini = ai?.source === "GEMINI";

  if (finalStatus) {
    return (
      <div className="glass-card rounded-2xl p-4 flex items-center gap-3">
        <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{patient?.name}</p>
          <p className="text-xs text-muted-foreground">Decision recorded.</p>
        </div>
        <ReferralStatusBadge status={finalStatus as "APPROVED" | "REJECTED" | "MORE_INFO_REQUESTED" | "PENDING"} />
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      {/* Compact header */}
      <div
        className="p-4 flex items-center gap-3 cursor-pointer hover:bg-white/10 transition"
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{patient?.name ?? "—"}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {patient?.age}y · {patient?.gender} · {patient?.conditionCategory?.replace(/_/g, " ")} · {patient?.village}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {risk && <RiskBadge riskLevel={risk.riskLevel} riskColor={risk.riskColor} riskScore={risk.riskScore} />}
          <ReferralStatusBadge status={r.status} />
          {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </div>
      </div>

      {/* Expanded full report */}
      {open && (
        <div className="border-t border-white/20 px-4 pb-5 pt-4 space-y-4">

          {/* Symptoms */}
          {symptoms.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">Symptoms reported</p>
              <div className="flex flex-wrap gap-1.5">
                {symptoms.map((s, i) => (
                  <span key={i} className="glass rounded-full px-3 py-1 text-xs text-foreground/80">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* HW Notes + Reason */}
          {(r.healthWorkerNotes || r.reason) && (
            <div className="glass rounded-xl px-4 py-3 space-y-2">
              {r.reason && (
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">Referral reason</p>
                  <p className="text-xs text-foreground/80 leading-relaxed">{r.reason}</p>
                </div>
              )}
              {r.healthWorkerNotes && (
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">Health worker notes</p>
                  <p className="text-xs text-foreground/80 leading-relaxed">{r.healthWorkerNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Vitals */}
          {vitals && <VitalsCard vitals={vitals} />}

          {/* AI Report Summary */}
          {ai && (
            <div className="glass rounded-xl px-4 py-3 space-y-3">
              {/* Source header */}
              <div className="flex items-center gap-2">
                <Sparkles className={`h-3.5 w-3.5 shrink-0 ${isGemini ? "text-violet-600" : "text-amber-500"}`} />
                <span className={`text-xs font-semibold ${isGemini ? "text-violet-700" : "text-amber-600"}`}>
                  {isGemini ? "Gemini 2.5 Flash Analysis" : "Fallback Analysis (AI key missing)"}
                </span>
              </div>

              {ai.summaryText && (
                <p className="text-sm text-foreground/80 leading-relaxed">{ai.summaryText}</p>
              )}

              {/* Risk reasons */}
              {(risk?.riskReasons?.length ?? 0) > 0 || (ai.riskReasons?.length ?? 0) > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">Identified risk factors</p>
                  {(risk?.riskReasons ?? ai.riskReasons ?? []).map((reason, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-foreground/80">
                      <span className="text-amber-500 shrink-0 mt-0.5">→</span>
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Possible outcome */}
              {ai.possibleOutcomeSuggestion && (
                <div className="border-t border-white/20 pt-2 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground">Possible outcome if untreated</p>
                  <p className="text-xs text-foreground/80 leading-relaxed">{ai.possibleOutcomeSuggestion}</p>
                </div>
              )}

              {/* Safety disclaimer */}
              <div className="flex items-start gap-2 border-t border-white/20 pt-2">
                <span className="text-sky-400 text-xs shrink-0">ℹ</span>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {ai.safetyDisclaimer || "AI-generated clinical support. Doctor review required."}
                </p>
              </div>
            </div>
          )}

          {/* Insurance */}
          {r.insuranceSchemeStatus && (
            <div className="flex items-center justify-between glass-card rounded-xl px-4 py-2.5">
              <p className="text-xs text-muted-foreground">Insurance / Scheme</p>
              <InsuranceStatusBadge
                eligibilityStatus={r.insuranceSchemeStatus.eligibilityStatus}
                verificationStatus={r.insuranceSchemeStatus.verificationStatus}
              />
            </div>
          )}

          {/* Doctor assessment section */}
          <div className="glass rounded-xl px-4 py-3 space-y-3 border border-primary/15">
            <p className="text-sm font-semibold text-foreground">Doctor Assessment</p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Correct or add to AI findings (optional)
              </label>
              <textarea
                value={correction}
                onChange={e => setCorrection(e.target.value)}
                placeholder="e.g. Confirmed pre-eclampsia. Refer to district hospital obstetrics immediately."
                className="w-full glass-card rounded-xl border border-white/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-16"
              />
              {correction.trim() && (
                <button
                  onClick={() => feedbackMut.mutate()}
                  disabled={feedbackMut.isPending}
                  className="rounded-xl glass-card border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:scale-[1.02] transition disabled:opacity-60"
                >
                  {feedbackMut.isPending ? "Saving..." : "Save to AI summary"}
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Doctor notes / instructions for health worker
              </label>
              <textarea
                value={doctorNotes}
                onChange={e => setDoctorNotes(e.target.value)}
                placeholder="e.g. Arrange urgent transport to district hospital. Monitor BP every 30 minutes."
                className="w-full glass-card rounded-xl border border-white/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-16"
              />
            </div>

            {rejecting && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Rejection reason (required)</label>
                <textarea
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Referral not indicated based on available clinical details."
                  className="w-full glass-card rounded-xl border border-white/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-14"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Schedule follow-up (optional)</label>
              <input
                type="datetime-local"
                value={followUpDate}
                onChange={e => setFollowUpDate(e.target.value)}
                className="w-full glass-card rounded-xl border border-white/50 px-3 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {err && <p className="text-xs text-red-600">{err}</p>}

            <div className="flex gap-2 flex-wrap pt-1">
              <button
                onClick={() => { setErr(""); approveMut.mutate(); }}
                disabled={isBusy}
                className="flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition disabled:opacity-60"
              >
                <CheckCircle className="h-4 w-4" />
                Approve
              </button>
              <button
                onClick={() => { setErr(""); moreInfoMut.mutate(); }}
                disabled={isBusy || !doctorNotes.trim()}
                className="flex items-center gap-2 rounded-2xl glass-card border border-sky-300/40 px-4 py-2.5 text-sm font-semibold text-sky-700 hover:scale-[1.02] transition disabled:opacity-60"
              >
                <MessageSquare className="h-4 w-4" />
                Request Info
              </button>
              {!rejecting ? (
                <button
                  onClick={() => setRejecting(true)}
                  disabled={isBusy}
                  className="flex items-center gap-2 rounded-2xl glass-card border border-red-300/40 px-4 py-2.5 text-sm font-semibold text-red-600 hover:scale-[1.02] transition disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              ) : (
                <button
                  onClick={() => { setErr(""); rejectMut.mutate(); }}
                  disabled={isBusy || !rejectionReason.trim()}
                  className="flex items-center gap-2 rounded-2xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  Confirm Rejection
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
function DoctorDashboard() {
  const user = useHospitalUser();
  const [refresh, setRefresh] = useState(0);

  const referralsQ = useQuery({
    queryKey: ["dr-referrals", refresh],
    queryFn: getPendingReferrals,
    staleTime: 0,
  });

  const active = referralsQ.data ?? [];
  const pendingCount = active.filter(r => r.status === "PENDING").length;
  const urgentCount = active.filter(r => r.riskAssessment?.riskLevel === "HIGH").length;

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Active Referrals"
        sub="Patient reports pending your review and decision"
      />

      {!referralsQ.isLoading && active.length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="text-sm font-semibold text-foreground">{pendingCount}</span>
            <span className="text-xs text-muted-foreground">pending decision</span>
          </div>
          {urgentCount > 0 && (
            <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="text-sm font-semibold text-foreground">{urgentCount}</span>
              <span className="text-xs text-muted-foreground">high risk</span>
            </div>
          )}
        </div>
      )}

      {referralsQ.isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-24" />)}</div>
      ) : !active.length ? (
        <EmptyState message="No active referrals. Queue is clear." icon="✓" />
      ) : (
        <div className="space-y-3">
          {active.map(ref => (
            <ReferralCard
              key={ref.id}
              ref={ref}
              doctorId={user.id}
              onDone={() => setRefresh(v => v + 1)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
