import { CanButton } from '../../config/access.jsx';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BellRing,
  Cake,
  CalendarCheck,
  Check,
  CheckCheck,
  ExternalLink,
  Megaphone,
  Palmtree,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { ListFeedSkeleton, OverlayLoader, SpinnerLoader } from '../../components/ui/Loader.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { getNotifications } from '../../services/notificationService.js';
import { formatDate } from '../../utils/formatters.js';

const MODULE_TABS = [
  { key: 'all', label: 'All' },
  { key: 'notices', label: 'Notice Board' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'leave', label: 'Leave' },
  { key: 'security', label: 'Security' },
  { key: 'academic', label: 'Academic' },
  { key: 'finance', label: 'Finance' },
  { key: 'birthday', label: 'Birthdays' },
  { key: 'general', label: 'General' },
];

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

const priorityBadgeClass = (priority) => {
  if (priority === 'urgent') {
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
  }
  if (priority === 'high') {
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }
  return 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';
};

export default function NotificationsManagement() {
  const navigate = useNavigate();
  const {
    unreadCount: liveUnreadCount,
    browserPushState,
    pushBusy,
    markRead,
    markAllRead,
    dismiss,
    enableBrowserPush,
    disableBrowserPush,
    refreshNotifications: refreshHeaderBell,
  } = useNotifications();

  const [items, setItems] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [unreadCount, setUnreadCount] = useState(0);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getNotifications({
        page,
        limit: 20,
        module: moduleFilter,
        status: statusFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setItems(res?.notifications || []);
      setUnreadCount(Number(res?.unreadCount ?? 0));
      setPagination(res?.pagination || { total: 0, page: 1, pages: 1 });
    } catch {
      setError('Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [page, moduleFilter, statusFilter, search]);

  useEffect(() => {
    loadList();
  }, [loadList, liveUnreadCount]);

  const handleMarkRead = async (item) => {
    const id = item._id || item.id;
    await markRead(id);
    setItems((prev) =>
      prev.map((n) => (String(n._id || n.id) === String(id) ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    const ok = await markAllRead();
    if (ok) {
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    }
  };

  const handleDismiss = async (id) => {
    const ok = await dismiss(id);
    if (ok) {
      setItems((prev) => prev.filter((n) => String(n._id || n.id) !== String(id)));
      refreshHeaderBell();
    }
  };

  const handleOpenItem = async (item) => {
    if (!item.isRead) {
      await handleMarkRead(item);
    }
    if (item.actionUrl && item.actionUrl !== '/notifications') {
      navigate(item.actionUrl);
    }
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title="Notifications"
          subtitle={
            unreadCount > 0
              ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`
              : 'All notifications caught up'
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          {browserPushState === 'unsubscribed' && (
            <CanButton id="SUBSCRIBE_PUSH"><button
              type="button"
              disabled={pushBusy}
              onClick={enableBrowserPush}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-orange-600 disabled:opacity-60"
            >
              {pushBusy ? <SpinnerLoader size="xs" tone="white" /> : <BellRing size={14} />} {pushBusy ? 'Enabling…' : 'Enable Browser Push'}
            </button></CanButton>
          )}
          {(browserPushState === 'subscribed' || browserPushState === 'desktop_only') && (
            <CanButton id="UNSUBSCRIBE_PUSH"><button
              type="button"
              disabled={pushBusy}
              onClick={disableBrowserPush}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              title={
                browserPushState === 'desktop_only'
                  ? 'OS desktop alerts active while tab is open (click to disable)'
                  : 'Background Web Push active (click to disable)'
              }
            >
              {pushBusy ? <SpinnerLoader size="xs" /> : <BellOff size={14} />}{' '}
              {browserPushState === 'desktop_only' ? 'Desktop Alerts Active' : 'Browser Push Active'}
            </button></CanButton>
          )}
          {unreadCount > 0 && (
            <CanButton id="MARK_ALL_AS_READ"><button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs font-semibold hover:border-orange-500/40"
            >
              <CheckCheck size={14} /> Mark all read
            </button></CanButton>
          )}
          <button
            type="button"
            onClick={() => navigate('/settings/notifications')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs font-semibold hover:border-orange-500/40"
          >
            <Settings size={14} /> Channels
          </button>
          <button
            type="button"
            onClick={loadList}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs font-semibold hover:border-orange-500/40"
            title="Refresh notifications"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODULE_TABS.map((tab) => {
            const handleModuleFilterChange = () => {
              setModuleFilter(tab.key);
              setPage(1);
            };

            return  (
            <button
              key={tab.key}
              type="button"
              onClick={handleModuleFilterChange}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                moduleFilter === tab.key
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border-color)] p-0.5">
            {STATUS_TABS.map((tab) => {
              const handleStatusFilterChange = () => {
                setStatusFilter(tab.key);
                setPage(1);
              };

              return  (
              <button
                key={tab.key}
                type="button"
                onClick={handleStatusFilterChange}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
            })}
          </div>

          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search alerts…"
              className="w-48 rounded-xl border border-[var(--border-color)] bg-transparent py-1.5 pl-8 pr-3 text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </div>
      ) : isLoading && items.length === 0 ? (
        <ListFeedSkeleton rows={6} label="Loading notifications…" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-10 text-center">
          <Bell size={28} className="mx-auto mb-2 text-slate-400 opacity-60" />
          <p className="text-sm font-semibold">No notifications found</p>
          <p className="mt-1 text-xs text-slate-500">
            Attendance alerts, leave requests, and status updates will appear here.
          </p>
        </div>
      ) : (
        <OverlayLoader show={isLoading} variant="dots" text="Refreshing notifications…" className="rounded-2xl">
          <ul className="divide-y divide-[var(--border-color)] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)]">
          {items.map((item) => {
            const nid = item._id || item.id;
            const mod = String(item.module || item.type || 'general').toLowerCase();
            const Icon =
              mod === 'notices'
                ? Megaphone
                : mod === 'attendance'
                  ? CalendarCheck
                  : mod === 'leave'
                    ? Palmtree
                    : mod === 'security'
                      ? ShieldCheck
                      : mod === 'birthday'
                        ? Cake
                        : Bell;
            const formattedDate = formatDate(item.date || item.createdAt);

            return (
              <li
                key={nid}
                className={`flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                  !item.isRead ? 'bg-orange-500/[0.04]' : ''
                }`}
              >
                <div
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-3"
                  onClick={() => handleOpenItem(item)}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      mod === 'notices'
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
                        : mod === 'attendance'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : mod === 'leave'
                            ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                            : mod === 'security'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon size={17} />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-orange-500" title="Unread" />
                      )}
                      <p className="text-sm font-bold">{item.title}</p>
                      <span className="rounded-md bg-slate-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">
                        {mod}
                      </span>
                      {item.priority && item.priority !== 'normal' && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${priorityBadgeClass(
                            item.priority
                          )}`}
                        >
                          {item.priority}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300">{item.message}</p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>{formattedDate}</span>
                      {item.actor?.name && <span>By {item.actor.name}</span>}
                      {item.actionUrl && item.actionUrl !== '/notifications' && (
                        <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
                          Open <ExternalLink size={11} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-start">
                  {!item.isRead && (
                    <CanButton id="MARK_AS_READ"><button
                      type="button"
                      onClick={() => handleMarkRead(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 text-xs font-semibold hover:border-orange-500/40"
                      title="Mark as read"
                    >
                      <Check size={13} /> Read
                    </button></CanButton>
                  )}
                  <CanButton id="DELETE_NOTIFICATION"><button
                    type="button"
                    onClick={() => handleDismiss(nid)}
                    className="inline-flex items-center rounded-lg border border-[var(--border-color)] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-500"
                    title="Dismiss notification"
                    aria-label="Dismiss notification"
                  >
                    <Trash2 size={14} />
                  </button></CanButton>
                </div>
              </li>
            );
          })}
          </ul>
        </OverlayLoader>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <span>
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[var(--border-color)] px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-[var(--border-color)] px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
