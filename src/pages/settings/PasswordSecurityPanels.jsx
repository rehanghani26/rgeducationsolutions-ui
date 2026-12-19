import React from 'react';
import { format } from 'date-fns';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';

import { CanButton, normalizeRole } from '../../config/access.jsx';
import { CheckboxInput, Input, TextareaInput } from '../../components/ui/FormControls.jsx';
import { ListFeedSkeleton } from '../../components/ui/Loader.jsx';
import Modal from '../../components/ui/Modal.jsx';

export const ROLE_LABELS = {
  'super-admin': 'Super Admin',
  'school-admin': 'School Admin',
  director: 'Director',
  principal: 'Principal',
  'head-teacher': 'Head Teacher',
  hod: 'HOD',
  coordinator: 'Coordinator',
  teacher: 'Teacher',
  accountant: 'Accountant',
  librarian: 'Librarian',
  peon: 'Support Staff',
  student: 'Student',
};

export const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Roles' },
  { value: 'student', label: 'Students' },
  { value: 'staff', label: 'All Staff & Faculty' },
  { value: 'teacher', label: 'Teachers' },
  { value: 'principal', label: 'Principal' },
  { value: 'school-admin', label: 'School Admin' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'peon', label: 'Support Staff' },
];

const ROLE_TONE_CLASSES = {
  'super-admin': 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20',
  director: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'school-admin': 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  principal: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  teacher: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'head-teacher': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  hod: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20',
  coordinator: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20',
  accountant: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  librarian: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  peon: 'bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20',
  student: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20',
};

const STATUS_META = {
  pending: {
    label: 'Pending',
    pillClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    dotClass: 'bg-amber-500',
    Icon: Clock,
  },
  approved: {
    label: 'Approved',
    pillClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    dotClass: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    pillClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
    dotClass: 'bg-rose-500',
    Icon: XCircle,
  },
  cancelled: {
    label: 'Cancelled',
    pillClass: 'bg-stone-500/10 text-stone-600 dark:text-stone-300 border-stone-500/25',
    dotClass: 'bg-stone-400',
    Icon: X,
  },
};

export function formatRoleLabel(role) {
  const norm = normalizeRole(role);
  if (ROLE_LABELS[norm]) return ROLE_LABELS[norm];
  return (
    norm
      .replace(/^custom-/, '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'User'
  );
}

export function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return format(date, 'dd MMM yyyy, hh:mm a');
}

function getRolePillClass(role) {
  const norm = normalizeRole(role);
  return (
    ROLE_TONE_CLASSES[norm] ||
    'bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20'
  );
}

function formatCountLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function buildScopeSummary(req) {
  const parts = [];
  if (req.admissionNumber) parts.push(req.admissionNumber);
  if (req.employeeId) parts.push(req.employeeId);
  if (req.className) {
    parts.push(req.sectionName ? `${req.className} (${req.sectionName})` : req.className);
  }
  const staffLine = [req.designation, req.department].filter(Boolean).join(' · ');
  if (staffLine) parts.push(staffLine);
  return parts.join(' · ');
}

export function StatusPill({ status }) {
  const meta = STATUS_META[status] || STATUS_META.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${meta.pillClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
}

function AccountAvatar({ name }) {
  const letter = name?.trim()?.charAt(0)?.toUpperCase() || 'U';
  return (
    <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 flex items-center justify-center font-bold text-xs shrink-0">
      {letter}
    </div>
  );
}

function RoleTag({ role }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${getRolePillClass(
        role
      )}`}
    >
      {formatRoleLabel(role)}
    </span>
  );
}

function PasswordStrengthMeter({ password, strength }) {
  if (!password) return null;
  return (
    <div className="space-y-1 pt-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[var(--text-secondary)]">
          Strength: <strong className="text-[var(--text-primary)]">{strength.label}</strong>
        </span>
        <span className="text-[var(--text-secondary)] tabular-nums">{strength.score}%</span>
      </div>
      <div className="w-full h-1.5 bg-[var(--surface-2)] rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${strength.color}`}
          style={{ width: `${strength.score}%` }}
        />
      </div>
    </div>
  );
}

