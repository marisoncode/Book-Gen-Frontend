import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { api } from "../services/api";
import type { BookConfig } from "../types/book";

interface LiveReplicaPreviewProps {
  config: BookConfig;
}

export const LiveReplicaPreview: React.FC<LiveReplicaPreviewProps> = ({ config }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reqIdRef = useRef<number>(0);
  const [html, setHtml] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string | null>(null);
  const [scale, setScale] = useState<number>(0.55);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);

  const isLandscape = config.dimensions?.orientation === "landscape";
  const pageW = isLandscape ? 1123 : 794; // True A4 @ 96dpi
  const pageH = isLandscape ? 794 : 1123;

  // Measure preview pane and compute exact fit-to-box scale
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const recalc = () => {
      const availW = Math.max(200, el.clientWidth - 24);
      const availH = Math.max(200, el.clientHeight - 48);
      const fit = Math.min(availW / pageW, availH / pageH, 1.0);
      setScale(Math.max(0.28, Number(fit.toFixed(3))));
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pageW, pageH]);

  // Serialize full config so any nested click (typography, borders, card/badge/strip/logo) always triggers a fresh render
  const configKey = JSON.stringify(config);

  // Debounced fetch with strict request-ID guard so rapid clicks NEVER revert to an older response
  useEffect(() => {
    let active = true;
    const myId = ++reqIdRef.current;
    const t = setTimeout(async () => {
      setLoading(true);
      setErr(null);
      try {
        const res = await api.previewHtml(config);
        if (active && reqIdRef.current === myId) {
          setHtml(res.html);
        }
      } catch (e) {
        if (active && reqIdRef.current === myId) {
          setErr((e as Error).message || "Preview unavailable");
        }
      } finally {
        if (active && reqIdRef.current === myId) {
          setLoading(false);
        }
      }
    }, 120);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [configKey]);

  return (
    <div
      ref={containerRef}
      className="hidden lg:flex lg:w-1/2 lg:h-full flex-col items-center justify-center bg-slate-200/70 rounded-2xl border border-slate-300 p-3 overflow-hidden relative"
    >
      <div className="w-full flex items-center justify-between px-1 mb-2 shrink-0">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          <span>
            Live {config.page_size} {config.dimensions?.orientation} Replica • {Math.round(scale * 100)}%
          </span>
          {loading && (
            <span className="inline-block w-3 h-3 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
          )}
        </div>
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          disabled={!html}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 shadow-xs"
        >
          <span>⤢</span> Full Size (100%)
        </button>
      </div>

      {err ? (
        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {err}
        </div>
      ) : (
        <div
          className="relative shadow-2xl rounded-sm overflow-hidden bg-white border border-slate-300 shrink-0"
          style={{
            width: `${Math.round(pageW * scale)}px`,
            height: `${Math.round(pageH * scale)}px`,
          }}
        >
          {html ? (
            <iframe
              title="Live PDF Replica Preview"
              srcDoc={html}
              style={{
                width: `${pageW}px`,
                height: `${pageH}px`,
                border: "none",
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                pointerEvents: "none",
                background: "#FFFFFF",
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
              Loading exact PDF replica...
            </div>
          )}
        </div>
      )}

      {zoomOpen && html && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 max-h-[95vh] max-w-[95vw] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 shrink-0">
              <span className="text-xs font-bold text-slate-800">
                Exact 100% A4 Output Replica ({config.page_size} {config.dimensions?.orientation})
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>
            <div className="overflow-auto p-4 flex justify-center">
              <iframe
                title="Full Size A4 Replica"
                srcDoc={html}
                className="bg-white shadow-xl border border-slate-300 shrink-0"
                style={{ width: `${pageW}px`, height: `${pageH}px`, border: "none" }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
