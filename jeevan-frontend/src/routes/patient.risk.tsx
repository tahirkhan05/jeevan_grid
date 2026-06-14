import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BarChart2, ShieldCheck, AlertTriangle, Info } from "lucide-react";

export const Route = createFileRoute("/patient/risk")({
  head: () => ({ meta: [{ title: "Risk Assessment — Jeevan" }] }),
  component: RiskPage,
});

const RISKS = [
  { label: "Anemia Risk",       level: "Moderate", score: 55, color: "bg-amber-400",   textColor: "text-amber-700",   bg: "bg-amber-50/80",   note: "Low iron intake detected in screening history. Increase iron-rich foods like spinach, dal, and jaggery." },
  { label: "Hypertension Risk", level: "Low",      score: 22, color: "bg-emerald-400", textColor: "text-emerald-700", bg: "bg-emerald-50/80", note: "BP readings are within normal range. Continue monitoring every 2-4 weeks." },
  { label: "Diabetes Risk",     level: "Low",      score: 18, color: "bg-emerald-400", textColor: "text-emerald-700", bg: "bg-emerald-50/80", note: "No major risk factors detected. Maintain a balanced diet and regular activity." },
  { label: "Nutritional Risk",  level: "Low",      score: 30, color: "bg-emerald-400", textColor: "text-emerald-700", bg: "bg-emerald-50/80", note: "Weight and BMI in healthy range. Continue diverse, balanced meals." },
];

function RiskPage() {
  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
        <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-200/20 to-transparent pointer-events-none" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-100/80">
              <BarChart2 className="h-7 w-7 text-violet-600" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-600 mb-0.5">Based on your screenings</p>
              <h1 className="font-display text-3xl text-foreground">Risk Assessment</h1>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl px-5 py-4 flex items-start gap-3">
          <Info className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Risk scores are based on your screening answers and vitals. They are not a diagnosis — they help you and your health worker focus on what matters most.
          </p>
        </div>

        <div className="space-y-4">
          {RISKS.map((r) => (
            <div key={r.label} className="glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {r.level === "Low"
                    ? <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    : <AlertTriangle className="h-4 w-4 text-amber-500" />
                  }
                  <span className="font-semibold text-foreground text-sm">{r.label}</span>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${r.bg} ${r.textColor}`}>{r.level}</span>
              </div>
              <div className="h-2 rounded-full bg-white/40 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${r.color}`} style={{ width: `${r.score}%` }} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{r.note}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
