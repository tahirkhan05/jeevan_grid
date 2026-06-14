import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Heart,
  Building2,
  Landmark,
  ArrowRight,
  Wifi,
  WifiOff,
  ShieldCheck,
  Stethoscope,
  Brain,
  Users,
  Activity,
  Phone,
  ArrowLeft,
} from "lucide-react";
import { useNetwork } from "@/hooks/useNetwork";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Jeevan — Rural Healthcare" },
      { name: "description", content: "AI-powered offline-first rural health screening." },
    ],
  }),
  component: HomePage,
});

const ROLES = [
  {
    id: "patient",
    label: "Patient",
    sub: "Access care anywhere",
    description:
      "Screen symptoms, track vitals, follow care plans, and talk to AI health agents — even without internet.",
    icon: Heart,
    gradient: "from-emerald-400/25 via-teal-300/15 to-transparent",
    border: "border-emerald-200/70",
    iconBg: "bg-emerald-500",
    glow: "shadow-[0_0_40px_oklch(0.65_0.15_165_/_30%)]",
    href: "/patient",
    accent: "text-emerald-700",
  },
  {
    id: "hospital",
    label: "Hospital",
    sub: "Coordinate care",
    description:
      "Manage incoming referrals, track patient cases, coordinate ambulances, and monitor district health.",
    icon: Building2,
    gradient: "from-sky-400/25 via-cyan-300/15 to-transparent",
    border: "border-sky-200/70",
    iconBg: "bg-sky-500",
    glow: "shadow-[0_0_40px_oklch(0.65_0.15_220_/_30%)]",
    href: "/hospital",
    accent: "text-sky-700",
  },
  {
    id: "government",
    label: "Government",
    sub: "Population insights",
    description:
      "View real-time outbreak clusters, district health analytics, ASHA worker reports, and policy dashboards.",
    icon: Landmark,
    gradient: "from-violet-400/25 via-purple-300/15 to-transparent",
    border: "border-violet-200/70",
    iconBg: "bg-violet-500",
    glow: "shadow-[0_0_40px_oklch(0.65_0.15_290_/_30%)]",
    href: "/government",
    accent: "text-violet-700",
  },
] as const;

const FEATURES = [
  {
    icon: WifiOff,
    title: "Works Offline",
    desc: "Full screening capability with no internet — built for rural areas with poor connectivity.",
    color: "text-amber-600",
    bg: "bg-amber-50/80",
  },
  {
    icon: Brain,
    title: "AI Health Agents",
    desc: "Voice and text agents guide patients, suggest referrals, and answer health questions 24/7.",
    color: "text-violet-600",
    bg: "bg-violet-50/80",
  },
  {
    icon: ShieldCheck,
    title: "13 Screening Modules",
    desc: "Covers pregnancy, maternal emergencies, childhood diseases, chronic conditions, and outbreaks.",
    color: "text-emerald-600",
    bg: "bg-emerald-50/80",
  },
  {
    icon: Activity,
    title: "Personalized Care",
    desc: "Sign in to access care plans, vitals tracking, follow-ups, and health reports.",
    color: "text-sky-600",
    bg: "bg-sky-50/80",
  },
];

const STATS = [
  { value: "13", label: "Disease modules" },
  { value: "100%", label: "Offline capable" },
  { value: "24/7", label: "AI agent support" },
  { value: "Free", label: "Helpline access" },
];

