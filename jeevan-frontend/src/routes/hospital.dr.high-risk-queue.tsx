import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getDoctorHighRiskQueue } from "@/lib/hospital-api";
import {
  Skel, EmptyState, RiskBadge, AISummaryCard,
  InsuranceStatusBadge, VitalsCard, RiskSummaryBlock, PageHeader,
} from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/dr/high-risk-queue")({
  head: () => ({ meta: [{ title: "High-Risk Queue — Hospital" }] }),
  component: DrHighRiskQueue,
});

function DrHighRiskQueue() {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string | null>(null);

  const q = useQuery({ queryKey: ["dr-high-risk"], queryFn: getDoctorHighRiskQueue, staleTime: 30_000 });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="High-Risk Queue" sub="Most urgent patients sorted by risk score" />

      {q.isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-24" />)}</div>
      ) : !q.data?.length ? (
        <EmptyState message="No high-risk patients in queue." icon="✓" />
      ) : (
        <div className="space-y-3">
          {q.data.map((entry, i) => {
            const id = entry.patient?.id ?? String(i);
            const open = expanded === id;
            return (
              <div key={id} className="glass-card rounded-2xl overflow-hidden border border-red-200/20">
                <div className="p-4 flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{entry.patient?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {entry.patient?.age}y · {entry.patient?.conditionCategory} · {entry.patient?.village}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {entry.riskAssessment && (
                      <RiskBadge riskLevel={entry.riskAssessment.riskLevel} riskColor={entry.riskAssessment.riskColor} riskScore={entry.riskAssessment.riskScore} />
                    )}
                    {entry.insuranceSchemeStatus && (
                      <InsuranceStatusBadge eligibilityStatus={entry.insuranceSchemeStatus.eligibilityStatus} />
                    )}
                    <button
                      onClick={() => setExpanded(open ? null : id)}
                      className="glass-card rounded-xl p-1.5 text-muted-foreground hover:text-foreground transition"
                    >
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="border-t border-white/25 px-4 pb-4 pt-3 space-y-3">
                    {entry.latestVitals && <VitalsCard vitals={entry.latestVitals} />}
                    {entry.riskAssessment && <RiskSummaryBlock risk={entry.riskAssessment} />}
                    {entry.aiSummary && <AISummaryCard summary={entry.aiSummary} />}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => navigate({ to: "/hospital/dr/patient-summary/$patientId" as "/hospital/dr/patient-summary/$patientId", params: { patientId: id } })}
                        className="rounded-2xl bg-jeevan px-4 py-2 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition"
                      >
                        Open Summary
                      </button>
                      {entry.latestReferral && (
                        <button
                          onClick={() => navigate({ to: "/hospital/dr/pending-referrals" })}
                          className="rounded-2xl glass-card border border-white/50 px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition"
                        >
                          View Referral
                        </button>
                      )}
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
