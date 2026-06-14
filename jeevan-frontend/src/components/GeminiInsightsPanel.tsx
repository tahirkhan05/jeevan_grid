/**
 * GeminiInsightsPanel — AI-powered improvement recommendations for the heatmap.
 * Calls POST /api/government/gemini/analyze-readiness for each critical area.
 * Falls back to built-in rule-based insights when Gemini / backend is offline.
 */

import { useState } from "react";
import { Sparkles, ChevronDown, ChevronUp, Loader2, RefreshCw } from "lucide-react";
import { postGeminiAnalyze, type GeminiResponse } from "@/lib/govt-api";

export interface HeatmapPoint {
  name: string;
  state: string;
  district: string;
  score: number;
  detail: string;
  likelihood: number;
  impact: number;
  lat?: number;
  lng?: number;
}

interface AreaInsight {
  area: HeatmapPoint;
  result: GeminiResponse | null;
  loading: boolean;
  error: string | null;
}

// ── Offline fallback generator ────────────────────────────────────────────────
function buildFallback(pt: HeatmapPoint): GeminiResponse {
  const isVeryHigh = pt.score >= 70;
  return {
    readinessScore: pt.score,
    status: isVeryHigh ? "CRITICAL" : pt.score >= 50 ? "HIGH_RISK" : "WATCH",
    diseasePressure: isVeryHigh ? "HIGH" : "MEDIUM",
    medicineAvailability: isVeryHigh ? "LOW" : "MEDIUM",
    ambulanceAvailability: isVeryHigh ? "WEAK" : "ADEQUATE",
    doctorAvailability: isVeryHigh ? "LIMITED" : "ADEQUATE",
    summary: `${pt.name} (${pt.district}, ${pt.state}) has a readiness score of ${pt.score}/100. ${pt.detail}`,
    reason: `Score components indicate pressure across disease burden, medicine stock, emergency transport, and specialist availability in ${pt.district}.`,
    predictedImpact: isVeryHigh
      ? `Without intervention within 48 hours, ${pt.name} risks medicine shortage and delayed emergency response. Downstream impact on maternal and child health outcomes is likely.`
      : `Medium-term risk of resource exhaustion if seasonal disease patterns worsen. Preventive action now avoids critical escalation.`,
    suggestedAction: isVeryHigh
      ? `1. Deploy emergency ORS/paracetamol stock from district warehouse. 2. Assign one additional ambulance. 3. Schedule doctor camp within 48 hours. 4. Activate ASHA worker rapid alert network.`
      : `1. Review medicine stock levels and issue replenishment order. 2. Confirm ambulance availability. 3. Schedule routine PHC assessment within 7 days.`,
    timeline: isVeryHigh ? "Within 48 hours" : "Within 7 days",
    responsibleUnit: `District Health Officer, ${pt.district} + PHC Medical Officer`,
    source: "fallback",
  };
}

// ── Request payload builder ───────────────────────────────────────────────────
function buildPayload(pt: HeatmapPoint) {
  // Estimate resource values from score bands
  const s = pt.score;
  return {
    demoMode: true,
    areaName: `${pt.name}, ${pt.district}`,
    timeWindow: "Last 7 days",
    healthCallSummary: {
      feverCalls:          Math.round(s * 0.5),
      diabetesCalls:       Math.round(s * 0.18),
      hypertensionCalls:   Math.round(s * 0.15),
      maternalRiskCalls:   Math.round(s * 0.11),
      malnutritionCalls:   Math.round(s * 0.08),
      respiratoryCalls:    Math.round(s * 0.21),
      emergencyCalls:      Math.round(s * 0.14),
    },
    resourceSummary: {
      orsStock:                    Math.max(10, 200 - s * 2),
      predictedOrsDemand:          Math.round(s * 1.2),
      paracetamolStock:            Math.max(15, 220 - s * 2),
      predictedParacetamolDemand:  Math.round(s * 1.3),
      availableAmbulances:         s >= 70 ? 1 : s >= 50 ? 2 : 3,
      availableDoctors:            s >= 70 ? 1 : s >= 50 ? 2 : 4,
      nearestGynecologistKm:       s >= 70 ? 42 : s >= 50 ? 25 : 12,
    },
  };
}

