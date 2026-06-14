import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getHWOverdueScreenings, completeTask } from "@/lib/hospital-api";
import { Skel, EmptyState, ErrorMessage, TaskCard, PageHeader } from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/hw/overdue")({
  head: () => ({ meta: [{ title: "Overdue Screenings — Hospital" }] }),
  component: OverdueScreeningsPage,
});

function OverdueScreeningsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["hw-overdue-screenings"],
    queryFn: getHWOverdueScreenings,
    staleTime: 30_000,
  });

  const completeMut = useMutation({
    mutationFn: completeTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["hw-overdue-screenings"] }),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="Overdue Screenings" sub="Incomplete tasks and patients without recent visits" />

      {q.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} h="h-20" />)}</div>
      ) : q.isError ? (
        <ErrorMessage message="Could not load overdue screenings." />
      ) : (
        <>
          {/* Overdue tasks */}
          {q.data?.overdueTasks && q.data.overdueTasks.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Overdue Tasks</p>
              <div className="space-y-2">
                {q.data.overdueTasks.map(t => (
                  <TaskCard key={t.id} task={t} onComplete={id => completeMut.mutate(id)} />
                ))}
              </div>
            </section>
          )}

          {/* Screening due patients */}
          {q.data?.screeningDuePatients && q.data.screeningDuePatients.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Patients Needing Screening</p>
              <div className="space-y-2">
                {q.data.screeningDuePatients.map((entry, i) => (
                  <div key={entry.patient?.id ?? i} className="glass-card rounded-2xl p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{entry.patient?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {entry.patient?.age}y · {entry.patient?.conditionCategory} · {entry.patient?.village}
                      </p>
                      {entry.latestVisit?.visitDate && (
                        <p className="text-[11px] text-amber-600 mt-0.5">
                          Last visit: {new Date(entry.latestVisit.visitDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => navigate({ to: "/hospital/hw/patients/$patientId" as "/hospital/hw/patients/$patientId", params: { patientId: entry.patient?.id ?? "" } })}
                      className="shrink-0 glass-card rounded-xl px-3 py-1.5 text-xs font-semibold text-primary hover:scale-[1.02] transition"
                    >
                      Open
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!q.data?.overdueTasks?.length && !q.data?.screeningDuePatients?.length && (
            <EmptyState message="No overdue screenings — all caught up." />
          )}
        </>
      )}
    </div>
  );
}
