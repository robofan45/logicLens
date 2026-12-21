import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { BookOpen, ChevronLeft, ChevronRight, Cpu, History, Home } from "lucide-react";
import { useBackend } from "../lib/useBackend";
import iconUrl from "../../assets/icon.svg";
import { STANDALONE } from "../lib/runtime";

const NAV = [
  { path: "/", label: "Home", icon: <Home size={18} aria-hidden /> },
  { path: "/analyzer", label: "Analyzer", icon: <Cpu size={18} aria-hidden /> },
  { path: "/history", label: "History", icon: <History size={18} aria-hidden /> },
  { path: "/docs", label: "Docs", icon: <BookOpen size={18} aria-hidden /> },
];

function ServerStatus({ collapsed }: { collapsed: boolean }) {
  const b = useBackend();
  const color = b.status === "online" ? "bg-emerald-400" : b.status === "offline" ? "bg-slate-500" : "bg-amber-400";
  const text =
    b.status === "online"
      ? `Server online${b.meta ? ` · vision ${b.meta.engines.active ? "on" : "off"} · AI ${b.meta.llm.enabled ? "on" : "off"}` : b.health?.auth === "api_key" ? " · API key required" : ""}`
      : b.status === "offline"
        ? STANDALONE ? "Standalone copy · text analysis only" : "Server offline · local analysis only"
        : "Checking server…";
  return (
    <div className="flex items-center gap-2 px-3 py-2 text-slate-500" style={{ fontSize: "0.7rem" }} title={text} role="status">
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${color}`} aria-hidden />
      {!collapsed && <span>{text}</span>}
      {collapsed && <span className="sr-only">{text}</span>}
    </div>
  );
}

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const content = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (content.current) content.current.scrollTop = 0;
  }, [location.pathname, location.search]);
  useEffect(() => {
    const titles: Record<string, string> = { "/": "LogicLens", "/analyzer": "Analyzer · LogicLens", "/history": "History · LogicLens", "/docs": "Docs · LogicLens" };
    document.title = titles[location.pathname] ?? "LogicLens";
  }, [location.pathname]);

  const nav = (mobile: boolean) => (
    <nav className={mobile ? "grid grid-cols-4 px-2 pb-2 gap-1" : "flex-1 px-2 py-4 space-y-1"} aria-label="Main">
      {NAV.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === "/"}
          className={({ isActive }) =>
            `${mobile ? "flex flex-col gap-1 py-1.5" : "flex gap-3 px-3 py-2.5"} items-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              isActive ? "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
            }`
          }
          title={collapsed && !mobile ? item.label : undefined}
        >
          {item.icon}
          <span className={mobile ? "text-xs" : collapsed ? "sr-only" : "text-sm"}>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
      <img src={iconUrl} alt="" width={32} height={32} className="flex-shrink-0 rounded-lg" />
      {!collapsed && (
        <div>
          <span className="text-cyan-400" style={{ fontSize: "1.05rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Logic<span className="text-white">Lens</span>
          </span>
          <div className="text-slate-500" style={{ fontSize: "0.62rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>PLC logic analyzer · v2</div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-dvh bg-slate-950 text-slate-100 overflow-hidden">
      <a href="#main" onClick={(event) => { event.preventDefault(); content.current?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-2 focus:rounded-lg focus:bg-cyan-500 focus:text-slate-950">
        Skip to content
      </a>

      {/* desktop sidebar */}
      <aside
        className="hidden lg:flex shrink-0 flex-col bg-slate-900 border-r border-slate-800 transition-[width] duration-200"
        style={{ width: collapsed ? 68 : 228 }}
      >
        {brand}
        {nav(false)}
        <div className="px-2 py-3 border-t border-slate-800 space-y-1">
          <ServerStatus collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 w-full"
          >
            {collapsed ? <ChevronRight size={18} aria-hidden /> : <ChevronLeft size={18} aria-hidden />}
            {!collapsed && <span style={{ fontSize: "0.85rem" }}>Collapse</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="lg:hidden bg-slate-900 border-b border-slate-800 shrink-0">
          <div className="flex items-center justify-between gap-3 pl-4 pr-1 pt-1.5 pb-1">
            <span className="flex items-center gap-2 font-bold">
              <img src={iconUrl} alt="" width={24} height={24} className="rounded" />
              <span className="text-cyan-400">Logic<span className="text-white">Lens</span></span>
            </span>
            <ServerStatus collapsed={false} />
          </div>
          {nav(true)}
        </header>
        <main id="main" ref={content} className="flex-1 min-h-0 overflow-y-auto focus:outline-none" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
