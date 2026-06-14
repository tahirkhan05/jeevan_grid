/**
 * Shared UI components for the Hospital portal.
 * Design: matches jeevan-frontend glass/aurora system exactly.
 */
import type React from "react";
import type {
  RiskLevel, RiskColor, ReferralStatus, EligibilityStatus,
  VerificationStatus, TaskPriority, Task, AISummary, RiskAssessment, Vital,
} from "@/lib/hospital-api";

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function Skel({ h = "h-16", w = "w-full" }: { h?: string; w?: string }) {
  return <div className={`rounded-2xl glass-card animate-pulse ${h} ${w}`} />;
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ message, icon }: { message: string; icon?: string }) {
  return (
    <div className="glass-card rounded-2xl px-6 py-8 text-center space-y-2">
      {icon && <p className="text-2xl">{icon}</p>}
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

// ── Error Message ─────────────────────────────────────────────────────────────
export function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="glass-card rounded-2xl border border-red-300/40 px-4 py-3 flex items-center gap-2">
      <span className="text-red-400 shrink-0">⚠</span>
      <p className="text-sm text-red-600">{message}</p>
    </div>
  );
}

// ── Risk Badge ────────────────────────────────────────────────────────────────
const RISK_CFG: Record<string, { badge: string; dot: string; label: string }> = {
  GREEN:  { badge: "bg-green-100/80 text-green-700 border-green-300/60", dot: "bg-green-500", label: "Low"    },
  LOW:    { badge: "bg-green-100/80 text-green-700 border-green-300/60", dot: "bg-green-500", label: "Low"    },
  YELLOW: { badge: "bg-amber-100/80 text-amber-700 border-amber-300/60", dot: "bg-amber-500", label: "Medium" },
  MEDIUM: { badge: "bg-amber-100/80 text-amber-700 border-amber-300/60", dot: "bg-amber-500", label: "Medium" },
  RED:    { badge: "bg-red-100/80 text-red-700 border-red-300/60",       dot: "bg-red-500",   label: "High"   },
  HIGH:   { badge: "bg-red-100/80 text-red-700 border-red-300/60",       dot: "bg-red-500",   label: "High"   },
};

export function RiskBadge({ riskLevel, riskColor, riskScore }: {
  riskLevel?: RiskLevel; riskColor?: RiskColor; riskScore?: number;
}) {
  const key = riskColor ?? riskLevel ?? "MEDIUM";
  const cfg = RISK_CFG[key] ?? RISK_CFG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}{riskScore !== undefined && ` · ${riskScore}/10`}
    </span>
  );
}

// ── Referral Status Badge ─────────────────────────────────────────────────────
const REF_CFG: Record<ReferralStatus, { cls: string; label: string }> = {
  PENDING:             { cls: "bg-amber-100/80 text-amber-700 border-amber-300/60",   label: "Pending"          },
  APPROVED:            { cls: "bg-green-100/80 text-green-700 border-green-300/60",   label: "Approved"         },
  REJECTED:            { cls: "bg-red-100/80 text-red-700 border-red-300/60",         label: "Rejected"         },
  MORE_INFO_REQUESTED: { cls: "bg-sky-100/80 text-sky-700 border-sky-300/60",         label: "More Info Needed" },
};

