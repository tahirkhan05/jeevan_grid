import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ShieldAlert, Loader2 } from "lucide-react";
import {
  getReadinessScore,
  postGeminiAnalyze,
  type ReadinessItem,
  type GeminiResponse,
} from "@/lib/govt-api";

export const Route = createFileRoute("/government/readiness")({
  head: () => ({ meta: [{ title: "Readiness Score — Gov Dashboard" }] }),
  component: ReadinessPage,
});

const STATUS_STYLE: Record<string, { bar: string; badge: string; label: string }> = {
  CRITICAL: { bar: "bg-red-500",    badge: "bg-red-100/80 text-red-700 border-red-300/60",    label: "Critical"  },
  HIGH:     { bar: "bg-orange-500", badge: "bg-orange-100/80 text-orange-700 border-orange-300/60", label: "High Risk" },
  MODERATE: { bar: "bg-amber-400",  badge: "bg-amber-100/80 text-amber-700 border-amber-300/60", label: "Moderate"  },
  LOW:      { bar: "bg-primary",    badge: "bg-green-100/80 text-green-700 border-green-300/60", label: "Low Risk"  },
};

function getStyle(score: number, statusStr?: string) {
  if (statusStr) {
    const s = STATUS_STYLE[(statusStr).toUpperCase()];
    if (s) return s;
  }
  if (score >= 80) return STATUS_STYLE.CRITICAL;
  if (score >= 60) return STATUS_STYLE.HIGH;
  if (score >= 40) return STATUS_STYLE.MODERATE;
  return STATUS_STYLE.LOW;
}

function ReadinessCard({ item }: { item: ReadinessItem }) {
  const numScore = (item.readinessScore ?? item.score ?? 0) as number;
  const st  = getStyle(numScore, item.status as string);
  const pct = Math.min(100, numScore);

  return (
    <div className="glass-card rounded-2xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-foreground text-sm leading-tight">
          {item.areaName ?? item.villageName ?? "Unknown Area"}
        </p>
        <span className={`shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${st.badge}`}>
          {st.label}
        </span>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-muted-foreground">Readiness Score</span>
          <span className="font-bold text-foreground">{numScore} / 100</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/30 overflow-hidden">
          <div className={`h-full rounded-full transition-all ${st.bar}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
        {(item.diseasePressureScore ?? item.diseasePressure)   !== undefined && <span className="truncate">Disease: <strong className="text-foreground">{item.diseasePressureScore ?? item.diseasePressure}</strong></span>}
        {(item.medicineShortageScore ?? item.medicineShortage)  !== undefined && <span className="truncate">Medicine: <strong className="text-foreground">{item.medicineShortageScore ?? item.medicineShortage}</strong></span>}
        {(item.ambulancePressureScore ?? item.ambulancePressure)!== undefined && <span className="truncate">Ambulance: <strong className="text-foreground">{item.ambulancePressureScore ?? item.ambulancePressure}</strong></span>}
        {(item.doctorShortageScore ?? item.doctorShortage)      !== undefined && <span className="truncate">Doctors: <strong className="text-foreground">{item.doctorShortageScore ?? item.doctorShortage}</strong></span>}
      </div>

      {item.suggestedAction && (
        <p className="text-xs text-primary font-medium border-t border-white/30 pt-2 leading-relaxed">
          → {item.suggestedAction as string}
        </p>
      )}
    </div>
  );
}

function GeminiPanel() {
  const [result, setResult]   = useState<GeminiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await postGeminiAnalyze({
        demoMode: true,
        areaName: "Village A Cluster",
        timeWindow: "Last 7 days",
        healthCallSummary: { feverCalls: 42, diabetesCalls: 18, hypertensionCalls: 15, maternalRiskCalls: 11, malnutritionCalls: 8, respiratoryCalls: 21, emergencyCalls: 14 },
        resourceSummary: { orsStock: 40, predictedOrsDemand: 95, paracetamolStock: 55, predictedParacetamolDemand: 120, availableAmbulances: 1, availableDoctors: 2, nearestGynecologistKm: 42 },
      });
      setResult(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-semibold text-foreground">AI Readiness Analysis</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Powered by Gemini — falls back to rule engine</p>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] disabled:opacity-60 transition"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Analyzing…" : "Run Analysis"}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="glass-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-3xl font-bold text-foreground">{result.readinessScore} / 100</span>
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold uppercase ${getStyle(result.readinessScore, result.status).badge}`}>
              {result.status}
            </span>
            {result.source && (
              <span className="text-[10px] text-muted-foreground glass-card rounded-full px-2 py-0.5">
                {result.source}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {([["Disease Pressure", result.diseasePressure], ["Medicine", result.medicineAvailability], ["Ambulance", result.ambulanceAvailability], ["Doctors", result.doctorAvailability]] as [string, string][]).map(([label, val]) => (
              <div key={label} className="flex justify-between glass-card rounded-xl px-3 py-2">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold text-foreground">{val}</span>
              </div>
            ))}
          </div>

          {([["Summary", result.summary], ["Reason", result.reason], ["Predicted Impact", result.predictedImpact], ["Suggested Action", result.suggestedAction]] as [string, string][]).map(([label, val]) => (
            <div key={label} className="text-xs">
              <span className="font-semibold text-muted-foreground">{label}: </span>
              <span className="text-foreground">{val}</span>
            </div>
          ))}

          <div className="flex gap-4 text-xs border-t border-white/30 pt-2">
            <span className="text-muted-foreground">Timeline: <strong className="text-foreground">{result.timeline}</strong></span>
            <span className="text-muted-foreground">Unit: <strong className="text-foreground">{result.responsibleUnit}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}

function ReadinessPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["govt-readiness"],
    queryFn: getReadinessScore,
    retry: 1,
  });

  const items = data?.items ?? [];

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15">
            <ShieldAlert className="h-4 w-4 text-orange-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Healthcare Readiness Score</h1>
        </div>
        <p className="text-sm text-muted-foreground">Higher score = higher risk and lower healthcare readiness</p>
      </div>

      {/* Formula callout */}
      <div className="glass-card rounded-2xl px-5 py-4 flex items-start gap-3 border border-amber-300/40">
        <span className="text-amber-500 text-lg mt-0.5 shrink-0">⚠</span>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-foreground">Readiness Score Formula</p>
          <p className="text-xs text-muted-foreground">Disease Pressure + Medicine Shortage + Ambulance Pressure + Doctor Shortage</p>
          <p className="text-xs text-amber-600">A score above 60 requires immediate district-level intervention</p>
        </div>
      </div>

      {isError && null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 rounded-2xl glass-card animate-pulse" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => <ReadinessCard key={item.id ?? i} item={item} />)}
        </div>
      ) : (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
          No readiness data available
        </div>
      )}

      {data?.explanation && (
        <p className="text-xs text-muted-foreground italic">{data.explanation}</p>
      )}

      <GeminiPanel />
    </div>
  );
}
