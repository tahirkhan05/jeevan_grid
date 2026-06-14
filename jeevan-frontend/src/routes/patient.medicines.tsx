import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Pill, Clock, CheckCircle2, AlertTriangle, Info } from "lucide-react";

export const Route = createFileRoute("/patient/medicines")({
  head: () => ({ meta: [{ title: "Medicines — Jeevan" }] }),
  component: MedicinesPage,
});

const MEDICINES = [
  {
    name: "Iron + Folic Acid Tablet",
    dose: "1 tablet daily",
    timing: "After breakfast",
    stock: "12 tablets left",
    stockWarn: false,
    color: "text-rose-600",
    bg: "bg-rose-100/70",
    taken: true,
    note: "Take with food to reduce stomach discomfort. Avoid tea/coffee for 1 hour after.",
  },
  {
    name: "Calcium Supplement",
    dose: "1 tablet daily",
    timing: "After dinner",
    stock: "8 tablets left",
    stockWarn: true,
    color: "text-sky-600",
    bg: "bg-sky-100/70",
    taken: false,
    note: "Do not take at the same time as iron — separate by at least 2 hours.",
  },
  {
    name: "ORS Sachet",
    dose: "As needed",
    timing: "When dehydrated or during diarrhea",
    stock: "4 sachets left",
    stockWarn: false,
    color: "text-teal-600",
    bg: "bg-teal-100/70",
    taken: false,
    note: "Mix one sachet in 1 litre of clean water. Drink slowly over several hours.",
  },
];

function MedicinesPage() {
  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
        <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-200/20 to-transparent pointer-events-none" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-100/80">
              <Pill className="h-7 w-7 text-rose-600" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-600 mb-0.5">Today's dose</p>
              <h1 className="font-display text-3xl text-foreground">Medicines</h1>
              <p className="text-sm text-muted-foreground mt-0.5">1 of 2 taken today</p>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl px-5 py-3 flex items-start gap-3">
          <Info className="h-4 w-4 text-sky-500 shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">Never change dosage without your doctor's advice. These reminders are based on your care plan.</p>
        </div>

        <div className="space-y-4">
          {MEDICINES.map((med, i) => (
            <div key={i} className="glass-card rounded-3xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${med.bg}`}>
                  <Pill className={`h-5 w-5 ${med.color}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="font-bold text-foreground text-sm">{med.name}</p>
                    {med.taken
                      ? <span className="flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50/80 px-2 py-0.5 rounded-full"><CheckCircle2 className="h-3 w-3" />Taken</span>
                      : <span className="flex items-center gap-1 text-xs text-amber-600 font-semibold bg-amber-50/80 px-2 py-0.5 rounded-full"><Clock className="h-3 w-3" />Due</span>
                    }
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{med.dose} · {med.timing}</p>
                </div>
              </div>

              {/* Stock */}
              <div className={`flex items-center gap-2 text-xs rounded-xl px-3 py-2 ${med.stockWarn ? "bg-amber-50/80 text-amber-700" : "bg-white/30 text-muted-foreground"}`}>
                {med.stockWarn && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                {med.stock} — collect more from your ASHA worker or PHC
              </div>

              {/* Note */}
              <p className="text-xs text-muted-foreground leading-relaxed bg-white/20 rounded-xl px-3 py-2">{med.note}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
