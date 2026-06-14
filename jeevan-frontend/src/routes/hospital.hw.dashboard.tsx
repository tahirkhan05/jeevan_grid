import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  getHWDailyDashboard,
  getDailyFollowups,
  getOverdueTasks,
  completeTask,
} from "@/lib/hospital-api";
import {
  Skel,
  EmptyState,
  TaskCard,
  RiskBadge,
  ReferralStatusBadge,
  InsuranceStatusBadge,
  PageHeader,
} from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/hw/dashboard")({
  head: () => ({ meta: [{ title: "HW Dashboard — Hospital" }] }),
  component: HWDashboard,
});

function HWDashboard() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  // API now always resolves (falls back to demo data) — no error state needed
  const dash = useQuery({
    queryKey: ["hw-dashboard"],
    queryFn: getHWDailyDashboard,
    staleTime: 30_000,
  });
  const tasks = useQuery({
    queryKey: ["hw-tasks"],
    queryFn: getDailyFollowups,
    staleTime: 30_000,
  });
  const overdue = useQuery({
    queryKey: ["hw-overdue-tasks"],
    queryFn: getOverdueTasks,
    staleTime: 30_000,
  });

  const completeMut = useMutation({
    mutationFn: (id: string) => completeTask(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hw-dashboard"] });
      qc.invalidateQueries({ queryKey: ["hw-tasks"] });
      qc.invalidateQueries({ queryKey: ["hw-overdue-tasks"] });
    },
  });

  const counts = dash.data?.counts;

  const STAT_CARDS = [
    { key: "tasksDueToday",          label: "Tasks Today",       icon: ClipboardList, color: "text-primary",    bg: "bg-primary/10"    },
    { key: "highRiskPatients",       label: "High Risk",         icon: AlertTriangle, color: "text-red-600",    bg: "bg-red-500/10"    },
    { key: "overdueTasks",           label: "Overdue",           icon: RefreshCw,     color: "text-amber-600",  bg: "bg-amber-500/10"  },
    { key: "activeReferrals",        label: "Referrals",         icon: Activity,      color: "text-teal-600",   bg: "bg-teal-500/10"   },
    { key: "insurancePendingRecords",label: "Insurance Pending", icon: ShieldAlert,   color: "text-violet-600", bg: "bg-violet-500/10" },
    { key: "visitsToday",            label: "Visits Today",      icon: Users,         color: "text-sky-600",    bg: "bg-sky-500/10"    },
  ] as const;

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader
        title="Health Worker Dashboard"
        sub="Your daily work summary"
        action={
          <Link
            to="/hospital/hw/patients"
            className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-[1.02] transition"
          >
            + Register Patient
          </Link>
        }
      />

      {/* Stat cards */}
      {dash.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <Skel key={i} h="h-24" />)}
        </div>
      ) : counts ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STAT_CARDS.map(({ key, label, icon: Icon, color, bg }) => (
            <div key={key} className="glass-card rounded-2xl p-4 flex flex-col gap-2">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {(counts as Record<string, number>)[key] ?? 0}
              </p>
              <p className="text-[11px] text-muted-foreground font-medium leading-tight">{label}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Today's Tasks */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              Today's Follow-ups
            </p>
            <Link to="/hospital/hw/overdue" className="text-xs text-primary hover:underline">
              View overdue →
            </Link>
          </div>
          {tasks.isLoading ? (
            <Skel h="h-32" />
          ) : !tasks.data?.length ? (
            <EmptyState message="No tasks due today — great work!" />
          ) : (
            <div className="space-y-2">
              {(tasks.data ?? []).slice(0, 5).map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  onComplete={(id) => completeMut.mutate(id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* High-Risk Patients */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              High-Risk Patients
            </p>
            <Link to="/hospital/hw/high-risk" className="text-xs text-primary hover:underline">
              View all →
            </Link>
          </div>
          {dash.isLoading ? (
            <Skel h="h-32" />
          ) : !dash.data?.highRiskPatients?.length ? (
            <EmptyState message="No high-risk patients." />
          ) : (
            <div className="space-y-2">
              {(dash.data?.highRiskPatients ?? []).slice(0, 5).map((entry, i) => (
                <div
                  key={entry.patient?.id ?? i}
                  className="glass-card rounded-2xl p-4 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {entry.patient?.name ?? ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.patient?.conditionCategory} · {entry.patient?.village}
                    </p>
                  </div>
                  {entry.riskAssessment && (
                    <RiskBadge
                      riskLevel={entry.riskAssessment.riskLevel}
                      riskColor={entry.riskAssessment.riskColor}
                      riskScore={entry.riskAssessment.riskScore}
                    />
                  )}
                  <button
                    onClick={() =>
                      navigate({
                        to: "/hospital/hw/patients/$patientId" as "/hospital/hw/patients/$patientId",
                        params: { patientId: entry.patient?.id ?? "" },
                      })
                    }
                    className="shrink-0 glass-card rounded-xl px-3 py-1.5 text-xs font-semibold text-primary hover:scale-[1.02] transition"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Active Referrals */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              Active Referrals
            </p>
            <Link to="/hospital/hw/referrals" className="text-xs text-primary hover:underline">
              View all →
            </Link>
          </div>
          {dash.isLoading ? (
            <Skel h="h-24" />
          ) : !dash.data?.activeReferrals?.length ? (
            <EmptyState message="No active referrals." />
          ) : (
            <div className="space-y-2">
              {(dash.data?.activeReferrals ?? []).slice(0, 4).map((ref, i) => (
                <div
                  key={ref.id ?? i}
                  className="glass-card rounded-2xl p-3 flex items-center gap-3"
                >
                  <p className="flex-1 text-sm font-semibold text-foreground truncate">
                    {ref.patient?.name ?? ""}
                  </p>
                  <ReferralStatusBadge status={ref.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Insurance Pending */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              Insurance Pending
            </p>
            <Link to="/hospital/hw/insurance" className="text-xs text-primary hover:underline">
              View all →
            </Link>
          </div>
          {dash.isLoading ? (
            <Skel h="h-24" />
          ) : !dash.data?.insurancePendingRecords?.length ? (
            <EmptyState message="No insurance records pending." />
          ) : (
            <div className="space-y-2">
              {(dash.data?.insurancePendingRecords ?? []).slice(0, 4).map((ins, i) => (
                <div
                  key={ins.id ?? i}
                  className="glass-card rounded-2xl p-3 flex items-center gap-3"
                >
                  <p className="flex-1 text-sm font-semibold text-foreground truncate">
                    {(ins as { patient?: { name?: string } }).patient?.name ??
                      ins.schemeName ??
                      ""}
                  </p>
                  <InsuranceStatusBadge
                    eligibilityStatus={ins.eligibilityStatus}
                    verificationStatus={ins.verificationStatus}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Overdue Tasks */}
      <section className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Overdue Tasks
        </p>
        {overdue.isLoading ? (
          <Skel h="h-20" />
        ) : !overdue.data?.length ? (
          <EmptyState message="No overdue tasks — all caught up." />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {(overdue.data ?? []).slice(0, 6).map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onComplete={(id) => completeMut.mutate(id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