function HomePage() {
  const [showRoles, setShowRoles] = useState(false);
  const [showHospitalSub, setShowHospitalSub] = useState(false);
  const { isOnline } = useNetwork();

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* ── Background orbs ── */}
      <div
        className="pointer-events-none fixed top-[-15%] left-[-10%] h-[600px] w-[600px] rounded-full animate-float-orb opacity-60"
        style={{ background: "radial-gradient(circle, oklch(0.78 0.14 165 / 45%) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-[30%] right-[-8%] h-[500px] w-[500px] rounded-full animate-float-orb opacity-50"
        style={{ background: "radial-gradient(circle, oklch(0.72 0.12 185 / 40%) 0%, transparent 70%)", animationDelay: "3s" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed bottom-[-10%] left-[20%] h-[400px] w-[400px] rounded-full animate-float-orb opacity-40"
        style={{ background: "radial-gradient(circle, oklch(0.8 0.10 150 / 35%) 0%, transparent 70%)", animationDelay: "6s" }}
        aria-hidden="true"
      />

      {showRoles ? (
        /* ══════════════════════════════════════
           ROLE SELECTION SCREEN
        ══════════════════════════════════════ */
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-16">
          <div className="w-full max-w-5xl animate-slide-up">
            {/* Header */}
            <div className="mb-12 text-center">
              <div className="mb-4 inline-flex items-center gap-2 glass-card rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {isOnline ? <Wifi className="h-3 w-3 text-emerald-500" /> : <WifiOff className="h-3 w-3 text-amber-500" />}
                {isOnline ? "Online" : "Offline"} · Jeevan Health
              </div>
              <h2 className="font-display text-5xl md:text-6xl text-foreground/90 leading-tight">
                Who are you <span className="text-jeevan italic">here as?</span>
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Choose your role to get the right experience.
              </p>
            </div>

            {/* Hospital sub-role selector */}
            {showHospitalSub ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 max-w-2xl mx-auto">
                  {/* Health Worker */}
                  <Link
                    to="/hospital"
                    className="group relative overflow-hidden rounded-3xl border glass-card p-8 text-center transition-all duration-300 hover:-translate-y-1 border-emerald-200/70 shadow-[0_0_40px_oklch(0.65_0.15_165_/_30%)]"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/25 via-teal-300/15 to-transparent" aria-hidden="true" />
                    <div className="relative">
                      <div className="mx-auto mb-5 flex items-center justify-center rounded-2xl bg-jeevan shadow-[var(--shadow-glow)]" style={{ height: "4.5rem", width: "4.5rem" }}>
                        <Users className="h-8 w-8 text-green-900" />
                      </div>
                      <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-emerald-700">Field Staff</p>
                      <h3 className="text-2xl font-bold text-foreground">Health Worker</h3>
                      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                        Register patients, record visits and vitals, manage referrals, and track insurance schemes.
                      </p>
                      <div className="mt-7 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-emerald-700 bg-white/40 transition-all group-hover:gap-3 group-hover:bg-white/60">
                        Sign in as Health Worker <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  </Link>

                  {/* Doctor */}
                  <Link
                    to="/hospital"
                    className="group relative overflow-hidden rounded-3xl border glass-card p-8 text-center transition-all duration-300 hover:-translate-y-1 border-sky-200/70 shadow-[0_0_40px_oklch(0.65_0.15_220_/_30%)]"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-sky-400/25 via-cyan-300/15 to-transparent" aria-hidden="true" />
                    <div className="relative">
                      <div className="mx-auto mb-5 flex items-center justify-center rounded-2xl bg-sky-500 shadow-lg" style={{ height: "4.5rem", width: "4.5rem" }}>
                        <Stethoscope className="h-8 w-8 text-white" />
                      </div>
                      <p className="text-xs font-semibold uppercase tracking-widest mb-1 text-sky-700">Clinical Review</p>
                      <h3 className="text-2xl font-bold text-foreground">Doctor</h3>
                      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                        Review patient referrals, assess AI-generated reports, correct diagnoses, and approve final decisions.
                      </p>
                      <div className="mt-7 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-sky-700 bg-white/40 transition-all group-hover:gap-3 group-hover:bg-white/60">
                        Sign in as Doctor <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  </Link>
                </div>

                <button
                  onClick={() => setShowHospitalSub(false)}
                  className="mt-2 mx-auto flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to roles
                </button>
              </div>
            ) : (
              <>
            {/* Role cards */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {ROLES.map((role, i) => {
                const Icon = role.icon;
                const isHospital = role.id === "hospital";
                const cardContent = (
                  <>
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${role.gradient}`}
                      aria-hidden="true"
                    />
                    <div className="relative">
                      <div className={`mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-2xl ${role.iconBg} shadow-lg`}
                        style={{ height: "4.5rem", width: "4.5rem" }}>
                        <Icon className="h-8 w-8 text-white" />
                      </div>
                      <p className={`text-xs font-semibold uppercase tracking-widest mb-1 ${role.accent}`}>
                        {role.sub}
                      </p>
                      <h3 className="text-2xl font-bold text-foreground">{role.label}</h3>
                      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                        {role.description}
                      </p>
                      <div className={`mt-7 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold ${role.accent} bg-white/40 transition-all group-hover:gap-3 group-hover:bg-white/60`}>
                        Enter <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  </>
                );

                if (isHospital) {
                  return (
                    <button
                      key={role.id}
                      onClick={() => setShowHospitalSub(true)}
                      className={`group relative overflow-hidden rounded-3xl border glass-card p-8 text-center transition-all duration-300 hover:-translate-y-1 ${role.border} ${role.glow}`}
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      {cardContent}
                    </button>
                  );
                }

                return (
                  <Link
                    key={role.id}
                    to={role.href as "/patient"}
                    className={`group relative overflow-hidden rounded-3xl border glass-card p-8 text-center transition-all duration-300 hover:-translate-y-1 ${role.border} ${role.glow} hover:${role.glow}`}
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    {cardContent}
                  </Link>
                );
              })}
            </div>

            <button
              onClick={() => setShowRoles(false)}
              className="mt-10 mx-auto flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition"
            >
              ← Back to home
            </button>
              </>
            )}
          </div>
        </main>
      ) : (
        /* ══════════════════════════════════════
           MAIN LANDING PAGE
        ══════════════════════════════════════ */
        <main className="relative z-10">

          {/* ── HERO ── */}
          <section className="flex min-h-screen flex-col items-center justify-center px-4 pt-8 pb-16 text-center">

            {/* Top badge */}
            <div className="mb-8 animate-fade-in inline-flex items-center gap-2 glass-card rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {isOnline
                ? <><Wifi className="h-3.5 w-3.5 text-emerald-500" /><span className="text-emerald-700">Connected · Full features available</span></>
                : <><WifiOff className="h-3.5 w-3.5 text-amber-500" /><span className="text-amber-700">Offline · Screening modules available</span></>
              }
            </div>

            {/* Wordmark */}
            <div className="animate-slide-up" style={{ animationDelay: "80ms" }}>
              <div className="mx-auto mb-6 relative">
                {/* Glow ring behind logo */}
                <div className="absolute inset-0 rounded-3xl bg-emerald-400/30 blur-2xl scale-150" aria-hidden="true" />
                <div className="relative flex h-24 w-24 mx-auto items-center justify-center rounded-3xl bg-jeevan shadow-[var(--shadow-glow)]">
                  <Heart className="h-12 w-12 text-green-900" fill="currentColor" />
                </div>
              </div>

              <h1 className="font-display text-7xl md:text-8xl lg:text-9xl leading-none tracking-tight">
                <span className="text-jeevan italic">Jeevan</span>
              </h1>

              <p className="mt-4 text-xl md:text-2xl font-light text-foreground/60 tracking-wide">
                Rural Healthcare, Reimagined.
              </p>
            </div>

            {/* Subtext */}
            <p
              className="mt-8 max-w-lg text-base md:text-lg text-muted-foreground leading-relaxed animate-slide-up"
              style={{ animationDelay: "160ms" }}
            >
              AI-powered screening and care — available{" "}
              <span className="font-semibold text-foreground">online and offline</span> — for patients,
              hospitals, and district health authorities across rural India.
            </p>

            {/* CTA */}
            <div
              className="mt-10 flex flex-wrap items-center justify-center gap-4 animate-slide-up"
              style={{ animationDelay: "220ms" }}
            >
              <button
                onClick={() => setShowRoles(true)}
                className="group inline-flex items-center gap-3 rounded-full bg-jeevan px-9 py-4 text-base font-bold text-green-900 shadow-[var(--shadow-glow)] transition-all hover:scale-[1.04] hover:shadow-[0_0_64px_oklch(0.65_0.15_165_/_55%)] active:scale-[0.97]"
              >
                Let's Start
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>

              <a
                href="tel:+15863254578"
                className="inline-flex items-center gap-2 rounded-full glass-strong px-7 py-4 text-base font-semibold text-foreground/80 transition-all hover:scale-[1.02]"
              >
                <Phone className="h-4 w-4 text-emerald-600" />
                Call Helpline
              </a>
            </div>

            {/* Stats strip */}
            <div
              className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4 w-full max-w-2xl animate-slide-up"
              style={{ animationDelay: "300ms" }}
            >
              {STATS.map((s) => (
                <div key={s.label} className="glass-card rounded-2xl px-4 py-5 text-center">
                  <div className="text-3xl font-bold text-jeevan">{s.value}</div>
                  <div className="mt-1 text-xs text-muted-foreground font-medium">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Scroll hint */}
            <div className="mt-16 flex flex-col items-center gap-2 text-xs text-muted-foreground/60 animate-fade-in" style={{ animationDelay: "600ms" }}>
              <div className="h-8 w-[1px] bg-gradient-to-b from-transparent to-muted-foreground/30" />
              scroll to learn more
            </div>
          </section>

          {/* ── FEATURES ── */}
          <section className="px-4 pb-24">
            <div className="mx-auto max-w-5xl">
              <div className="mb-12 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                  What Jeevan does
                </p>
                <h2 className="font-display text-4xl md:text-5xl text-foreground/90">
                  Healthcare for every corner<br />
                  <span className="text-jeevan italic">of India.</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {FEATURES.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="glass-card rounded-3xl p-7 flex gap-5 items-start">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${f.bg}`}>
                        <Icon className={`h-6 w-6 ${f.color}`} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-foreground">{f.title}</h3>
                        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── WHO IS IT FOR ── */}
          <section className="px-4 pb-24">
            <div className="mx-auto max-w-5xl">
              <div className="mb-12 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                  Built for everyone
                </p>
                <h2 className="font-display text-4xl md:text-5xl text-foreground/90">
                  One platform,<br />
                  <span className="text-jeevan italic">three portals.</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {[
                  { icon: Users, label: "Patients & ASHA Workers", desc: "Offline symptom screening, care guidance, and direct agent access.", color: "text-emerald-600", bg: "bg-emerald-50/80" },
                  { icon: Stethoscope, label: "Hospitals & Clinics", desc: "Receive referrals, manage cases, and coordinate emergency responses.", color: "text-sky-600", bg: "bg-sky-50/80" },
                  { icon: Activity, label: "Government & PHCs", desc: "District-level analytics, outbreak alerts, and ASHA performance tracking.", color: "text-violet-600", bg: "bg-violet-50/80" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="glass-card rounded-3xl p-7 text-center">
                      <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${item.bg}`}>
                        <Icon className={`h-7 w-7 ${item.color}`} />
                      </div>
                      <h3 className="font-semibold text-foreground">{item.label}</h3>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── FINAL CTA ── */}
          <section className="px-4 pb-32">
            <div className="mx-auto max-w-2xl">
              <div className="glass rounded-3xl p-10 md:p-14 text-center relative overflow-hidden">
                {/* bg glow */}
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/15 via-teal-300/10 to-transparent rounded-3xl" aria-hidden="true" />
                <div className="relative">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-jeevan shadow-[var(--shadow-glow)]">
                    <Heart className="h-8 w-8 text-green-900" fill="currentColor" />
                  </div>
                  <h2 className="font-display text-4xl md:text-5xl text-foreground/90 leading-tight">
                    Ready to get <span className="text-jeevan italic">started?</span>
                  </h2>
                  <p className="mt-4 text-sm text-muted-foreground max-w-sm mx-auto">
                    Select your role and access Jeevan's full suite of health tools — no internet required for basic screening.
                  </p>
                  <button
                    onClick={() => setShowRoles(true)}
                    className="mt-8 group inline-flex items-center gap-3 rounded-full bg-jeevan px-9 py-4 text-base font-bold text-green-900 shadow-[var(--shadow-glow)] transition-all hover:scale-[1.04] active:scale-[0.97]"
                  >
                    Get Started
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </button>
                  <p className="mt-6 text-[11px] text-muted-foreground/50">
                    Screening tool only · Not a diagnostic service · Always consult a qualified health worker
                  </p>
                </div>
              </div>
            </div>
          </section>

        </main>
      )}
    </div>
  );
}
