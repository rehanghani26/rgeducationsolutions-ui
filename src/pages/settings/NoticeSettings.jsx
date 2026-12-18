import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  Bell,
  CalendarClock,
  Clock,
  Edit3,
  Eye,
  FileEdit,
  History,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useRoleAccess } from '../../config/access.jsx';
import { useConfirmation } from '../../hooks/useConfirmation.jsx';
import noticeService from '../../services/noticeService.js';
import { formatDateTime } from '../../utils/formatters.js';
import { ListFeedSkeleton, SpinnerLoader } from '../../components/ui/Loader.jsx';
import { Input, SelectInput } from '../../components/ui/FormControls.jsx';
import {
  PinnedBadge,
  PriorityBadge,
  StatusBadge,
  TargetRolesBadges,
} from '../../components/notices/NoticeBadges.jsx';
import { NoticeComposerForm } from '../../components/notices/NoticeComposerModal.jsx';
import NoticeDetailModal from '../../components/notices/NoticeDetailModal.jsx';
import NoticeTimelinePanel from '../../components/notices/NoticeTimelinePanel.jsx';
import {
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  formatRelativeSchedule,
  formatRoleLabel,
} from '../../components/notices/noticeConstants.js';

const MANAGEMENT_TABS = [
  { id: 'published', label: 'Live', icon: Megaphone },
  { id: 'scheduled', label: 'Scheduled', icon: CalendarClock },
  { id: 'draft', label: 'Drafts', icon: FileEdit },
  { id: 'history', label: 'History', icon: Archive },
  { id: 'timeline', label: 'Timeline', icon: History },
];

