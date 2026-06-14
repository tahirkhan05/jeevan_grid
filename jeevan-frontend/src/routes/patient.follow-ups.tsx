import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, CalendarCheck, MapPin, Clock, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getFollowUps, patchFollowUp, type ApiUser } from "@/lib/api";

export const Route = createFileRoute("/patient/follow-ups")({
  head: () => ({ meta: [{ title: "Follow-ups — Jeevan" }] }),
  component: FollowUpsPage,
});

function FollowUpsPage() {
  const { user } = useAuth();
  const apiUser: ApiUser | null = user ? { id: user.id, role: user.role } : null;

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  const DEMO_FOLLOWUPS = [
    { id: "d1", title: "ANC Visit — 3rd Trimester Check", type: "ANC", location: "PHC Khed", scheduledAt: new Date(Date.now() + 7 * 86400000).toISOString(), status: "PENDING" },
    { id: "d2", title: "Blood Test — Iron & Haemoglobin", type: "LAB", location: "District Hospital", scheduledAt: new Date(Date.now() + 14 * 86400000).toISOString(), status: "PENDING" },
    { id: "d3", title: "Weight & BP Monitoring", type: "VITALS", location: "PHC Khed", scheduledAt: new Date(Date.now() - 3 * 86400000).toISOString(), status: "COMPLETED" },
  ];

  useEffect(() => {
    if (!apiUser) return;
    setLoading(true);
    getFollowUps(apiUser)
      .then((data) => setItems(Array.isArray(data) ? data : data?.followUps ?? []))
      .catch(() => { setItems(DEMO_FOLLOWUPS); setIsDemo(true); })
      .finally(() => setLoading(false));
  }, [user?.id]);

  async function markDone(id: string) {
    if (!apiUser) return;
    try {
      await patchFollowUp(apiUser, id, { status: "COMPLETED" });
      setItems((prev) => prev.map((f) => f.id === id ? { ...f, status: "COMPLETED" } : f));
    } catch {}
  }

  const upcoming = items.filter((f) => f.status !== "COMPLETED");
  const done = items.filter((f) => f.status === "COMPLETED");

  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
        <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-teal-200/20 to-transparent pointer-events-none" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-100/80">
              <CalendarCheck className="h-7 w-7 text-teal-600" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-600 mb-0.5">
                {upcoming.length} upcoming
              </p>
              <h1 className="font-display text-3xl text-foreground">Follow-ups</h1>
            </div>
          </div>
        </div>

        {isDemo && (
          <div className="glass-card rounded-2xl border border-amber-200/50 px-4 py-3 flex items-center gap-2">
            <span className="text-amber-500 text-sm shrink-0">ℹ</span>
            <p className="text-xs text-amber-700">Showing demo follow-ups — connect to the care service for your actual schedule.</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-bold text-foreground px-1">Upcoming</h2>
                {upcoming.map((f) => (
                  <div key={f.id} className="glass-card rounded-2xl p-5 flex items-start gap-4">
                    <button onClick={() => markDone(f.id)} className="mt-0.5 shrink-0">
                      <Circle className="h-5 w-5 text-teal-400 hover:text-teal-600 transition" />
                    </button>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground text-sm">{f.title ?? f.type ?? "Follow-up"}</p>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        {f.location && <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{f.location}</span>}
                        {f.scheduledAt && (
                          <span className="flex items-center gap-1 text-xs text-teal-600 font-medium">
                            <Clock className="h-3 w-3" />{new Date(f.scheduledAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {done.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-bold text-foreground px-1">Completed</h2>
                {done.map((f) => (
                  <div key={f.id} className="glass-card rounded-2xl p-5 flex items-start gap-4 opacity-60">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-foreground/80 text-sm line-through">{f.title ?? f.type ?? "Follow-up"}</p>
                      {f.scheduledAt && (
                        <p className="text-xs text-muted-foreground mt-1">{new Date(f.scheduledAt).toLocaleDateString("en-IN")}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {items.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-8">
                No follow-ups scheduled. They'll appear here once your care plan is set up.
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
