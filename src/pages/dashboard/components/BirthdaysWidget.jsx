import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Cake,
  CheckCircle2,
  Clock,
  Mail,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { useBirthdays } from '../context/BirthdayContext.jsx';
import { fileReference } from '../../../services/fileService.js';
import { dateLabel } from './DashboardOverview.jsx';
import Button from '../../../components/ui/Button.jsx';
import FileImage from '../../../components/ui/FileImage.jsx';
import { Skeleton } from '../../../components/ui/Loader.jsx';

const CATEGORY_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'student', label: 'Students' },
  { id: 'teacher', label: 'Teachers' },
  { id: 'user', label: 'Users & Staff' },
];

const DEFAULT_VISIBLE_COUNT = 6;

function initialsOf(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0] || 'BD').toUpperCase();
}

function resolveWishBadge(wishStatus) {
  if (!wishStatus) return null;
  switch (wishStatus.emailStatus) {
    case 'sent':
      return {
        label: 'Wish Sent',
        tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        Icon: CheckCircle2,
      };
    case 'skipped_unverified':
      return {
        label: 'Email Unverified',
        tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
        Icon: AlertCircle,
      };
    case 'skipped_no_email':
      return {
        label: 'No Email',
        tone: 'bg-stone-500/15 text-stone-600 dark:text-stone-300 border-stone-500/25',
        Icon: Mail,
      };
    case 'skipped_disabled':
      return {
        label: 'Email Paused',
        tone: 'bg-stone-500/15 text-stone-600 dark:text-stone-300 border-stone-500/25',
        Icon: Clock,
      };
    case 'failed':
    case 'blocked':
      return {
        label: 'Email Failed',
        tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25',
        Icon: AlertCircle,
      };
    default:
      return {
        label: 'Pending Auto Wish',
        tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/25',
        Icon: Clock,
      };
  }
}

