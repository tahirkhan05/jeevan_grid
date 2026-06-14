import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { getHWHighRiskPatients, createReferral } from "@/lib/hospital-api";
import {
  Skel, EmptyState, RiskBadge, AISummaryCard,
  InsuranceStatusBadge, RiskSummaryBlock, PageHeader,
} from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/hw/high-risk")({
  head: () => ({ meta: [{ title: "High-Risk Patients — Hospital" }] }),
  component: HighRiskPatientsPage,
});

function HighRiskPatientsPage() {
  const user = useHospitalUser();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<string | null>(null);

  const q = useQuery({ queryKey: ["hw-high-risk"], queryFn: getHWHighRiskPatients, staleTime: 30_000 });

  const referralMut = useMutation({
    mutationFn: (entry: NonNullable<typeof q.data>[0]) =>
      createReferral({
        patientId: entry.patient.id,
        riskAssessmentId: entry.riskAssessment?.id,
        aiSummaryId: entry.aiSummary?.id,
        requestedById: user.id,
        reason: `Risk flag: ${entry.riskAssessment?.riskLevel ?? "HIGH"}`,
      }),
    onSuccess: () => navigate({ to: "/hospital/hw/referrals" }),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="High-Risk Patients" sub="Patients flagged for urgent doctor review" />

      {q.isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-24" />)}</div>
      ) : !q.data?.length ? (
        <EmptyState message="No high-risk patients at this time." icon="✓" />
      ) : (
        <div className="space-y-3">
          {q.data.map((entry, i) => {
            const id = entry.patient?.id ?? String(i);
            const open = expanded === id;
            return (
              <div key={id} className="glass-card rounded-2xl overflow-hidden border border-red-200/20">
                {/* Compact header */}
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

                {/* Expanded */}
                {open && (
                  <div className="border-t border-white/25 px-4 pb-4 pt-3 space-y-3">
                    {entry.riskAssessment && <RiskSummaryBlock risk={entry.riskAssessment} />}
                    {entry.aiSummary && <AISummaryCard summary={entry.aiSummary} />}
                    <div className="flex gap-2 flex-wrap pt-1">
                      <button
                        onClick={() => navigate({ to: "/hospital/hw/patients/$patientId" as "/hospital/hw/patients/$patientId", params: { patientId: id } })}
                        className="rounded-2xl glass-card border border-white/50 px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition"
                      >
                        Open Profile
                      </button>
                      {entry.referralStatus !== "PENDING" && entry.referralStatus !== "APPROVED" && (
                        <button
                          onClick={() => referralMut.mutate(entry)}
                          disabled={referralMut.isPending}
                          className="rounded-2xl bg-jeevan px-4 py-2 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition disabled:opacity-60"
                        >
                          Create Referral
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