export function PendingRequestsTable({
  requests,
  isLoading,
  search,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  reviewingId,
  onOpenReview,
  onCancelRequest,
  onOpenDetail,
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] overflow-hidden shadow-xs">
      {/* Toolbar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-color)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Pending Password Requests
            </h3>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 tabular-nums">
              {requests.length} awaiting review
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Review identity details and request reason before applying or declining credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-64">
            <Input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, ID, or notes..."
              icon={<Search size={14} />}
              iconRight={
                search ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                ) : null
              }
            />
          </div>

          <div className="inline-flex h-[38px] items-center bg-[var(--surface-2)] p-1 rounded-lg border border-[var(--border-color)] text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'student', label: 'Students' },
              { id: 'staff', label: 'Staff' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onRoleFilterChange(opt.id)}
                className={`px-3 h-full rounded-md font-semibold transition cursor-pointer inline-flex items-center ${
                  roleFilter === opt.id
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="p-4 sm:p-5">
          <ListFeedSkeleton rows={4} label="Loading pending password requests..." />
        </div>
      ) : requests.length === 0 ? (
        <div className="py-12 px-4 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
            <CheckCircle2 size={22} />
          </div>
          <h4 className="text-sm font-bold text-[var(--text-primary)]">All Caught Up</h4>
          <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
            {search || roleFilter !== 'all'
              ? 'No pending password change requests match your current search or filter.'
              : 'There are no pending password change requests waiting for approval.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[var(--surface-2)]/70 border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="py-3 px-4 sm:px-5">Requester</th>
                  <th className="py-3 px-4">Role &amp; Account Info</th>
                  <th className="py-3 px-4">Request Reason</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-xs">
                {requests.map((req) => {
                  const id = req._id || req.id;
                  const scopeText = buildScopeSummary(req);
                  const isBusy = reviewingId === id;

                  return (
                    <tr
                      key={id}
                      onClick={() => onOpenDetail(req)}
                      className="hover:bg-[var(--surface-2)]/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 sm:px-5 align-middle">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <AccountAvatar name={req.userName} />
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                              {req.userName}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {req.userEmail || 'No email on record'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-middle">
                        <div className="space-y-1">
                          <RoleTag role={req.userRole} />
                          {scopeText && (
                            <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-[220px]">
                              {scopeText}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-middle max-w-xs">
                        <p className="text-xs text-[var(--text-primary)] line-clamp-2 leading-relaxed">
                          {req.notes || (
                            <span className="text-[var(--text-secondary)] italic">No reason noted</span>
                          )}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatTimestamp(req.createdAt)}
                      </td>

                      <td
                        className="py-3.5 px-4 sm:px-5 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(req)}
                            title="View audit timeline"
                            aria-label="View audit timeline"
                            className="h-8 w-8 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] hover:border-orange-500/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center transition cursor-pointer"
                          >
                            <History size={14} />
                          </button>

                          {req.canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelRequest(req)}
                              className="h-8 px-3 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] hover:border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                            >
                              <Trash2 size={13} />
                              <span>Cancel</span>
                            </button>
                          )}

                          {req.canApproveOrReject ? (
                            <>
                              <CanButton id="REVIEW_PASSWORD_REQUESTS">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => onOpenReview(req, 'reject')}
                                  className="h-8 px-3 rounded-lg border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                >
                                  <X size={13} />
                                  <span>Reject</span>
                                </button>
                              </CanButton>
                              <CanButton id="REVIEW_PASSWORD_REQUESTS">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => onOpenReview(req, 'approve')}
                                  className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
                                >
                                  <Check size={13} />
                                  <span>Approve</span>
                                </button>
                              </CanButton>
                            </>
                          ) : !req.isOwnRequest ? (
                            <span className="text-[11px] text-[var(--text-secondary)] italic">
                              Higher role required
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-[var(--border-color)]">
            {requests.map((req) => {
              const id = req._id || req.id;
              const scopeText = buildScopeSummary(req);
              const isBusy = reviewingId === id;

              return (
                <div
                  key={id}
                  onClick={() => onOpenDetail(req)}
                  className="p-4 space-y-3 hover:bg-[var(--surface-2)]/50 transition cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AccountAvatar name={req.userName} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                            {req.userName}
                          </h4>
                          <RoleTag role={req.userRole} />
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {req.userEmail || '—'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)] tabular-nums shrink-0">
                      {formatTimestamp(req.createdAt)}
                    </span>
                  </div>

                  {scopeText && (
                    <p className="text-[11px] text-[var(--text-secondary)]">{scopeText}</p>
                  )}

                  <p className="text-xs text-[var(--text-primary)] leading-relaxed bg-[var(--surface-2)] rounded-lg px-3 py-2 border border-[var(--border-color)]">
                    <span className="text-[var(--text-secondary)] font-medium">Reason: </span>
                    {req.notes || 'No notes provided'}
                  </p>

                  <div
                    className="flex items-center justify-between gap-2 pt-1 flex-wrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDetail(req)}
                      className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History size={13} />
                      <span>Timeline</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {req.canCancel && (
                        <button
                          type="button"
                          onClick={() => onCancelRequest(req)}
                          className="h-8 px-3 rounded-lg border border-[var(--border-color)] text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      {req.canApproveOrReject && (
                        <>
                          <CanButton id="REVIEW_PASSWORD_REQUESTS">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onOpenReview(req, 'reject')}
                              className="h-8 px-3 rounded-lg border border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          </CanButton>
                          <CanButton id="REVIEW_PASSWORD_REQUESTS">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onOpenReview(req, 'approve')}
                              className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                          </CanButton>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function RequestHistoryTable({
  requests,
  hasAdminView,
  user,
  userRole,
  isLoading,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  statusTabCounts,
  sortOrder,
  onToggleSort,
  onResetFilters,
  onOpenReview,
  onCancelRequest,
  onOpenDetail,
}) {
  const hasActiveFilters =
    Boolean(searchQuery) || statusFilter !== 'all' || roleFilter !== 'all' || typeFilter !== 'all';

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] overflow-hidden shadow-xs">
      {/* Toolbar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-color)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {hasAdminView ? 'Institutional History & Audit Log' : 'My Request History'}
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border-color)] tabular-nums">
                {formatCountLabel(requests.length, 'record')}
              </span>
            </div>
            {!hasAdminView && (
              <p className="text-xs text-[var(--text-secondary)]">
                Signed in as <strong className="text-[var(--text-primary)]">{user?.name || user?.username}</strong>
                {' · '}
                {formatRoleLabel(userRole)}
                {user?.admissionNumber ? ` · ${user.admissionNumber}` : ''}
                {user?.employeeId ? ` · ${user.employeeId}` : ''}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSort}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border-color)] text-xs font-semibold hover:border-orange-500/40 transition cursor-pointer shrink-0"
          >
            <ArrowUpDown size={13} className="text-orange-500" />
            <span>{sortOrder === 'desc' ? 'Latest First' : 'Oldest First'}</span>
          </button>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--border-color)]">
          <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
            <div className="w-full sm:w-64">
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={
                  hasAdminView
                    ? 'Search name, ID, class, or notes...'
                    : 'Search notes or remarks...'
                }
                icon={<Search size={14} />}
                iconRight={
                  searchQuery ? (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      aria-label="Clear search"
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  ) : null
                }
              />
            </div>

            {hasAdminView && (
              <>
                <select
                  value={roleFilter}
                  onChange={(e) => onRoleFilterChange(e.target.value)}
                  aria-label="Filter by role"
                  className="h-[38px] rounded-lg bg-[var(--surface-1)] border border-[var(--border-color)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-orange-500"
                >
                  {ROLE_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={typeFilter}
                  onChange={(e) => onTypeFilterChange(e.target.value)}
                  aria-label="Filter by request type"
                  className="h-[38px] rounded-lg bg-[var(--surface-1)] border border-[var(--border-color)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-orange-500"
                >
                  <option value="all">All Types</option>
                  <option value="request">User Requests</option>
                  <option value="direct_admin_reset">Direct Resets</option>
                </select>
              </>
            )}
          </div>

          <div className="inline-flex h-[38px] items-center gap-1 bg-[var(--surface-2)] p-1 rounded-lg border border-[var(--border-color)] text-xs overflow-x-auto no-scrollbar">
            {['all', 'pending', 'approved', 'rejected', 'cancelled'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onStatusFilterChange(f)}
                className={`px-2.5 h-full rounded-md font-semibold capitalize transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  statusFilter === f
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{f}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    statusFilter === f ? 'text-white/90' : 'text-[var(--text-secondary)] opacity-80'
                  }`}
                >
                  {statusTabCounts[f]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table / List Content */}
      {isLoading ? (
        <div className="p-4 sm:p-5">
          <ListFeedSkeleton rows={4} label="Loading request history..." />
        </div>
      ) : requests.length === 0 ? (
        <div className="py-12 px-4 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)] flex items-center justify-center mx-auto text-[var(--text-secondary)]">
            <FileText size={20} />
          </div>
          <h4 className="text-sm font-bold text-[var(--text-primary)]">No Matching Records</h4>
          <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
            {searchQuery
              ? `No records matched "${searchQuery}".`
              : statusFilter === 'all'
                ? 'No password requests or administrative resets have been recorded yet.'
                : `No requests found with status "${statusFilter}".`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[var(--surface-2)]/70 border-b border-[var(--border-color)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  {hasAdminView ? (
                    <>
                      <th className="py-3 px-4 sm:px-5">Account</th>
                      <th className="py-3 px-4">Role &amp; Scope</th>
                      <th className="py-3 px-4">Type</th>
                    </>
                  ) : (
                    <th className="py-3 px-4 sm:px-5">Request</th>
                  )}
                  <th className="py-3 px-4">{hasAdminView ? 'Reason & Decision' : 'Your Reason'}</th>
                  {!hasAdminView && <th className="py-3 px-4">Decision &amp; Remarks</th>}
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-xs">
                {requests.map((req) => {
                  const id = req._id || req.id;
                  const isDirectReset = req.actionType === 'direct_admin_reset';
                  const scopeText = buildScopeSummary(req);

                  return (
                    <tr
                      key={id}
                      onClick={() => onOpenDetail(req)}
                      className="hover:bg-[var(--surface-2)]/60 transition-colors cursor-pointer"
                    >
                      {hasAdminView ? (
                        <>
                          <td className="py-3.5 px-4 sm:px-5 align-middle">
                            <div className="flex items-center gap-3 min-w-[170px]">
                              <AccountAvatar name={req.userName} />
                              <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                                  {req.userName}
                                </p>
                                <p className="text-xs text-[var(--text-secondary)] truncate">
                                  {req.userEmail || '—'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 align-middle">
                            <div className="space-y-1">
                              <RoleTag role={req.userRole} />
                              {scopeText && (
                                <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-[190px]">
                                  {scopeText}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                isDirectReset
                                  ? 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20'
                                  : 'bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border-color)]'
                              }`}
                            >
                              {isDirectReset ? 'Direct Reset' : 'User Request'}
                            </span>
                          </td>
                        </>
                      ) : (
                        <td className="py-3.5 px-4 sm:px-5 align-middle">
                          <div className="flex items-center gap-2.5 min-w-[180px]">
                            <div className="w-8 h-8 rounded-lg bg-[var(--surface-2)] border border-[var(--border-color)] flex items-center justify-center shrink-0 text-[var(--text-secondary)]">
                              {isDirectReset ? <Shield size={15} /> : <KeyRound size={15} />}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                                {isDirectReset ? 'Direct Admin Reset' : 'Password Change Request'}
                              </p>
                              {scopeText && (
                                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                  {scopeText}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      )}

                      <td className="py-3.5 px-4 align-middle max-w-xs">
                        <p className="text-xs text-[var(--text-primary)] line-clamp-2">
                          {req.notes || '—'}
                        </p>
                        {hasAdminView && req.status !== 'pending' && req.adminNotes && (
                          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-1">
                            {req.reviewedByName ? `${req.reviewedByName}: ` : ''}
                            {req.adminNotes}
                          </p>
                        )}
                      </td>

                      {!hasAdminView && (
                        <td className="py-3.5 px-4 align-middle max-w-xs">
                          {req.status === 'pending' ? (
                            <span className="text-xs text-[var(--text-secondary)]">
                              Awaiting administrator review
                            </span>
                          ) : req.status === 'cancelled' ? (
                            <span className="text-xs text-[var(--text-secondary)]">
                              Cancelled on {formatTimestamp(req.cancelledAt || req.updatedAt)}
                            </span>
                          ) : (
                            <div className="space-y-0.5">
                              <p className="text-xs text-[var(--text-primary)] line-clamp-2">
                                {req.adminNotes || 'Decision recorded'}
                              </p>
                              {req.reviewedByName && (
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  By {req.reviewedByName}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      )}

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <StatusPill status={req.status} />
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatTimestamp(req.createdAt)}
                      </td>

                      <td
                        className="py-3.5 px-4 sm:px-5 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(req)}
                            className="h-8 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] hover:border-orange-500/40 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <History size={13} className="text-orange-500" />
                            <span>Timeline</span>
                          </button>

                          {req.canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelRequest(req)}
                              className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>Cancel</span>
                            </button>
                          )}

                          {req.canApproveOrReject && (
                            <>
                              <CanButton id="REVIEW_PASSWORD_REQUESTS">
                                <button
                                  type="button"
                                  onClick={() => onOpenReview(req, 'reject')}
                                  className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                                >
                                  Reject
                                </button>
                              </CanButton>
                              <CanButton id="REVIEW_PASSWORD_REQUESTS">
                                <button
                                  type="button"
                                  onClick={() => onOpenReview(req, 'approve')}
                                  className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Approve
                                </button>
                              </CanButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="md:hidden divide-y divide-[var(--border-color)]">
            {requests.map((req) => {
              const id = req._id || req.id;
              const isDirectReset = req.actionType === 'direct_admin_reset';

              return (
                <div
                  key={id}
                  onClick={() => onOpenDetail(req)}
                  className="p-4 space-y-2.5 hover:bg-[var(--surface-2)]/50 transition cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                        {hasAdminView
                          ? req.userName
                          : isDirectReset
                            ? 'Direct Admin Reset'
                            : 'Password Change Request'}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatTimestamp(req.createdAt)}
                      </p>
                    </div>
                    <StatusPill status={req.status} />
                  </div>

                  <p className="text-xs text-[var(--text-primary)] line-clamp-2">
                    {req.notes || '—'}
                  </p>

                  {req.status !== 'pending' && req.adminNotes && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Remark: {req.adminNotes}
                    </p>
                  )}

                  <div
                    className="flex items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDetail(req)}
                      className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <History size={13} />
                      <span>Timeline ({req.historyLog?.length || 1})</span>
                    </button>
                    {req.canCancel && (
                      <button
                        type="button"
                        onClick={() => onCancelRequest(req)}
                        className="h-8 px-3 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function DirectResetPanel({
  accountTypeFilter,
  onAccountTypeChange,
  accountSearchQuery,
  onAccountSearchChange,
  accountResults,
  isSearchingAccounts,
  directReset,
  onSelectAccount,
  onClearTarget,
  onChangeField,
  onGeneratePassword,
  showDirectPwd,
  onToggleShowDirectPwd,
  isSubmitting,
  onSubmit,
}) {
  return (
    <CanButton id="DIRECT_PASSWORD_RESET">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Account Directory */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] overflow-hidden shadow-xs">
          <div className="p-4 border-b border-[var(--border-color)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                1. Select Target Account
              </h3>
              <div className="inline-flex items-center gap-0.5 bg-[var(--surface-2)] p-0.5 rounded-lg border border-[var(--border-color)] text-[11px]">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'student', label: 'Students' },
                  { id: 'staff', label: 'Staff' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onAccountTypeChange(opt.id)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      accountTypeFilter === opt.id
                        ? 'bg-orange-500 text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              type="text"
              value={accountSearchQuery}
              onChange={(e) => onAccountSearchChange(e.target.value)}
              placeholder="Search name, email, admission no, or ID..."
              icon={<Search size={14} />}
              iconRight={
                isSearchingAccounts ? (
                  <RefreshCw size={13} className="animate-spin text-orange-500" />
                ) : null
              }
            />
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-color)]">
            {accountResults.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[var(--text-secondary)]">
                {isSearchingAccounts
                  ? 'Searching authorized accounts...'
                  : 'No matching accounts found within your role authority.'}
              </div>
            ) : (
              accountResults.map((acc) => {
                const isSelected = directReset.targetUserId === acc.id;
                const detailLine = [
                  acc.email,
                  acc.admissionNumber,
                  acc.employeeId,
                  acc.className,
                  acc.designation,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <button
                    key={`${acc.targetModel}-${acc.id}`}
                    type="button"
                    onClick={() => onSelectAccount(acc)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                      isSelected
                        ? 'bg-orange-500/10'
                        : 'hover:bg-[var(--surface-2)]/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AccountAvatar name={acc.name} />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {acc.name}
                          </span>
                          <RoleTag role={acc.role} />
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                          {detailLine || '—'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Reset Form */}
        <form
          onSubmit={onSubmit}
          className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-5 space-y-4 shadow-xs"
        >
          <div className="border-b border-[var(--border-color)] pb-3.5 space-y-0.5">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Shield size={16} className="text-orange-500" />
              <span>2. Assign New Password &amp; Audit Notes</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Immediately updates login credentials for the chosen account and notifies the account owner.
            </p>
          </div>

          {directReset.targetUserId ? (
            <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AccountAvatar name={directReset.targetName} />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {directReset.targetName}
                    </span>
                    <RoleTag role={directReset.targetRole} />
                    {directReset.targetCode && (
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {directReset.targetCode}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {directReset.targetEmail || `ID: ${directReset.targetUserId}`}
                    {directReset.targetSubline ? ` · ${directReset.targetSubline}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClearTarget}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--surface-2)]/50 text-xs text-[var(--text-secondary)] flex items-center gap-2">
              <UserCheck size={15} className="text-orange-500 shrink-0" />
              <span>Choose a student or staff account from the directory on the left.</span>
            </div>
          )}

          <Input
            label="Assign New Password"
            required
            type={showDirectPwd ? 'text' : 'password'}
            value={directReset.newPassword}
            onChange={(e) => onChangeField('newPassword', e.target.value)}
            placeholder="Minimum 6 characters"
            extraLabel={
              <button
                type="button"
                onClick={onGeneratePassword}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
              >
                <Sparkles size={12} />
                <span>Generate Password</span>
              </button>
            }
            iconRight={
              <button
                type="button"
                onClick={onToggleShowDirectPwd}
                aria-label={showDirectPwd ? 'Hide password' : 'Show password'}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showDirectPwd ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            }
          />

          <CheckboxInput
            checked={directReset.forcePasswordChange}
            onChange={(e) => onChangeField('forcePasswordChange', e.target.checked)}
            label="Require password change on next sign-in"
            description="Prompts the user to set a new personal password on their next login."
          />

          <TextareaInput
            label="Administrative Audit Remarks"
            rows={2}
            value={directReset.adminNotes}
            onChange={(e) => onChangeField('adminNotes', e.target.value)}
            placeholder="Reason for administrative password reset..."
          />

          <button
            type="submit"
            disabled={isSubmitting || !directReset.targetUserId}
            className="w-full h-9 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Updating Password...</span>
              </>
            ) : (
              <>
                <ShieldCheck size={14} />
                <span>Apply Direct Reset &amp; Log Audit</span>
              </>
            )}
          </button>
        </form>
      </div>
    </CanButton>
  );
}

export function AccountSecurityPanel({
  user,
  userRole,
  isSuperAdmin,
  canChangeOwn,
  canRequestReset,
  personalMode,
  onPersonalModeChange,
  ownPendingRequest,
  ownPendingCount,
  onViewHistory,
  onCancelPending,
  reqNewPassword,
  onReqNewPasswordChange,
  reqConfirmPassword,
  onReqConfirmPasswordChange,
  reqNotes,
  onReqNotesChange,
  reqPwdStrength,
  isSubmittingRequest,
  onSubmitRequest,
  selfForm,
  onSelfFormChange,
  selfPwdStrength,
  isChangingSelf,
  onSubmitSelfChange,
  showPwd,
  onTogglePwd,
  twoFactorEnabled = false,
  onOpenTwoFactor,
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Main Interactive Card */}
      <div className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-5 shadow-xs">
        {!isSuperAdmin && canChangeOwn && canRequestReset && (
          <div className="inline-flex w-full items-center gap-1 p-1 rounded-lg bg-[var(--surface-2)] border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => onPersonalModeChange('request')}
              className={`flex-1 min-h-[34px] py-1 px-2.5 sm:px-3 rounded-md text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                personalMode === 'request'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Send size={13} />
              <span>Request Admin Approval</span>
            </button>
            <button
              type="button"
              onClick={() => onPersonalModeChange('self-change')}
              className={`flex-1 h-8 px-3 rounded-md text-xs font-semibold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                personalMode === 'self-change'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <KeyRound size={13} />
              <span>Change Password Now</span>
            </button>
          </div>
        )}

        {personalMode === 'self-change' && canChangeOwn ? (
          <>
            <div className="border-b border-[var(--border-color)] pb-3.5 space-y-0.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Lock size={16} className="text-orange-500" />
                <span>Change My Account Password</span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Verify your current password to update your login credentials immediately.
              </p>
            </div>

            <CanButton id="CHANGE_OWN_PASSWORD">
              <form onSubmit={onSubmitSelfChange} className="space-y-4">
                <Input
                  label="Current Password"
                  required
                  type={showPwd.current ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={selfForm.currentPassword}
                  onChange={(e) => onSelfFormChange('currentPassword', e.target.value)}
                  placeholder="Enter current password"
                  iconRight={
                    <button
                      type="button"
                      onClick={() => onTogglePwd('current')}
                      aria-label={showPwd.current ? 'Hide password' : 'Show password'}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showPwd.current ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  }
                />

                <div className="space-y-1">
                  <Input
                    label="New Password"
                    required
                    type={showPwd.selfNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={selfForm.newPassword}
                    onChange={(e) => onSelfFormChange('newPassword', e.target.value)}
                    placeholder="Minimum 6 characters"
                    iconRight={
                      <button
                        type="button"
                        onClick={() => onTogglePwd('selfNew')}
                        aria-label={showPwd.selfNew ? 'Hide password' : 'Show password'}
                        className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showPwd.selfNew ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    }
                  />
                  <PasswordStrengthMeter password={selfForm.newPassword} strength={selfPwdStrength} />
                </div>

                <Input
                  label="Confirm New Password"
                  required
                  type={showPwd.selfConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={selfForm.confirmPassword}
                  onChange={(e) => onSelfFormChange('confirmPassword', e.target.value)}
                  placeholder="Re-enter new password"
                  errorMessage={
                    selfForm.confirmPassword && selfForm.confirmPassword !== selfForm.newPassword
                      ? 'Passwords do not match.'
                      : ''
                  }
                  iconRight={
                    <button
                      type="button"
                      onClick={() => onTogglePwd('selfConfirm')}
                      aria-label={showPwd.selfConfirm ? 'Hide password' : 'Show password'}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showPwd.selfConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  }
                />

                <button
                  type="submit"
                  disabled={isChangingSelf}
                  className="w-full h-9 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                >
                  {isChangingSelf ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound size={14} />
                      <span>Update My Password</span>
                    </>
                  )}
                </button>
              </form>
            </CanButton>
          </>
        ) : (
          <>
            <div className="border-b border-[var(--border-color)] pb-3.5 space-y-0.5">
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <KeyRound size={16} className="text-orange-500" />
                <span>Submit Password Change Request</span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Propose your new password and add a brief reason for administrative approval.
              </p>
            </div>

            {ownPendingRequest ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-bold text-[var(--text-primary)]">
                        {ownPendingCount > 1
                          ? `${ownPendingCount} Pending Requests Active`
                          : 'Active Password Request Pending Review'}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Only one active request is allowed at a time. Wait for approval or cancel your current request before creating a new one.
                      </p>
                    </div>
                  </div>
                  <StatusPill status="pending" />
                </div>

                <div className="rounded-lg bg-[var(--surface-1)] border border-[var(--border-color)] px-3 py-2.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="font-semibold">Submitted Note</span>
                    <span className="tabular-nums">{formatTimestamp(ownPendingRequest.createdAt)}</span>
                  </div>
                  <p className="text-[var(--text-primary)]">{ownPendingRequest.notes || '—'}</p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onViewHistory}
                    className="h-8 px-3 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] text-xs font-semibold text-[var(--text-primary)] hover:border-orange-500/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <History size={13} className="text-orange-500" />
                    <span>View History</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelPending(ownPendingRequest)}
                    className="h-8 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Cancel Request</span>
                  </button>
                </div>
              </div>
            ) : (
              <CanButton id="REQUEST_PASSWORD_RESET">
                <form onSubmit={onSubmitRequest} className="space-y-4">
                  <div className="space-y-1">
                    <Input
                      label="Desired New Password"
                      required
                      type={showPwd.reqNew ? 'text' : 'password'}
                      value={reqNewPassword}
                      onChange={(e) => onReqNewPasswordChange(e.target.value)}
                      placeholder="Minimum 6 characters"
                      iconRight={
                        <button
                          type="button"
                          onClick={() => onTogglePwd('reqNew')}
                          aria-label={showPwd.reqNew ? 'Hide password' : 'Show password'}
                          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {showPwd.reqNew ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      }
                    />
                    <PasswordStrengthMeter password={reqNewPassword} strength={reqPwdStrength} />
                  </div>

                  <Input
                    label="Confirm New Password"
                    required
                    type={showPwd.reqConfirm ? 'text' : 'password'}
                    value={reqConfirmPassword}
                    onChange={(e) => onReqConfirmPasswordChange(e.target.value)}
                    placeholder="Re-enter proposed password"
                    errorMessage={
                      reqConfirmPassword && reqConfirmPassword !== reqNewPassword
                        ? 'Passwords do not match.'
                        : ''
                    }
                    iconRight={
                      <button
                        type="button"
                        onClick={() => onTogglePwd('reqConfirm')}
                        aria-label={showPwd.reqConfirm ? 'Hide password' : 'Show password'}
                        className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {showPwd.reqConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    }
                  />

                  <TextareaInput
                    label="Reason / Notes for Reviewer"
                    required
                    rows={3}
                    value={reqNotes}
                    onChange={(e) => onReqNotesChange(e.target.value)}
                    placeholder="Briefly explain why you are requesting this password change..."
                    hint="Recorded in the institutional security log and visible to authorized reviewers."
                  />

                  <button
                    type="submit"
                    disabled={isSubmittingRequest}
                    className="w-full h-9 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                  >
                    {isSubmittingRequest ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Submitting Request...</span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Submit Request for Review</span>
                      </>
                    )}
                  </button>
                </form>
              </CanButton>
            )}
          </>
        )}
      </div>

      {/* Right Context & Guidelines Card */}
      <div className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-3 pb-3.5 border-b border-[var(--border-color)]">
          <AccountAvatar name={user?.name || user?.username} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                {user?.name || user?.username || 'Account'}
              </p>
              <RoleTag role={userRole} />
            </div>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {user?.email || user?.admissionNumber || user?.employeeId || 'Authenticated Session'}
            </p>
          </div>
        </div>

        {typeof onOpenTwoFactor === 'function' && (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck
                  size={15}
                  className={twoFactorEnabled ? 'text-emerald-500' : 'text-amber-500'}
                />
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Email Two-Factor Auth (2FA)
                </span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  twoFactorEnabled
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {twoFactorEnabled ? 'Active' : 'Off'}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Protect logins with a 6-digit one-time verification code sent to your registered email.
            </p>
            <button
              type="button"
              onClick={onOpenTwoFactor}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/15 transition cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>{twoFactorEnabled ? 'Manage 2FA Settings' : 'Enable Email 2FA'}</span>
            </button>
          </div>
        )}

        <div className="space-y-2.5 text-xs">
          <h4 className="font-bold text-[var(--text-primary)]">Security Guidelines</h4>
          <ul className="space-y-2 text-[var(--text-secondary)] leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <span>Use at least 6 characters (10+ characters with upper/lowercase and numbers recommended).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <span>Requested passwords are never displayed in notifications, emails, or history lists.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <span>Only one pending change request may remain open per account at a time.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ReviewRequestModal({
  reviewModal,
  reviewingId,
  onClose,
  onChangeNotes,
  onConfirm,
}) {
  const req = reviewModal.request;
  const isApprove = reviewModal.action === 'approve';

  return (
    <Modal
      open={reviewModal.isOpen}
      onClose={onClose}
      size="sm"
      title={
        <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
          {isApprove ? (
            <>
              <CheckCircle2 size={17} className="text-emerald-500" />
              <span>Approve Password Change</span>
            </>
          ) : (
            <>
              <XCircle size={17} className="text-rose-500" />
              <span>Reject Password Request</span>
            </>
          )}
        </div>
      }
    >
      {req && (
        <div className="space-y-4 text-xs text-[var(--text-primary)]">
          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)] space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-sm">{req.userName}</span>
              <RoleTag role={req.userRole} />
            </div>
            <p className="text-[var(--text-secondary)]">{req.userEmail || '—'}</p>
            {(req.admissionNumber || req.employeeId) && (
              <p className="text-[11px] font-mono text-orange-600 dark:text-orange-400">
                {req.admissionNumber || req.employeeId}
              </p>
            )}
          </div>

          <TextareaInput
            label="Decision Remarks / Notes"
            rows={2}
            value={reviewModal.adminNotes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Decision reason or remark..."
          />

          <div
            className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
              isApprove
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
            }`}
          >
            {isApprove
              ? 'Approving updates the account password immediately, clears any login lockout, and notifies the requester.'
              : 'Rejecting closes the request without altering the current password and notifies the requester.'}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-orange-500/40 cursor-pointer"
            >
              Cancel
            </button>
            <CanButton id="REVIEW_PASSWORD_REQUESTS">
              <button
                type="button"
                onClick={onConfirm}
                disabled={Boolean(reviewingId)}
                className={`h-8 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
                  isApprove
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                Confirm {isApprove ? 'Approval' : 'Rejection'}
              </button>
            </CanButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function AuditTrailModal({ detailModal, onClose }) {
  const req = detailModal.request;
  const scopeText = req ? buildScopeSummary(req) : '';
  const events =
    req?.historyLog && req.historyLog.length > 0
      ? req.historyLog
      : req
        ? [
            {
              action: 'REQUEST_SUBMITTED',
              performedBy: req.userName,
              timestamp: req.createdAt,
              notes: req.notes,
            },
          ]
        : [];

  return (
    <Modal
      open={Boolean(detailModal.isOpen && req)}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2 font-bold text-sm text-[var(--text-primary)]">
          <History size={17} className="text-orange-500" />
          <span>Request Audit Timeline</span>
        </div>
      }
    >
      {req && (
        <div className="space-y-4 text-xs text-[var(--text-primary)]">
          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)] space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm">{req.userName}</span>
                <RoleTag role={req.userRole} />
              </div>
              <StatusPill status={req.status} />
            </div>
            <p className="text-[var(--text-secondary)]">{req.userEmail || '—'}</p>
            {scopeText && <p className="text-[11px] text-[var(--text-secondary)]">{scopeText}</p>}
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Requester Reason
            </span>
            <p className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)]">
              {req.notes || 'No notes provided'}
            </p>
          </div>

          {req.status !== 'pending' && req.status !== 'cancelled' && (
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Administrative Remarks
              </span>
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)] space-y-1">
                <p>{req.adminNotes || 'Decision recorded.'}</p>
                <p className="text-[11px] text-[var(--text-secondary)] pt-1 border-t border-[var(--border-color)]">
                  Reviewed by {req.reviewedByName || 'Administrator'} on {formatTimestamp(req.reviewedAt)}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-[var(--border-color)]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
              Audit Events
            </span>
            <div className="space-y-3 relative pl-4 border-l-2 border-[var(--border-color)] ml-1.5">
              {events.map((event, idx) => (
                <div key={idx} className="relative space-y-0.5">
                  <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-orange-500 ring-4 ring-[var(--surface-1)]" />
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold">{event.action?.replace(/_/g, ' ')}</span>
                    <span className="text-[var(--text-secondary)] tabular-nums shrink-0">
                      {formatTimestamp(event.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    By: {event.performedBy || 'System'}
                  </p>
                  {event.notes && <p className="text-xs italic">{event.notes}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-4 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-orange-500/40 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