export function ReferralStatusBadge({ status }: { status: ReferralStatus }) {
  const cfg = REF_CFG[status] ?? REF_CFG.PENDING;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

// ── Insurance Status Badge ────────────────────────────────────────────────────
const INS_CFG: Record<EligibilityStatus, string> = {
  INSURED:         "bg-green-100/80 text-green-700 border-green-300/60",
  SCHEME_ELIGIBLE: "bg-teal-100/80 text-teal-700 border-teal-300/60",
  UNINSURED:       "bg-red-100/80 text-red-700 border-red-300/60",
  UNKNOWN:         "bg-slate-100/80 text-slate-600 border-slate-300/60",
};
const VERIF_CLR: Record<VerificationStatus, string> = {
  VERIFIED:     "text-green-600",
  PENDING:      "text-amber-600",
  NOT_VERIFIED: "text-red-500",
};

export function InsuranceStatusBadge({ eligibilityStatus, verificationStatus }: {
  eligibilityStatus: EligibilityStatus; verificationStatus?: VerificationStatus;
}) {
  const label = eligibilityStatus === "SCHEME_ELIGIBLE" ? "Scheme" : eligibilityStatus.charAt(0) + eligibilityStatus.slice(1).toLowerCase();
  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${INS_CFG[eligibilityStatus] ?? INS_CFG.UNKNOWN}`}>
        {label}
      </span>
      {verificationStatus && (
        <span className={`text-[10px] font-medium ${VERIF_CLR[verificationStatus] ?? ""}`}>
          {verificationStatus === "NOT_VERIFIED" ? "Not verified" : verificationStatus.charAt(0) + verificationStatus.slice(1).toLowerCase()}
        </span>
      )}
    </span>
  );
}

// ── Task Card ─────────────────────────────────────────────────────────────────
const PRI_CFG: Record<TaskPriority, { dot: string; label: string }> = {
  HIGH:   { dot: "bg-red-500",   label: "Urgent"  },
  MEDIUM: { dot: "bg-amber-500", label: "Medium"  },
  LOW:    { dot: "bg-green-500", label: "Routine" },
};

export function TaskCard({ task, onComplete }: { task: Task; onComplete?: (id: string) => void }) {
  const done = task.status === "COMPLETED";
  const pri = PRI_CFG[task.priority] ?? PRI_CFG.LOW;
  return (
    <div className={`glass-card rounded-2xl p-4 flex items-start gap-3 transition ${done ? "opacity-60" : ""}`}>
      <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${pri.dot}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold leading-snug ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">{task.description}</p>
        )}
        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {task.patient && <span className="text-xs text-muted-foreground">{task.patient.name}</span>}
          {task.dueDate && (
            <span className="text-[11px] text-muted-foreground/70">
              Due {new Date(task.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </span>
          )}
          <span className="text-[11px] text-muted-foreground/60">{pri.label}</span>
        </div>
      </div>
      {!done && onComplete && (
        <button
          onClick={() => onComplete(task.id)}
          className="shrink-0 rounded-xl glass-card px-3 py-1.5 text-xs font-semibold text-primary hover:scale-[1.03] transition"
        >
          Done
        </button>
      )}
    </div>
  );
}

// ── Vitals Card ───────────────────────────────────────────────────────────────
function VItem({ label, value, unit, warn }: { label: string; value?: number; unit: string; warn?: boolean }) {
  if (value == null) return null;
  return (
    <div className={`glass rounded-xl px-3 py-2 text-center ${warn ? "border border-red-200/60" : ""}`}>
      <p className={`text-sm font-bold leading-none ${warn ? "text-red-600" : "text-foreground"}`}>
        {value}<span className="text-[10px] text-muted-foreground ml-0.5 font-normal">{unit}</span>
      </p>
      <p className="text-[10px] text-muted-foreground mt-1 leading-none">{label}</p>
    </div>
  );
}

export function VitalsCard({ vitals }: { vitals: Vital }) {
  const bpHigh = vitals.systolicBp !== undefined && vitals.systolicBp > 140;
  const spo2Low = vitals.spo2 !== undefined && vitals.spo2 < 94;
  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <p className="text-xs font-semibold text-muted-foreground">Vitals</p>
      <div className="grid grid-cols-3 gap-2">
        {vitals.systolicBp != null && vitals.diastolicBp != null && (
          <div className={`glass rounded-xl px-3 py-2 text-center ${bpHigh ? "border border-red-200/60" : ""}`}>
            <p className={`text-sm font-bold leading-none ${bpHigh ? "text-red-600" : "text-foreground"}`}>
              {vitals.systolicBp}/{vitals.diastolicBp}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1 leading-none">BP mmHg</p>
          </div>
        )}
        <VItem label="Pulse" value={vitals.pulse} unit=" bpm" />
        <VItem label="SpO₂" value={vitals.spo2} unit="%" warn={spo2Low} />
        <VItem label="Temp" value={vitals.temperature} unit="°C" />
        <VItem label="RR" value={vitals.respiratoryRate} unit="/min" />
        <VItem label="Weight" value={vitals.weight} unit=" kg" />
        <VItem label="MUAC" value={vitals.muac} unit=" cm" />
        <VItem label="Glucose" value={vitals.glucose} unit=" mg/dL" warn={vitals.glucose !== undefined && vitals.glucose > 200} />
      </div>
    </div>
  );
}

// ── AI Summary Card ───────────────────────────────────────────────────────────
export function AISummaryCard({ summary }: { summary: AISummary }) {
  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-sm font-semibold text-foreground/90">Clinical Support Summary</p>
        {summary.source === "FALLBACK" && (
          <span className="text-[10px] font-medium text-amber-600 bg-amber-100/60 rounded-full px-2 py-0.5">Offline mode</span>
        )}
      </div>

      {summary.summaryText && (
        <p className="text-sm text-foreground/80 leading-relaxed">{summary.summaryText}</p>
      )}

      {summary.riskReasons && summary.riskReasons.length > 0 && (
        <ul className="space-y-1">
          {summary.riskReasons.map((r, i) => (
            <li key={i} className="text-xs text-foreground/70 flex items-start gap-2">
              <span className="text-amber-500 shrink-0 mt-0.5">→</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}

      {summary.possibleOutcomeSuggestion && (
        <div className="glass rounded-xl px-3 py-2.5">
          <p className="text-xs font-semibold text-muted-foreground mb-0.5">Possible outcome if untreated</p>
          <p className="text-xs text-foreground/80 leading-relaxed">{summary.possibleOutcomeSuggestion}</p>
        </div>
      )}

      {summary.referralSuggestion && summary.referralSuggestion !== "NOT_NEEDED" && (
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            summary.referralSuggestion === "URGENT_REVIEW_SUGGESTED"
              ? "bg-red-100/80 text-red-700 border-red-300/60"
              : "bg-amber-100/80 text-amber-700 border-amber-300/60"
          }`}>
            {summary.referralSuggestion === "URGENT_REVIEW_SUGGESTED" ? "⚡ Urgent review suggested" : "Referral may be considered"}
          </span>
        </div>
      )}

      <div className="flex items-start gap-2 pt-1 border-t border-white/30">
        <span className="text-sky-400 shrink-0 text-xs">ℹ</span>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {summary.safetyDisclaimer || "AI-generated clinical support. Doctor review required."}
        </p>
      </div>
    </div>
  );
}

