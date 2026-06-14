import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, Heart, Lock, Mail, User, Phone, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [{ title: "Create account — Jeevan" }],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [showPass, setShowPass] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Small artificial delay so it doesn't feel instant
    setTimeout(() => {
      const err = register(name, email, phone, pass);
      if (err) {
        setError(err);
        setLoading(false);
      } else {
        navigate({ to: "/patient" });
      }
    }, 400);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass relative z-10 w-full max-w-md rounded-3xl p-8 md:p-10 animate-slide-up">
        <Link to="/" className="mb-8 inline-flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-jeevan">
            <Heart className="h-4 w-4 text-green-900" fill="currentColor" />
          </div>
          <span className="font-display text-xl italic text-jeevan">Jeevan</span>
        </Link>

        <h1 className="font-display text-4xl leading-tight">
          Join <span className="text-jeevan italic">Jeevan</span>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create your account to access personalized care and health tracking.
        </p>

        {error && (
          <div className="mt-5 glass-card rounded-2xl border border-red-200/60 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <FormField
            icon={<User className="h-4 w-4" />}
            label="Full name"
            type="text"
            placeholder="Anita Devi"
            value={name}
            onChange={setName}
            autoComplete="name"
            required
          />
          <FormField
            icon={<Mail className="h-4 w-4" />}
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            required
          />
          <FormField
            icon={<Phone className="h-4 w-4" />}
            label="Phone"
            type="tel"
            placeholder="9876543210"
            value={phone}
            onChange={setPhone}
            autoComplete="tel"
          />
          <FormField
            icon={<Lock className="h-4 w-4" />}
            label="Password"
            type={showPass ? "text" : "password"}
            placeholder="Min. 6 characters"
            value={pass}
            onChange={setPass}
            autoComplete="new-password"
            required
            trailing={
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="text-muted-foreground transition hover:text-foreground"
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-jeevan px-5 py-3 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01] disabled:opacity-60"
          >
            {loading
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <>Create account <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>
            }
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

function FormField({
  icon,
  label,
  trailing,
  value,
  onChange,
  ...rest
}: {
  icon: import("react").ReactNode;
  label: string;
  trailing?: import("react").ReactNode;
  value: string;
  onChange: (v: string) => void;
} & Omit<import("react").InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-emerald-400/40 transition">
        <span className="text-muted-foreground">{icon}</span>
        <input
          {...rest}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/60 focus:outline-none"
        />
        {trailing}
      </div>
    </label>
  );
}
