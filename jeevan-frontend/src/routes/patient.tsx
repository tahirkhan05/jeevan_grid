import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Baby,
  BarChart2,
  Brain,
  CalendarCheck,
  Droplets,
  FileText,
  Heart,
  LogIn,
  LogOut,
  Stethoscope,
  ThermometerSun,
  User,
  Wind,
  Zap,
  ClipboardList,
  ArrowRight,
  Sparkles,
  Pill,
} from "lucide-react";
import { useNetwork } from "@/hooks/useNetwork";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/patient")({
  head: () => ({ meta: [{ title: "Patient — Jeevan" }] }),
  component: PatientPage,
});

// ── Screening modules grouped by category ────────────────────────────────────
const SCREENING_GROUPS = [
  {
    category: "Women's Health",
    color: "text-rose-600",
    bg: "bg-rose-50/80",
    accent: "border-rose-200/60",
    modules: [
      { id: "pregnancy",          label: "Pregnancy Danger Signs", icon: Heart,     color: "text-rose-600",    bg: "bg-rose-100/70" },
      { id: "maternal_emergency", label: "Maternal Emergency",     icon: Zap,       color: "text-red-600",     bg: "bg-red-100/70" },
      { id: "anemia",             label: "Anemia Screening",       icon: Droplets,  color: "text-pink-600",    bg: "bg-pink-100/70" },
      { id: "menstrual_pcos",     label: "Menstrual & PCOS",       icon: Activity,  color: "text-fuchsia-600", bg: "bg-fuchsia-100/70" },
    ],
  },
  {
    category: "Chronic Conditions",
    color: "text-orange-600",
    bg: "bg-orange-50/80",
    accent: "border-orange-200/60",
    modules: [
      { id: "hypertension_cvd", label: "Hypertension & CVD",  icon: Heart,       color: "text-orange-600", bg: "bg-orange-100/70" },
      { id: "diabetes_risk",    label: "Diabetes Risk",        icon: Stethoscope, color: "text-amber-600",  bg: "bg-amber-100/70" },
      { id: "tobacco_copd",     label: "Tobacco & COPD",       icon: Wind,        color: "text-slate-600",  bg: "bg-slate-100/70" },
    ],
  },
  {
    category: "Children's Health",
    color: "text-sky-600",
    bg: "bg-sky-50/80",
    accent: "border-sky-200/60",
    modules: [
      { id: "childhood_pneumonia", label: "Childhood Pneumonia", icon: Baby,     color: "text-blue-600",   bg: "bg-blue-100/70" },
      { id: "newborn_danger",      label: "Newborn Danger Signs",icon: Baby,     color: "text-cyan-600",   bg: "bg-cyan-100/70" },
      { id: "malnutrition_muac",   label: "Malnutrition & MUAC", icon: Activity, color: "text-yellow-600", bg: "bg-yellow-100/70" },
    ],
  },
  {
    category: "Infectious Diseases",
    color: "text-teal-600",
    bg: "bg-teal-50/80",
    accent: "border-teal-200/60",
    modules: [
      { id: "dengue_malaria",   label: "Dengue & Malaria",   icon: ThermometerSun, color: "text-red-500",   bg: "bg-red-100/70" },
      { id: "diarrheal_disease",label: "Diarrheal Disease",  icon: Droplets,       color: "text-teal-600",  bg: "bg-teal-100/70" },
      { id: "respiratory_ili",  label: "Respiratory & ILI",  icon: Wind,           color: "text-indigo-600",bg: "bg-indigo-100/70" },
    ],
  },
] as const;

const CARE_SECTIONS = [
  { id: "care-plans",  label: "My Care Plan",    desc: "Personalized health pathway",     icon: ClipboardList, color: "text-emerald-600", bg: "bg-emerald-100/70", href: "/patient/care-plans" },
  { id: "vitals",      label: "Vitals Tracker",  desc: "BP, temperature, SpO₂ & more",   icon: Activity,      color: "text-sky-600",     bg: "bg-sky-100/70",     href: "/patient/vitals"     },
  { id: "risk",        label: "Risk Assessment", desc: "Personalized health risk score",  icon: BarChart2,     color: "text-violet-600",  bg: "bg-violet-100/70",  href: "/patient/risk"       },
  { id: "follow-ups",  label: "Follow-ups",      desc: "Upcoming appointments & tasks",  icon: CalendarCheck, color: "text-teal-600",    bg: "bg-teal-100/70",    href: "/patient/follow-ups" },
  { id: "reports",     label: "Health Reports",  desc: "Past screenings & history",      icon: FileText,      color: "text-amber-600",   bg: "bg-amber-100/70",   href: "/patient/reports"    },
  { id: "medicines",   label: "Medicines",       desc: "Daily doses & reminders",        icon: Pill,          color: "text-rose-600",    bg: "bg-rose-100/70",    href: "/patient/medicines"  },
] as const;

