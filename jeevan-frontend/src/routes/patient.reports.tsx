import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, FileText, Loader2, Upload, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getReports, type ApiUser } from "@/lib/api";
import { ONLINE_API } from "@/lib/api";

export const Route = createFileRoute("/patient/reports")({
  head: () => ({ meta: [{ title: "Health Reports — Jeevan" }] }),
  component: ReportsPage,
});

const DEMO_REPORTS = [
  { fileName: "ANC Card — Visit 3.pdf",   reportType: "LAB_REPORT",        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(), fileUrl: null },
  { fileName: "Blood Test — Iron Panel",   reportType: "LAB_REPORT",        createdAt: new Date(Date.now() - 30 * 86400000).toISOString(), fileUrl: null },
  { fileName: "Prescription — Dr Sharma", reportType: "PRESCRIPTION",       createdAt: new Date(Date.now() - 45 * 86400000).toISOString(), fileUrl: null },
  { fileName: "Discharge Summary — PHC",  reportType: "DISCHARGE_SUMMARY",  createdAt: new Date(Date.now() - 90 * 86400000).toISOString(), fileUrl: null },
];

const REPORT_TYPE_LABEL: Record<string, string> = {
  LAB_REPORT: "Lab Report",
  PRESCRIPTION: "Prescription",
  DISCHARGE_SUMMARY: "Discharge Summary",
  IMAGING: "Imaging",
  OTHER: "Other",
};

function ReportsPage() {
  const { user } = useAuth();
  const apiUser: ApiUser | null = user ? { id: user.id, role: user.role } : null;

  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    if (!apiUser) return;
    setLoading(true);
    getReports(apiUser)
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.reports ?? [];
        setReports(list);
      })
      .catch(() => {
        setReports(DEMO_REPORTS);
        setIsDemo(true);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!apiUser || !e.target.files?.[0]) return;
    setUploading(true);
    const file = e.target.files[0];
    const form = new FormData();
    form.append("file", file);
    form.append("reportType", "LAB_REPORT");
    try {
      const res = await fetch(`${ONLINE_API}/api/patients/${apiUser.id}/reports`, {
        method: "POST",
        headers: { "x-user-id": apiUser.id, "x-user-role": apiUser.role },
        body: form,
      });
      if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
      const data = await res.json();
      setReports((prev) => [data, ...prev]);
      setIsDemo(false);
    } catch {
      // upload failed silently — user can retry
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="min-h-screen px-4 py-8 md:px-10">
      <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
        <Link to="/patient" className="inline-flex items-center gap-2 glass-card rounded-2xl px-4 py-2 text-sm font-semibold text-foreground hover:scale-[1.02] transition">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="glass rounded-3xl p-7 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-200/20 to-transparent pointer-events-none" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100/80">
                <FileText className="h-7 w-7 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-0.5">
                  {isDemo ? "Demo" : `${reports.length} files`}
                </p>
                <h1 className="font-display text-3xl text-foreground">Reports</h1>
              </div>
            </div>
            <label className="cursor-pointer shrink-0 inline-flex items-center gap-1.5 rounded-full bg-jeevan px-4 py-2 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.02]">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Upload className="h-4 w-4" /> Upload</>}
              <input type="file" className="sr-only" onChange={handleUpload} accept=".pdf,.jpg,.jpeg,.png" />
            </label>
          </div>
        </div>

        {isDemo && (
          <div className="glass-card rounded-2xl border border-amber-200/50 px-4 py-3 flex items-center gap-2">
            <span className="text-amber-500 text-sm shrink-0">ℹ</span>
            <p className="text-xs text-amber-700">Showing demo reports — connect to the care service for your actual records.</p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : reports.length > 0 ? (
          <div className="space-y-3">
            {reports.map((r: any, i: number) => (
              <div key={i} className="glass-card rounded-2xl p-5 flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100/70">
                  <FileText className="h-5 w-5 text-amber-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm truncate">{r.fileName ?? r.reportType ?? "Report"}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-muted-foreground">{REPORT_TYPE_LABEL[r.reportType] ?? r.reportType}</span>
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>
                  </div>
                </div>
                {r.fileUrl && (
                  <a href={`${ONLINE_API}${r.fileUrl}`} target="_blank" rel="noreferrer" className="shrink-0">
                    <ChevronRight className="h-4 w-4 text-muted-foreground/40 hover:text-muted-foreground transition" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm text-muted-foreground">No reports yet. Upload your ANC card, lab reports, or prescriptions.</p>
          </div>
        )}
      </div>
    </main>
  );
}
