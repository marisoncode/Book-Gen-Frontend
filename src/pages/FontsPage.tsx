import React, { useEffect, useState } from "react";
import { api } from "../services/api";

export const FontsPage: React.FC = () => {
  const [fonts, setFonts] = useState<Array<Record<string, string>>>([]);

  useEffect(() => {
    api.listFonts().then(setFonts).catch(() => {});
  }, []);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Font Library</h1>
        <p className="text-sm text-slate-500 mt-1">
          Legally distributable and Windows/Illustrator-safe typefaces for educational publishing.
        </p>
      </div>

      <div className="space-y-3">
        {fonts.map((f) => (
          <div key={f.family} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-lg font-bold" style={{ fontFamily: f.family }}>
                {f.sample}
              </div>
              <div className="text-xs text-slate-500">
                {f.family} • {f.category} • {f.license}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              Illustrator Safe: {f.illustrator_safe}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
