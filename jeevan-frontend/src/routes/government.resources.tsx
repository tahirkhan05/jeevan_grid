import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FlaskConical, Ambulance, Stethoscope } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from "recharts";
import { getMedicineDemand, getAmbulancePressure, getDoctorShortage } from "@/lib/govt-api";

export const Route = createFileRoute("/government/resources")({
  head: () => ({ meta: [{ title: "Resources — Gov Dashboard" }] }),
  component: ResourcesPage,
});

const TOOLTIP_STYLE = {
  background: "oklch(1 0 0 / 80%)",
  backdropFilter: "blur(12px)",
  border: "1px solid oklch(1 0 0 / 60%)",
  borderRadius: 12,
  fontSize: 11,
};

const PRESSURE_BADGE: Record<string, string> = {
  HIGH:     "bg-red-100/80 text-red-700 border-red-300/60",
  MODERATE: "bg-orange-100/80 text-orange-700 border-orange-300/60",
  LOW:      "bg-green-100/80 text-green-700 border-green-300/60",
};

function PressureBadge({ level }: { level?: string }) {
  const l = (level ?? "").toUpperCase();
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${PRESSURE_BADGE[l] ?? "bg-white/40 text-muted-foreground border-white/50"}`}>
      {level ?? "—"}
    </span>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={`rounded-2xl glass-card animate-pulse ${className}`} />;
}

function NoData() {
  return (
    <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
      No data available
    </div>
  );
}

function ResourcesPage() {
  const medicine  = useQuery({ queryKey: ["govt-medicine"],   queryFn: getMedicineDemand,   retry: 1 });
  const ambulance = useQuery({ queryKey: ["govt-ambulance"],  queryFn: getAmbulancePressure, retry: 1 });
  const doctor    = useQuery({ queryKey: ["govt-doctor"],     queryFn: getDoctorShortage,    retry: 1 });

  const medItems  = medicine.data?.items  ?? [];
  const ambItems  = ambulance.data?.items ?? [];
  const docItems  = doctor.data?.items    ?? [];

  const medNameKey = medItems[0]?.medicineName !== undefined ? "medicineName" : "name";
  const ambNameKey = ambItems[0]?.areaName !== undefined ? "areaName" : "villageName";
  const docNameKey = docItems[0]?.areaName !== undefined ? "areaName" : "doctorType";

  return (
    <div className="space-y-6 animate-slide-up">

      {/* Page header */}
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15">
            <FlaskConical className="h-4 w-4 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Resources</h1>
        </div>
        <p className="text-sm text-muted-foreground">Medicine stock, ambulance capacity and doctor availability across PHCs</p>
      </div>

      {/* ── Medicine ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-amber-600" />
          <h2 className="text-sm font-semibold text-foreground">Medicine Stock vs Predicted Demand</h2>
        </div>
        {medicine.isLoading ? <Skeleton className="h-56" /> : medItems.length > 0 ? (
          <div className="glass rounded-2xl p-5 space-y-5">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={medItems} margin={{ top: 5, right: 15, left: -20, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
                <XAxis dataKey={medNameKey} tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="currentStock"    name="Current Stock"    fill="#2eaf7a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="predictedDemand72h" name="Predicted Demand (72h)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/30">
                    {["Medicine", "PHC", "Stock", "Demand", "Shortage"].map((h) => (
                      <th key={h} className="pb-2 font-semibold text-muted-foreground pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {medItems.map((m, i) => (
                    <tr key={m.id ?? i} className="border-b border-white/20 hover:bg-white/10 transition-colors">
                      <td className="py-2 pr-4 font-medium text-foreground">{(m as any)[medNameKey] ?? "—"}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{m.phcName ?? "—"}</td>
                      <td className="py-2 pr-4 text-foreground">{m.currentStock}</td>
                      <td className="py-2 pr-4 text-foreground">{m.predictedDemand72h ?? m.predictedDemand ?? "—"}</td>
                      <td className="py-2">
                        {(m.shortage || (m.currentStock < (m.predictedDemand72h ?? m.predictedDemand ?? 0)))
                          ? <span className="text-red-600 font-semibold">Yes</span>
                          : <span className="text-primary">No</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : <NoData />}
      </section>

      {/* ── Ambulance ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Ambulance className="h-4 w-4 text-sky-600" />
          <h2 className="text-sm font-semibold text-foreground">Ambulance Pressure</h2>
        </div>
        {ambulance.isLoading ? <Skeleton className="h-56" /> : ambItems.length > 0 ? (
          <div className="glass rounded-2xl p-5 space-y-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ambItems} margin={{ top: 5, right: 15, left: -20, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
                <XAxis dataKey={ambNameKey} tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="emergencyCalls7d"    name="Emergency Calls (7d)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="availableAmbulances" name="Available Ambulances"  fill="#2eaf7a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/30">
                    {["Area", "Emergency Calls", "Ambulances", "Pressure"].map((h) => (
                      <th key={h} className="pb-2 font-semibold text-muted-foreground pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ambItems.map((a, i) => (
                    <tr key={a.id ?? i} className="border-b border-white/20 hover:bg-white/10 transition-colors">
                      <td className="py-2 pr-4 font-medium text-foreground">{a.areaName ?? a.villageName ?? "—"}</td>
                      <td className="py-2 pr-4 text-foreground">{(a.emergencyCalls7d ?? a.emergencyCalls) as number}</td>
                      <td className="py-2 pr-4 text-foreground">{a.availableAmbulances}</td>
                      <td className="py-2"><PressureBadge level={(a.pressureRisk ?? a.pressureLevel) as string} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : <NoData />}
      </section>

      {/* ── Doctor Shortage ── */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-teal-600" />
          <h2 className="text-sm font-semibold text-foreground">Doctor Shortage</h2>
        </div>
        {doctor.isLoading ? <Skeleton className="h-56" /> : docItems.length > 0 ? (
          <div className="glass rounded-2xl p-5 space-y-5">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={docItems} margin={{ top: 5, right: 15, left: -20, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
                <XAxis dataKey={docNameKey} tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "oklch(0.48 0.06 165)" }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="availableCount" name="Available Doctors" radius={[4, 4, 0, 0]}>
                  {docItems.map((_, i) => (
                    <Cell key={i} fill={i % 2 === 0 ? "#14b8a6" : "#0d9488"} />
                  ))}
                </Bar>
                {docItems[0]?.callCount !== undefined && (
                  <Bar dataKey="callCount" name="Calls Needing Specialist" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/30">
                    {["Area", "Specialist", "Doctors", "Nearest (km)", "Level"].map((h) => (
                      <th key={h} className="pb-2 font-semibold text-muted-foreground pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {docItems.map((d, i) => (
                    <tr key={d.id ?? i} className="border-b border-white/20 hover:bg-white/10 transition-colors">
                      <td className="py-2 pr-4 font-medium text-foreground">{d.areaName ?? "—"}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{d.doctorType ?? d.specialistType ?? "—"}</td>
                      <td className="py-2 pr-4 text-foreground">{d.availableCount ?? d.availableDoctors ?? 0}</td>
                      <td className="py-2 pr-4 text-foreground">{d.nearestSpecialistKm ?? "—"}</td>
                      <td className="py-2"><PressureBadge level={(d.shortageRisk ?? d.shortageLevel) as string} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : <NoData />}
      </section>
    </div>
  );
}
