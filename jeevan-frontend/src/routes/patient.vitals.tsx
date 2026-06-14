import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, Activity, Loader2, Plus, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getAllVitals, postVitals, type ApiUser } from "@/lib/api";

export const Route = createFileRoute("/patient/vitals")({
  head: () => ({ meta: [{ title: "Vitals Tracker — Jeevan" }] }),
  component: VitalsPage,
});

function VitalsPage() {
  const { user } = useAuth();
  const apiUser: ApiUser | null = user ? { id: user.id, role: user.role } : null;

  const [vitals, setVitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [saved, setSaved] = useState(false);

  const DEMO_VITALS = [
    { bp: "118/76", temperature: 36.8, spo2: 98, recordedAt: new Date(Date.now() - 1 * 86400000).toISOString() },
    { bp: "122/80", temperature: 37.0, spo2: 97, recordedAt: new Date(Date.now() - 8 * 86400000).toISOString() },
    { bp: "116/74", temperature: 36.6, spo2: 99, recordedAt: new Date(Date.now() - 15 * 86400000).toISOString() },
  ];

  const [bpS, setBpS] = useState("");
  const [bpD, setBpD] = useState("");
  const [temp, setTemp] = useState("");
  const [spo2, setSpo2] = useState("");
  const [glucose, setGlucose] = useState("");

  useEffect(() => {
    if (!apiUser) return;
    setLoading(true);
    getAllVitals(apiUser)
      .then((data) => setVitals(Array.isArray(data) ? data : data?.vitals ?? []))
      .catch(() => { setVitals(DEMO_VITALS); setIsDemo(true); })
      .finally(() => setLoading(false));
  }, [user?.id]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!apiUser) return;
    setSaving(true);
    try {
      const payload: any = {};
      if (bpS && bpD) payload.bp = `${bpS}/${bpD}`;
      if (temp) payload.temperature = Number(temp);
      if (spo2) payload.spo2 = Number(spo2);
      if (glucose) payload.glucose = Number(glucose);
      const newRecord = await postVitals(apiUser, payload);
      setVitals((prev) => [newRecord, ...prev]);
      setBpS(""); setBpD(""); setTemp(""); setSpo2(""); setGlucose("");
      setShowForm(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // save failed silently
    } finally {
      setSaving(false);
    }
  }

  const latest = vitals[0];

  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
        <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-200/20 to-transparent pointer-events-none" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-100/80">
                <Activity className="h-7 w-7 text-sky-600" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 mb-0.5">Live tracking</p>
                <h1 className="font-display text-3xl text-foreground">Vitals Tracker</h1>
              </div>
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-jeevan px-4 py-2 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.02]"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </div>

        {saved && (
          <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-2 text-sm text-emerald-700 border border-emerald-200/60">
            <CheckCircle2 className="h-4 w-4" /> Vitals saved successfully.
          </div>
        )}

        {isDemo && (
          <div className="glass-card rounded-2xl border border-amber-200/50 px-4 py-3 flex items-center gap-2">
            <span className="text-amber-500 text-sm shrink-0">ℹ</span>
            <p className="text-xs text-amber-700">Showing demo vitals — connect to the care service for your actual readings.</p>
          </div>
        )}

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 space-y-4 animate-slide-up">
            <h3 className="font-bold text-foreground">Record Vitals</h3>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Systolic BP (mmHg)" value={bpS} onChange={setBpS} placeholder="120" />
              <Field label="Diastolic BP (mmHg)" value={bpD} onChange={setBpD} placeholder="80" />
              <Field label="Temperature (°C)" value={temp} onChange={setTemp} placeholder="36.8" />
              <Field label="SpO₂ (%)" value={spo2} onChange={setSpo2} placeholder="98" />
              <Field label="Blood Sugar (mg/dL)" value={glucose} onChange={setGlucose} placeholder="90" />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-jeevan py-3 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
            </button>
          </form>
        )}

        {/* Latest */}
        {latest && (
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Latest Reading</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {latest.bp && <Chip label="Blood Pressure" value={latest.bp} unit="mmHg" />}
              {latest.temperature != null && <Chip label="Temperature" value={latest.temperature} unit="°C" />}
              {latest.spo2 != null && <Chip label="SpO₂" value={latest.spo2} unit="%" />}
              {latest.glucose != null && <Chip label="Blood Sugar" value={latest.glucose} unit="mg/dL" />}
            </div>
            <p className="text-xs text-muted-foreground">
              Recorded {new Date(latest.recordedAt ?? latest.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
        )}

        {/* History */}
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : vitals.length > 1 ? (
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">History</p>
            <div className="space-y-2">
              {vitals.slice(1, 8).map((v: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-sm rounded-xl px-3 py-2.5 bg-white/30">
                  <span className="text-muted-foreground text-xs">
                    {new Date(v.recordedAt ?? v.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  {v.bp && <span>BP {v.bp}</span>}
                  {v.temperature != null && <span>{v.temperature}°C</span>}
                  {v.spo2 != null && <span>SpO₂ {v.spo2}%</span>}
                </div>
              ))}
            </div>
          </div>
        ) : !loading && vitals.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-6">
            No vitals recorded yet. Add your first reading above.
          </p>
        ) : null}
      </div>
    </main>
  );
}

function Chip({ label, value, unit }: { label: string; value: any; unit: string }) {
  return (
    <div className="bg-white/30 rounded-xl px-3 py-2.5 text-center">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-lg font-bold text-foreground mt-0.5">{value}<span className="text-xs font-normal text-muted-foreground ml-1">{unit}</span></p>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="glass w-full rounded-xl px-3 py-2.5 text-sm bg-transparent placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
      />
    </label>
  );
}
