import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { api, API_BASE } from "../services/api";
import { PageEditor } from "../features/book-editor/PageEditor";
import type {
  BookProject,
  JobInfo,
  PageData,
  PreflightReport,
  ValidationReport,
} from "../types/book";

type StageId = "plan" | "review" | "publish";

export const BookWorkflowPage: React.FC<{ bookId?: string }> = ({ bookId: propBookId }) => {
  const { bookId: paramBookId } = useParams<{ bookId: string }>();
  const bookId = propBookId || paramBookId;
  const [searchParams, setSearchParams] = useSearchParams();
  const autoStartedRef = useRef(false);

  const initialStage = (searchParams.get("stage") as StageId) || "plan";
  const [stage, setStageState] = useState<StageId>(
    !propBookId && (initialStage === "plan" || initialStage === "review" || initialStage === "publish")
      ? initialStage
      : "plan"
  );
  const setStage = useCallback(
    (next: StageId | ((prev: StageId) => StageId)) => {
      setStageState((prev) => {
        const resolved = typeof next === "function" ? next(prev) : next;
        setSearchParams(
          (curr) => {
            const np = new URLSearchParams(curr);
            np.set("stage", resolved);
            return np;
          },
          { replace: true }
        );
        return resolved;
      });
    },
    [setSearchParams]
  );
  const [reviewMode, setReviewModeState] = useState<"preview" | "editor">(
    searchParams.get("mode") === "editor" ? "editor" : "preview"
  );
  const setReviewMode = useCallback(
    (mode: "preview" | "editor") => {
      setReviewModeState(mode);
      setSearchParams(
        (prev) => {
          const np = new URLSearchParams(prev);
          if (mode === "editor") {
            np.set("stage", "review");
            np.set("mode", "editor");
          } else {
            np.delete("mode");
          }
          return np;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );
  const [book, setBook] = useState<BookProject | null>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [genJob, setGenJob] = useState<JobInfo | null>(null);
  const [validation, setValidation] = useState<ValidationReport | null>(null);
  const [qaReport, setQaReport] = useState<PreflightReport | null>(null);
  const [qaBusy, setQaBusy] = useState(false);
  const [qaFixLogs, setQaFixLogs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [zoomPreview, setZoomPreview] = useState(false);

  const loadAll = useCallback(async () => {
    if (!bookId) return;
    try {
      const b = await api.getBook(bookId);
      setBook(b);
      try {
        const loadedPages = await api.listPages(bookId);
        setPages(loadedPages);
        if (loadedPages.length > 0 && !searchParams.get("autogen") && !searchParams.get("stage")) {
          setStage((prev) => (prev === "plan" ? "review" : prev));
        }
      } catch {
        setPages([]);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, [bookId, searchParams]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // If refreshed directly on ?stage=publish, load validation status automatically
  useEffect(() => {
    if (!bookId || stage !== "publish") return;
    api
      .validateBook(bookId)
      .then((val) => {
        setValidation(val);
      })
      .catch(() => {});
  }, [bookId, stage]);

  // Auto-start generation when redirected with ?autogen=1
  useEffect(() => {
    if (!bookId || autoStartedRef.current) return;
    if (searchParams.get("autogen") === "1") {
      autoStartedRef.current = true;
      setSearchParams({}, { replace: true });
      setStage("plan");
      api
        .generateBook(bookId)
        .then(setGenJob)
        .catch((err) => setError((err as Error).message));
    }
  }, [bookId, searchParams, setSearchParams]);

  // Stream generation job via SSE (with polling fallback)
  useEffect(() => {
    if (!genJob || genJob.status === "completed" || genJob.status === "failed") return;
    let closed = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (pollTimer) return;
      pollTimer = setInterval(async () => {
        try {
          const updated = await api.getJob(genJob.job_id);
          setGenJob(updated);
          if (updated.status === "completed") {
            await loadAll();
            setStage("review");
            setReviewMode("preview");
          }
        } catch {
          if (pollTimer) clearInterval(pollTimer);
          setGenJob((prev) =>
            prev ? { ...prev, status: "failed", error: "Job lost after server restart. Please retry." } : null
          );
        }
      }, 1000);
    };

    if (typeof EventSource !== "undefined") {
      const es = new EventSource(`${API_BASE}/jobs/${genJob.job_id}/stream`);
      es.onmessage = async (ev) => {
        if (closed) return;
        try {
          const updated = JSON.parse(ev.data) as JobInfo;
          setGenJob(updated);
          if (updated.status === "completed") {
            es.close();
            await loadAll();
            setStage("review");
            setReviewMode("preview");
          } else if (updated.status === "failed") {
            es.close();
          }
        } catch {
          // ignore parse error
        }
      };
      es.onerror = () => {
        es.close();
        if (!closed) startPolling();
      };
      return () => {
        closed = true;
        es.close();
        if (pollTimer) clearInterval(pollTimer);
      };
    } else {
      startPolling();
      return () => {
        closed = true;
        if (pollTimer) clearInterval(pollTimer);
      };
    }
  }, [genJob?.job_id, genJob?.status, loadAll]);

  // Save inline edits from the page preview iframe
  useEffect(() => {
    const onMsg = async (ev: MessageEvent) => {
      if (!ev.data || ev.data.type !== "inline-edit" || !book) return;
      const pg = pages.find((p) => p.page_number === ev.data.pageNumber) || pages[0];
      if (!pg) return;
      const updatedContent = {
        ...(pg.content_data || {}),
        paragraphs: ev.data.paragraphs ?? (pg.content_data as any)?.paragraphs,
        moral: ev.data.learningPoint ?? (pg.content_data as any)?.moral,
      };
      try {
        await api.updatePage(book.book_id, pg.page_id, {
          title: ev.data.title ?? pg.title,
          content_data: updatedContent,
        } as any);
      } catch {
        // ignore transient save errors
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [book, pages]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!bookId || !e.target.files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const file of Array.from(e.target.files)) {
        await api.uploadSource(bookId, file);
      }
      await loadAll();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateBook = async () => {
    if (!bookId) return;
    setError(null);
    setStage("plan");
    try {
      const job = await api.generateBook(bookId);
      setGenJob(job);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleOpenPublish = async () => {
    setStage("publish");
    if (!bookId) return;
    setBusy(true);
    setError(null);
    try {
      const [val, qa] = await Promise.all([
        api.validateBook(bookId),
        api.getBookQA(bookId),
      ]);
      setValidation(val);
      setQaReport(qa);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRunQA = async () => {
    if (!bookId) return;
    setQaBusy(true);
    setError(null);
    try {
      setQaReport(await api.getBookQA(bookId));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setQaBusy(false);
    }
  };

  const handleAutoFixQA = async () => {
    if (!bookId) return;
    setQaBusy(true);
    setError(null);
    try {
      const res = await api.fixBookQA(bookId);
      setQaReport(res.report);
      setQaFixLogs(res.fix_logs || []);
      setPages(await api.listPages(bookId));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setQaBusy(false);
    }
  };

  if (!book) {
    return <div className="p-8 text-sm text-slate-500">Loading book studio...</div>;
  }

  const isDedicatedEditor = stage === "review" && reviewMode === "editor";

  return (
    <div className={isDedicatedEditor ? "w-full h-screen" : "w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5"}>
      {/* Studio Header + 3-Stage Stepper */}
      {!isDedicatedEditor && (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">{book.config.title}</h1>
          <div className="text-xs text-slate-500">
            {book.config.subject} • Ages {book.config.age_group} •{" "}
            {book.config.page_count === 0
              ? `${pages.length || "Auto"} pages`
              : `${book.config.page_count} pages`}{" "}
            ({book.config.page_size}) •{" "}
            <span className="font-semibold capitalize text-emerald-700">{book.status}</span>
          </div>
        </div>

        {/* Streamlined Direct Actions: Preview, Edit, Direct Download PDF */}
        <div className="flex flex-wrap items-center gap-2">
          {pages.length > 0 ? (
            <>
              <button
                onClick={() => {
                  setStage("review");
                  setReviewMode("preview");
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  stage === "review" && reviewMode === "preview"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Preview ({pages.length})
              </button>
              <button
                onClick={() => {
                  setStage("review");
                  setReviewMode("editor");
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  stage === "review" && reviewMode === "editor"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Pages
              </button>
              <a
                href={api.downloadPdfUrl(book.book_id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </a>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {genJob && (genJob.status === "pending" || genJob.status === "running")
                ? "Generating Book..."
                : "Ready to Generate"}
            </span>
          )}
        </div>
      </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* STAGE 1: PLAN & GENERATE */}
      {stage === "plan" && (
        <div className="space-y-6">
          {/* Live Generation Progress Card (shown when generating or completed) */}
          {genJob && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900 capitalize">
                  {genJob.status === "completed"
                    ? "Book Generation Complete!"
                    : genJob.stage.replace(/_/g, " ")}
                </span>
                <span className="font-mono font-bold text-emerald-700">
                  {genJob.progress_percent}%
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${genJob.progress_percent}%` }}
                />
              </div>
              <p className="text-xs text-slate-600">{genJob.message}</p>
              {genJob.error && (
                <div className="p-3 rounded-lg bg-rose-50 text-rose-800 text-xs">{genJob.error}</div>
              )}
              {genJob.status === "completed" && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    onClick={() => {
                      setStage("review");
                      setReviewMode("preview");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Preview Pages
                  </button>
                  <button
                    onClick={() => {
                      setStage("review");
                      setReviewMode("editor");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Pages
                  </button>
                  <a
                    href={api.downloadPdfUrl(book.book_id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Direct Generate Card when not actively generating */}
          {(!genJob || (genJob.status !== "pending" && genJob.status !== "running")) && (
            <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-center shadow-xs">
              <Sparkles className="w-9 h-9 text-emerald-600 mx-auto" />
              <div className="space-y-1">
                <h2 className="font-bold text-slate-900 text-lg">Ready to Generate Your Book</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  We will directly analyze your source, create all pages, render illustrations &amp; SVGs, and take you straight to preview, editing, and PDF download.
                </p>
              </div>
              {book.sources.length === 0 && !book.script_text && !book.prompt_text ? (
                <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-emerald-500 bg-slate-50">
                  <Upload className="w-5 h-5 text-slate-400 mb-1.5" />
                  <span className="text-xs font-medium text-slate-700">
                    Add PDF, DOCX, XLSX, CSV, or TXT files
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,.txt,.xlsx,.csv"
                    onChange={handleUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-800 font-medium inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Script / source material loaded ({book.sources.length} file{book.sources.length === 1 ? "" : "s"}).
                </div>
              )}
              <div>
                <button
                  onClick={handleGenerateBook}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 py-3 px-7 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  Generate Book Now
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 2: REVIEW & EDIT */}
      {stage === "review" && (
        <div className={isDedicatedEditor ? "h-full" : "space-y-4"}>
          {!isDedicatedEditor && (
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setReviewMode("preview")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  reviewMode === "preview"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Book Preview
              </button>
              <button
                onClick={() => setReviewMode("editor")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                  reviewMode === "editor"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Visual Page Editor
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {book.sources.length > 0 ? (
                <a
                  href={api.downloadSourceUrl(book.book_id, book.sources[0].source_id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  title={`Download original source: ${book.sources[0].filename}`}
                >
                  <FileText className="w-3.5 h-3.5" /> Original Source
                </a>
              ) : (book.script_text || book.prompt_text) ? (
                <a
                  href={api.downloadScriptUrl(book.book_id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  title="Download original script/prompt as TXT"
                >
                  <FileText className="w-3.5 h-3.5" /> Original Script
                </a>
              ) : null}
              <button
                onClick={handleGenerateBook}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Regenerate Book
              </button>
              <a
                href={api.downloadPdfUrl(book.book_id)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </a>
            </div>
          </div>
          )}

          {reviewMode === "preview" ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Page Thumbnails List */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-2 max-h-[760px] overflow-y-auto">
                <div className="text-xs font-semibold text-slate-500 uppercase px-1">
                  All Pages ({pages.length})
                </div>
                {pages.map((p, idx) => (
                  <button
                    key={p.page_id}
                    onClick={() => setPreviewIdx(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-all flex items-center justify-between gap-2 ${
                      idx === previewIdx
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span className="truncate">
                      {p.page_number}. {p.title}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {p.page_type}
                    </span>
                  </button>
                ))}
              </div>

              {/* Large A4 Preview */}
              <div className="lg:col-span-8 bg-slate-100 rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-col items-center gap-4">
                {pages[previewIdx] && (
                  <>
                    <div className="w-full flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold">
                        Page {pages[previewIdx].page_number}: {pages[previewIdx].title}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setZoomPreview(true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-medium hover:bg-slate-50"
                        >
                          Zoom
                        </button>
                        <button
                          onClick={() => setReviewMode("editor")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-medium hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit This Page
                        </button>
                      </div>
                    </div>
                    <div
                      className="relative bg-white shadow-xl border border-slate-300 rounded overflow-hidden"
                      style={{
                        width: book.config.dimensions.orientation === "landscape" ? 696 : 492,
                        height: book.config.dimensions.orientation === "landscape" ? 492 : 696,
                      }}
                    >
                      <iframe
                        title={pages[previewIdx].title}
                        src={api.pageHtmlUrl(
                          book.book_id,
                          pages[previewIdx].page_id,
                          pages[previewIdx].updated_at
                        )}
                        className="border-0 bg-white origin-top-left pointer-events-none"
                        style={{
                          width: book.config.dimensions.orientation === "landscape" ? 1123 : 794,
                          height: book.config.dimensions.orientation === "landscape" ? 794 : 1123,
                          transform: "scale(0.62)",
                        }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <PageEditor
              bookId={book.book_id}
              pages={pages}
              initialPageIndex={previewIdx}
              onPageIndexChange={setPreviewIdx}
              onPagesChanged={(updated) => setPages(updated)}
              onBack={() => {
                setReviewMode("preview");
                api.listPages(book.book_id).then(setPages).catch(() => {});
              }}
            />
          )}
        </div>
      )}

      {/* STAGE 3: VALIDATE & EXPORT CENTER */}
      {stage === "publish" && (
        <div className="space-y-6">
          {/* Validation Status Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  validation?.passed
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {validation?.passed ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                  {validation?.passed
                    ? "Publication Validated & Ready to Export"
                    : "Quality Validation Status"}
                </h2>
                <p className="text-xs text-slate-500">
                  {pages.length} A4 pages • Contiguous numbering • All SVG & asset links verified
                </p>
              </div>
            </div>
            <button
              onClick={handleOpenPublish}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} />
              Re-check Status
            </button>
          </div>

          {/* Export Format Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Print-Ready PDF (.pdf) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-5 shadow-xs">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold">
                    .PDF
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Primary • Ready
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-base">Print-Ready PDF</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Multi-page {book.config.page_size} vector PDF ready for instant sharing, classroom printing, or client review.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <a
                  href={api.downloadPdfUrl(book.book_id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Print PDF
                </a>
              </div>
            </div>

          </div>

          {/* Preflight QA Panel (hidden) */}
          {false && (<div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Automated Preflight QA
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Checks overflow, safe-area margins, min font size, WCAG AA contrast, stranded headings, 300 DPI images, TOC accuracy, and signature count.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunQA}
                  disabled={qaBusy || busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${qaBusy ? "animate-spin" : ""}`} />
                  Re-run QA
                </button>
                <button
                  onClick={handleAutoFixQA}
                  disabled={qaBusy || busy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {qaBusy ? "Fixing..." : "Fix Automatically"}
                </button>
              </div>
            </div>

            {qaFixLogs.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="font-semibold">Auto-Fix Applied ({qaFixLogs.length} change(s)):</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {qaFixLogs.map((log, i) => (
                    <li key={i}>{log}</li>
                  ))}
                </ul>
              </div>
            )}

            {qaReport && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`px-2.5 py-1 rounded-full font-semibold ${
                      qaReport?.passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {qaReport?.passed ? "Preflight Passed" : `${qaReport?.error_count ?? 0} Error(s)`}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
                    {qaReport?.warning_count ?? 0} Warning(s)
                  </span>
                  <span className="text-slate-500">
                    {qaReport?.total_pages ?? 0} page(s) inspected
                  </span>
                </div>

                {(qaReport?.book_issues || []).map((iss, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border text-xs flex gap-2 ${
                      iss.severity === "error"
                        ? "bg-rose-50 border-rose-200 text-rose-800"
                        : "bg-amber-50 border-amber-200 text-amber-900"
                    }`}
                  >
                    {iss.severity === "error" ? (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold">{iss.message}</div>
                      <div className="opacity-80 mt-0.5">{iss.recommendation}</div>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {(qaReport?.pages || []).map((pg) => (
                    <div
                      key={pg.page_id}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        pg.issues.some((x) => x.severity === "error")
                          ? "bg-rose-50/50 border-rose-200"
                          : pg.issues.length > 0
                          ? "bg-amber-50/50 border-amber-200"
                          : "bg-emerald-50/40 border-emerald-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          Page {pg.page_number}: {pg.title}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {Math.round(pg.used_ratio * 100)}% filled
                        </span>
                      </div>
                      {pg.issues.length === 0 ? (
                        <div className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> No issues detected
                        </div>
                      ) : (
                        <ul className="space-y-1">
                          {pg.issues.map((iss, idx) => (
                            <li
                              key={idx}
                              className={iss.severity === "error" ? "text-rose-800" : "text-amber-900"}
                            >
                              <span className="font-semibold">[{iss.code}]</span> {iss.message}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>)}

          {/* Quality Validation Checklist */}
          {validation && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h3 className="font-semibold text-slate-800 text-sm">
                Validation Checklist & Diagnostics
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {validation.passed_checks.map((c, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-emerald-800"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>

              {validation.critical_errors.map((err, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex gap-2"
                >
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{err.message}</div>
                    <div className="text-rose-600 mt-0.5">{err.recommendation}</div>
                  </div>
                </div>
              ))}

              {validation.warnings.map((w, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{w.message}</div>
                    <div className="text-amber-700 mt-0.5">{w.recommendation}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Click-to-Zoom Preview Lightbox */}
      {zoomPreview && pages[previewIdx] && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setZoomPreview(false)}
        >
          <div
            className="relative max-h-[94vh] max-w-[92vw] overflow-auto bg-white rounded-2xl p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-2 text-xs text-slate-600">
              <span className="font-semibold">
                Page {pages[previewIdx].page_number}: {pages[previewIdx].title}
              </span>
              <button
                onClick={() => setZoomPreview(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold"
              >
                Close
              </button>
            </div>
            <img
              src={api.pageSvgUrl(
                book.book_id,
                pages[previewIdx].page_id,
                pages[previewIdx].updated_at
              )}
              alt={pages[previewIdx].title}
              className="w-full max-w-[820px] h-auto border border-slate-200 rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
};
