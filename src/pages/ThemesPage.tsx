import React, { useEffect, useState } from "react";
import { CheckCircle2, Palette } from "lucide-react";
import { api } from "../services/api";
import { useBookStore } from "../stores/useBookStore";

export const ThemesPage: React.FC = () => {
  const { books, fetchBooks } = useBookStore();
  const [themes, setThemes] = useState<Array<Record<string, string>>>([]);
  const [borders, setBorders] = useState<Array<Record<string, string>>>([]);
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [appliedThemeId, setAppliedThemeId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchBooks();
    api.listThemes().then(setThemes).catch(() => {});
    api.listBorders().then(setBorders).catch(() => {});
  }, [fetchBooks]);

  useEffect(() => {
    if (!selectedBookId && books.length > 0) {
      setSelectedBookId(books[0].book_id);
      setAppliedThemeId(books[0].config.theme_id);
    }
  }, [books, selectedBookId]);

  const handleApplyTheme = async (themeId: string) => {
    if (!selectedBookId) return;
    setBusy(true);
    try {
      await api.applyTheme(selectedBookId, themeId);
      setAppliedThemeId(themeId);
      await fetchBooks();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Templates & Design Themes</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Apply consistent educational workbook palettes, typography, and border styles to any book project.
          </p>
        </div>
        {books.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Target Book:</span>
            <select
              value={selectedBookId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedBookId(id);
                const found = books.find((b) => b.book_id === id);
                setAppliedThemeId(found?.config.theme_id || null);
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {books.map((b) => (
                <option key={b.book_id} value={b.book_id}>
                  {b.config.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {themes.map((t) => {
          const isApplied = appliedThemeId === t.theme_id;
          return (
            <div
              key={t.theme_id}
              className={`bg-white rounded-2xl border p-5 space-y-4 transition-all ${
                isApplied ? "border-emerald-600 ring-1 ring-emerald-600" : "border-slate-200"
              }`}
            >
              <div
                className="h-20 rounded-xl p-3 flex flex-col justify-between border border-slate-100"
                style={{ backgroundColor: t.surface_color || "#F8FAFC" }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                    style={{ backgroundColor: t.primary_color }}
                  >
                    Header
                  </span>
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: t.secondary_color }}
                  />
                </div>
                <div className="text-xs font-bold truncate" style={{ color: t.primary_color }}>
                  {t.name}
                </div>
              </div>

              <div className="space-y-1">
                <div className="font-semibold text-sm text-slate-900">{t.name}</div>
                <div className="text-xs text-slate-500">
                  Fonts: {t.heading_font} / {t.body_font}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-5 h-5 rounded-md border border-slate-200"
                    style={{ backgroundColor: t.primary_color }}
                    title={`Primary: ${t.primary_color}`}
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-slate-200"
                    style={{ backgroundColor: t.secondary_color }}
                    title={`Secondary: ${t.secondary_color}`}
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-slate-200"
                    style={{ backgroundColor: t.accent_color }}
                    title={`Accent: ${t.accent_color}`}
                  />
                </div>

                {selectedBookId && (
                  <button
                    onClick={() => handleApplyTheme(t.theme_id)}
                    disabled={busy || isApplied}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      isApplied
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </>
                    ) : (
                      <>
                        <Palette className="w-3.5 h-3.5" /> Apply
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">Reusable Page Border Styles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {borders.map((b) => (
            <div key={b.id} className="p-4 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="font-semibold text-slate-800">{b.name}</div>
              <div className="text-slate-500">{b.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
