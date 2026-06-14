import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
} from "recharts";
import { getTrends } from "@/lib/govt-api";

export const Route = createFileRoute("/government/trends")({
  head: () => ({ meta: [{ title: "Disease Trends — Gov Dashboard" }] }),
  component: TrendsPage,
});

const LINE_COLORS = ["#2eaf7a", "#0ea5e9", "#f59e0b", "#10b981", "#ef4444", "#ec4899"];
const BAR_COLORS  = ["#2eaf7a", "#0ea5e9", "#f59e0b", "#10b981", "#ef4444", "#ec4899", "#8b5cf6", "#06b6d4"];

const TOOLTIP_STYLE = {
  background: "oklch(1 0 0 / 80%)",
  backdropFilter: "blur(12px)",
  border: "1px solid oklch(1 0 0 / 60%)",
  borderRadius: 12,
  fontSize: 11,
};

function Skeleton({ className }: { className?: string }) {
  return <div className={`rounded-2xl glass-card animate-pulse ${className}`} />;
}

function TrendsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["govt-trends"],
    queryFn: getTrends,
    retry: 1,
  });

  const trendData = data?.diseaseTrends ?? [];
  const condData  = [...(data?.conditionDistribution ?? [])].sort((a, b) => b.count - a.count);
  const trendKeys = trendData.length > 0
    ? Object.keys(trendData[0]).filter((k) => !["id","villageId","phcId","date","status","isDemo","createdAt","updatedAt","diseasePressureScore","medicineShortageScore","ambulancePressureScore","doctorShortageScore","readinessScore","emergencyCalls"].includes(k))
    : [];

  // conditionDistribution uses conditionCategory or condition key
  const condLabelKey = (condData[0]?.condition !== undefined) ? "condition" : "conditionCategory";

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15">
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Disease Trends</h1>
        </div>
        <p className="text-sm text-muted-foreground">Daily call volume and condition distribution across all districts</p>
      </div>

      {isError && null}

      {/* Line chart */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground mb-0.5">Disease Trend — Last 14 Days</h2>
        <p className="text-xs text-muted-foreground mb-4">Daily call volume by condition category</p>
        {isLoading ? (
          <Skeleton className="h-64" />
        ) : trendData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData} margin={{ top: 5, right: 15, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
              <YAxis tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {trendKeys.slice(0, 6).map((key, i) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={LINE_COLORS[i % LINE_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
            No trend data available
          </div>
        )}
      </div>

      {/* Bar chart */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground mb-0.5">Condition Distribution</h2>
        <p className="text-xs text-muted-foreground mb-4">Total call volume grouped by health condition</p>
        {isLoading ? (
          <Skeleton className="h-64" />
        ) : condData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={condData} margin={{ top: 5, right: 15, left: -20, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
              <XAxis dataKey={condLabelKey} tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} angle={-25} textAnchor="end" />
              <YAxis tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Calls" radius={[4, 4, 0, 0]}>
                {condData.map((_, i) => (
                  <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
            No condition data available
          </div>
        )}
      </div>
    </div>
  );
}