function BirthdayAvatar({ photo, name, isToday }) {
  const [hasError, setHasError] = useState(false);
  const src = photo ? fileReference(photo) : '';

  return (
    <span
      className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-xs font-extrabold ${
        isToday
          ? 'border-orange-400/60 bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xs'
          : 'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-primary)]'
      }`}
    >
      {src && !hasError ? (
        <FileImage
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}

BirthdayAvatar.propTypes = {
  photo: PropTypes.string,
  name: PropTypes.string.isRequired,
  isToday: PropTypes.bool,
};

function BirthdaysWidget({ title = 'Birthdays', defaultCategory = 'all', className = '' }) {
  const { data, loading, error, reload, sendingKey, isSendingAll, sendWish, sendAllWishes } =
    useBirthdays();

  const [activeView, setActiveView] = useState('today');
  const [categoryFilter, setCategoryFilter] = useState(defaultCategory);
  const [isExpanded, setExpanded] = useState(false);

  useEffect(() => {
    setCategoryFilter(defaultCategory);
  }, [defaultCategory]);

  // Automatically focus upcoming birthdays if today has none and upcoming has entries on initial load.
  useEffect(() => {
    if (!data) return;
    const todayTotal = data.today?.length || 0;
    const upcomingTotal = data.upcoming?.length || 0;
    if (todayTotal === 0 && upcomingTotal > 0) {
      setActiveView('upcoming');
    } else if (todayTotal > 0) {
      setActiveView('today');
    }
  }, [data]);

  const rawList = useMemo(() => {
    if (!data) return [];
    return activeView === 'today' ? data.today || [] : data.upcoming || [];
  }, [data, activeView]);

  const filteredList = useMemo(() => {
    if (categoryFilter === 'all') return rawList;
    return rawList.filter((item) => item.category === categoryFilter);
  }, [rawList, categoryFilter]);

  const canManage = Boolean(data?.canManage);
  const todayList = data?.today || [];
  const upcomingList = data?.upcoming || [];
  const hasPendingAutoWishes = useMemo(
    () =>
      canManage &&
      todayList.some(
        (item) =>
          item.hasEmail &&
          item.isEmailVerified &&
          item.wishStatus?.emailStatus !== 'sent'
      ),
    [canManage, todayList]
  );

  const visibleItems = isExpanded
    ? filteredList
    : filteredList.slice(0, DEFAULT_VISIBLE_COUNT);
  const hasMoreItems = filteredList.length > DEFAULT_VISIBLE_COUNT;
  const viewCounts = data?.counts?.[activeView] || {
    total: rawList.length,
    student: 0,
    teacher: 0,
    user: 0,
  };

  const handleViewChange = (nextView) => {
    setActiveView(nextView);
    setExpanded(false);
  };

  const handleCategoryChange = (nextCategory) => {
    setCategoryFilter(nextCategory);
    setExpanded(false);
  };

  const headerSubtitle = data?.date
    ? `${dateLabel(data.date, true)} · Students, teachers & staff`
    : 'Students, teachers & staff celebrations';

  return (
    <section
      className={`rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 shadow-sm sm:p-5 space-y-4 ${className}`}
      aria-label={title}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400">
            <Cake size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold leading-tight text-[var(--text-primary)]">
                {title}
              </h3>
              {!loading && todayList.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-xs font-bold text-orange-700 dark:text-orange-300">
                  <Sparkles size={12} aria-hidden="true" />
                  {todayList.length} Today
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{headerSubtitle}</p>
          </div>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            {hasPendingAutoWishes && (
              <Button
                size="sm"
                icon={Send}
                loading={isSendingAll}
                disabled={Boolean(sendingKey)}
                onClick={sendAllWishes}
              >
                {isSendingAll ? 'Sending wishes…' : 'Send Today’s Wishes'}
              </Button>
            )}
            <Link
              to="/settings/email/birthday"
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400"
            >
              Email template
            </Link>
            <Link
              to="/settings/scheduler"
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400"
            >
              Auto schedule
            </Link>
          </div>
        )}
      </header>

      {/* View Switcher & Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-1"
          role="tablist"
          aria-label="Birthday timeframe"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'today'}
            onClick={() => handleViewChange('today')}
            className={`h-8 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
              activeView === 'today'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Today ({todayList.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'upcoming'}
            onClick={() => handleViewChange('upcoming')}
            className={`h-8 rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
              activeView === 'upcoming'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Upcoming 30 days ({upcomingList.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_OPTIONS.map((option) => {
            const count = option.id === 'all' ? viewCounts.total : viewCounts[option.id] || 0;
            const isSelected = categoryFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleCategoryChange(option.id)}
                className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer ${
                  isSelected
                    ? 'border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                    : 'border-[var(--border-color)] bg-[var(--surface-2)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/40 p-3"
            >
              <Skeleton className="h-10 w-10 shrink-0" rounded="xl" accent={idx === 0} />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" rounded="md" />
                <Skeleton className="h-3 w-1/2" rounded="md" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--surface-2)]/50 p-4 text-center">
          <Users size={20} className="text-[var(--text-secondary)] opacity-70" aria-hidden="true" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {activeView === 'today'
              ? 'No birthdays today'
              : 'No upcoming birthdays in the next 30 days'}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Birthdays appear here automatically for students, teachers, and users with a saved date of birth.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((person) => {
              const badge = person.isToday && canManage ? resolveWishBadge(person.wishStatus) : null;
              const StatusIcon = badge?.Icon;
              const canSendIndividual =
                person.isToday &&
                canManage &&
                person.hasEmail &&
                person.isEmailVerified &&
                person.wishStatus?.emailStatus !== 'sent';

              return (
                <li
                  key={person.personKey}
                  className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition ${
                    person.isToday
                      ? 'border-orange-500/35 bg-orange-500/[0.04]'
                      : 'border-[var(--border-color)] bg-[var(--surface-2)]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <BirthdayAvatar
                        photo={person.photo}
                        name={person.name}
                        isToday={person.isToday}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                            {person.name}
                          </p>
                          {person.isSelf && (
                            <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              You
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {person.subtitle || person.roleLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          person.isToday
                            ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                            : 'bg-[var(--surface-1)] text-[var(--text-secondary)] border border-[var(--border-color)]'
                        }`}
                      >
                        {person.isToday
                          ? `Today · ${person.monthDayLabel}`
                          : person.daysUntil === 1
                            ? `Tomorrow · ${person.monthDayLabel}`
                            : `${person.monthDayLabel} · in ${person.daysUntil}d`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                        {person.roleLabel}
                      </span>
                      {badge && StatusIcon && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${badge.tone}`}
                          title={person.email || undefined}
                        >
                          <StatusIcon size={12} aria-hidden="true" />
                          {badge.label}
                        </span>
                      )}
                    </div>

                    {canSendIndividual && (
                      <Button
                        size="xs"
                        variant="outline"
                        icon={Send}
                        loading={sendingKey === person.personKey}
                        disabled={isSendingAll || Boolean(sendingKey)}
                        onClick={() => sendWish(person.personKey)}
                      >
                        Send Wish
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {hasMoreItems && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="text-sm font-semibold text-orange-600 hover:underline dark:text-orange-400 cursor-pointer"
              >
                {isExpanded ? 'Show fewer' : `Show all ${filteredList.length} birthdays`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

BirthdaysWidget.propTypes = {
  title: PropTypes.string,
  defaultCategory: PropTypes.oneOf(['all', 'student', 'teacher', 'user']),
  className: PropTypes.string,
};

export default BirthdaysWidget;
