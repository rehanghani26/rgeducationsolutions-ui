import { AccessGuard } from '../config/access.jsx';
import React, { useState, useEffect, useRef } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "../store/slices/authSlice.js";
import { filterNavForUser, isNavActive } from "../config/navigation.js";
import ThemeToggle from "../components/ui/ThemeToggle.jsx";
import ErrorBoundary from "../components/ui/ErrorBoundary.jsx";
import { THEME_MODES, useTheme } from "../theme/ThemeContext.jsx";
import {
  bg,
  border,
  shadow,
  text,
  button,
} from "../theme/color.js";
import {
  LogOut,
  ChevronLeft,
  ChevronDown,
  Menu,
  X,
  CalendarDays,
  Sparkles,
  Bell,
  BellRing,
  CheckCheck,
  CalendarCheck,
  Palmtree,
  Maximize2,
  Minimize2,
  Settings,
  User,
} from "lucide-react";
import { ROUTES } from "../routes/routes.js";
import rgLogo from "../assets/logo/RGLOGO.png";
import { useSchoolBranding } from "../context/SchoolBrandingContext.jsx";
import { AcademicSessionProvider, useAcademicSession } from "../context/AcademicSessionContext.jsx";
import { NotificationProvider, useNotifications } from "../context/NotificationContext.jsx";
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

