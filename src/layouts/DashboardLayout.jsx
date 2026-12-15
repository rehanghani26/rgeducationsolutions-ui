import React, { useState, useEffect, useLayoutEffect } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "../store/slices/authSlice.js";
import { filterNavForUser, isNavActive } from "../config/navigation.js";
import { hasModuleAccess } from "../config/access.jsx";
import DashboardHeader from "./DashboardHeader.jsx";
import ErrorBoundary from "../components/ui/ErrorBoundary.jsx";
import { Skeleton } from "../components/ui/Loader.jsx";
import { THEME_MODES, useTheme } from "../theme/ThemeContext.jsx";
import {
  bg,
  border,
  shadow,
  text,
} from "../theme/color.js";
import {
  LogOut,
  ChevronLeft,
  ChevronDown,
  X,
  CalendarDays,
} from "lucide-react";
import { ROUTES } from "../routes/routes.js";
import rgLogo from "../assets/logo/rgesLogo.png";
import { useSchoolBranding } from "../context/SchoolBrandingContext.jsx";
import { AcademicSessionProvider, useAcademicSession } from "../context/AcademicSessionContext.jsx";
import { NotificationProvider } from "../context/NotificationContext.jsx";
import useHostelData from "../hooks/useHostelData.js";

const resolveUserImageUrl = (userObj) => {
  const raw =
    userObj?.avatar ||
    userObj?.photo ||
    userObj?.profileImage ||
    userObj?.imagesRef?.img ||
    userObj?.image ||
    "";
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
};

function AcademicYearBadge({ year, loading }) {
  return (
    <div className="dashboard-sidebar-session" title={year}>
      <CalendarDays size={17} aria-hidden="true" />
      <div className="min-w-0">
        <span className="block text-xs font-medium">Academic year</span>
        {loading ? <Skeleton className="mt-0.5 h-3.5 w-16" rounded="md" accent />
          : <strong className="block truncate text-sm">{year}</strong>}
      </div>
    </div>
  );
}

