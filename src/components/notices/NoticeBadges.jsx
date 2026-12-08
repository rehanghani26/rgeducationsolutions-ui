import React from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  Globe2,
  Pin,
  Users,
} from 'lucide-react';
import { formatRoleLabel } from './noticeConstants.js';

export function PriorityBadge({ priority = 'medium' }) {
  const p = String(priority || 'medium').toLowerCase();
  const styles = {
    urgent: {
      cls: 'border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-300',
      dot: 'bg-rose-500',
    },
    high: {
      cls: 'border-orange-500/30 bg-orange-500/15 text-orange-600 dark:text-orange-300',
      dot: 'bg-orange-500',
    },
    medium: {
      cls: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
      dot: 'bg-amber-400',
    },
    low: {
      cls: 'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)]',
      dot: 'bg-stone-400',
    },
  };
  const cfg = styles[p] || styles.medium;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${cfg.cls}`}
    >
      {p === 'urgent' ? (
        <AlertTriangle size={10} />
      ) : (
        <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      )}
      {p}
    </span>
  );
}

export function StatusBadge({ status = 'published' }) {
  const s = String(status || 'published').toLowerCase();
  const map = {
    published: {
      label: 'Live',
      icon: CheckCircle2,
      cls: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    },
    scheduled: {
      label: 'Scheduled',
      icon: Clock,
      cls: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    },
    draft: {
      label: 'Draft',
      icon: FileEdit,
      cls: 'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)]',
    },
    expired: {
      label: 'Expired',
      icon: Clock,
      cls: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    },
    archived: {
      label: 'Archived',
      icon: Archive,
      cls: 'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)]',
    },
  };
  const cfg = map[s] || map.published;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${cfg.cls}`}
    >
      <Icon size={10} />
      {cfg.label}
    </span>
  );
}

export function PinnedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-300">
      <Pin size={10} />
      Pinned
    </span>
  );
}

export function TargetRolesBadges({ targetRoles = ['all'], catalogRoles = [], max = 3 }) {
  const roles = Array.isArray(targetRoles) && targetRoles.length ? targetRoles : ['all'];
  const isAll = roles.includes('all');

  if (isAll) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 dark:text-orange-300">
        <Globe2 size={11} />
        All Roles
      </span>
    );
  }

  const visible = roles.slice(0, max);
  const extra = roles.length - visible.length;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visible.map((r) => (
        <span
          key={r}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]"
        >
          <Users size={10} className="text-orange-500" />
          {formatRoleLabel(r, catalogRoles)}
        </span>
      ))}
      {extra > 0 && (
        <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
          +{extra}
        </span>
      )}
    </div>
  );
}
