import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { X } from "lucide-react";
import { getPendingReferrals, createReferral, getPatients } from "@/lib/hospital-api";
import { Skel, EmptyState, ErrorMessage, ReferralStatusBadge, RiskBadge, PageHeader } from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/hw/referrals")({
  head: () => ({ meta: [{ title: "Referrals — Hospital" }] }),
  component: ReferralsPage,
});

function ReferralsPage() {
  const user = useHospitalUser();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ patientId: "", reason: "", healthWorkerNotes: "" });
  const [formErr, setFormErr] = useState("");
  const [created, setCreated] = useState<string | null>(null);

  const referralsQ = useQuery({
    queryKey: ["hw-pending-referrals"],
    queryFn: getPendingReferrals,
    staleTime: 30_000,
  });

  const patientsQ = useQuery({
    queryKey: ["patients"],
    queryFn: getPatients,
    staleTime: 30_000,
  });

  const createMut = useMutation({
    mutationFn: () => createReferral({
      patientId: form.patientId,
      requestedById: user.id,
      reason: form.reason,
      healthWorkerNotes: form.healthWorkerNotes,
    }),
    onSuccess: (res) => {
      setCreated(res.data.id);
      setShowForm(false);
      referralsQ.refetch();
    },
    onError: (e: Error) => setFormErr(e.message),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Referrals"
        sub="Pending referral requests"
        action={
          <button onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition">
            + Create Referral
          </button>
        }
      />

      {created && (
        <div className="glass-card rounded-2xl border border-green-300/40 px-4 py-3 flex items-center gap-2">
          <span className="text-green-600">✓</span>
          <p className="text-sm text-green-700 font-medium">Referral request sent for doctor review.</p>
          <ReferralStatusBadge status="PENDING" />
        </div>
      )}

      {referralsQ.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-20" />)}</div>
      ) : referralsQ.isError ? (
        <ErrorMessage message="Could not load referrals." />
      ) : !referralsQ.data?.length ? (
        <EmptyState message="No pending referrals." />
      ) : (
        <div className="space-y-3">
          {referralsQ.data.map(ref => (
            <div key={ref.id} className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-bold text-foreground">{ref.patient?.name ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">{ref.patient?.conditionCategory} · {ref.patient?.village}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {ref.riskAssessment && (
                    <RiskBadge riskLevel={ref.riskAssessment.riskLevel} riskColor={ref.riskAssessment.riskColor} riskScore={ref.riskAssessment.riskScore} />
                  )}
                  <ReferralStatusBadge status={ref.status} />
                </div>
              </div>
              {ref.reason && <p className="text-xs text-muted-foreground">{ref.reason}</p>}
              {ref.healthWorkerNotes && <p className="text-xs text-muted-foreground">Notes: {ref.healthWorkerNotes}</p>}
              <button
                onClick={() => navigate({ to: "/hospital/hw/patients/$patientId" as "/hospital/hw/patients/$patientId", params: { patientId: ref.patient?.id ?? "" } })}
                className="text-xs text-primary hover:underline"
              >
                Open patient profile →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Referral Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto" onClick={() => setShowForm(false)}>
          <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
          <div className="relative flex min-h-full items-center justify-center p-4 py-8">
          <div className="relative glass-strong rounded-3xl border border-white/50 w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/30">
              <h3 className="font-bold text-foreground">Create Referral</h3>
              <button onClick={() => setShowForm(false)} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Patient</label>
                <select value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))} required
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
                  <option value="">Select patient...</option>
                  {(patientsQ.data ?? []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Reason</label>
                <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required
                  placeholder="Risk flag: high-risk pregnancy with urgent review suggested."
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-20" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Health Worker Notes</label>
                <textarea value={form.healthWorkerNotes} onChange={e => setForm(f => ({ ...f, healthWorkerNotes: e.target.value }))}
                  placeholder="Abnormal BP and danger symptoms entered."
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none h-20" />
              </div>
              {formErr && <p className="text-xs text-red-600 font-medium">{formErr}</p>}
              <button onClick={() => { setFormErr(""); createMut.mutate(); }} disabled={createMut.isPending || !form.patientId || !form.reason}
                className="w-full rounded-2xl bg-amber-500 py-3 text-sm font-bold text-white shadow-lg hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60">
                {createMut.isPending ? "Sending..." : "Send Referral Request"}
              </button>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
