import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FilePlus2,
  FileOutput,
  Palette,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { useBookStore } from "../stores/useBookStore";
import { api } from "../services/api";

export const DashboardPage: React.FC = () => {
  const { books, loading, error, fetchBooks, deleteBook } = useBookStore();
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "ready" | "exported" | "draft">("all");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const handleDuplicate = async (bookId: string) => {
    await api.duplicateBook(bookId);
    await fetchBooks();
  };

  const handleRenameSubmit = async (book: typeof books[number]) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    await api.updateBook(book.book_id, {
      config: { ...book.config, title: renameValue.trim() },
    });
    setRenamingId(null);
    await fetchBooks();
  };

  useEffect(() => {
    fetchBooks();
    api
      .health()
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, [fetchBooks]);

  const exportedCount = books.filter((b) => b.last_export_path).length;
  const readyCount = books.filter(
    (b) => b.status === "ready" || b.status === "validated" || b.status === "exported"
  ).length;

  const filteredBooks = books.filter((b) => {
    const matchesSearch =
      !searchQuery.trim() ||
      b.config.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.config.subject.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === "exported") return b.status === "exported";
    if (statusFilter === "ready") return b.status === "ready" || b.status === "validated";
    if (statusFilter === "draft") return b.status === "draft" || b.status === "analyzed" || b.status === "outlined";
    return true;
  });

  return (
    <div className="w-full lg:h-full lg:overflow-hidden flex flex-col px-4 sm:px-6 lg:px-8 py-5 sm:py-6 gap-5">
      <div className="shrink-0 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            AI Educational Book Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Transform prompts, scripts, or documents into print-ready PDFs &amp; editable Adobe Illustrator books.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
              apiStatus === "online"
                ? "bg-emerald-100 text-emerald-800"
                : apiStatus === "offline"
                ? "bg-rose-100 text-rose-800"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                apiStatus === "online"
                  ? "bg-emerald-500"
                  : apiStatus === "offline"
                  ? "bg-rose-500"
                  : "bg-slate-400"
              }`}
            />
            Backend {apiStatus}
          </span>
          <Link
            to="/create"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium shadow-xs transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
            Create New Book
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-slate-500 text-xs font-medium uppercase tracking-wide">Total Books</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{books.length}</div>
          </div>
          <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-slate-500 text-xs font-medium uppercase tracking-wide">Ready / Validated</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{readyCount}</div>
          </div>
          <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-slate-500 text-xs font-medium uppercase tracking-wide">Recent Exports</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{exportedCount}</div>
          </div>
          <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <FileOutput className="w-4 h-4" />
          </span>
        </div>
        <Link
          to="/templates"
          className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between hover:border-emerald-400 transition-colors"
        >
          <div>
            <div className="text-slate-500 text-xs font-medium uppercase tracking-wide">Templates &amp; Themes</div>
            <div className="text-sm font-semibold text-emerald-700 mt-2 flex items-center gap-1">
              Browse Themes <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </span>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <h2 className="font-bold text-slate-800 text-base sm:text-lg">
            Recent Book Projects ({filteredBooks.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books..."
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs">
              {(["all", "ready", "exported", "draft"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-colors ${
                    statusFilter === f
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-1 pb-2">

        {books.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-slate-600 font-medium">No book projects yet</div>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Start by creating a new educational book from a prompt, pasted script, or uploaded PDF/DOCX/TXT document.
            </p>
            <Link
              to="/create"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
            >
              <FilePlus2 className="w-4 h-4" />
              Create First Book
            </Link>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No books match your current search or filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredBooks.map((book) => {
              const targetStage =
                book.status === "exported"
                  ? "publish"
                  : book.status === "ready" || book.status === "validated" || book.page_ids.length > 0
                  ? "review"
                  : "plan";
              const targetUrl = `/books/${book.book_id}/workflow?stage=${targetStage}`;
              const actionLabel =
                targetStage === "publish"
                  ? "View & Export"
                  : targetStage === "review"
                  ? "View & Edit"
                  : "Continue Setup";
              const accentColor = book.config.primary_color || "#1B7F5C";

              return (
                <div
                  key={book.book_id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all p-4 flex flex-col justify-between gap-4"
                  style={{ borderTopWidth: "3px", borderTopColor: accentColor }}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${accentColor}16`,
                            color: accentColor,
                          }}
                        >
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          {renamingId === book.book_id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleRenameSubmit(book);
                              }}
                            >
                              <input
                                type="text"
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onBlur={() => handleRenameSubmit(book)}
                                className="w-full rounded border border-emerald-500 px-2 py-0.5 text-sm font-semibold"
                              />
                            </form>
                          ) : (
                            <Link
                              to={targetUrl}
                              className="font-semibold text-sm text-slate-900 hover:text-emerald-700 block truncate"
                              title={book.config.title}
                            >
                              {book.config.title}
                            </Link>
                          )}
                          <div className="text-[11px] text-slate-500 truncate">
                            {book.config.subject} • Age {book.config.age_group}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-md capitalize shrink-0 ${
                          book.status === "exported"
                            ? "bg-slate-100 text-slate-700"
                            : book.status === "ready" || book.status === "validated"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {book.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>
                        {book.config.page_count === 0
                          ? `${book.page_ids.length || "Auto"} pages`
                          : `${book.config.page_count} pages`}{" "}
                        ({book.config.page_size})
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="w-3 h-3" />
                        {new Date(book.updated_at).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      to={targetUrl}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      {actionLabel}
                    </Link>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setRenamingId(book.book_id);
                          setRenameValue(book.config.title);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        title="Rename book"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(book.book_id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50"
                        title="Duplicate book"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteBook(book.book_id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
