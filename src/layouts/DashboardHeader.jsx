import FileImage from '../components/ui/FileImage.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bell, BellRing, Cake, CalendarCheck, CalendarDays, CheckCheck, ChevronDown, LogOut, Maximize2,
  Megaphone, Menu, Minimize2, Palmtree, Settings, ShieldCheck, Sparkles, User,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.jsx';
import { AccessGuard } from '../config/access.jsx';
import { isNavActive } from '../config/navigation.js';
import { ROUTES } from '../routes/routes.js';
import { reportDefinitions } from '../pages/reports/reportDefinitions.js';
import { formatDateTime, isValidDate } from '../utils/formatters.js';
import { Skeleton, SpinnerLoader } from '../components/ui/Loader.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import './dashboardHeader.css';

const profilePage = { name: 'My Profile', icon: User };

function getCurrentPage(pathname, navSections) {
  const currentPath = pathname.replace(/\/+$/, '').toLowerCase() || ROUTES.DASHBOARD;
  if (isNavActive(currentPath, ROUTES.PROFILE)) return profilePage;
  const isReport = reportDefinitions.some(({ path }) => path === currentPath);
  const target = isReport ? ROUTES.REPORTS : currentPath;
  return navSections.flatMap(({ items }) => items)
    .filter(({ path }) => isNavActive(target, path))
    .reduce((longest, item) => !longest || item.path.length > longest.path.length ? item : longest, null);
}

function getPopoverMotion(shouldReduceMotion) {
  if (shouldReduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.08 },
    };
  }
  return {
    initial: { opacity: 0, y: -8, scale: 0.97 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -6, scale: 0.97 },
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
  };
}

function HeaderAvatar({ account, showStatus = false }) {
  const { initials, image, hasImageError, onImageError } = account;

  return (
    <span className="dashboard-header-avatar-wrap" aria-hidden="true">
      <span className="dashboard-header-avatar">
        {image && !hasImageError
          ? <FileImage src={image} alt="" onError={onImageError} />
          : initials}
      </span>
      {showStatus && <span className="dashboard-header-avatar-status" />}
    </span>
  );
}

function HeaderNotifications({ onClose, motionProps }) {
  const navigate = useNavigate();
  const { notifications, unreadCount, browserPushState, pushBusy, markRead, markAllRead, enableBrowserPush } = useNotifications();
  const items = notifications.slice(0, 8).map((item) => {
    const module = String(item.module || item.type || 'general').toLowerCase();
    const date = item.date || item.createdAt;
    return {
      ...item,
      id: item._id || item.id,
      Icon:
        module === 'notices'
          ? Megaphone
          : module === 'attendance'
            ? CalendarCheck
            : module === 'leave'
              ? Palmtree
              : module === 'security'
                ? ShieldCheck
                : module === 'birthday'
                  ? Cake
                  : Bell,
      time: isValidDate(date) ? formatDateTime(date) : '',
    };
  });
  const showPush = browserPushState === 'unsubscribed';

  async function handleOpenNotification(item) {
    if (!item.isRead) await markRead(item.id);
    onClose();
    navigate(item.actionUrl || ROUTES.NOTIFICATIONS);
  }

  return (
    <motion.section
      id="header-notifications"
      className="dashboard-header-popover dashboard-header-notifications"
      aria-label="Notifications"
      {...motionProps}
    >
      <div className="dashboard-header-popover-bar">
        <div className="dashboard-header-notification-title">
          <h2 className="text-base font-semibold">Notifications</h2>
          {unreadCount > 0 && <span className="dashboard-header-unread-total">{unreadCount} unread</span>}
        </div>
        {unreadCount > 0 && (
          <button type="button" className="dashboard-header-inline-action" onClick={markAllRead}>
            <CheckCheck size={16} aria-hidden="true" /> Mark all read
          </button>
        )}
      </div>
      {showPush && (
        <div className="dashboard-header-push">
          <span>Get browser alerts for attendance and leave</span>
          <button type="button" className="dashboard-header-inline-action" disabled={pushBusy} onClick={enableBrowserPush}>
            {pushBusy ? <SpinnerLoader size="xs" /> : <BellRing size={15} aria-hidden="true" />}
            {pushBusy ? 'Enabling…' : 'Enable'}
          </button>
        </div>
      )}
      <div className="dashboard-header-notification-list">
        {items.length === 0 ? (
          <p className="dashboard-header-notification-empty">
            <Bell size={20} aria-hidden="true" /> You’re all caught up
          </p>
        ) : (
          items.map((item) => (
            <button type="button" key={item.id} onClick={() => handleOpenNotification(item)}
              className="dashboard-header-notification-item" data-unread={!item.isRead}>
              <span className="dashboard-header-page-icon"><item.Icon size={17} aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{item.title}</span>
                {item.message && <span className="dashboard-header-muted mt-0.5 block line-clamp-2 text-xs">{item.message}</span>}
                {item.time && <span className="dashboard-header-muted mt-1 block text-xs">{item.time}</span>}
              </span>
              {!item.isRead && <span className="dashboard-header-unread" aria-label="Unread" />}
            </button>
          ))
        )}
      </div>
      <div className="dashboard-header-popover-bar dashboard-header-notification-footer">
        <Link to="/settings/notifications" className="dashboard-header-inline-action" onClick={onClose}>Channel settings</Link>
        <Link to={ROUTES.NOTIFICATIONS} className="dashboard-header-inline-action" onClick={onClose}>View all</Link>
      </div>
    </motion.section>
  );
}

