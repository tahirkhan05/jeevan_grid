import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { X } from "lucide-react";
import { getPatients, getPatientInsuranceSchemes, createInsuranceScheme, updateInsuranceScheme } from "@/lib/hospital-api";
import type { EligibilityStatus, VerificationStatus, InsuranceScheme } from "@/lib/hospital-api";
import { Skel, EmptyState, ErrorMessage, InsuranceStatusBadge, PageHeader } from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/hw/insurance")({
  head: () => ({ meta: [{ title: "Insurance / Scheme — Hospital" }] }),
  component: InsurancePage,
});

function InsurancePage() {
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<InsuranceScheme | null>(null);
  const [formErr, setFormErr] = useState("");

  const [form, setForm] = useState({
    schemeName: "", insuranceProvider: "", policyOrCardNumber: "",
    eligibilityStatus: "UNKNOWN" as EligibilityStatus,
    validityDate: "", verificationStatus: "PENDING" as VerificationStatus, notes: "",
  });

  const patientsQ = useQuery({ queryKey: ["patients"], queryFn: getPatients, staleTime: 30_000 });
  const insQ = useQuery({
    queryKey: ["patient-ins", selectedPatientId],
    queryFn: () => getPatientInsuranceSchemes(selectedPatientId),
    enabled: !!selectedPatientId,
    staleTime: 30_000,
  });

  const createMut = useMutation({
    mutationFn: () => createInsuranceScheme({ ...form, patientId: selectedPatientId }),
    onSuccess: () => { setShowForm(false); insQ.refetch(); },
    onError: (e: Error) => setFormErr(e.message),
  });

  const updateMut = useMutation({
    mutationFn: () => editing ? updateInsuranceScheme(editing.id, form) : Promise.reject(),
    onSuccess: () => { setEditing(null); insQ.refetch(); },
    onError: (e: Error) => setFormErr(e.message),
  });

  function openEdit(ins: InsuranceScheme) {
    setEditing(ins);
    setForm({
      schemeName: ins.schemeName ?? "", insuranceProvider: ins.insuranceProvider ?? "",
      policyOrCardNumber: ins.policyOrCardNumber ?? "",
      eligibilityStatus: ins.eligibilityStatus, validityDate: ins.validityDate ?? "",
      verificationStatus: ins.verificationStatus, notes: ins.notes ?? "",
    });
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="Insurance / Scheme" sub="Track patient insurance and government scheme status" />

      {/* Safety note */}
      <div className="glass-card rounded-2xl px-4 py-3 flex items-start gap-2 border border-amber-200/50">
        <span className="text-amber-500 mt-0.5">ℹ</span>
        <p className="text-xs text-amber-700">Insurance/scheme status does not guarantee approval of benefits.</p>
      </div>

      {/* Patient selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Select Patient</label>
        <select value={selectedPatientId} onChange={e => setSelectedPatientId(e.target.value)}
          className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
          <option value="">Choose a patient...</option>
          {(patientsQ.data ?? []).map(p => <option key={p.id} value={p.id}>{p.name} — {p.village}</option>)}
        </select>
      </div>

      {selectedPatientId && (
        <>
          <div className="flex justify-end">
            <button onClick={() => { setShowForm(true); setEditing(null); setForm({ schemeName: "", insuranceProvider: "", policyOrCardNumber: "", eligibilityStatus: "UNKNOWN", validityDate: "", verificationStatus: "PENDING", notes: "" }); }}
              className="rounded-2xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition">
              + Add Record
            </button>
          </div>

          {insQ.isLoading ? <Skel h="h-20" /> :
            insQ.isError ? <ErrorMessage message="Could not load insurance records." /> :
            !insQ.data?.length ? <EmptyState message="No insurance or scheme record added yet." /> : (
              <div className="space-y-3">
                {insQ.data.map(ins => (
                  <div key={ins.id} className="glass-card rounded-2xl p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{ins.schemeName ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{ins.insuranceProvider}</p>
                      </div>
                      <InsuranceStatusBadge eligibilityStatus={ins.eligibilityStatus} verificationStatus={ins.verificationStatus} />
                    </div>
                    {ins.validityDate && <p className="text-xs text-muted-foreground">Valid until: {new Date(ins.validityDate).toLocaleDateString()}</p>}
                    {ins.notes && <p className="text-xs text-muted-foreground">{ins.notes}</p>}
                    <button onClick={() => openEdit(ins)} className="text-xs text-primary hover:underline">Edit →</button>
                  </div>
                ))}
              </div>
            )
          }
        </>
      )}

      {/* Form Modal */}
      {(showForm || editing) && (
        <div className="fixed inset-0 z-50 overflow-y-auto" onClick={() => { setShowForm(false); setEditing(null); }}>
          <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
          <div className="relative flex min-h-full items-center justify-center p-4 py-8">
          <div className="relative glass-strong rounded-3xl border border-white/50 w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/30 sticky top-0 bg-white/60 backdrop-blur-md z-10 rounded-t-3xl">
              <h3 className="font-bold text-foreground">{editing ? "Edit" : "Add"} Insurance / Scheme</h3>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              {[
                { label: "Scheme Name", key: "schemeName", placeholder: "Janani Suraksha Yojana" },
                { label: "Insurance Provider", key: "insuranceProvider", placeholder: "PM-JAY" },
                { label: "Policy / Card Number", key: "policyOrCardNumber", placeholder: "Optional" },
                { label: "Notes", key: "notes", placeholder: "Documents pending verification." },
              ].map(({ label, key, placeholder }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{label}</label>
                  <input type="text" placeholder={placeholder}
                    value={(form as Record<string, string>)[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
              ))}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Eligibility Status</label>
                <select value={form.eligibilityStatus} onChange={e => setForm(f => ({ ...f, eligibilityStatus: e.target.value as EligibilityStatus }))}
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
                  <option value="INSURED">Insured</option>
                  <option value="SCHEME_ELIGIBLE">Scheme Eligible</option>
                  <option value="UNINSURED">Uninsured</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Verification Status</label>
                <select value={form.verificationStatus} onChange={e => setForm(f => ({ ...f, verificationStatus: e.target.value as VerificationStatus }))}
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
                  <option value="PENDING">Pending</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="NOT_VERIFIED">Not Verified</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Validity Date</label>
                <input type="date" value={form.validityDate} onChange={e => setForm(f => ({ ...f, validityDate: e.target.value }))}
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>

              <p className="text-[11px] text-amber-600 bg-amber-50/60 rounded-xl px-3 py-2">
                Insurance/scheme status does not guarantee approval of benefits.
              </p>

              {formErr && <p className="text-xs text-red-600 font-medium">{formErr}</p>}

              <button
                onClick={() => { setFormErr(""); editing ? updateMut.mutate() : createMut.mutate(); }}
                disabled={createMut.isPending || updateMut.isPending}
                className="w-full rounded-2xl bg-violet-500 py-3 text-sm font-bold text-white shadow-lg hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60"
              >
                {(createMut.isPending || updateMut.isPending) ? "Saving..." : editing ? "Update Record" : "Add Record"}
              </button>
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
