import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { getAlerts, type Alert } from "@/lib/govt-api";

export const Route = createFileRoute("/government/alerts")({
  head: () => ({ meta: [{ title: "Alerts — Gov Dashboard" }] }),
  component: AlertsPage,
});

const SEV_STYLE: Record<string, { card: string; badge: string; dot: string }> = {
  RED:    { card: "border-red-300/50",    badge: "bg-red-100/80 text-red-700 border-red-300/60",       dot: "bg-red-500"    },
  ORANGE: { card: "border-orange-300/50", badge: "bg-orange-100/80 text-orange-700 border-orange-300/60", dot: "bg-orange-500" },
  YELLOW: { card: "border-amber-300/50",  badge: "bg-amber-100/80 text-amber-700 border-amber-300/60",  dot: "bg-amber-400"  },
  GREEN:  { card: "border-green-300/50",  badge: "bg-green-100/80 text-green-700 border-green-300/60",  dot: "bg-primary"    },
};

const PIE_COLORS: Record<string, string> = {
  RED: "#ef4444", ORANGE: "#f97316", YELLOW: "#f59e0b", GREEN: "#2eaf7a",
};

function getSev(severity?: string) {
  return SEV_STYLE[(severity ?? "").toUpperCase()] ?? {
    card: "border-white/30",
    badge: "bg-white/40 text-muted-foreground border-white/50",
    dot: "bg-muted-foreground",
  };
}

function AlertCard({ alert }: { alert: Alert }) {
  const sev = getSev(alert.severity as string);
  return (
    <div className={`glass-card rounded-2xl border p-5 space-y-3 ${sev.card}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full shrink-0 ${sev.dot}`} />
          <span className="font-semibold text-foreground text-sm">{alert.areaName ?? "Unknown Area"}</span>
        </div>
        <span className={`shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${sev.badge}`}>
          {alert.severity ?? "—"}
        </span>
      </div>

      {alert.summary && <p className="text-sm text-foreground/80">{alert.summary as string}</p>}

      <div className="grid grid-cols-1 gap-1.5 text-xs">
        {alert.reason          && <Row label="Reason"           value={alert.reason as string} />}
        {alert.predictedImpact && <Row label="Predicted Impact" value={alert.predictedImpact as string} />}
        {alert.suggestedAction && <Row label="Suggested Action" value={alert.suggestedAction as string} highlight />}
      </div>

      <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground border-t border-white/30 pt-2">
        {alert.timeline       && <span>Timeline: <strong className="text-foreground">{alert.timeline as string}</strong></span>}
        {alert.responsibleUnit && <span>Unit: <strong className="text-foreground">{alert.responsibleUnit as string}</strong></span>}
      </div>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex gap-1.5">
      <span className="shrink-0 text-muted-foreground font-medium">{label}:</span>
      <span className={highlight ? "text-primary font-medium" : "text-foreground/80"}>{value}</span>
    </div>
  );
}

function AlertsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["govt-alerts"],
    queryFn: getAlerts,
    retry: 1,
  });

  const alerts = data?.alerts ?? [];

  const sevCounts: Record<string, number> = {};
  alerts.forEach((a) => {
    const s = (a.severity as string ?? "UNKNOWN").toUpperCase();
    sevCounts[s] = (sevCounts[s] ?? 0) + 1;
  });
  const donutData = Object.entries(sevCounts).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-500/15">
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Government Alerts</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {alerts.length > 0 ? `${alerts.length} active alert${alerts.length !== 1 ? "s" : ""} across monitored areas` : "No active alerts"}
        </p>
      </div>

      {isError && null}

      {/* Donut + stat cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-3">Severity Distribution</h2>
          {donutData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={donutData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name] ?? "#94a3b8"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "oklch(1 0 0 / 80%)",
                    backdropFilter: "blur(12px)",
                    border: "1px solid oklch(1 0 0 / 60%)",
                    borderRadius: 12,
                    fontSize: 11,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No data</div>
          )}
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 gap-3 content-start">
          {Object.entries(SEV_STYLE).map(([key, style]) => (
            <div key={key} className={`glass-card rounded-2xl border p-4 ${style.card}`}>
              <div className="text-2xl font-bold text-foreground">{sevCounts[key] ?? 0}</div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{key} Alerts</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Alert cards */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-40 rounded-2xl glass-card animate-pulse" />)}
        </div>
      ) : alerts.length > 0 ? (
        <div className="space-y-3">
          {alerts.map((alert, i) => <AlertCard key={alert.id ?? i} alert={alert} />)}
        </div>
      ) : (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
          No alerts at this time.
        </div>
      )}
    </div>
  );
}
