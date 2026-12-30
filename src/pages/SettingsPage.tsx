import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "../services/api";
import type { ProviderInfo } from "../types/book";

export const SettingsPage: React.FC = () => {
  const [textProviders, setTextProviders] = useState<ProviderInfo[]>([]);
  const [imageProviders, setImageProviders] = useState<ProviderInfo[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProviders()
      .then((res) => {
        setTextProviders(res.text_providers);
        setImageProviders(res.image_providers);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Application Settings</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          AI provider configuration status (credentials are read securely from backend environment variables).
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">Text & Planning AI Providers</h2>
        <div className="divide-y divide-slate-100">
          {textProviders.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs text-slate-500">Default model: {p.default_model}</div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  p.configured
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {p.configured ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Configured
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" /> Not Set
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">Illustration & Image Providers</h2>
        <div className="divide-y divide-slate-100">
          {imageProviders.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{p.name}</div>
                <div className="text-xs text-slate-500">Default model: {p.default_model}</div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  p.configured
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {p.configured ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Available
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" /> Not Set
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
};
