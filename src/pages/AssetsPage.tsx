import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, Trash2, Upload, X, ZoomIn } from "lucide-react";
import { api, API_BASE } from "../services/api";
import { useBookStore } from "../stores/useBookStore";

interface AssetItem {
  asset_id: string;
  filename: string;
  asset_type: string;
  source: string;
  relative_path: string;
  prompt?: string;
}

export const AssetsPage: React.FC = () => {
  const { books, fetchBooks } = useBookStore();
  const [selectedBookId, setSelectedBookId] = useState<string>("");
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [zoomedAsset, setZoomedAsset] = useState<AssetItem | null>(null);
  const [prompt, setPrompt] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    if (!selectedBookId && books.length > 0) {
      setSelectedBookId(books[0].book_id);
    }
  }, [books, selectedBookId]);

  const loadAssets = useCallback(() => {
    if (!selectedBookId) return;
    api
      .listAssets(selectedBookId)
      .then(setAssets)
      .catch(() => setAssets([]));
  }, [selectedBookId]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookId || !prompt.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.generateAsset(selectedBookId, prompt.trim(), "illustration");
      setPrompt("");
      loadAssets();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedBookId || !e.target.files?.length) return;
    setBusy(true);
    setError(null);
    try {
      await api.uploadAsset(selectedBookId, e.target.files[0]);
      loadAssets();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (assetId: string) => {
    if (!selectedBookId) return;
    await api.deleteAsset(selectedBookId, assetId);
    loadAssets();
  };

  const filteredAssets = assets.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.filename.toLowerCase().includes(q) ||
      a.asset_type.toLowerCase().includes(q) ||
      a.source.toLowerCase().includes(q) ||
      (a.prompt && a.prompt.toLowerCase().includes(q))
    );
  });

  return (
    <div className="w-full lg:h-full lg:overflow-hidden flex flex-col px-4 sm:px-6 lg:px-8 py-5 sm:py-6 gap-5">
      {/* Fixed Header & Search/Generate Bar */}
      <div className="shrink-0 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Asset Library</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Click any asset to zoom in, generate Cloudflare FLUX illustrations, or upload custom artwork.
            </p>
          </div>
          {books.length > 0 && (
            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {books.map((b) => (
                <option key={b.book_id} value={b.book_id}>
                  {b.config.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {selectedBookId && (
          <div className="bg-white/95 rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center">
            <div className="relative sm:w-64 shrink-0">
              <ZoomIn className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <form onSubmit={handleGenerate} className="flex-1 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe a children's book illustration to generate with Cloudflare FLUX..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={busy || !prompt.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-medium shadow-xs disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {busy ? "Generating..." : "Generate AI Illustration"}
              </button>
            </form>

            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              <span>Upload Image/SVG</span>
              <input type="file" accept=".svg,.png,.jpg,.jpeg" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Scrollable Asset Cards Grid */}
      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-1 pb-4">
        {filteredAssets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {assets.length === 0
              ? "No assets found for this project yet. Generate a book or upload an image above."
              : "No assets match your search query."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredAssets.map((a) => (
            <div key={a.asset_id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div
                onClick={() => setZoomedAsset(a)}
                className="group relative h-48 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center overflow-hidden p-2 cursor-zoom-in"
              >
                <img
                  src={`${API_BASE}/books/${selectedBookId}/assets/${a.asset_id}/file`}
                  alt={a.filename}
                  className="max-h-full max-w-full object-contain rounded-lg transition-transform group-hover:scale-105"
                />
                <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 truncate">{a.filename}</div>
                  <div className="text-slate-500 capitalize">
                    {a.asset_type} • {a.source.replace(/_/g, " ")}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(a.asset_id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                  title="Delete asset"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            ))}
          </div>
        )}
      </div>

      {/* Click-to-Zoom Lightbox Modal */}
      {zoomedAsset && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomedAsset(null)}
        >
          <div
            className="relative bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 text-sm truncate">
                  {zoomedAsset.filename}
                </div>
                <div className="text-xs text-slate-500 capitalize">
                  {zoomedAsset.asset_type} • {zoomedAsset.source.replace(/_/g, " ")}
                </div>
              </div>
              <button
                onClick={() => setZoomedAsset(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-6 flex items-center justify-center">
              <img
                src={`${API_BASE}/books/${selectedBookId}/assets/${zoomedAsset.asset_id}/file`}
                alt={zoomedAsset.filename}
                className="max-h-[72vh] w-auto object-contain rounded-lg shadow-md bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
