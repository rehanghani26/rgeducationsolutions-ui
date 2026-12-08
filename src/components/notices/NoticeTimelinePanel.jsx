import React, { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Pin,
  RotateCcw,
} from 'lucide-react';
import { formatDate, formatTime } from '../../utils/formatters.js';
import { ListFeedSkeleton } from '../ui/Loader.jsx';
import { PriorityBadge, StatusBadge, TargetRolesBadges } from './NoticeBadges.jsx';
import { formatRoleLabel } from './noticeConstants.js';

const ACTION_FILTERS = [
  { id: 'all', label: 'All Events' },
  { id: 'PUBLISHED', label: 'Published' },
  { id: 'SCHEDULED', label: 'Scheduled' },
  { id: 'NOTIFIED', label: 'Notifications' },
  { id: 'UPDATED', label: 'Updates' },
  { id: 'EXPIRED', label: 'Expired' },
  { id: 'ARCHIVED', label: 'Archived' },
];

const ACTION_ICONS = {
  CREATED: CheckCircle2,
  SCHEDULED: CalendarClock,
  RESCHEDULED: CalendarClock,
  PUBLISHED: CheckCircle2,
  NOTIFIED: Bell,
  PINNED: Pin,
  UNPINNED: Pin,
  UPDATED: Edit3,
  EXPIRED: Clock,
  ARCHIVED: Archive,
  RESTORED: RotateCcw,
};

function groupLabel(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return 'Earlier';
  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === todayStr) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return formatDate(d);
}

export default function NoticeTimelinePanel({
  events = [],
  loading = false,
  rolesCatalog = null,
  fullActivityAccess = false,
  roleLabel = '',
  onSelectNoticeId,
}) {
  const [actionFilter, setActionFilter] = useState('all');
  const catalogRoles = rolesCatalog?.roles || [];

  const filtered = useMemo(() => {
    if (!fullActivityAccess || actionFilter === 'all') return events;
    return events.filter((ev) => String(ev.action || '').toUpperCase() === actionFilter);
  }, [events, actionFilter, fullActivityAccess]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const ev of filtered) {
      const label = groupLabel(ev.timestamp);
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(ev);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {fullActivityAccess ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {ACTION_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActionFilter(f.id)}
                className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  actionFilter === f.id
                    ? 'border-orange-500 bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                    : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-orange-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            Published circular timeline for <strong className="text-[var(--text-primary)]">{roleLabel || 'your role'}</strong> &amp; All Roles
          </p>
        )}

        <span className="text-xs font-semibold text-[var(--text-secondary)]">
          {filtered.length} {fullActivityAccess ? 'timeline event' : 'published notice'}
          {filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <ListFeedSkeleton rows={5} label="Loading notice timeline history..." />
      ) : grouped.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-10 text-center space-y-2">
          <History size={28} className="mx-auto text-orange-500/60" />
          <p className="text-sm font-bold text-[var(--text-primary)]">No timeline entries found</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {fullActivityAccess
              ? 'Publishing, scheduling, notifications, updates, and expirations appear here chronologically.'
              : 'Published notices targeted to your role or all roles will appear here chronologically.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([dayLabel, dayEvents]) => (
            <div key={dayLabel} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[var(--text-primary)]">
                  {dayLabel}
                </span>
                <span className="h-px flex-1 bg-[var(--border-color)]" />
              </div>

              <ol className="relative border-l-2 border-[var(--border-color)] ml-3 space-y-3 pl-5">
                {dayEvents.map((ev) => {
                  const Icon = ACTION_ICONS[ev.action] || History;
                  return (
                    <li key={ev.id} className="relative">
                      <span className="absolute -left-[29px] top-3 flex h-4 w-4 items-center justify-center rounded-full border-2 border-orange-500 bg-[var(--surface-1)] text-orange-500">
                        <Icon size={9} />
                      </span>
                      <div
                        onClick={() => ev.noticeId && onSelectNoticeId?.(ev.noticeId)}
                        className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 transition hover:border-orange-400/70 cursor-pointer space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="text-base">{ev.icon || '📢'}</span>
                            {fullActivityAccess ? (
                              <>
                                <span className="text-xs font-extrabold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                                  {ev.label}
                                </span>
                                <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                                  — {ev.noticeTitle}
                                </span>
                                <StatusBadge status={ev.effectiveStatus} />
                              </>
                            ) : (
                              <>
                                <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                                  {ev.noticeTitle}
                                </span>
                                <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                  {ev.category || 'General'}
                                </span>
                                <PriorityBadge priority={ev.priority} />
                              </>
                            )}
                          </div>
                          <span className="text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                            {formatTime(ev.timestamp)}
                          </span>
                        </div>

                        {(ev.noticeContent || ev.details) && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            {fullActivityAccess ? ev.details : ev.noticeContent || ev.details}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <TargetRolesBadges
                            targetRoles={ev.targetRoles}
                            catalogRoles={catalogRoles}
                            max={3}
                          />
                          <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                            {fullActivityAccess
                              ? `Actor: ${ev.actorName || 'System'} (${formatRoleLabel(ev.actorRole || 'system', catalogRoles)})`
                              : `Published by ${ev.actorName || 'Administration'}`}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