// ── Risk Block ────────────────────────────────────────────────────────────────
export function RiskSummaryBlock({ risk }: { risk: RiskAssessment }) {
  return (
    <div className="glass-card rounded-2xl p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground/90">Risk Assessment</p>
        <RiskBadge riskLevel={risk.riskLevel} riskColor={risk.riskColor} riskScore={risk.riskScore} />
      </div>
      {risk.riskReasons && risk.riskReasons.length > 0 && (
        <ul className="space-y-1">
          {risk.riskReasons.map((r, i) => (
            <li key={i} className="text-xs text-foreground/70 flex items-start gap-2">
              <span className="text-amber-400 shrink-0 mt-0.5">→</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}
      {risk.followUpSuggestion && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium">Follow-up: </span>{risk.followUpSuggestion}
        </p>
      )}
      {risk.insuranceSchemeReminder && (
        <p className="text-[11px] text-teal-700 bg-teal-50/60 rounded-xl px-3 py-1.5">
          {risk.insuranceSchemeReminder}
        </p>
      )}
    </div>
  );
}

// ── Page Header ───────────────────────────────────────────────────────────────
export function PageHeader({ title, sub, action }: {
  title: string; sub?: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-2">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {sub && <p className="text-sm text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// ── Section Label ─────────────────────────────────────────────────────────────
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{children}</p>;
}

// ── Modal wrapper (consistent across all modals) ──────────────────────────────
export function Modal({ title, onClose, children, wide }: {
  title: string; onClose: () => void; children: React.ReactNode; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
      <div className="relative flex min-h-full items-center justify-center p-4 py-8">
        <div
          className={`relative glass-strong rounded-3xl border border-white/50 w-full ${wide ? "max-w-lg" : "max-w-md"} animate-slide-up shadow-[var(--shadow-glass)]`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/25 rounded-t-3xl bg-white/20 backdrop-blur-md sticky top-0 z-10">
            <h3 className="text-base font-bold text-foreground">{title}</h3>
            <button
              onClick={onClose}
              className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="px-6 py-5 space-y-4">{children}</div>
        </div>
      </div>
    </div>
  );
}

// ── Form Field ────────────────────────────────────────────────────────────────
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
      {children}
    </div>
  );
}

const INPUT_CLS = "w-full glass-card rounded-xl border border-white/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground bg-transparent focus:outline-none focus:ring-2 focus:ring-primary/40";
export { INPUT_CLS };
