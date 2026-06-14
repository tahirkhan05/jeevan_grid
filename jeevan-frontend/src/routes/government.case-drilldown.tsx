import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Microscope, Search } from "lucide-react";
import { getCaseDrilldown, type CaseRecord } from "@/lib/govt-api";

export const Route = createFileRoute("/government/case-drilldown")({
  head: () => ({ meta: [{ title: "Case Drilldown — Gov Dashboard" }] }),
  component: CaseDrilldownPage,
});

const RISK_BADGE: Record<string, string> = {
  RED:    "bg-red-100/80 text-red-700 border-red-300/60",
  ORANGE: "bg-orange-100/80 text-orange-700 border-orange-300/60",
  YELLOW: "bg-amber-100/80 text-amber-700 border-amber-300/60",
  GREEN:  "bg-green-100/80 text-green-700 border-green-300/60",
};

function RiskBadge({ level }: { level?: string }) {
  const l = (level ?? "").toUpperCase();
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${RISK_BADGE[l] ?? "bg-white/40 text-muted-foreground border-white/50"}`}>
      {level ?? "—"}
    </span>
  );
}

function CaseDrilldownPage() {
  const [areaId,      setAreaId]      = useState("");
  const [submittedId, setSubmittedId] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["govt-drilldown", submittedId],
    queryFn:  () => getCaseDrilldown(submittedId),
    enabled:  !!submittedId,
    retry: 1,
  });

  const cases = data?.cases ?? [];

  function submit() {
    if (areaId.trim()) setSubmittedId(areaId.trim());
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15">
            <Microscope className="h-4 w-4 text-violet-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Case Drilldown</h1>
        </div>
        <p className="text-sm text-muted-foreground">View aggregated health call records by village or PHC area</p>
      </div>

      {/* Info banner */}
      <div className="glass-card rounded-2xl border border-white/40 flex items-start gap-3 px-4 py-3">
        <Microscope className="h-4 w-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-muted-foreground">
          Data is aggregated and anonymised for public health planning. Enter any area ID to load call records.
        </p>
      </div>

      {/* Search */}
      <div className="glass rounded-2xl p-5">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Search by Area ID</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
            placeholder="e.g. village_001"
            onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
            className="flex-1 rounded-xl glass-card border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button
            onClick={submit}
            className="flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>
      </div>

      {/* Results */}
      {isLoading && (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground animate-pulse">
          Loading cases…
        </div>
      )}

      {isError && null}

      {!isLoading && data && (
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-foreground">
              {cases.length} case{cases.length !== 1 ? "s" : ""} for{" "}
              <span className="text-primary">{submittedId}</span>
            </p>
            <span className="text-xs text-muted-foreground italic">Demo data only</span>
          </div>

          {cases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[560px]">
                <thead>
                  <tr className="border-b border-white/30">
                    {["Patient", "Age / Gender", "Condition", "Symptoms", "Risk"].map((h) => (
                      <th key={h} className="pb-2 text-[11px] font-semibold text-muted-foreground pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c: CaseRecord, i: number) => (
                    <tr key={c.id ?? i} className="border-b border-white/20 hover:bg-white/10 transition-colors">
                      <td className="py-3 pr-4 text-foreground font-medium text-xs">{c.patientName ?? "[demo patient]"}</td>
                      <td className="py-3 pr-4 text-muted-foreground text-xs">{c.age ?? "—"} / {c.gender ?? "—"}</td>
                      <td className="py-3 pr-4 text-muted-foreground text-xs">{c.conditionCategory ?? "—"}</td>
                      <td className="py-3 pr-4 text-xs">
                        <div className="flex flex-wrap gap-1">
                          {(c.symptoms ?? []).slice(0, 3).map((s) => (
                            <span key={s} className="glass-card rounded-full px-2 py-0.5 text-[10px] text-muted-foreground">{s}</span>
                          ))}
                          {(c.symptoms ?? []).length > 3 && (
                            <span className="text-[10px] text-muted-foreground">+{(c.symptoms ?? []).length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 text-xs"><RiskBadge level={c.riskLevel} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">No cases found for this area.</p>
          )}
        </div>
      )}

      {!submittedId && (
        <div className="glass rounded-2xl border border-dashed border-white/40 p-10 text-center text-sm text-muted-foreground">
          Enter an area ID above to load demo cases.
        </div>
      )}
    </div>
  );
}
