import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDailyFollowups, getOverdueTasks, completeTask } from "@/lib/hospital-api";
import { Skel, EmptyState, ErrorMessage, TaskCard, PageHeader } from "@/components/hospital/shared";

export const Route = createFileRoute("/hospital/dr/follow-ups")({
  head: () => ({ meta: [{ title: "Follow-ups — Hospital" }] }),
  component: DrFollowUps,
});

function DrFollowUps() {
  const qc = useQueryClient();

  const dailyQ   = useQuery({ queryKey: ["dr-daily-followups"], queryFn: getDailyFollowups,  staleTime: 30_000 });
  const overdueQ = useQuery({ queryKey: ["dr-overdue-tasks"],   queryFn: getOverdueTasks,    staleTime: 30_000 });

  const completeMut = useMutation({
    mutationFn: completeTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dr-daily-followups"] });
      qc.invalidateQueries({ queryKey: ["dr-overdue-tasks"] });
    },
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <PageHeader title="Follow-ups" sub="Approved referral follow-ups and scheduled tasks" />

      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Due Today</p>
        {dailyQ.isLoading ? <Skel h="h-20" /> :
          dailyQ.isError ? <ErrorMessage message="Could not load follow-ups." /> :
          !dailyQ.data?.length ? <EmptyState message="No follow-ups due today." /> : (
            <div className="space-y-2">
              {dailyQ.data.map(t => <TaskCard key={t.id} task={t} onComplete={id => completeMut.mutate(id)} />)}
            </div>
          )
        }
      </section>

      <section className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Overdue</p>
        {overdueQ.isLoading ? <Skel h="h-20" /> :
          overdueQ.isError ? <ErrorMessage message="Could not load overdue tasks." /> :
          !overdueQ.data?.length ? <EmptyState message="No overdue follow-ups." /> : (
            <div className="space-y-2">
              {overdueQ.data.map(t => <TaskCard key={t.id} task={t} onComplete={id => completeMut.mutate(id)} />)}
            </div>
          )
        }
      </section>
    </div>
  );
}