export default function NoticeSettings() {
  const { can, hasModule } = useRoleAccess();
  const { requestConfirmation, confirmationDialog } = useConfirmation();

  const canCreate = can('CREATE_NOTIFICATION');
  const canManageScheduler = hasModule('settings') && can('UPDATE_SETTINGS');
  const canManageAll = can('MANAGE_ALL_NOTICES');

  const [activeTab, setActiveTab] = useState('published');
  const [composerOpen, setComposerOpen] = useState(canCreate);
  const [editingNotice, setEditingNotice] = useState(null);
  const [detailNotice, setDetailNotice] = useState(null);

  const [notices, setNotices] = useState([]);
  const [summary, setSummary] = useState({
    liveCount: 0,
    scheduledCount: 0,
    draftCount: 0,
    expiredCount: 0,
    archivedCount: 0,
  });
  const [rolesCatalog, setRolesCatalog] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);

  const [isLoading, setLoading] = useState(true);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [busyId, setBusyId] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => {
    noticeService
      .getNoticeRoles()
      .then((res) => {
        if (res?.roles) setRolesCatalog(res);
      })
      .catch(() => null);
  }, []);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await noticeService.getNotices({
        view: 'manage',
        status: activeTab === 'timeline' ? 'all' : activeTab,
        category: categoryFilter,
        priority: priorityFilter,
        targetRole: roleFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 100,
      });
      setNotices(res?.notices || []);
      if (res?.summary) setSummary(res.summary);
    } catch {
      toast.error('Unable to load notices.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, categoryFilter, priorityFilter, roleFilter, search]);

  const loadTimeline = useCallback(async () => {
    setTimelineLoading(true);
    try {
      const res = await noticeService.getNoticeTimeline({
        view: 'manage',
        targetRole: roleFilter,
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 120,
      });
      setTimelineEvents(res?.events || []);
    } catch {
      toast.error('Unable to load notice timeline.');
    } finally {
      setTimelineLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    if (activeTab === 'timeline') {
      loadTimeline();
    } else {
      loadNotices();
    }
  }, [activeTab, loadNotices, loadTimeline]);

  const refreshAll = useCallback(() => {
    loadNotices();
    if (activeTab === 'timeline') loadTimeline();
  }, [loadNotices, loadTimeline, activeTab]);

  const handleSaved = (saved) => {
    setEditingNotice(null);
    if (saved?.effectiveStatus && activeTab !== 'timeline') {
      setActiveTab(
        ['expired', 'archived'].includes(saved.effectiveStatus)
          ? 'history'
          : saved.effectiveStatus
      );
    }
    refreshAll();
  };

  const handleQuickAction = async (id, fn, msg) => {
    setBusyId(id);
    try {
      await fn();
      if (msg) toast.success(msg);
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Action failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (notice) => {
    const id = notice._id || notice.id;
    const ok = await requestConfirmation(
      `Remove notice "${notice.title}" permanently? This cannot be undone.`
    );
    if (!ok) return;
    handleQuickAction(id, () => noticeService.deleteNotice(id), 'Notice deleted.');
  };

  const roleFilterOptions = useMemo(() => {
    const list = rolesCatalog?.roles || [];
    return [
      { value: 'all', label: 'All Target Roles' },
      ...list.map((r) => ({ value: r.role, label: r.label })),
    ];
  }, [rolesCatalog]);

  const tabCounts = {
    published: summary.liveCount || 0,
    scheduled: summary.scheduledCount || 0,
    draft: summary.draftCount || 0,
    history: (summary.expiredCount || 0) + (summary.archivedCount || 0),
  };

  return (
    <>
      {confirmationDialog}

      <div className="space-y-4">
        {/* Clean Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                Notice Board &amp; Bulletins
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Shield size={11} className="text-orange-500" />
                {canManageAll ? 'School-Wide Scope' : canCreate ? 'Creator Scope' : 'View-Only'}
              </span>
              {canManageScheduler && (
                <Link to="/settings/scheduler" className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                  <CalendarClock size={11} />
                  Scheduler settings
                </Link>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Publish or schedule role-wise circulars, manage alerts, and inspect timeline history.
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={() => {
                if (editingNotice) setEditingNotice(null);
                setComposerOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer shrink-0"
            >
              <Plus size={14} />
              {composerOpen && !editingNotice ? 'Hide Composer' : 'New Notice'}
            </button>
          )}
        </div>

        {/* Streamlined Composer Card */}
        <AnimatePresence initial={false}>
          {(composerOpen || editingNotice) && (canCreate || editingNotice) && (
            <motion.section
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                <h3 className="text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                  <Megaphone size={16} className="text-orange-500" />
                  {editingNotice ? `Editing: ${editingNotice.title}` : 'Publish New Notice'}
                </h3>
                {editingNotice && (
                  <button
                    type="button"
                    onClick={() => setEditingNotice(null)}
                    className="rounded-lg border border-[var(--border-color)] px-2.5 py-1 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>

              <NoticeComposerForm
                inline
                initialNotice={editingNotice}
                rolesCatalog={rolesCatalog}
                onSaved={handleSaved}
                onCancel={() => {
                  setEditingNotice(null);
                  setComposerOpen(false);
                }}
              />
            </motion.section>
          )}
        </AnimatePresence>

        {/* Management Toolbar + Feed */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-color)]">
            <div className="flex flex-wrap items-center gap-1">
              {MANAGEMENT_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{tab.label}</span>
                    {count !== undefined && (
                      <span
                        className={`rounded-full px-1.5 text-[10px] font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 border-b border-[var(--border-color)]">
            <Input
              type="search"
              icon={<Search size={14} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, code, content..."
            />

            <SelectInput
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={roleFilterOptions}
            />

            {activeTab !== 'timeline' && (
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

          <div className="p-3.5">
            {activeTab === 'timeline' ? (
              <NoticeTimelinePanel
                events={timelineEvents}
                loading={timelineLoading}
                rolesCatalog={rolesCatalog}
                fullActivityAccess
                onSelectNoticeId={(id) => {
                  noticeService
                    .getNoticeById(id)
                    .then((n) => setDetailNotice(n))
                    .catch(() => null);
                }}
              />
            ) : isLoading ? (
              <ListFeedSkeleton rows={4} compact label="Loading notices..." />
            ) : notices.length === 0 ? (
              <div className="py-12 text-center space-y-1.5">
                <Megaphone size={26} className="mx-auto text-orange-500/60" />
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  No {activeTab === 'history' ? 'historical or archived' : activeTab} notices yet
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {activeTab === 'scheduled'
                    ? 'Open Advanced Settings in the composer to schedule future circulars.'
                    : 'Use the composer above to publish a circular.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-color)]">
                {notices.map((n) => {
                  const nid = n._id || n.id;
                  const perms = n.permissions || {};
                  const status = n.effectiveStatus || n.status || 'published';
                  const isBusy = busyId === nid;

                  return (
                    <article
                      key={nid}
                      className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div
                        className="flex items-start gap-3 min-w-0 flex-1 cursor-pointer group"
                        onClick={() => setDetailNotice(n)}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] text-lg">
                          {n.icon || '📢'}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-orange-600 dark:group-hover:text-orange-400 transition">
                              {n.title}
                            </h4>
                            <StatusBadge status={status} />
                            <PriorityBadge priority={n.priority} />
                            {n.pinned && <PinnedBadge />}
                            <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                              {n.category || 'General'}
                            </span>
                          </div>

                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {n.content}
                          </p>

                          <div className="flex flex-wrap items-center gap-2.5 pt-0.5 text-[11px] text-[var(--text-secondary)]">
                            <TargetRolesBadges
                              targetRoles={n.targetRoles}
                              catalogRoles={rolesCatalog?.roles}
                              max={3}
                            />
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} className="text-orange-500" />
                              {status === 'scheduled'
                                ? `${formatDateTime(n.publishAt)} (${formatRelativeSchedule(n.publishAt)})`
                                : formatDateTime(n.publishedAt || n.publishAt || n.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Eye size={11} /> {n.readCount || 0}
                            </span>
                            <span>
                              By <strong className="text-[var(--text-primary)]">{n.author || 'Admin'}</strong>
                              {n.createdBy?.role
                                ? ` (${formatRoleLabel(n.createdBy.role, rolesCatalog?.roles)})`
                                : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Compact Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1 shrink-0 sm:pl-3">
                        <button
                          type="button"
                          onClick={() => setDetailNotice(n)}
                          className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-1.5 text-[var(--text-secondary)] hover:border-orange-400 hover:text-orange-500 cursor-pointer"
                          title="Inspect timeline & reads"
                        >
                          <History size={14} />
                        </button>

                        {perms.canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotice(n);
                              setComposerOpen(true);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-1.5 text-[var(--text-secondary)] hover:border-orange-400 hover:text-[var(--text-primary)] cursor-pointer"
                            title="Edit or reschedule"
                          >
                            <Edit3 size={14} />
                          </button>
                        )}

                        {perms.canPin && status === 'published' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickAction(
                                nid,
                                () => noticeService.togglePinNotice(nid),
                                n.pinned ? 'Unpinned notice.' : 'Pinned notice.'
                              )
                            }
                            className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-1.5 text-[var(--text-secondary)] hover:border-orange-400 hover:text-orange-500 cursor-pointer"
                            title={n.pinned ? 'Unpin' : 'Pin to top'}
                          >
                            {n.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                          </button>
                        )}

                        {perms.canPublishNow && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickAction(
                                nid,
                                () => noticeService.publishNoticeNow(nid),
                                'Notice published live!'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                            title="Publish immediately"
                          >
                            <Send size={12} /> Publish
                          </button>
                        )}

                        {perms.canNotify && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickAction(
                                nid,
                                () => noticeService.resendNoticeNotification(nid),
                                'Notifications dispatched to target roles!'
                              )
                            }
                            className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-1.5 text-[var(--text-secondary)] hover:border-orange-400 hover:text-orange-500 cursor-pointer"
                            title="Send notification alert"
                          >
                            <Bell size={14} />
                          </button>
                        )}

                        {perms.canArchive && ['published', 'scheduled', 'draft'].includes(status) && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickAction(
                                nid,
                                () => noticeService.archiveNotice(nid),
                                'Notice archived to history.'
                              )
                            }
                            className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-1.5 text-[var(--text-secondary)] hover:border-amber-400 hover:text-amber-500 cursor-pointer"
                            title="Archive to history"
                          >
                            <Archive size={14} />
                          </button>
                        )}

                        {perms.canArchive && ['expired', 'archived'].includes(status) && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickAction(
                                nid,
                                () => noticeService.restoreNotice(nid),
                                'Notice restored & published.'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 cursor-pointer"
                            title="Restore & republish"
                          >
                            <RotateCcw size={12} /> Restore
                          </button>
                        )}

                        {perms.canDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(n)}
                            className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                            title="Delete permanently"
                          >
                            {isBusy ? <SpinnerLoader size="xs" /> : <Trash2 size={14} />}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {detailNotice && (
        <NoticeDetailModal
          notice={detailNotice}
          rolesCatalog={rolesCatalog}
          onClose={() => setDetailNotice(null)}
          onEdit={(n) => {
            setEditingNotice(n);
            setComposerOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onUpdated={() => refreshAll()}
          onDeleted={() => refreshAll()}
          requestConfirmation={requestConfirmation}
        />
      )}
    </>
  );
}
