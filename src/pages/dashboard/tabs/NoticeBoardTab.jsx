import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  History,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  UserCheck,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { CanButton, useRoleAccess } from '../../../config/access.jsx';
import { useConfirmation } from '../../../hooks/useConfirmation.jsx';
import noticeService from '../../../services/noticeService.js';
import { formatDate, formatDateTime } from '../../../utils/formatters.js';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import { ListFeedSkeleton } from '../../../components/ui/Loader.jsx';
import {
  PinnedBadge,
  PriorityBadge,
  StatusBadge,
  TargetRolesBadges,
} from '../../../components/notices/NoticeBadges.jsx';
import NoticeComposerModal from '../../../components/notices/NoticeComposerModal.jsx';
import NoticeDetailModal from '../../../components/notices/NoticeDetailModal.jsx';
import NoticeTimelinePanel from '../../../components/notices/NoticeTimelinePanel.jsx';
import {
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  formatRelativeSchedule,
  formatRoleLabel,
} from '../../../components/notices/noticeConstants.js';

const NoticeBoardTab = ({ focusNoticeId = '', embeddedHeader = true }) => {
  const { policy, can } = useRoleAccess();
  const { requestConfirmation, confirmationDialog } = useConfirmation();

  const canCreate = can('CREATE_NOTIFICATION');
  const canSchedule = can('SCHEDULE_NOTICE');
  const canManageAll = can('MANAGE_ALL_NOTICES');

  const [viewTab, setViewTab] = useState('active'); // 'active' | 'scheduled' | 'history' | 'timeline'
  const [scopeMode, setScopeMode] = useState('my_role'); // 'my_role' | 'all_roles'
  const [notices, setNotices] = useState([]);
  const [summary, setSummary] = useState({
    liveCount: 0,
    scheduledCount: 0,
    expiredCount: 0,
    archivedCount: 0,
    unreadCount: 0,
    pinnedCount: 0,
  });
  const [rolesCatalog, setRolesCatalog] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [timelineFullAccess, setTimelineFullAccess] = useState(canManageAll);

  const [isLoading, setLoading] = useState(true);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [detailNotice, setDetailNotice] = useState(null);

  useEffect(() => {
    noticeService
      .getNoticeRoles()
      .then((res) => {
        if (res?.roles) setRolesCatalog(res);
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (!focusNoticeId) return;
    noticeService
      .getNoticeById(focusNoticeId)
      .then((n) => {
        if (n) setDetailNotice(n);
      })
      .catch(() => null);
  }, [focusNoticeId]);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await noticeService.getNotices({
        view: 'board',
        status: viewTab === 'timeline' ? 'all' : viewTab,
        scope: canManageAll ? scopeMode : 'my_role',
        category: categoryFilter,
        priority: priorityFilter,
        unreadOnly: unreadOnly ? 'true' : undefined,
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 100,
      });
      setNotices(res?.notices || []);
      if (res?.summary) setSummary(res.summary);
    } catch {
      toast.error('Unable to fetch notice board circulars.');
    } finally {
      setLoading(false);
    }
  }, [viewTab, scopeMode, canManageAll, categoryFilter, priorityFilter, unreadOnly, search]);

  const loadTimeline = useCallback(async () => {
    setTimelineLoading(true);
    try {
      const res = await noticeService.getNoticeTimeline({
        view: 'board',
        scope: canManageAll ? scopeMode : 'my_role',
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 120,
      });
      setTimelineEvents(res?.events || []);
      setTimelineFullAccess(Boolean(res?.fullActivityAccess));
    } catch {
      toast.error('Unable to load notice timeline.');
    } finally {
      setTimelineLoading(false);
    }
  }, [scopeMode, canManageAll, search]);

  useEffect(() => {
    if (viewTab === 'timeline') {
      loadTimeline();
    } else {
      loadNotices();
    }
  }, [viewTab, loadNotices, loadTimeline]);

  const refreshAll = useCallback(() => {
    loadNotices();
    if (viewTab === 'timeline') loadTimeline();
  }, [loadNotices, loadTimeline, viewTab]);

  const handleQuickAcknowledge = async (e, notice) => {
    e.stopPropagation();
    const id = notice._id || notice.id;
    try {
      const updated = await noticeService.acknowledgeNotice(id);
      setNotices((prev) =>
        prev.map((item) => (String(item._id || item.id) === String(id) ? updated : item))
      );
      toast.success('Circular acknowledged.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to acknowledge.');
    }
  };

  const pinnedNotices = useMemo(
    () => (viewTab === 'active' ? notices.filter((n) => n.pinned) : []),
    [notices, viewTab]
  );
  const regularNotices = useMemo(
    () => (viewTab === 'active' ? notices.filter((n) => !n.pinned) : notices),
    [notices, viewTab]
  );

  const showScheduledTab =
    canManageAll || canSchedule || canCreate || (summary.scheduledCount || 0) > 0;

  const tabs = [
    { id: 'active', label: 'Active', count: summary.liveCount || 0, icon: Megaphone },
    ...(showScheduledTab
      ? [{ id: 'scheduled', label: 'Scheduled', count: summary.scheduledCount || 0, icon: CalendarClock }]
      : []),
    {
      id: 'history',
      label: 'Past & Expired',
      count: (summary.expiredCount || 0) + (summary.archivedCount || 0),
      icon: Clock,
    },
    { id: 'timeline', label: 'Timeline', icon: History },
  ];

  const roleLabel = formatRoleLabel(policy?.role || 'member', rolesCatalog?.roles);

  const renderNoticeRow = (n, idx) => {
    const nid = n._id || n.id || idx;
    const status = n.effectiveStatus || n.status || 'published';
    const isUrgent = n.priority === 'urgent' || n.priority === 'high';
    const accentColor =
      n.priority === 'urgent'
        ? 'bg-rose-500'
        : n.pinned || isUrgent
          ? 'bg-orange-500'
          : !n.isRead && status === 'published'
            ? 'bg-amber-500'
            : 'bg-[var(--border-color)] group-hover:bg-orange-400/75';

    return (
      <motion.article
        key={nid}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.14 }}
        onClick={() => setDetailNotice(n)}
        className={`group relative flex flex-col justify-between gap-3.5 overflow-hidden rounded-2xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
          n.pinned && status === 'published'
            ? 'border-orange-300/80 bg-orange-50/60 hover:border-orange-400 dark:border-orange-500/35 dark:bg-orange-500/[0.06]'
            : !n.isRead && status === 'published'
              ? 'border-orange-400/50 bg-[var(--surface-1)] hover:border-orange-400'
              : 'border-[var(--border-color)] bg-[var(--surface-1)] hover:border-orange-400/60'
        }`}
      >
        {/* Left Accent Strip */}
        <span
          className={`absolute left-0 top-3.5 bottom-3.5 w-1 rounded-r-full transition-colors ${accentColor}`}
          aria-hidden="true"
        />

        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pl-1.5">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] text-xl shadow-sm">
              {n.icon || '📢'}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {!n.isRead && status === 'published' && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-300 shrink-0"
                    title="Unread"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                    New
                  </span>
                )}
                <h4 className="text-[15px] sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] group-hover:text-orange-600 dark:group-hover:text-orange-400 transition truncate">
                  {n.title}
                </h4>
                {n.pinned && <PinnedBadge />}
                {status !== 'published' && <StatusBadge status={status} />}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                <span>
                  By <strong className="font-semibold text-[var(--text-primary)]">{n.author || 'Administration'}</strong>
                </span>
                {n.noticeCode && (
                  <>
                    <span aria-hidden="true" className="opacity-40">•</span>
                    <span className="rounded-md border border-[var(--border-color)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                      {n.noticeCode}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
              {n.category || 'General'}
            </span>
            <PriorityBadge priority={n.priority} />
          </div>
        </div>

        {/* Card Body */}
        <p className="pl-1.5 text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
          {n.content || n.desc}
        </p>

        {/* Card Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-color)] pt-3 pl-1.5 text-[11px] text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-2">
            <TargetRolesBadges targetRoles={n.targetRoles} catalogRoles={rolesCatalog?.roles} max={3} />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {n.requiresAcknowledgement && status === 'published' && (
              n.isAcknowledged ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 size={12} /> Acknowledged
                </span>
              ) : (
                <button
                  type="button"
                  onClick={(e) => handleQuickAcknowledge(e, n)}
                  className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/15 hover:bg-orange-500 hover:text-white px-2.5 py-0.5 text-[11px] font-bold text-orange-600 dark:text-orange-300 transition cursor-pointer"
                >
                  <UserCheck size={11} /> Acknowledge
                </button>
              )
            )}

            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2 py-0.5 font-medium tabular-nums">
              <Eye size={12} /> {n.readCount || 0}
            </span>

            {status === 'scheduled' ? (
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {formatDateTime(n.publishAt)} ({formatRelativeSchedule(n.publishAt)})
              </span>
            ) : (
              <span className="font-medium tabular-nums">
                {formatDate(n.publishedAt || n.publishAt || n.createdAt)}
              </span>
            )}

            <ChevronRight
              size={14}
              className="text-[var(--text-secondary)] opacity-60 group-hover:opacity-100 group-hover:text-orange-500 group-hover:translate-x-0.5 transition-all hidden sm:inline"
            />
          </div>
        </div>
      </motion.article>
    );
  };

  return (
    <>
      {confirmationDialog}

      <div className="space-y-4">
        {/* Top Action Bar (only shown on Dashboard tab or when embeddedHeader is true) */}
        {embeddedHeader && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                Notice Board
              </h2>
              <span className="rounded-full bg-[var(--surface-1)] border border-[var(--border-color)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                For <strong className="text-[var(--text-primary)]">{roleLabel}</strong> &amp; All Roles
              </span>
              {(summary.unreadCount || 0) > 0 && (
                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {summary.unreadCount} unread
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canManageAll && (
                <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-0.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setScopeMode('my_role')}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      scopeMode === 'my_role'
                        ? 'bg-[var(--surface-2)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    My Feed
                  </button>
                  <button
                    type="button"
                    onClick={() => setScopeMode('all_roles')}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      scopeMode === 'all_roles'
                        ? 'bg-[var(--surface-2)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    All Roles
                  </button>
                </div>
              )}

              <CanButton id="CREATE_NOTIFICATION">
                <button
                  type="button"
                  onClick={() => {
                    setEditingNotice(null);
                    setComposerOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                >
                  <Plus size={14} /> New Notice
                </button>
              </CanButton>

              {(canCreate || canManageAll) && (
                <Link
                  to="/settings/notice"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400"
                >
                  <Settings size={13} /> Manage
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Unified Toolbar: Tabs + Filters */}
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-color)]">
            <div className="flex flex-wrap items-center gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = viewTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {!embeddedHeader && canManageAll && (
                <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setScopeMode('my_role')}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      scopeMode === 'my_role'
                        ? 'bg-[var(--surface-1)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    My Role ({roleLabel})
                  </button>
                  <button
                    type="button"
                    onClick={() => setScopeMode('all_roles')}
                    className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                      scopeMode === 'all_roles'
                        ? 'bg-[var(--surface-1)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    All Roles
                  </button>
                </div>
              )}

              {viewTab === 'active' && (
                <button
                  type="button"
                  onClick={() => setUnreadOnly((v) => !v)}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    unreadOnly
                      ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-300'
                      : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Unread only
                </button>
              )}

              <button
                type="button"
                onClick={refreshAll}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-2 text-[var(--text-secondary)] hover:border-orange-400 hover:text-[var(--text-primary)] cursor-pointer"
                title="Refresh notices"
                aria-label="Refresh notices"
              >
                <RefreshCw size={13} className={isLoading || timelineLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3">
            <div className="lg:col-span-2">
              <Input
                type="search"
                icon={<Search size={14} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search circulars by title, topic, author, or code..."
              />
            </div>

            {viewTab !== 'timeline' && (
              <>
                <SelectInput
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...NOTICE_CATEGORIES.map((c) => ({
                      value: c.value,
                      label: `${c.icon} ${c.label}`,
                    })),
                  ]}
                />
                <SelectInput
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Priorities' },
                    ...NOTICE_PRIORITIES.map((p) => ({ value: p.value, label: `${p.label} Priority` })),
                  ]}
                />
              </>
            )}
          </div>
        </div>

        {/* Content List */}
        {viewTab === 'timeline' ? (
          <NoticeTimelinePanel
            events={timelineEvents}
            loading={timelineLoading}
            rolesCatalog={rolesCatalog}
            fullActivityAccess={timelineFullAccess}
            roleLabel={roleLabel}
            onSelectNoticeId={(id) => {
              noticeService
                .getNoticeById(id)
                .then((n) => setDetailNotice(n))
                .catch(() => null);
            }}
          />
        ) : isLoading ? (
          <ListFeedSkeleton rows={4} label="Fetching notice board announcements..." />
        ) : notices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--surface-1)] py-14 text-center space-y-2">
            <Megaphone size={28} className="mx-auto text-orange-500/60" />
            <p className="text-sm font-bold text-[var(--text-primary)]">
              No {viewTab === 'active' ? 'official notices' : viewTab} found for your role
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {canCreate
                ? 'Click "New Notice" to publish or schedule an announcement.'
                : 'Official circulars and announcements targeted to your role will appear here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pinnedNotices.length > 0 && (
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 px-1 text-[11px] font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  <Pin size={12} /> Pinned Bulletins
                </p>
                <div
                  className={`grid gap-3.5 ${
                    pinnedNotices.length > 1 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {pinnedNotices.map(renderNoticeRow)}
                </div>
              </div>
            )}

            {regularNotices.length > 0 && (
              <div className="space-y-2.5">
                {pinnedNotices.length > 0 && (
                  <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
                    Recent Circulars
                  </p>
                )}
                <div
                  className={`grid gap-3.5 ${
                    regularNotices.length > 1 ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {regularNotices.map(renderNoticeRow)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <NoticeComposerModal
        isOpen={composerOpen}
        initialNotice={editingNotice}
        rolesCatalog={rolesCatalog}
        onClose={() => {
          setComposerOpen(false);
          setEditingNotice(null);
        }}
        onSaved={() => refreshAll()}
      />

      {detailNotice && (
        <NoticeDetailModal
          notice={detailNotice}
          rolesCatalog={rolesCatalog}
          onClose={() => setDetailNotice(null)}
          onEdit={(n) => {
            setEditingNotice(n);
            setComposerOpen(true);
          }}
          onUpdated={(updated) => {
            setNotices((prev) =>
              prev.map((item) =>
                String(item._id || item.id) === String(updated._id || updated.id) ? updated : item
              )
            );
            refreshAll();
          }}
          onDeleted={() => refreshAll()}
          requestConfirmation={requestConfirmation}
        />
      )}
    </>
  );
};

export default NoticeBoardTab;