const DashboardLayout = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isMobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState("home");
  const [collapsedSections, setCollapsedSections] = useState({});
  const [hasAvatarImageError, setAvatarImgError] = useState(false);

  const { user } = useSelector((state) => state.auth);
  const roleAccessState = useSelector((state) => state.roleAccess || {});
  const canQueryHostel = Boolean(
    user &&
    user.role !== "student" &&
    roleAccessState.permissions &&
    hasModuleAccess(user, "hostel")
  );
  const hostelAccess = useHostelData("/access", {
    enabled: canQueryHostel,
    account: user && [user.schoolId, user._id || user.id, user.role].join(":"),
  });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const hostelWorkspace = isNavActive(location.pathname, ROUTES.HOSTEL);
  const { theme } = useTheme();
  const { schoolLogo, schoolName, refreshBranding } = useSchoolBranding();

  const userAvatarUrl = resolveUserImageUrl(user);

  useEffect(() => {
    setAvatarImgError(false);
  }, [userAvatarUrl]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  useLayoutEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;

    window.scrollTo(0, 0);
    htmlEl.style.overflow = "hidden";
    bodyEl.style.overflow = "hidden";

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
    };
  }, []);

  const { active, sessionId, sessionsLoading, sessionsError } = useAcademicSession();
  const academicYear = active?.sessionName || (sessionsLoading ? "Loading…" : sessionsError ? "Unavailable" : "No active year");

  React.useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

  // Reactive dynamic role permissions from Redux Toolkit store (zero duplicate API calls)
  const navSections = React.useMemo(
    () => filterNavForUser(user, hostelAccess.data?.canManage),
    [user, roleAccessState.permissions, hostelAccess.data?.canManage]
  );

  const handleLogout = () => {
    dispatch(logoutUser()).then(() => navigate("/login"));
  };

  const toggleSection = (sectionId) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const userInitials = (() => {
    const name =
      user?.name ||
      user?.fullName ||
      user?.username ||
      (user?.email ? user.email.split("@")[0] : "") ||
      "RG";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    if (parts.length === 1 && parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0] || "U").toUpperCase();
  })();

  const formattedRole = (user?.role || "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const account = {
    name: user?.name || user?.fullName || user?.username || "Account",
    email: user?.email,
    role: formattedRole,
    initials: userInitials,
    image: userAvatarUrl,
    hasImageError: hasAvatarImageError,
    onImageError: () => setAvatarImgError(true),
  };

  return (
    <div
      className={`dashboard-app-shell fixed inset-0 flex h-[100dvh] w-full overflow-hidden ${bg.page} font-sans ${text.primary}`}
    >
      {/* ── Mobile Drawer Backdrop (always in DOM, CSS controls visibility) ── */}
      <div
        aria-hidden="true"
        className={`md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          isMobileDrawerOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileDrawerOpen(false)}
      />

      {/* ── Mobile Drawer Panel (always in DOM, slides in/out via CSS) ──────── */}
      <aside
        id="dashboard-mobile-navigation"
        aria-label="Mobile navigation"
        inert={isMobileDrawerOpen ? undefined : ""}
        className={`md:hidden fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r ${
          border.default
        } ${bg.sidebar} ${text.secondary} transition-transform duration-300 ease-in-out ${
          isMobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer Brand / Logo Header */}
        <div
          className={`dashboard-sidebar-brand flex h-16 items-center justify-between px-4`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden h-[38px] w-[38px] ${bg.active} p-1 border ${border.brand} shadow-sm`}
            >
              <img
                src={schoolLogo || rgLogo}
                alt={schoolName || "RGES School"}
                style={
                  !schoolLogo && theme === THEME_MODES.DARK
                    ? { mixBlendMode: "screen" }
                    : undefined
                }
                className="h-full w-full rounded-lg object-contain"
                onError={(e) => {
                  if (e.currentTarget.src !== rgLogo)
                    e.currentTarget.src = rgLogo;
                }}
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="truncate text-[15px] font-extrabold tracking-tight text-stone-900 dark:text-stone-100"
                title={schoolName || "RGES "}
              >
                {schoolName || "RGES"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-stone-400 transition-all duration-200 hover:border-orange-500/25 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 active:scale-95"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Navigation */}
        <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3 scrollbar-none">
          {navSections.map((section) => (
            <div key={section.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                className="flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 hover:text-stone-700 dark:text-stone-500 dark:hover:text-stone-300"
              >
                <span>{section.label}</span>
                <ChevronDown
                  size={11}
                  className={`transition-transform duration-200 ${collapsedSections[section.id] ? "-rotate-90" : ""}`}
                />
              </button>
              {!collapsedSections[section.id] && (
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const active = isNavActive(location.pathname, item.path);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                          active
                            ? `${bg.brandGradient} text-white shadow-md ${shadow.brand} font-bold`
                            : `${text.secondary} ${bg.hover} hover:${text.primary}`
                        }`}
                      >
                        <Icon
                          size={16}
                          className={`flex-shrink-0 transition-colors ${active ? "text-white" : `${text.brand} group-hover:${text.brand}`}`}
                        />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Drawer Footer */}
        <div className="border-t border-[#EFE8DD] p-2.5 space-y-2 dark:border-[#2E2C2A]">
          {/* User Quick Info in Mobile Drawer */}
          <div className="flex items-center gap-2.5 rounded-xl bg-stone-100/80 dark:bg-stone-800/60 p-2 border border-stone-200/60 dark:border-stone-700/60">
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full overflow-hidden">
              {userAvatarUrl && !hasAvatarImageError ? (
                <img
                  src={userAvatarUrl}
                  alt={user?.name || "User"}
                  onError={() => setAvatarImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`h-full w-full flex items-center justify-center ${bg.brandGradient} text-white font-extrabold text-[11px]`}
                >
                  {userInitials}
                </div>
              )}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                {account.name}
              </span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                {formattedRole}
              </span>
            </div>
          </div>

          <AcademicYearBadge year={academicYear} loading={sessionsLoading} />
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-stone-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400"
          >
            <LogOut size={16} className="flex-shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Desktop Left Sidebar (always in DOM, CSS hides on mobile) ────────── */}
      <aside
        aria-label="Desktop navigation"
        className={`hidden md:flex flex-col shrink-0 h-full border-r ${border.default} ${bg.sidebar} ${text.secondary} transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSidebarOpen ? "w-64" : "w-20"
        }`}
      >
        {/* Brand / Logo Header */}
        <div
          className={`dashboard-sidebar-brand flex h-16 shrink-0 items-center ${isSidebarOpen ? "justify-between gap-2 px-4" : "justify-center px-2"}`}
        >
          {isSidebarOpen ? (
            <>
              <div className="group flex items-center gap-3 overflow-hidden min-w-0">
                <div
                  className={`flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden transition-all duration-200 h-[38px] w-[38px] ${bg.active} p-1 border ${border.brand} shadow-sm group-hover:border-orange-500/50 group-hover:scale-105`}
                >
                  <img
                    src={schoolLogo || rgLogo}
                    alt={schoolName || "RGES School"}
                    style={
                      !schoolLogo && theme === THEME_MODES.DARK
                        ? { mixBlendMode: "screen" }
                        : undefined
                    }
                    className="h-full w-full rounded-lg object-contain"
                    onError={(e) => {
                      if (e.currentTarget.src !== rgLogo)
                        e.currentTarget.src = rgLogo;
                    }}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span
                    className="truncate text-[15px] font-extrabold tracking-tight text-stone-900 dark:text-stone-100"
                    title={schoolName || "RGES School"}
                  >
                    {schoolName || "RGES School"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="group flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-transparent text-stone-400 transition-all duration-200 hover:border-orange-500/25 hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400 active:scale-95"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronLeft size={17} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="group flex items-center justify-center rounded-xl p-1 transition-all duration-200 hover:bg-orange-500/10 active:scale-95"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <div
                className={`flex h-[38px] w-[38px] items-center justify-center rounded-xl overflow-hidden ${bg.active} p-1 border ${border.brand} shadow-sm transition-all duration-200 group-hover:border-orange-500/50 group-hover:scale-105`}
              >
                <img
                  src={schoolLogo || rgLogo}
                  alt={schoolName || "RGES School"}
                  style={
                    !schoolLogo && theme === THEME_MODES.DARK
                      ? { mixBlendMode: "screen" }
                      : undefined
                  }
                  className="h-full w-full rounded-lg object-contain"
                  onError={(e) => {
                    if (e.currentTarget.src !== rgLogo)
                      e.currentTarget.src = rgLogo;
                  }}
                />
              </div>
            </button>
          )}
        </div>

        {/* Navigation items list */}
        <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-3 scrollbar-none">
          {navSections.map((section) => (
            <div key={section.id} className="space-y-1">
              {isSidebarOpen && (
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 hover:text-stone-700 dark:text-stone-500 dark:hover:text-stone-300"
                >
                  <span>{section.label}</span>
                  <ChevronDown
                    size={11}
                    className={`transition-transform duration-200 ${collapsedSections[section.id] ? "-rotate-90" : ""}`}
                  />
                </button>
              )}
              {(!collapsedSections[section.id] || !isSidebarOpen) && (
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const active = isNavActive(location.pathname, item.path);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`group flex items-center ${isSidebarOpen ? "gap-3 px-3" : "justify-center px-2"} rounded-xl py-2 text-xs font-semibold transition-all duration-150 ${
                          active
                            ? `${bg.brandGradient} text-white shadow-md ${shadow.brand} font-bold`
                            : `${text.secondary} ${bg.hover} hover:${text.primary}`
                        }`}
                        title={!isSidebarOpen ? item.name : undefined}
                      >
                        <Icon
                          size={16}
                          className={`flex-shrink-0 transition-colors ${active ? "text-white" : `${text.brand} group-hover:${text.brand}`}`}
                        />
                        {isSidebarOpen && (
                          <span className="truncate">{item.name}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-[#EFE8DD] p-2.5 space-y-2 dark:border-[#2E2C2A]">
          {isSidebarOpen && <AcademicYearBadge year={academicYear} loading={sessionsLoading} />}
          <button
            type="button"
            onClick={handleLogout}
            className={`flex w-full items-center ${isSidebarOpen ? "gap-3 px-3" : "justify-center px-2"} rounded-xl py-2 text-xs font-semibold text-stone-500 transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400`}
            title={!isSidebarOpen ? "Sign Out" : undefined}
          >
            <LogOut size={16} className="flex-shrink-0" />
            {isSidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ── Main Container (Header + Content) ──────────────────────────────── */}
      <div className="flex h-full min-w-0 min-h-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader account={account} academicYear={academicYear} isAcademicYearLoading={sessionsLoading}
          schoolName={schoolName} navSections={navSections} isSidebarOpen={isSidebarOpen} isMobileDrawerOpen={isMobileDrawerOpen}
          onOpenSidebar={() => setMobileDrawerOpen(true)} onLogout={handleLogout} />

        {/* Main Content Viewport */}
        <main className={`flex-1 min-h-0 bg-[#FAF7F2] text-stone-900 dark:bg-[#121214] dark:text-[#FAF7F2] ${
          hostelWorkspace ? "overflow-hidden" : "overflow-y-auto p-2.5 sm:p-4 md:p-5 lg:p-6"
        }`}>
          <ErrorBoundary compact>
            <Outlet key={sessionId} context={{ activeDashboardTab, setActiveDashboardTab }} />
          </ErrorBoundary>
        </main>
      </div>

    </div>
  );
};

export default function DashboardWithAcademicSession() {
  return (
    <AcademicSessionProvider>
      <NotificationProvider>
        <DashboardLayout />
      </NotificationProvider>
    </AcademicSessionProvider>
  );
}
