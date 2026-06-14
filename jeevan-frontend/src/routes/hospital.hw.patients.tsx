import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { getPatients, createPatient } from "@/lib/hospital-api";
import type { Gender } from "@/lib/hospital-api";
import { Skel, EmptyState, ErrorMessage, PageHeader } from "@/components/hospital/shared";
import { useHospitalUser } from "@/routes/hospital";

export const Route = createFileRoute("/hospital/hw/patients")({
  head: () => ({ meta: [{ title: "Patients — Hospital" }] }),
  component: PatientListPage,
});

function PatientListPage() {
  const user = useHospitalUser();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");

  const patientsQ = useQuery({
    queryKey: ["patients"],
    queryFn: getPatients,
    staleTime: 30_000,
  });

  const [form, setForm] = useState({
    name: "", age: "", gender: "FEMALE" as Gender,
    village: "", phone: "", conditionCategory: "GENERAL",
    facilityId: "FACILITY_ID",
  });
  const [formErr, setFormErr] = useState("");

  const createMut = useMutation({
    mutationFn: () => createPatient({
      name: form.name, age: Number(form.age), gender: form.gender,
      village: form.village, phone: form.phone,
      conditionCategory: form.conditionCategory,
      facilityId: form.facilityId,
      createdById: user.id,
    }),
    onSuccess: (res) => {
      setShowForm(false);
      navigate({ to: "/hospital/hw/patients/$patientId" as "/hospital/hw/patients/$patientId", params: { patientId: res.data.id } });
    },
    onError: (e: Error) => setFormErr(e.message),
  });

  const filtered = (patientsQ.data ?? []).filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.village?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Patients"
        sub="All registered patients"
        action={
          <button onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition">
            + Register Patient
          </button>
        }
      />

      <input
        value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Search by name or village..."
        className="w-full glass-card rounded-xl border border-white/50 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
      />

      {patientsQ.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skel key={i} h="h-16" />)}</div>
      ) : patientsQ.isError ? (
        <ErrorMessage message="Could not load patients. Backend may be offline." />
      ) : !filtered.length ? (
        <EmptyState message={search ? "No patients match your search." : "No patients found. Register the first patient."} />
      ) : (
        <div className="space-y-2">
          {filtered.map(p => (
            <Link
              key={p.id}
              to="/hospital/hw/patients/$patientId"
              params={{ patientId: p.id }}
              className="glass-card rounded-2xl p-4 flex items-center gap-4 hover:scale-[1.01] transition group"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{p.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {p.age}y · {p.gender} · {p.conditionCategory} · {p.village}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground transition shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* Register Patient Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto" onClick={() => setShowForm(false)}>
          <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
          <div className="relative flex min-h-full items-center justify-center p-4 py-8">
          <div className="relative glass-strong rounded-3xl border border-white/50 shadow-[var(--shadow-glass)] w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/30 sticky top-0 bg-white/30 backdrop-blur-md z-10">
              <h3 className="font-bold text-foreground">Register Patient</h3>
              <button onClick={() => setShowForm(false)} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              className="px-6 py-4 space-y-4"
              onSubmit={e => { e.preventDefault(); setFormErr(""); createMut.mutate(); }}
            >
              {[
                { label: "Full Name", key: "name", type: "text", placeholder: "Sunita Jadhav" },
                { label: "Age", key: "age", type: "number", placeholder: "28" },
                { label: "Village", key: "village", type: "text", placeholder: "Khed" },
                { label: "Phone", key: "phone", type: "tel", placeholder: "+919000000101" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{label}</label>
                  <input type={type} placeholder={placeholder} required
                    value={(form as Record<string, string>)[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
              ))}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Gender</label>
                <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value as Gender }))}
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Condition Category</label>
                <select value={form.conditionCategory} onChange={e => setForm(f => ({ ...f, conditionCategory: e.target.value }))}
                  className="w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40">
                  {["PREGNANCY", "PEDIATRIC", "CHRONIC_DISEASE", "MATERNAL_RISK", "DIABETES", "HYPERTENSION", "ANEMIA", "GENERAL"].map(c => (
                    <option key={c} value={c}>{c.replace("_", " ")}</option>
                  ))}
                </select>
              </div>

              {formErr && <p className="text-xs text-red-600 font-medium">{formErr}</p>}

              <button type="submit" disabled={createMut.isPending}
                className="w-full rounded-2xl bg-sky-500 py-3 text-sm font-bold text-white shadow-lg hover:scale-[1.02] active:scale-[0.97] transition disabled:opacity-60">
                {createMut.isPending ? "Registering..." : "Register Patient"}
              </button>
            </form>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
