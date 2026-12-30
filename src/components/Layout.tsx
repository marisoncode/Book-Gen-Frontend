import React, { useState } from "react";
import { Link, NavLink, Outlet, useSearchParams } from "react-router-dom";
import {
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  Menu,
  Palette,
  Settings,
  Sparkles,
  Type,
  UploadCloud,
  X,
} from "lucide-react";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/create", label: "Create New Book", icon: FilePlus2 },
  { to: "/assets", label: "Asset Library", icon: FolderOpen },
  { to: "/templates", label: "Templates & Themes", icon: Palette },
  { to: "/fonts", label: "Font Library", icon: Type },
  { to: "/settings", label: "Settings", icon: Settings },
];

export const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const isEditorFocus = searchParams.get("mode") === "editor";

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white/95 backdrop-blur border-r border-slate-200/80">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-400 shrink-0" />
      <Link
        to="/"
        onClick={() => setMobileOpen(false)}
        className="px-5 py-6 border-b border-slate-100 flex flex-col items-start gap-2.5 bg-white"
      >
        <img
          src="/miway-logo.png"
          alt="MI WAY — Multiple Intelligence Way"
          className="h-16 w-full max-w-[230px] object-contain object-left"
        />
        <span className="text-xs sm:text-sm font-bold tracking-wide uppercase text-slate-600">
          AI Educational Book Studio
        </span>
      </Link>

      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-xl bg-gradient-to-br from-emerald-50 to-slate-50 border border-emerald-200/70 text-xs text-slate-600 space-y-1.5">
        <div className="flex items-center gap-2 text-emerald-700 font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>MI WAY Studio v1.0</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
          <span>InDesign &amp; Illustrator Ready</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-slate-50 text-slate-900 font-sans">
      {/* Mobile / Tablet Top Header */}
      {!isEditorFocus && (
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/miway-logo.png"
            alt="MI WAY"
            className="h-11 sm:h-12 w-auto object-contain"
          />
          <span className="hidden sm:inline text-xs font-bold tracking-wide uppercase text-slate-600">
            AI Educational Book Studio
          </span>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>
      )}

      {/* Mobile Drawer Overlay */}
      {!isEditorFocus && mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-50 shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      {!isEditorFocus && (
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 min-h-0 flex flex-col lg:overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};
