import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getPendingReferrals } from "@/lib/hospital-api";
import {
  Skel, EmptyState, ReferralStatusBadge, RiskBadge,
  AISummaryCard, InsuranceStatusBadge, RiskSummaryBlock, PageHeader,
} from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/dr/pending-referrals")({
  head: () => ({ meta: [{ title: "Pending Referrals — Hospital" }] }),
  component: PendingReferralsPage,
});

function PendingReferralsPage() {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string | null>(null);

  const q = useQuery({ queryKey: ["dr-referrals"], queryFn: getPendingReferrals, staleTime: 30_000 });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="Pending Referrals" sub="Referral requests awaiting your decision" />

      {q.isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-28" />)}</div>
      ) : !q.data?.length ? (
        <EmptyState message="No pending referrals." icon="✓" />
      ) : (
        <div className="space-y-3">
          {q.data.map(ref => {
            const open = expanded === ref.id;
            return (
              <div key={ref.id} className="glass-card rounded-2xl overflow-hidden">
                {/* Compact header — always visible */}
                <div className="p-4 flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{ref.patient?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {ref.patient?.age}y · {ref.patient?.conditionCategory} · {ref.patient?.village}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {ref.riskAssessment && (
                      <RiskBadge riskLevel={ref.riskAssessment.riskLevel} riskColor={ref.riskAssessment.riskColor} riskScore={ref.riskAssessment.riskScore} />
                    )}
                    <ReferralStatusBadge status={ref.status} />
                    <button
                      onClick={() => setExpanded(open ? null : ref.id)}
                      className="glass-card rounded-xl p-1.5 text-muted-foreground hover:text-foreground transition"
                      aria-label={open ? "Collapse" : "Expand"}
                    >
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded detail */}
                {open && (
                  <div className="border-t border-white/25 px-4 pb-4 pt-3 space-y-3">
                    {ref.healthWorkerNotes && (
                      <div className="glass rounded-xl px-3 py-2.5">
                        <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">Health Worker Notes</p>
                        <p className="text-xs text-foreground/80 leading-relaxed">{ref.healthWorkerNotes}</p>
                      </div>
                    )}
                    {ref.reason && (
                      <div className="glass rounded-xl px-3 py-2.5">
                        <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">Reason</p>
                        <p className="text-xs text-foreground/80 leading-relaxed">{ref.reason}</p>
                      </div>
                    )}
                    {ref.riskAssessment && <RiskSummaryBlock risk={ref.riskAssessment} />}
                    {ref.aiSummary && <AISummaryCard summary={ref.aiSummary} />}
                    {ref.insuranceSchemeStatus && (
                      <div className="flex items-center justify-between glass-card rounded-xl px-3 py-2.5">
                        <p className="text-xs text-muted-foreground">Insurance / Scheme</p>
                        <InsuranceStatusBadge
                          eligibilityStatus={ref.insuranceSchemeStatus.eligibilityStatus}
                          verificationStatus={ref.insuranceSchemeStatus.verificationStatus}
                        />
                      </div>
                    )}

                    <div className="flex gap-2 flex-wrap pt-1">
                      <button
                        onClick={() => navigate({ to: "/hospital/dr/patient-summary/$patientId" as "/hospital/dr/patient-summary/$patientId", params: { patientId: ref.patient?.id ?? "" } })}
                        className="rounded-2xl glass-card border border-white/50 px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition"
                      >
                        Patient Summary
                      </button>
                      <button
                        onClick={() => navigate({ to: "/hospital/dr/referral-decision/$referralId" as "/hospital/dr/referral-decision/$referralId", params: { referralId: ref.id } })}
                        className="rounded-2xl bg-jeevan px-4 py-2 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition"
                      >
                        Make Decision
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