function HeaderAccount({ account, onClose, onLogout, motionProps }) {
  const { name, email, role } = account;
  const hasSubscription = useSelector(state => state.roleAccess.subscription?.required);

  function showSubscription() {
    onClose();
    window.dispatchEvent(new Event('account:subscription'));
  }

  function handleLogout() {
    onClose();
    onLogout();
  }

  return (
    <motion.section
      id="header-account"
      className="dashboard-header-popover dashboard-header-account"
      aria-label="Account"
      {...motionProps}
    >
      <div className="dashboard-header-account-intro">
        <HeaderAvatar account={account} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold" title={name}>{name}</p>
          {email && <p className="dashboard-header-muted truncate text-xs" title={email}>{email}</p>}
          {role && <p className="dashboard-header-role mt-1 text-xs font-medium">{role}</p>}
        </div>
      </div>
      <div className="dashboard-header-account-actions">
        <Link to={ROUTES.PROFILE} className="dashboard-header-menu-item" onClick={onClose}>
          <User size={17} aria-hidden="true" /> {profilePage.name}
        </Link>
        <Link to={ROUTES.SETTINGS} className="dashboard-header-menu-item" onClick={onClose}>
          <Settings size={17} aria-hidden="true" /> System settings
        </Link>
        {hasSubscription && (
          <button type="button" className="dashboard-header-menu-item" onClick={showSubscription}>
            <ShieldCheck size={17} aria-hidden="true" /> My subscription
          </button>
        )}
        <button type="button" className="dashboard-header-menu-item dashboard-header-sign-out" onClick={handleLogout}>
          <LogOut size={17} aria-hidden="true" /> Sign out
        </button>
      </div>
    </motion.section>
  );
}

