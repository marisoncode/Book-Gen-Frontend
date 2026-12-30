import { useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { api } from "../services/api";

interface QualityIssue {
  severity: "critical" | "warning" | "passed";
  category: string;
  page_number: number;
  code: string;
  message: string;
  recommendation?: string;
}

interface CategoryScore {
  category: string;
  weight: number;
  score: number;
  passed: number;
  warnings: number;
  critical: number;
}

interface WorkbookQualityReport {
  overall_score: number;
  status: string;
  approved: boolean;
  total_pages: number;
  passed_checks: number;
  warnings_count: number;
  critical_count: number;
  categories: CategoryScore[];
  page_issues: Record<string, QualityIssue[]>;
  summary: string;
  recommendations: string[];
}

export function QualityReportPanel({ bookId }: { bookId: string }) {
  const [report, setReport] = useState<WorkbookQualityReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runInspect = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.runQualityInspect(bookId);
      setReport(data);
    } catch (e: any) {
      setError(e?.message || "Failed to inspect PDF. Export the PDF first.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Automated PDF Quality Checker</h3>
            <p className="text-xs text-slate-500">
              Inspects the actual rendered PDF (fonts, images, A4 layout, blank pages, text).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={runInspect}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Inspecting..." : "Run Quality Inspection"}
        </button>
      </div>

      {error && (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50">
              <div className="text-[11px] text-slate-500 font-medium">Score</div>
              <div className="text-xl font-extrabold text-slate-900">{report.overall_score}/100</div>
              <div className="text-[11px] font-semibold text-emerald-700">{report.status}</div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3 bg-slate-50">
              <div className="text-[11px] text-slate-500 font-medium">Pages Inspected</div>
              <div className="text-xl font-extrabold text-slate-900">{report.total_pages}</div>
              <div className="text-[11px] text-slate-600">{report.approved ? "Approved" : "Needs fixes"}</div>
            </div>
            <div className="rounded-xl border border-amber-200 p-3 bg-amber-50">
              <div className="text-[11px] text-amber-700 font-medium">Warnings</div>
              <div className="text-xl font-extrabold text-amber-800">{report.warnings_count}</div>
            </div>
            <div className="rounded-xl border border-rose-200 p-3 bg-rose-50">
              <div className="text-[11px] text-rose-700 font-medium">Critical</div>
              <div className="text-xl font-extrabold text-rose-800">{report.critical_count}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {report.categories.map((c) => (
              <div key={c.category} className="rounded-lg border border-slate-200 px-2.5 py-2 text-center">
                <div className="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">
                  {c.category.replace("_", " ")}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {c.score}/{c.weight}
                </div>
              </div>
            ))}
          </div>

          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {Object.entries(report.page_issues).map(([pnum, items]) => (
              <div key={pnum} className="rounded-lg border border-slate-200 p-2.5 space-y-1">
                <div className="text-xs font-bold text-slate-800">Page {pnum}</div>
                {items.map((iss, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                    {iss.severity === "critical" ? (
                      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    ) : iss.severity === "warning" ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <span>{iss.message}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