// ── Single area card ──────────────────────────────────────────────────────────
function AreaCard({ insight, rank }: { insight: AreaInsight; rank: number }) {
  const [open, setOpen] = useState(rank === 0); // first one open by default
  const { area, result, loading, error } = insight;

  const scoreColor = area.score >= 70 ? "text-red-600" : area.score >= 50 ? "text-orange-600" : "text-amber-600";
  const scoreBg    = area.score >= 70 ? "bg-red-500" : area.score >= 50 ? "bg-orange-500" : "bg-amber-400";
  const statusBadge = area.score >= 70
    ? "bg-red-100/80 text-red-700 border-red-300/60"
    : area.score >= 50
    ? "bg-orange-100/80 text-orange-700 border-orange-300/60"
    : "bg-amber-100/80 text-amber-700 border-amber-300/60";

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <button
        className="w-full text-left p-4 flex items-center gap-3 hover:bg-white/10 transition"
        onClick={() => setOpen(v => !v)}
      >
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${scoreBg} text-white text-xs font-black`}>
          #{rank + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{area.name}</p>
          <p className="text-xs text-muted-foreground">{area.district}, {area.state}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-lg font-bold ${scoreColor}`}>{area.score}</span>
          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${statusBadge}`}>
            {area.score >= 70 ? "Critical" : area.score >= 50 ? "High Risk" : "Watch"}
          </span>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : open ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Expanded Gemini analysis */}
      {open && (
        <div className="border-t border-white/20 px-4 pb-4 pt-3 space-y-3">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Gemini is analyzing {area.name}...</span>
            </div>
          )}

          {error && !result && (
            <p className="text-xs text-amber-600 glass-card rounded-xl px-3 py-2">
              ⚠ Using offline analysis — {error}
            </p>
          )}

          {result && (
            <>
              {/* Source badge */}
              <div className="flex items-center gap-2">
                <Sparkles className={`h-3.5 w-3.5 ${result.source === "gemini" ? "text-violet-600" : "text-amber-500"}`} />
                <span className={`text-[10px] font-semibold ${result.source === "gemini" ? "text-violet-700" : "text-amber-600"}`}>
                  {result.source === "gemini" ? "Gemini 2.0 Flash — Live analysis" : "Offline fallback analysis"}
                </span>
              </div>

              {/* Summary */}
              <p className="text-sm text-foreground/85 leading-relaxed">{result.summary}</p>

              {/* Resource signals */}
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["Disease Pressure", result.diseasePressure],
                  ["Medicine Supply",  result.medicineAvailability],
                  ["Ambulance Cover",  result.ambulanceAvailability],
                  ["Doctor Cover",     result.doctorAvailability],
                ] as [string, string][]).map(([label, val]) => {
                  const bad = ["HIGH", "LOW", "WEAK", "LIMITED", "CRITICAL"].includes(val);
                  return (
                    <div key={label} className="glass rounded-xl px-3 py-2 flex items-center justify-between gap-1">
                      <span className="text-[11px] text-muted-foreground">{label}</span>
                      <span className={`text-[11px] font-bold ${bad ? "text-red-600" : "text-green-600"}`}>{val}</span>
                    </div>
                  );
                })}
              </div>

              {/* Reason */}
              <div className="space-y-0.5">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Why it's happening</p>
                <p className="text-xs text-foreground/80 leading-relaxed">{result.reason}</p>
              </div>

              {/* Predicted impact */}
              <div className="glass rounded-xl px-3 py-2.5 space-y-0.5 border border-red-200/30">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Predicted impact if not addressed</p>
                <p className="text-xs text-foreground/80 leading-relaxed">{result.predictedImpact}</p>
              </div>

              {/* Suggested action — most prominent */}
              <div className="glass rounded-xl px-3 py-2.5 space-y-0.5 border border-primary/20 bg-primary/5">
                <p className="text-[10px] font-semibold text-primary uppercase tracking-wide">Recommended actions</p>
                <p className="text-xs text-foreground leading-relaxed font-medium">{result.suggestedAction}</p>
              </div>

              {/* Timeline + unit */}
              <div className="flex items-center gap-4 text-xs border-t border-white/20 pt-2">
                <span className="text-muted-foreground">
                  Timeline: <strong className="text-foreground">{result.timeline}</strong>
                </span>
                <span className="text-muted-foreground">
                  Unit: <strong className="text-foreground">{result.responsibleUnit}</strong>
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main panel ────────────────────────────────────────────────────────────────
interface Props {
  points: HeatmapPoint[];
  layer: string;
}

export function GeminiInsightsPanel({ points, layer }: Props) {
  // Pick top 5 highest-score points
  const topPoints = [...points]
    .filter(p => p.score >= 50)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const [insights, setInsights] = useState<AreaInsight[]>([]);
  const [ran, setRan] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);

  async function runAnalysis() {
    if (topPoints.length === 0) return;
    setGlobalLoading(true);
    setRan(true);

    // Initialize all as loading
    const initial: AreaInsight[] = topPoints.map(pt => ({
      area: pt,
      result: null,
      loading: true,
      error: null,
    }));
    setInsights(initial);

    // Run all in parallel
    const results = await Promise.all(
      topPoints.map(async (pt, i) => {
        try {
          const res = await postGeminiAnalyze(buildPayload(pt));
          return { i, result: res as GeminiResponse, error: null };
        } catch (e) {
          // Use fallback if backend is offline
          return { i, result: buildFallback(pt), error: "Backend offline — showing local analysis" };
        }
      })
    );

    setInsights(prev =>
      prev.map((ins, idx) => {
        const r = results.find(r => r.i === idx);
        return r ? { ...ins, result: r.result, loading: false, error: r.error } : ins;
      })
    );
    setGlobalLoading(false);
  }

  if (topPoints.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="glass rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15">
              <Sparkles className="h-4 w-4 text-violet-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Gemini AI Improvement Insights
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Per-area analysis with actionable recommendations · Falls back offline automatically
              </p>
            </div>
          </div>
          <button
            onClick={runAnalysis}
            disabled={globalLoading}
            className="inline-flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] disabled:opacity-60 transition"
          >
            {globalLoading ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing {topPoints.length} areas…</>
            ) : ran ? (
              <><RefreshCw className="h-4 w-4" /> Re-run Analysis</>
            ) : (
              <><Sparkles className="h-4 w-4" /> Analyze Top {topPoints.length} Critical Areas</>
            )}
          </button>
        </div>

        {!ran && (
          <div className="glass-card rounded-xl px-4 py-3 text-xs text-muted-foreground">
            Click to run Gemini AI analysis on the {topPoints.length} highest-risk areas in this layer.
            Each area gets individual recommendations. Uses live Gemini if available, offline rules otherwise.
          </div>
        )}
      </div>

      {/* Area cards */}
      {ran && insights.length > 0 && (
        <div className="space-y-3">
          {insights.map((ins, i) => (
            <AreaCard key={ins.area.name} insight={ins} rank={i} />
          ))}
        </div>
      )}
    </div>
  );
}