function DashboardHeader({
  account, academicYear, isAcademicYearLoading, schoolName, navSections,
  isSidebarOpen, isMobileDrawerOpen, onOpenSidebar, onLogout,
}) {
  const { pathname } = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const { unreadCount, refreshNotifications } = useNotifications();
  const [openPanel, setOpenPanel] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const notificationRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    setOpenPanel(null);
  }, [pathname]);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!openPanel) return;
    const active = openPanel === 'notifications' ? notificationRef : accountRef;

    function handleOutsidePress(event) {
      if (!active.current?.contains(event.target)) setOpenPanel(null);
    }
    function handleEscape(event) {
      if (event.key !== 'Escape') return;
      setOpenPanel(null);
      active.current?.querySelector('button')?.focus();
    }

    document.addEventListener('pointerdown', handleOutsidePress);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePress);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openPanel]);

  function closePanel() {
    setOpenPanel(null);
  }

  function handleNotifications() {
    const next = openPanel === 'notifications' ? null : 'notifications';
    setOpenPanel(next);
    if (next) refreshNotifications();
  }

  function handleAccount() {
    setOpenPanel(openPanel === 'account' ? null : 'account');
  }

  async function handleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen?.();
      else await document.documentElement.requestFullscreen?.();
    } catch {
      // Fullscreen can be blocked by the browser.
    }
  }

  const currentPage = getCurrentPage(pathname, navSections);
  const PageIcon = currentPage?.icon;
  const title = currentPage?.name || schoolName || 'Dashboard';
  const showSchoolName = schoolName && schoolName !== title;
  const showNotifications = openPanel === 'notifications';
  const showAccount = openPanel === 'account';
  const notificationLabel = unreadCount > 0 ? 'Notifications, ' + unreadCount + ' unread' : 'Notifications';
  const fullscreenLabel = isFullscreen ? 'Exit fullscreen' : 'Fullscreen';
  const popoverMotion = getPopoverMotion(shouldReduceMotion);

  return (
    <header className="dashboard-header" data-sidebar-open={isSidebarOpen}>
      <div className="dashboard-header-context">
        <button type="button" onClick={onOpenSidebar} className="dashboard-header-tool dashboard-header-menu-toggle"
          aria-label="Open sidebar" aria-controls="dashboard-mobile-navigation" aria-expanded={isMobileDrawerOpen}>
          <Menu size={19} aria-hidden="true" />
        </button>
        <motion.div
          key={title}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="dashboard-header-context-body"
        >
          {PageIcon && <span className="dashboard-header-page-icon dashboard-header-context-icon"><PageIcon size={19} aria-hidden="true" /></span>}
          <div className="dashboard-header-context-labels">
            <span className="dashboard-header-page-title" title={title}>{title}</span>
            {showSchoolName && <span className="dashboard-header-school" title={schoolName}>{schoolName}</span>}
            <span className="dashboard-header-context-year" aria-live="polite">
              <span className="sr-only">Academic year </span>{academicYear}
            </span>
          </div>
        </motion.div>
      </div>
      <div className="dashboard-header-actions">
        <div className="dashboard-header-year" aria-live="polite" title={'Academic year · ' + academicYear}>
          <span className="dashboard-header-year-icon" aria-hidden="true">
            <CalendarDays size={15} />
          </span>
          <span className="dashboard-header-year-meta">
            <span className="dashboard-header-year-label">Academic year</span>
            {isAcademicYearLoading
              ? <Skeleton className="h-3 w-12" rounded="md" accent />
              : <span className="dashboard-header-year-value">{academicYear}</span>}
          </span>
        </div>
        <AccessGuard module="ai-mode" fallback={null}>
          <Link to={ROUTES.AI_MODE} className="dashboard-header-ai" title="AI Mode" aria-label="AI Mode">
            <span className="dashboard-header-ai-icon" aria-hidden="true">
              <Sparkles size={16} />
            </span>
            <span className="dashboard-header-ai-label">AI Mode</span>
          </Link>
        </AccessGuard>
        <div className="dashboard-header-utilities">
          <div ref={notificationRef} className="dashboard-header-trigger">
            <button type="button" className="dashboard-header-tool dashboard-header-bell" onClick={handleNotifications}
              title="Notifications" data-has-unread={unreadCount > 0}
              aria-expanded={showNotifications} aria-controls={showNotifications ? 'header-notifications' : undefined} aria-label={notificationLabel}>
              <Bell size={17} aria-hidden="true" />
              {unreadCount > 0 && <span className="dashboard-header-notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </button>
            <AnimatePresence>
              {showNotifications && <HeaderNotifications onClose={closePanel} motionProps={popoverMotion} />}
            </AnimatePresence>
          </div>
          <ThemeToggle className="dashboard-header-tool dashboard-header-theme" variant="header" />
          <button type="button" className="dashboard-header-tool dashboard-header-fullscreen" onClick={handleFullscreen}
            title={fullscreenLabel} aria-label={fullscreenLabel} aria-pressed={isFullscreen}>
            {isFullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
          </button>
        </div>
        <div ref={accountRef} className="dashboard-header-trigger dashboard-header-identity">
          <button type="button" className="dashboard-header-profile" onClick={handleAccount} aria-expanded={showAccount}
            aria-controls={showAccount ? 'header-account' : undefined} aria-label="User profile menu">
            <HeaderAvatar account={account} showStatus />
            <span className="dashboard-header-profile-info">
              <span className="dashboard-header-profile-name" title={account.name}>{account.name}</span>
              {account.role && <span className="dashboard-header-profile-role">{account.role}</span>}
            </span>
            <ChevronDown size={14} className="dashboard-header-profile-chevron" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {showAccount && <HeaderAccount account={account} onClose={closePanel} onLogout={onLogout} motionProps={popoverMotion} />}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export default DashboardHeader;
