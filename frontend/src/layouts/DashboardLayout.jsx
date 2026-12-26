import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Database,
  History,
  LayoutDashboard,
  Menu,
  Mic,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { api } from "../services/api";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/knowledge-base", label: "Knowledge Base", icon: Database },
  { to: "/create-interview", label: "Create Interview", icon: Mic },
  { to: "/history", label: "Interview History", icon: History },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/study-planner", label: "Study Planner", icon: CalendarCheck },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState("checking"); // 'connected' | 'offline' | 'checking'
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    const checkHealth = async () => {
      try {
        const res = await api.getHealth();
        if (mounted) {
          setApiStatus(res?.database_connected ? "connected" : "offline");
        }
      } catch {
        if (mounted) setApiStatus("offline");
      }
    };
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const activeNav = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex">
      {/* Skip link for keyboard and screen-reader accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="primary-sidebar"
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800/80 bg-[#0C111D] transition-all duration-200 lg:static ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${sidebarCollapsed ? "w-[76px]" : "w-64"}`}
      >
        {/* Brand bar */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <NavLink
            to="/"
            className="flex items-center gap-3 rounded-lg py-1 pr-2 focus-visible:outline-sky-400"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 border border-sky-400/25 text-sky-400">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="leading-tight">
                <span className="font-display text-base font-bold tracking-tight text-slate-50">
                  InterviewIQ
                </span>
                <span className="ml-1 rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-sky-300">
                  AI
                </span>
                <p className="text-[11px] text-slate-400">RAG Interview Coach</p>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-sky-500/12 text-sky-300 border border-sky-500/20"
                      : "text-slate-400 border border-transparent hover:bg-slate-800/60 hover:text-slate-100"
                  } ${sidebarCollapsed ? "justify-center px-2" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${
                        isActive ? "text-sky-400" : "text-slate-400 group-hover:text-slate-200"
                      }`}
                      aria-hidden="true"
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar footer & collapse toggle */}
        <div className="border-t border-slate-800/80 p-3 space-y-2">
          {!sidebarCollapsed && (
            <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Sprint Milestone</span>
                <span className="font-mono text-sky-400">Day 2 / 7</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-[29%] rounded-full bg-sky-400" />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Document ingestion & KB active
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 lg:flex"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top utility header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090D16]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-controls="primary-sidebar"
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-slate-500 sm:inline">Workspace</span>
              <span className="hidden text-slate-600 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-200">
                {activeNav?.label || "InterviewIQ AI"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live API status */}
            <div
              className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs sm:flex"
              role="status"
              aria-live="polite"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "connected"
                    ? "bg-emerald-400"
                    : apiStatus === "checking"
                    ? "bg-amber-400"
                    : "bg-rose-400"
                }`}
                aria-hidden="true"
              />
              <span className="text-slate-300">
                {apiStatus === "connected"
                  ? "API Connected"
                  : apiStatus === "checking"
                  ? "Connecting..."
                  : "API Offline"}
              </span>
            </div>

            <NavLink
              to="/create-interview"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Interview</span>
            </NavLink>
          </div>
        </header>

        {/* Main View */}
        <main id="main-content" tabIndex={-1} className="flex-1 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