function AcademicYearBadge({ year, compact = false }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border ${border.brand} ${bg.active} ${
        compact ? "shrink-0 px-2 py-1.5 sm:px-2.5" : "w-full px-2.5 py-2"
      }`}
      aria-live={compact ? "polite" : undefined}
      title={`Academic year · ${year}`}
    >
      <span className={`h-7 w-7 shrink-0 place-items-center rounded-lg border ${border.brand} ${bg.card} ${text.brand} ${
        compact ? "hidden min-[420px]:grid" : "grid"
      }`}>
        <CalendarDays size={15} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <span className={`text-[9px] font-semibold uppercase leading-tight tracking-wider ${text.secondary} ${compact ? "sr-only sm:not-sr-only sm:block" : "block"}`}>
          Academic year
        </span>
        <span className={`block truncate text-[11px] font-bold leading-tight tabular-nums sm:text-xs ${text.primary} ${compact ? "max-w-[5.75rem] sm:max-w-36" : ""}`}>
          {year}
        </span>
      </div>
    </div>
  );
}

const DashboardLayout = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isMobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState("home");
  const [collapsedSections, setCollapsedSections] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUserDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isBellDropdownOpen, setBellDropdownOpen] = useState(false);
  const [hasAvatarImageError, setAvatarImgError] = useState(false);

  const dropdownRef = useRef(null);
  const bellDropdownRef = useRef(null);

  const {
    notifications: recentNotifications,
    unreadCount,
    browserPushState,
    pushBusy,
    markRead,
    markAllRead,
    enableBrowserPush,
    refreshNotifications,
  } = useNotifications();

  const { user } = useSelector((state) => state.auth);
  const hostelAccess = useHostelData("/access", {
    enabled: Boolean(user && user.role !== "student"),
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

  // Close mobile drawer and menus on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
    setUserDropdownOpen(false);
    setBellDropdownOpen(false);
  }, [location.pathname]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
      if (bellDropdownRef.current && !bellDropdownRef.current.contains(e.target)) {
        setBellDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const { active, sessionId, sessionsLoading, sessionsError } = useAcademicSession();
  const academicYear = active?.sessionName || (sessionsLoading ? "Loading…" : sessionsError ? "Unavailable" : "No active year");

  React.useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

  // Reactive dynamic role permissions from Redux Toolkit store (zero duplicate API calls)
  const roleAccessState = useSelector((state) => state.roleAccess || {});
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

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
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

  const formattedRole = (user?.role || "Super Admin")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const handleBellDropdownOpenChange = () => {
    const next = !isBellDropdownOpen;
    setBellDropdownOpen(next);
    if (next) refreshNotifications();
  };

  const handleLogoutAction = () => {
    setUserDropdownOpen(false);
    handleLogout();
  };

  return (
    <div
      className={`flex h-screen overflow-hidden ${bg.page} font-sans ${text.primary}`}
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
        aria-label="Mobile navigation"
        className={`md:hidden fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r ${
          border.default
        } ${bg.sidebar} ${text.secondary} transition-transform duration-300 ease-in-out ${
          isMobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer Brand / Logo Header */}
        <div
          className={`flex h-16 items-center justify-between border-b ${border.default} px-4`}
        >
          <div className="flex items-center gap-3 overflow-hidden min-w-0">
            <div
              className={`flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden h-10 w-10 ${bg.active} p-1 border ${border.brand}`}
            >
              <img
                src={schoolLogo || rgLogo}
                alt={schoolName || "RGES School"}
                style={
                  !schoolLogo && theme === THEME_MODES.DARK
                    ? { mixBlendMode: "screen" }
                    : undefined
                }
                className="h-full w-full object-contain"
                onError={(e) => {
                  if (e.currentTarget.src !== rgLogo)
                    e.currentTarget.src = rgLogo;
                }}
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="truncate text-sm font-extrabold tracking-tight text-stone-900 dark:text-stone-100"
                title={schoolName || "RGES "}
              >
                {schoolName || "RGES"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100"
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
                {user?.name || user?.username || "Rehan Ghani"}
              </span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                {formattedRole}
              </span>
            </div>
          </div>

          <AcademicYearBadge year={academicYear} />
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
        className={`hidden md:flex flex-col shrink-0 h-full border-r ${border.default} ${bg.sidebar} ${text.secondary} transition-all duration-300 ${
          isSidebarOpen ? "w-64" : "w-20"
        }`}
      >
        {/* Brand / Logo Header */}
        <div
          className={`flex h-16 items-center ${isSidebarOpen ? "justify-between px-4" : "justify-center px-2"} border-b ${border.default}`}
        >
          {isSidebarOpen ? (
            <>
              <div className="flex items-center gap-3 overflow-hidden min-w-0">
                <div
                  className={`flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden transition-all duration-300 h-10 w-10 ${bg.active} p-1 border ${border.brand}`}
                >
                  <img
                    src={schoolLogo || rgLogo}
                    alt={schoolName || "RGES School"}
                    style={
                      !schoolLogo && theme === THEME_MODES.DARK
                        ? { mixBlendMode: "screen" }
                        : undefined
                    }
                    className="h-full w-full object-contain"
                    onError={(e) => {
                      if (e.currentTarget.src !== rgLogo)
                        e.currentTarget.src = rgLogo;
                    }}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span
                    className="truncate text-sm font-extrabold tracking-tight text-stone-900 dark:text-stone-100"
                    title={schoolName || "RGES School"}
                  >
                    {schoolName || "RGES School"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100 flex-shrink-0"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft size={18} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex items-center justify-center rounded-xl p-1 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              title="Expand sidebar"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden ${bg.active} p-1 border ${border.brand}`}
              >
                <img
                  src={schoolLogo || rgLogo}
                  alt={schoolName || "RGES School"}
                  style={
                    !schoolLogo && theme === THEME_MODES.DARK
                      ? { mixBlendMode: "screen" }
                      : undefined
                  }
                  className="h-full w-full object-contain"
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
          {isSidebarOpen && <AcademicYearBadge year={academicYear} />}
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
      <div className="flex h-screen min-w-0 min-h-0 flex-1 flex-col overflow-hidden">
        {/* ── Top Header ───────────────────────────────────────────────────── */}
        <header
          className={`sticky top-0 z-20 shrink-0 border-b ${border.default} ${bg.header}`}
        >
          {/* Main header row - compact h-[52px] on mobile */}
          <div className="flex h-[52px] sm:h-14 md:h-16 items-center justify-between gap-2 px-3 sm:px-4 md:px-5">
            {/* LEFT: mobile hamburger + school branding (hidden on desktop) */}
            <div className="flex md:hidden items-center gap-1.5 sm:gap-2 min-w-0">
              {/* Mobile open-drawer button */}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className={`rounded-lg p-1.5 ${button.ghost} shrink-0`}
                aria-label="Open sidebar"
              >
                <Menu size={18} />
              </button>

              {/* Mobile: school logo + name shown in header instead of sidebar */}
              <div className="flex items-center gap-1.5 min-w-0">
                <div
                  className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg overflow-hidden ${bg.active} p-1 border ${border.brand}`}
                >
                  <img
                    src={schoolLogo || rgLogo}
                    alt={schoolName || "RGES"}
                    style={
                      !schoolLogo && theme === THEME_MODES.DARK
                        ? { mixBlendMode: "screen" }
                        : undefined
                    }
                    className="h-full w-full object-contain"
                    onError={(e) => {
                      if (e.currentTarget.src !== rgLogo)
                        e.currentTarget.src = rgLogo;
                    }}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="truncate text-xs font-bold text-stone-900 dark:text-stone-100 leading-tight max-w-[130px]">
                    {schoolName || "RGES School"}
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Left: Campus status & identity */}
            <div className="hidden md:flex items-center gap-2.5 min-w-0">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-extrabold tracking-tight text-stone-800 dark:text-stone-200 truncate">
                {schoolName || "RG EduCore"}
              </span>
              <span className="text-stone-300 dark:text-stone-700">•</span>
              <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                Active Campus
              </span>
            </div>

            {/* RIGHT: Actions */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <AcademicYearBadge year={academicYear} compact />
              {/* AI Mode Button */}
              <AccessGuard module="ai-mode" fallback={null}><button
                type="button"
                onClick={() => navigate(ROUTES.AI_MODE)}
                className="group relative flex items-center gap-1 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 p-[1.5px] shadow-sm shadow-orange-500/20 transition-all duration-300 hover:scale-105 active:scale-95 flex-shrink-0"
                title="Open Full-Page AI Mode"
              >
                <div className="flex items-center gap-1 rounded-[10px] bg-white px-2 py-1.5 transition-colors dark:bg-[#1C1B1A]">
                  <Sparkles className="h-3.5 w-3.5 text-orange-500 transition-transform group-hover:rotate-12 animate-pulse dark:text-orange-400 flex-shrink-0" />
                  <span className="hidden sm:inline text-[11px] font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent dark:from-orange-400 dark:to-amber-300">
                    AI Mode
                  </span>
                </div>
              </button></AccessGuard>

              {/* Notification Bell */}
              <div className="relative" ref={bellDropdownRef}>
                <button
                  type="button"
                  onClick={handleBellDropdownOpenChange}
                  className={`relative rounded-lg p-1.5 sm:p-2 ${button.ghost}`}
                  title="Notifications"
                  aria-expanded={isBellDropdownOpen}
                  aria-label="Notifications"
                >
                  <Bell size={17} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex min-w-[16px] h-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-xs">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {isBellDropdownOpen && (
                  <div
                    className={`absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl ${bg.card} shadow-2xl border ${border.default} z-50 overflow-hidden`}
                  >
                    <div className={`flex items-center justify-between px-4 py-3 border-b ${border.default}`}>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-extrabold ${text.primary}`}>
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => markAllRead()}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-orange-600 hover:bg-orange-500/10 dark:text-orange-400"
                          >
                            <CheckCheck size={12} /> Mark all read
                          </button>
                        )}
                      </div>
                    </div>

                    {browserPushState === "unsubscribed" && (
                      <div className={`flex items-center justify-between gap-2 px-4 py-2 border-b ${border.default} bg-orange-500/5`}>
                        <span className={`text-[11px] font-medium ${text.secondary}`}>
                          Get browser alerts for attendance & leave
                        </span>
                        <button
                          type="button"
                          disabled={pushBusy}
                          onClick={enableBrowserPush}
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-orange-600 disabled:opacity-60 shrink-0"
                        >
                          <BellRing size={11} /> {pushBusy ? "Enabling…" : "Enable"}
                        </button>
                      </div>
                    )}

                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/80">
                      {recentNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <Bell size={22} className="mx-auto mb-2 text-stone-400 opacity-60" />
                          <p className={`text-xs font-semibold ${text.secondary}`}>
                            You&apos;re all caught up
                          </p>
                          <p className={`text-[11px] ${text.muted} mt-0.5`}>
                            Attendance & leave alerts will appear here.
                          </p>
                        </div>
                      ) : (
                        recentNotifications.slice(0, 8).map((item) => {
                          const nid = item._id || item.id;
                          const mod = String(item.module || item.type || "general").toLowerCase();
                          const Icon =
                            mod === "attendance"
                              ? CalendarCheck
                              : mod === "leave"
                                ? Palmtree
                                : Bell;
                          const handleMarkRead = async () => {
                            if (!item.isRead) await markRead(nid);
                            setBellDropdownOpen(false);
                            navigate(item.actionUrl || ROUTES.NOTIFICATIONS);
                          };

                          const formattedUndefined = new Date(item.date || item.createdAt).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            });

                          return (
                            <button
                              key={nid}
                              type="button"
                              onClick={handleMarkRead}
                              className={`w-full text-left flex items-start gap-2.5 px-4 py-3 transition-colors ${bg.hover} ${
                                !item.isRead ? "bg-orange-500/[0.04]" : ""
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                  mod === "attendance"
                                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    : mod === "leave"
                                      ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                                      : "bg-stone-500/15 text-stone-600 dark:text-stone-300"
                                }`}
                              >
                                <Icon size={14} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className={`truncate text-xs font-bold ${text.primary}`}>
                                    {item.title}
                                  </p>
                                  {!item.isRead && (
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />
                                  )}
                                </div>
                                <p className={`mt-0.5 text-[11px] leading-snug line-clamp-2 ${text.secondary}`}>
                                  {item.message}
                                </p>
                                <div className="mt-1 flex items-center gap-2 text-[10px] text-stone-400">
                                  <span className="uppercase font-semibold">{mod}</span>
                                  <span>•</span>
                                  <span>
                                    {formattedUndefined}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className={`flex items-center justify-between border-t ${border.default} px-4 py-2.5`}>
                      <Link
                        to="/settings/notifications"
                        onClick={() => setBellDropdownOpen(false)}
                        className={`text-[11px] font-semibold ${text.muted} hover:text-orange-500`}
                      >
                        Channel settings
                      </Link>
                      <Link
                        to={ROUTES.NOTIFICATIONS}
                        onClick={() => setBellDropdownOpen(false)}
                        className="text-xs font-bold text-orange-600 hover:text-orange-500 dark:text-orange-400"
                      >
                        View all →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <ThemeToggle />

              {/* Fullscreen — desktop only */}
              <button
                type="button"
                onClick={toggleFullscreen}
                className={`hidden md:inline-flex rounded-xl p-2 ${button.ghost}`}
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              >
                {isFullscreen ? (
                  <Minimize2 size={17} />
                ) : (
                  <Maximize2 size={17} />
                )}
              </button>

              {/* User Profile Pill */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!isUserDropdownOpen)}
                  className={`flex items-center gap-1.5 rounded-full sm:rounded-xl ${bg.hover} p-0.5 sm:px-1.5 sm:py-1 transition-all duration-150 focus:outline-none`}
                  aria-expanded={isUserDropdownOpen}
                  aria-label="User profile menu"
                >
                  {/* Avatar with online dot */}
                  <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full" style={{ width: "36px", height: "36px", minWidth: "36px", minHeight: "36px", maxWidth: "36px", maxHeight: "36px" }}>
                    <div
                      className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full overflow-hidden flex items-center justify-center shrink-0 ${bg.brandGradient} text-white font-extrabold text-xs shadow-xs ring-1 ring-orange-500/20`}
                      style={{ width: "36px", height: "36px", minWidth: "36px", minHeight: "36px", maxWidth: "36px", maxHeight: "36px" }}
                    >
                      {userAvatarUrl && !hasAvatarImageError ? (
                        <img
                          src={userAvatarUrl}
                          alt={user?.name || "User"}
                          onError={() => setAvatarImgError(true)}
                          className="h-full w-full object-cover shrink-0 block rounded-full"
                          style={{
                            width: "36px",
                            height: "36px",
                            maxWidth: "36px",
                            maxHeight: "36px",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <span>{userInitials}</span>
                      )}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#1C1B1A]" />
                  </div>
                  {/* Name + role — large screens only */}
                  <div className="hidden lg:flex flex-col text-left">
                    <span
                      className={`text-xs font-bold ${text.primary} leading-tight`}
                    >
                      {user?.name || user?.username || "Rehan Ghani"}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${text.muted} leading-none mt-0.5`}
                    >
                      {formattedRole}
                    </span>
                  </div>
                  <ChevronDown
                    size={13}
                    className={`hidden sm:block ${text.muted} transition-transform duration-200 ${isUserDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Dropdown */}
                {isUserDropdownOpen && (
                  <div
                    className={`absolute right-0 top-full mt-2 w-56 rounded-2xl ${bg.card} shadow-2xl border ${border.default} z-50 overflow-hidden animate-in fade-in zoom-in-95`}
                  >
                    <div
                      className={`px-4 py-3 border-b ${border.default} bg-gradient-to-br from-orange-500/5 to-amber-500/5`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                          <div
                            className={`h-10 w-10 rounded-full overflow-hidden flex items-center justify-center shrink-0 ${bg.brandGradient} text-white font-black text-sm shadow-sm ring-2 ring-orange-500/20`}
                          >
                            {userAvatarUrl && !hasAvatarImageError ? (
                              <img
                                src={userAvatarUrl}
                                alt={user?.name || "User"}
                                onError={() => setAvatarImgError(true)}
                                className="h-full w-full max-h-full max-w-full object-cover shrink-0 block rounded-full"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            ) : (
                              <span>{userInitials}</span>
                            )}
                          </div>
                          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#1C1B1A]" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold ${text.primary} truncate`}
                          >
                            {user?.name || user?.username || "Rehan Ghani"}
                          </p>
                          <p
                            className={`text-[10px] ${text.muted} truncate mt-0.5`}
                          >
                            {user?.email || "admin@school.com"}
                          </p>
                          <span className="inline-flex items-center rounded-full bg-orange-500/10 px-1.5 py-0.5 text-[9px] font-bold text-orange-600 dark:text-orange-400 mt-1">
                            {formattedRole}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <Link
                        to="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${text.secondary} ${bg.hover} hover:${text.primary} transition-colors`}
                      >
                        <User
                          size={14}
                          className="flex-shrink-0 text-stone-400"
                        />
                        Profile Settings
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setUserDropdownOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${text.secondary} ${bg.hover} hover:${text.primary} transition-colors`}
                      >
                        <Settings
                          size={14}
                          className="flex-shrink-0 text-stone-400"
                        />
                        System Settings
                      </Link>
                    </div>
                    <div className={`border-t ${border.default} p-1.5`}>
                      <button
                        type="button"
                        onClick={handleLogoutAction}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <LogOut size={14} className="flex-shrink-0" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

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