function PatientPage() {
  const { isOnline } = useNetwork();
  const { user, logout } = useAuth();
  const routerState = useRouterState();
  const isSubRoute = routerState.location.pathname !== "/patient";

  if (isSubRoute) return <Outlet />;

  const firstName = user?.name?.split(" ")[0] ?? null;

  return (
    <main className="min-h-screen px-4 py-8 md:px-10 pb-24">
      <div className="mx-auto max-w-5xl space-y-10">

        {/* ── Header ── */}
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jeevan shadow-[var(--shadow-glow-sm)]">
              <Heart className="h-4 w-4 text-green-900" fill="currentColor" />
            </div>
            <span className="font-display text-2xl italic text-jeevan">Jeevan</span>
          </Link>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="glass-card flex items-center gap-2 rounded-full pl-3 pr-2 py-1.5">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-foreground max-w-[120px] truncate">{user.name}</span>
                <button onClick={logout} aria-label="Sign out" className="rounded-full p-1 text-muted-foreground hover:text-foreground transition">
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : isOnline ? (
              <Link to="/login" className="glass-card flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-foreground hover:scale-[1.02] transition">
                <LogIn className="h-3.5 w-3.5" /> Sign in
              </Link>
            ) : null}
          </div>
        </header>

        {/* ── Hero greeting ── */}
        <section className="glass rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-300/20 via-teal-200/10 to-transparent pointer-events-none" aria-hidden="true" />
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex-1">
              <h1 className="font-display text-4xl md:text-5xl text-foreground/90 leading-tight">
                {firstName ? `Hello, ${firstName} 👋` : "Hello 👋"}
              </h1>
              <p className="mt-2 text-base text-muted-foreground">
                {isOnline
                  ? user ? "Your full health dashboard is ready." : "Sign in for personalized care, or use screening tools as a guest."
                  : "You're offline — screening tools are fully available."}
              </p>
            </div>
            <Link
              to="/chat"
              className="shrink-0 self-start sm:self-center inline-flex items-center gap-2.5 rounded-2xl bg-jeevan px-5 py-3 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.03] active:scale-[0.97]"
            >
              <Brain className="h-4 w-4" />
              Health Agent
            </Link>
          </div>
        </section>

        {/* ── Symptom Screening ── */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Symptom Screening</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Run a structured check for any health concern — works online and offline.
            </p>
          </div>

          <div className="space-y-6">
            {SCREENING_GROUPS.map((group) => (
              <div key={group.category}>
                {/* Category header */}
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-xs font-bold uppercase tracking-widest ${group.color}`}>
                    {group.category}
                  </span>
                  <div className="flex-1 h-px bg-current opacity-10" style={{ color: "currentColor" }} />
                </div>
                {/* Module cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {group.modules.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <Link
                        key={mod.id}
                        to="/patient/screening/$moduleId"
                        params={{ moduleId: mod.id }}
                        className="glass-card group rounded-2xl border border-white/60 p-4 flex flex-col gap-3 transition hover:scale-[1.03] hover:shadow-[var(--shadow-glow-sm)] active:scale-[0.97]"
                      >
                        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${mod.bg}`}>
                          <Icon className={`h-5 w-5 ${mod.color}`} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground leading-snug">{mod.label}</p>
                        </div>
                        <ArrowRight className={`h-3.5 w-3.5 ${mod.color} mt-auto opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all`} />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Personalized Care ── */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Personalized Care</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Track your vitals, follow care plans, and review your health history.
            </p>
          </div>

          {user ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CARE_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                return (
                  <Link
                    key={sec.id}
                    to={sec.href as "/patient/care-plans"}
                    className="glass-card group rounded-2xl border border-white/60 p-5 flex items-start gap-4 transition hover:scale-[1.02] hover:shadow-[var(--shadow-glow-sm)] active:scale-[0.97]"
                  >
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${sec.bg}`}>
                      <Icon className={`h-5 w-5 ${sec.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground text-sm">{sec.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{sec.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground/40 shrink-0 group-hover:text-muted-foreground mt-0.5 transition" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="glass rounded-2xl p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100/60">
                <Sparkles className="h-6 w-6 text-emerald-600" />
              </div>
              <p className="font-semibold text-foreground mb-1">Unlock your full health picture</p>
              <p className="text-sm text-muted-foreground mb-6 max-w-xs mx-auto">
                {isOnline
                  ? "Create a free account to track vitals, follow care plans, and build your health history."
                  : "Connect to the internet and create an account to access personalized care features."}
              </p>
              {isOnline && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link to="/signup" className="inline-flex items-center gap-2 rounded-full bg-jeevan px-6 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.02]">
                    <User className="h-4 w-4" /> Create account
                  </Link>
                  <Link to="/login" className="inline-flex items-center gap-2 rounded-full glass-strong px-6 py-2.5 text-sm font-semibold text-foreground/80 transition hover:scale-[1.02]">
                    <LogIn className="h-4 w-4" /> Sign in
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}