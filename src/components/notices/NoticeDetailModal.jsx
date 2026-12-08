import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  History,
  Pin,
  PinOff,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import noticeService from '../../services/noticeService.js';
import { formatDateTime } from '../../utils/formatters.js';
import { SpinnerLoader } from '../ui/Loader.jsx';
import { formatRoleLabel } from './noticeConstants.js';
import {
  PinnedBadge,
  PriorityBadge,
  StatusBadge,
  TargetRolesBadges,
} from './NoticeBadges.jsx';

export default function NoticeDetailModal({
  notice: initialNotice,
  rolesCatalog = null,
  onClose,
  onEdit,
  onUpdated,
  onDeleted,
  requestConfirmation,
}) {
  const [notice, setNotice] = useState(initialNotice);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'timeline' | 'receipts'

  const nid = initialNotice?._id || initialNotice?.id;
  const catalogRoles = rolesCatalog?.roles || [];

  useEffect(() => {
    setNotice(initialNotice);
    setActiveTab('overview');
  }, [initialNotice]);

  useEffect(() => {
    if (!nid) return;
    let active = true;
    setLoadingDetail(true);

    // Mark read & fetch full detail with timeline & receipts
    noticeService
      .markNoticeRead(nid)
      .catch(() => null)
      .then(() => noticeService.getNoticeById(nid))
      .then((full) => {
        if (active && full) {
          setNotice(full);
          onUpdated?.(full);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [nid]);

  useEffect(() => {
    if (!nid) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [nid, onClose]);

  if (!notice) return null;

  const perms = notice.permissions || {};
  const status = notice.effectiveStatus || notice.status || 'published';
  const timeline = Array.isArray(notice.timeline) ? notice.timeline : [];
  const readBy = Array.isArray(notice.readBy) ? notice.readBy : [];
  const ackBy = Array.isArray(notice.acknowledgedBy) ? notice.acknowledgedBy : [];
  const delivery = notice.notificationConfig?.lastDispatch;

  const runAction = async (key, fn, successMsg) => {
    setBusyAction(key);
    try {
      const updated = await fn();
      if (updated) {
        setNotice(updated);
        onUpdated?.(updated);
      }
      if (successMsg) toast.success(successMsg);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Action failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleAcknowledge = () =>
    runAction('ack', () => noticeService.acknowledgeNotice(nid), 'Notice acknowledged!');

  const handleTogglePin = () =>
    runAction(
      'pin',
      () => noticeService.togglePinNotice(nid),
      notice.pinned ? 'Notice unpinned.' : 'Notice pinned to top.'
    );

  const handlePublishNow = () =>
    runAction('publish', () => noticeService.publishNoticeNow(nid), 'Notice published live!');

  const handleArchive = () =>
    runAction('archive', () => noticeService.archiveNotice(nid), 'Notice moved to archive history.');

  const handleRestore = () =>
    runAction('restore', () => noticeService.restoreNotice(nid), 'Notice restored & published!');

  const handleResendAlert = async () => {
    setBusyAction('notify');
    try {
      const res = await noticeService.resendNoticeNotification(nid);
      if (res?.notice) {
        setNotice(res.notice);
        onUpdated?.(res.notice);
      }
      toast.success(
        `Notification dispatched to ${res?.delivery?.recipientCount ?? 0} recipient(s)!`
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Unable to resend notification.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDelete = async () => {
    const ok = requestConfirmation
      ? await requestConfirmation(`Delete "${notice.title}" permanently?`)
      : window.confirm(`Delete "${notice.title}" permanently?`);
    if (!ok) return;
    setBusyAction('delete');
    try {
      await noticeService.deleteNotice(nid);
      toast.success('Notice deleted.');
      onDeleted?.(nid);
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Unable to delete notice.');
    } finally {
      setBusyAction('');
    }
  };

  const canSeeActivityTimeline = Boolean(
    perms.canEdit || perms.canDelete || perms.canViewAnalytics
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-detail-heading"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-6 shadow-2xl space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--surface-2)] text-2xl">
              {notice.icon || '📢'}
            </span>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {notice.noticeCode && (
                  <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black tracking-wider text-[var(--text-secondary)]">
                    {notice.noticeCode}
                  </span>
                )}
                <StatusBadge status={status} />
                <PriorityBadge priority={notice.priority} />
                {notice.pinned && <PinnedBadge />}
                <span className="rounded-full border border-[var(--border-color)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                  {notice.category || 'General'}
                </span>
              </div>
              <h2
                id="notice-detail-heading"
                className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] leading-snug"
              >
                {notice.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-color)] p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0"
            aria-label="Close notice detail"
          >
            <X size={16} />
          </button>
        </div>

        {/* Sub Tabs */}
        {(canSeeActivityTimeline || perms.canViewAnalytics) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-1">
              {[
                { id: 'overview', label: 'Circular Details' },
                ...(canSeeActivityTimeline
                  ? [{ id: 'timeline', label: `Timeline (${timeline.length})` }]
                  : []),
                ...(perms.canViewAnalytics
                  ? [{ id: 'receipts', label: `Reads & Ack (${notice.readCount ?? readBy.length})` }]
                  : []),
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {loadingDetail && <SpinnerLoader size="xs" text="Syncing..." />}
          </div>
        )}

        {/* Tab Body */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-2)] p-4 text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
              {notice.content}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3 space-y-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                  Target Audience (Role-Wise)
                </span>
                <TargetRolesBadges targetRoles={notice.targetRoles} catalogRoles={catalogRoles} max={10} />
              </div>

              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3 space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                  Schedule & Validity
                </span>
                <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <CalendarClock size={13} className="text-orange-500" />
                  {status === 'scheduled'
                    ? `Scheduled: ${formatDateTime(notice.publishAt)}`
                    : `Published: ${formatDateTime(notice.publishedAt || notice.publishAt || notice.createdAt)}`}
                </p>
                {notice.expiresAt && (
                  <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Clock size={12} />
                    Expires: {formatDateTime(notice.expiresAt)}
                  </p>
                )}
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Author: <strong className="text-[var(--text-primary)]">{notice.author || 'Administration'}</strong>
                  {notice.createdBy?.role ? ` (${formatRoleLabel(notice.createdBy.role, catalogRoles)})` : ''}
                </p>
              </div>
            </div>

            {delivery && (
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                  <Bell size={13} className="text-orange-500" />
                  Notification Delivery
                </span>
                <span className="text-[var(--text-secondary)]">
                  In-App: {delivery.inApp ? 'Sent' : 'Off'} • Email: {delivery.email?.sent || 0} • Push:{' '}
                  {delivery.push?.sent || 0} • SMS: {delivery.sms?.sent || 0}
                </span>
              </div>
            )}

            {/* Reader Acknowledge Banner */}
            {(notice.requiresAcknowledgement || notice.isAcknowledged) && status === 'published' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-300/60 bg-orange-50/70 dark:border-orange-500/30 dark:bg-orange-500/10 p-3.5">
                <div className="flex items-center gap-2 text-xs">
                  <UserCheck size={16} className="text-orange-600 dark:text-orange-400 shrink-0" />
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">
                      {notice.isAcknowledged
                        ? 'You acknowledged this circular'
                        : 'Acknowledgement requested'}
                    </p>
                    {notice.acknowledgedAt && (
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Confirmed on {formatDateTime(notice.acknowledgedAt)}
                      </p>
                    )}
                  </div>
                </div>
                {!notice.isAcknowledged && (
                  <button
                    type="button"
                    disabled={busyAction === 'ack'}
                    onClick={handleAcknowledge}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {busyAction === 'ack' ? <SpinnerLoader size="xs" tone="white" /> : <CheckCircle2 size={14} />}
                    Acknowledge Circular
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-3">
            {timeline.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                No lifecycle events recorded yet.
              </p>
            ) : (
              <ol className="relative border-l-2 border-[var(--border-color)] ml-3 space-y-4 pl-5 py-1">
                {timeline.map((ev, idx) => (
                  <li key={`${ev.action}-${idx}`} className="relative">
                    <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-orange-500 bg-[var(--surface-1)]" />
                    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
                          <History size={12} className="text-orange-500" />
                          {ev.label}
                        </span>
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          {formatDateTime(ev.timestamp)}
                        </span>
                      </div>
                      {ev.details && (
                        <p className="text-xs text-[var(--text-secondary)]">{ev.details}</p>
                      )}
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        By {ev.actorName || 'System'} ({formatRoleLabel(ev.actorRole || 'system', catalogRoles)})
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {activeTab === 'receipts' && perms.canViewAnalytics && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                  Unique Readers
                </p>
                <p className="text-lg font-black text-[var(--text-primary)] flex items-center gap-1.5 mt-0.5">
                  <Eye size={16} className="text-orange-500" />
                  {readBy.length}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                  Acknowledgements
                </p>
                <p className="text-lg font-black text-[var(--text-primary)] flex items-center gap-1.5 mt-0.5">
                  <UserCheck size={16} className="text-emerald-500" />
                  {ackBy.length}
                </p>
              </div>
            </div>

            {readBy.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                No users have opened this notice yet.
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-color)] rounded-xl border border-[var(--border-color)]">
                {readBy.map((r, i) => {
                  const ack = ackBy.find((a) => String(a.userId) === String(r.userId));
                  const canSeeActivityTimeline = Boolean(
    perms.canEdit || perms.canDelete || perms.canViewAnalytics
  );

  return (
                    <div key={`${r.userId}-${i}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--text-primary)] truncate">
                          {r.userName || 'User'}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {formatRoleLabel(r.userRole, catalogRoles)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Read {formatDateTime(r.readAt)}
                        </p>
                        {ack && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 size={10} /> Acknowledged
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Footer Management Bar (Access-wise) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-color)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {perms.canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onEdit?.(notice);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400 cursor-pointer"
              >
                <Edit3 size={13} /> Edit
              </button>
            )}
            {perms.canPin && status === 'published' && (
              <button
                type="button"
                disabled={busyAction === 'pin'}
                onClick={handleTogglePin}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400 cursor-pointer"
              >
                {notice.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                {notice.pinned ? 'Unpin' : 'Pin'}
              </button>
            )}
            {perms.canPublishNow && (
              <button
                type="button"
                disabled={busyAction === 'publish'}
                onClick={handlePublishNow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <Send size={13} /> Publish Now
              </button>
            )}
            {perms.canNotify && (
              <button
                type="button"
                disabled={busyAction === 'notify'}
                onClick={handleResendAlert}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400 cursor-pointer"
              >
                <Bell size={13} className="text-orange-500" />
                {busyAction === 'notify' ? 'Sending...' : 'Notify Roles'}
              </button>
            )}
            {perms.canArchive && ['published', 'scheduled', 'draft'].includes(status) && (
              <button
                type="button"
                disabled={busyAction === 'archive'}
                onClick={handleArchive}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:border-amber-400 cursor-pointer"
              >
                <Archive size={13} /> Archive
              </button>
            )}
            {perms.canArchive && ['expired', 'archived'].includes(status) && (
              <button
                type="button"
                disabled={busyAction === 'restore'}
                onClick={handleRestore}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
              >
                <RotateCcw size={13} /> Restore &amp; Republish
              </button>
            )}
            {perms.canDelete && (
              <button
                type="button"
                disabled={busyAction === 'delete'}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 size={13} /> Delete
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-color)] px-4 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-2)] cursor-pointer ml-auto"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
