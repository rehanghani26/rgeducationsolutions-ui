import React from 'react';
import { ShieldCheck } from 'lucide-react';
import './loader.css';

/**
 * RGES Multi-Variant Loader & Skeleton System
 *
 * Exports:
 * - default `Loader` (supports `variant`: spinner | gate | dots | bars | wave | progress | overlay | dashboard | table | cards | profile | detail | list | form | chart | skeleton)
 * - Named components for direct semantic usage:
 *   Skeleton, SpinnerLoader, AppGateLoader, DotsLoader, WaveLoader, ProgressBarLoader,
 *   OverlayLoader, DashboardSkeleton, TableSkeleton, CardGridSkeleton, ProfileSkeleton,
 *   DetailSplitSkeleton, ListFeedSkeleton, FormSkeleton, ChartSkeleton
 */

const SPINNER_PX = {
  xs: 14,
  sm: 18,
  md: 26,
  lg: 38,
  xl: 52,
};

const ROUNDED_MAP = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
  full: 'rounded-full',
};

const TONE_BORDER = {
  brand: {
    track: 'border-orange-500/20 dark:border-orange-400/15',
    outer: 'border-t-orange-500 border-r-amber-400/70',
    inner: 'border-b-amber-500 dark:border-b-orange-400',
    core: 'bg-orange-500 dark:bg-orange-400',
    text: 'text-stone-600 dark:text-stone-300',
  },
  white: {
    track: 'border-white/25',
    outer: 'border-t-white border-r-white/70',
    inner: 'border-b-amber-200',
    core: 'bg-white',
    text: 'text-white/90',
  },
  neutral: {
    track: 'border-stone-300/60 dark:border-stone-700',
    outer: 'border-t-stone-600 dark:border-t-stone-300',
    inner: 'border-b-stone-400 dark:border-b-stone-500',
    core: 'bg-stone-500 dark:bg-stone-300',
    text: 'text-stone-500 dark:text-stone-400',
  },
};

export function Skeleton({
  className = '',
  rounded = 'lg',
  circle = false,
  accent = false,
  style,
}) {
  const radiusClass = circle ? 'rounded-full' : ROUNDED_MAP[rounded] || 'rounded-lg';
  return (
    <span
      aria-hidden="true"
      style={style}
      className={[
        'block shrink-0',
        accent ? 'rges-skeleton-accent' : 'rges-skeleton',
        radiusClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}

function StatusCaption({ label }) {
  if (!label) return null;
  return (
    <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
      <DotsLoader size="sm" />
      <span>{label}</span>
    </div>
  );
}

export function DotsLoader({ text, size = 'md', className = '' }) {
  const dotSizes = {
    sm: 'h-1.5 w-1.5',
    md: 'h-2 w-2',
    lg: 'h-2.5 w-2.5',
  };
  const dotClass = dotSizes[size] || dotSizes.md;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`inline-flex items-center gap-2.5 ${className}`}
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <span
          className={`${dotClass} rges-dot-bounce rounded-full bg-orange-500`}
          style={{ animationDelay: '0ms' }}
        />
        <span
          className={`${dotClass} rges-dot-bounce rounded-full bg-amber-500`}
          style={{ animationDelay: '150ms' }}
        />
        <span
          className={`${dotClass} rges-dot-bounce rounded-full bg-orange-400`}
          style={{ animationDelay: '300ms' }}
        />
      </span>
      {text ? (
        <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">{text}</span>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  );
}

export function WaveLoader({ text, subtext, bars = 5, size = 'md', className = '' }) {
  const barHeight = size === 'sm' ? 'h-3.5' : size === 'lg' ? 'h-7' : 'h-5';
  const barWidth = size === 'sm' ? 'w-1' : size === 'lg' ? 'w-1.5' : 'w-1';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <span className={`inline-flex items-end gap-1 ${barHeight}`} aria-hidden="true">
        {Array.from({ length: bars }).map((_, idx) => (
          <span
            key={idx}
            className={`${barWidth} h-full rges-bar-wave rounded-full bg-gradient-to-t from-orange-600 via-orange-500 to-amber-400`}
            style={{ animationDelay: `${idx * 110}ms` }}
          />
        ))}
      </span>
      {(text || subtext) ? (
        <div className="min-w-0 text-left">
          {text && <p className="text-xs font-bold text-stone-700 dark:text-stone-200">{text}</p>}
          {subtext && <p className="text-[11px] text-stone-500 dark:text-stone-400">{subtext}</p>}
        </div>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  );
}

export function ProgressBarLoader({
  progress,
  text,
  subtext,
  compact = false,
  className = '',
}) {
  const hasValue = Number.isFinite(Number(progress));
  const clamped = hasValue ? Math.max(0, Math.min(100, Number(progress))) : 0;

  if (compact) {
    return (
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hasValue ? clamped : undefined}
        aria-label={text || 'Loading'}
        className={`w-full overflow-hidden rounded-full bg-orange-500/15 dark:bg-stone-800 h-1.5 ${className}`}
      >
        {hasValue ? (
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500 rges-progress-indeterminate" />
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 shadow-xs space-y-2.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <SpinnerLoader size="sm" />
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-stone-800 dark:text-stone-100">
              {text || 'Processing request…'}
            </p>
            {subtext && (
              <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">{subtext}</p>
            )}
          </div>
        </div>
        {hasValue && (
          <span className="shrink-0 rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-orange-600 dark:text-orange-400">
            {Math.round(clamped)}%
          </span>
        )}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-orange-500/10 dark:bg-stone-800">
        {hasValue ? (
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400 transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500 rges-progress-indeterminate" />
        )}
      </div>
    </div>
  );
}

export function SpinnerLoader({
  size = 'md',
  text,
  subtext,
  fullPage = false,
  tone = 'brand',
  className = '',
}) {
  const px = SPINNER_PX[size] || SPINNER_PX.md;
  const palette = TONE_BORDER[tone] || TONE_BORDER.brand;
  const ringWeight = px >= 36 ? 'border-[3px]' : 'border-2';

  const orbitElement = (
    <div
      className="relative shrink-0"
      style={{ width: px, height: px }}
      aria-hidden="true"
    >
      <div className={`absolute inset-0 rounded-full ${ringWeight} ${palette.track}`} />
      <div
        className={`absolute inset-0 rounded-full ${ringWeight} border-transparent ${palette.outer} rges-orbit-cw`}
      />
      {px >= 24 && (
        <div
          className={`absolute inset-[22%] rounded-full border-2 border-transparent ${palette.inner} rges-orbit-ccw`}
        />
      )}
      <span
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${palette.core} ${
          px >= 36 ? 'h-2 w-2' : 'h-1 w-1'
        }`}
      />
    </div>
  );

  if (fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={`flex min-h-[300px] w-full flex-col items-center justify-center p-6 ${className}`}
      >
        <div className="relative flex flex-col items-center gap-3.5 rounded-3xl border border-[var(--border-color)] bg-[var(--surface-1)] px-8 py-7 text-center shadow-sm">
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-full bg-orange-500/15 blur-xl"
            />
            {orbitElement}
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold tracking-tight text-stone-800 dark:text-stone-100">
              {text || 'Loading…'}
            </p>
            {subtext && (
              <p className="max-w-xs text-xs text-stone-500 dark:text-stone-400">{subtext}</p>
            )}
          </div>
          <div className="w-36">
            <ProgressBarLoader compact />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`inline-flex items-center gap-2.5 ${className}`}
    >
      {orbitElement}
      {(text || subtext) ? (
        <div className="min-w-0 text-left">
          {text && (
            <span className={`block text-xs font-semibold tracking-wide ${palette.text}`}>
              {text}
            </span>
          )}
          {subtext && (
            <span className="block text-[11px] text-stone-400 dark:text-stone-500">
              {subtext}
            </span>
          )}
        </div>
      ) : (
        <span className="sr-only">Loading…</span>
      )}
    </div>
  );
}

export function AppGateLoader({
  title,
  text,
  subtitle = 'Verifying your workspace & permissions…',
  screen = true,
  icon: Icon = ShieldCheck,
  progress,
  className = '',
}) {
  const heading = title || text || 'Preparing your workspace…';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={[
        'relative flex w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg-primary)] px-4 py-12 text-[var(--text-primary)]',
        screen ? 'min-h-screen' : 'min-h-[65vh]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Ambient Warm Sunset Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/10 blur-3xl dark:bg-orange-500/15"
      />

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-3xl border border-[var(--border-color)] bg-[var(--surface-1)]/95 p-7 text-center shadow-xl backdrop-blur-md">
        <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-orange-500/15 dark:border-orange-400/15"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-orange-500 border-r-amber-400 rges-orbit-cw"
          />
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full border-2 border-transparent border-b-amber-500 border-l-orange-400/70 rges-orbit-ccw"
          />
          <div className="rges-core-pulse flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/30">
            <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>

        <h2 className="text-base font-extrabold tracking-tight text-stone-900 dark:text-stone-50">
          {heading}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
            {subtitle}
          </p>
        )}

        <div className="mt-5 w-full space-y-2.5">
          <ProgressBarLoader compact progress={progress} />
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-orange-600/80 dark:text-orange-400/80">
            <DotsLoader size="sm" />
            <span>Syncing session</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OverlayLoader({
  show = true,
  text = 'Updating…',
  subtext,
  variant = 'spinner',
  children,
  className = '',
}) {
  const overlayNode = show ? (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="absolute inset-0 z-20 flex items-center justify-center rounded-[inherit] bg-[#faf7f2]/75 p-4 backdrop-blur-[2px] dark:bg-[#121214]/75"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-3 shadow-lg">
        {variant === 'dots' ? (
          <DotsLoader text={text} />
        ) : variant === 'bars' ? (
          <WaveLoader text={text} subtext={subtext} />
        ) : (
          <SpinnerLoader size="sm" text={text} subtext={subtext} />
        )}
      </div>
    </div>
  ) : null;

  if (children !== undefined) {
    return (
      <div className={`relative ${className}`}>
        {children}
        {overlayNode}
      </div>
    );
  }

  return overlayNode;
}

export function ChartSkeleton({ height = 'h-52', bars = 7, label, className = '' }) {
  const heights = ['42%', '74%', '56%', '88%', '64%', '79%', '48%', '92%'];
  return (
    <div
      role="status"
      aria-busy="true"
      className={`rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-9" rounded="xl" accent />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-2.5 w-24" />
          </div>
        </div>
        <Skeleton className="h-7 w-20" rounded="full" />
      </div>

      <div className={`flex items-end justify-between gap-2.5 pt-4 ${height}`}>
        {Array.from({ length: bars }).map((_, idx) => (
          <div key={idx} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <Skeleton
              className="w-full max-w-[38px]"
              rounded="lg"
              accent={idx % 3 === 1}
              style={{ height: heights[idx % heights.length] }}
            />
            <Skeleton className="h-2 w-8" rounded="full" />
          </div>
        ))}
      </div>
      {label && <StatusCaption label={label} />}
    </div>
  );
}

export function DashboardSkeleton({
  metrics = 4,
  panels = 4,
  label,
  compact = false,
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 sm:space-y-5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" rounded="xl" />
          <Skeleton className="h-3.5 w-32" rounded="lg" />
        </div>
        {label ? <StatusCaption label={label} /> : <Skeleton className="h-8 w-28" rounded="xl" />}
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: metrics }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5 sm:p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-2.5 w-20" rounded="full" />
                <Skeleton className="h-7 w-16" rounded="lg" />
                <Skeleton className="h-2.5 w-24" rounded="full" />
              </div>
              <Skeleton className="h-9 w-9" rounded="xl" accent={idx === 0} />
            </div>
          </div>
        ))}
      </div>

      {/* Panels & Charts */}
      {!compact && (
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
          {Array.from({ length: panels }).map((_, idx) =>
            idx < 2 ? (
              <ChartSkeleton key={idx} height="h-44" bars={7} />
            ) : (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-8 w-8" rounded="lg" accent />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-4 w-16" rounded="full" />
                </div>
                <div className="space-y-2.5 pt-1">
                  {Array.from({ length: 4 }).map((__, rIdx) => (
                    <div
                      key={rIdx}
                      className="flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-2.5 first:border-t-0 first:pt-0"
                    >
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-3.5 w-3/5" />
                        <Skeleton className="h-2.5 w-2/5" />
                      </div>
                      <Skeleton className="h-5 w-16" rounded="full" />
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 5,
  showHeader = true,
  showStats = false,
  statsCount = 4,
  label,
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 ${className}`}
    >
      {showStats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: statsCount }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5"
            >
              <div className="space-y-2 flex-1">
                <Skeleton className="h-2.5 w-20" rounded="full" />
                <Skeleton className="h-6 w-14" />
              </div>
              <Skeleton className="h-9 w-9" rounded="xl" accent={idx === 0} />
            </div>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-xs">
        {showHeader && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9" rounded="xl" accent />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                {label ? (
                  <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</p>
                ) : (
                  <Skeleton className="h-2.5 w-48" />
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-44" rounded="xl" />
              <Skeleton className="h-9 w-24" rounded="xl" />
            </div>
          </div>
        )}

        {/* Table Header Row */}
        <div
          className="grid gap-3 border-b border-[var(--border-color)] bg-[var(--surface-2)] px-4 py-3"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((_, idx) => (
            <Skeleton
              key={idx}
              className="h-3"
              rounded="full"
              style={{ width: idx === 0 ? '68%' : idx === cols - 1 ? '45%' : '58%' }}
            />
          ))}
        </div>

        {/* Table Body Rows */}
        <div className="divide-y divide-[var(--border-soft)]">
          {Array.from({ length: rows }).map((_, rIdx) => (
            <div
              key={rIdx}
              className="grid items-center gap-3 px-4 py-3.5"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }).map((__, cIdx) =>
                cIdx === 0 ? (
                  <div key={cIdx} className="flex items-center gap-2.5 min-w-0">
                    <Skeleton className="h-8 w-8 shrink-0" rounded="xl" />
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <Skeleton className="h-3.5 w-4/5" />
                      <Skeleton className="h-2.5 w-3/5" />
                    </div>
                  </div>
                ) : cIdx === cols - 1 ? (
                  <div key={cIdx} className="flex justify-end">
                    <Skeleton className="h-6 w-16" rounded="full" />
                  </div>
                ) : (
                  <Skeleton
                    key={cIdx}
                    className="h-3"
                    style={{ width: `${52 + ((rIdx + cIdx) * 13) % 38}%` }}
                  />
                )
              )}
            </div>
          ))}
        </div>

        {/* Footer Pagination Shimmer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] bg-[var(--surface-2)] px-4 py-3">
          {label && !showHeader ? <StatusCaption label={label} /> : <Skeleton className="h-3 w-40" />}
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-7 w-7" rounded="lg" />
            <Skeleton className="h-7 w-7" rounded="lg" accent />
            <Skeleton className="h-7 w-7" rounded="lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({
  cards = 6,
  cols = 3,
  metricsPerCard = 3,
  showFilters = false,
  showStats = false,
  label,
  className = '',
}) {
  const gridCols =
    cols === 4
      ? 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
      : cols === 2
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-2 xl:grid-cols-3';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 ${className}`}
    >
      {label && <StatusCaption label={label} />}

      {showStats && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4"
            >
              <div className="space-y-2">
                <Skeleton className="h-2.5 w-20" rounded="full" />
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-2.5 w-24" rounded="full" />
              </div>
              <Skeleton className="h-10 w-10" rounded="xl" accent={idx === 0} />
            </div>
          ))}
        </div>
      )}

      {showFilters && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24" rounded="xl" accent />
            <Skeleton className="h-8 w-24" rounded="xl" />
          </div>
          <Skeleton className="h-8 w-52" rounded="xl" />
        </div>
      )}

      <div className={`grid gap-4 ${gridCols}`}>
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-xs"
          >
            <Skeleton className="h-1.5 w-full" rounded="none" accent />
            <div className="flex-1 space-y-4 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Skeleton className="h-11 w-11 shrink-0" rounded="xl" accent />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-20" rounded="full" />
                  </div>
                </div>
                <Skeleton className="h-7 w-7" rounded="lg" />
              </div>

              <div className="space-y-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-2)] p-3">
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>

            {metricsPerCard > 0 && (
              <div
                className="grid gap-2 border-t border-[var(--border-color)] bg-[var(--surface-2)] px-4 py-3"
                style={{ gridTemplateColumns: `repeat(${metricsPerCard}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: metricsPerCard }).map((__, mIdx) => (
                  <div key={mIdx} className="space-y-1.5">
                    <Skeleton className="h-2.5 w-14" rounded="full" />
                    <Skeleton className="h-5 w-10" />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton({ tabs = 5, cards = 4, label, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 pb-8 ${className}`}
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-24" rounded="xl" />
          <Skeleton className="h-4 w-44" />
        </div>
        <div className="flex items-center gap-2">
          {label ? <StatusCaption label={label} /> : null}
          <Skeleton className="h-9 w-24" rounded="xl" />
          <Skeleton className="h-9 w-28" rounded="xl" accent />
        </div>
      </div>

      {/* Hero Banner & Overlapping Avatar */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-xs">
        <div className="relative h-28 sm:h-40 w-full bg-gradient-to-r from-[#24201c] via-[#342113] to-[#241b14]">
          <Skeleton className="h-full w-full opacity-35" rounded="none" accent />
        </div>
        <div className="px-4 sm:px-6 pb-5 pt-0 -mt-10 sm:-mt-16 flex flex-col md:flex-row md:items-end justify-between gap-4 relative z-10">
          <div className="flex items-end gap-4">
            <Skeleton
              className="h-20 w-20 sm:h-28 sm:w-28 border-4 border-[var(--surface-1)] shadow-lg"
              rounded="2xl"
              accent
            />
            <div className="space-y-2 pb-1">
              <Skeleton className="h-6 w-48" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-5 w-24" rounded="full" />
                <Skeleton className="h-5 w-28" rounded="full" />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24" rounded="xl" />
            <Skeleton className="h-8 w-24" rounded="xl" />
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-color)] border-t border-[var(--border-color)]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="p-3.5 space-y-2">
              <Skeleton className="h-2.5 w-20" rounded="full" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>

      {/* Tabs + Detail Grid */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)]">
        <div className="flex items-center gap-2 overflow-hidden border-b border-[var(--border-color)] p-2">
          {Array.from({ length: tabs }).map((_, idx) => (
            <Skeleton
              key={idx}
              className="h-9 w-28"
              rounded="xl"
              accent={idx === 0}
            />
          ))}
        </div>
        <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-2">
          {Array.from({ length: cards }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-4 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8" rounded="lg" accent />
                <Skeleton className="h-4 w-36" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                {Array.from({ length: 4 }).map((__, fIdx) => (
                  <div key={fIdx} className="space-y-1.5">
                    <Skeleton className="h-2.5 w-16" rounded="full" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DetailSplitSkeleton({ items = 4, label, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 ${className}`}
    >
      {label && <StatusCaption label={label} />}

      {/* Top Banner Overview Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12" rounded="xl" accent />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3.5 w-64" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24" rounded="full" accent />
            <Skeleton className="h-8 w-24" rounded="full" />
          </div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <Skeleton className="h-7 w-24" rounded="full" />
          <Skeleton className="h-1 w-10" rounded="full" accent />
          <Skeleton className="h-7 w-28" rounded="full" />
          <Skeleton className="h-1 w-10" rounded="full" />
          <Skeleton className="h-7 w-24" rounded="full" />
        </div>
      </div>

      {/* Two-Column Split Panel */}
      <div className="grid gap-4 lg:grid-cols-[minmax(265px,0.8fr)_minmax(0,1.4fr)]">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 space-y-3">
          <Skeleton className="h-4 w-36" />
          {Array.from({ length: items }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-2)] p-3"
            >
              <Skeleton className="h-7 w-7 shrink-0" circle accent={idx === 0} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3 w-20" rounded="full" />
                <Skeleton className="h-3.5 w-4/5" />
                <Skeleton className="h-2.5 w-3/5" />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-24" rounded="full" />
          </div>
          <Skeleton className="h-[340px] w-full" rounded="xl" />
        </div>
      </div>
    </div>
  );
}

export function ListFeedSkeleton({
  rows = 5,
  showFilters = false,
  compact = false,
  label,
  className = '',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-3 ${className}`}
    >
      {label && <StatusCaption label={label} />}

      {showFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3">
          <div className="flex flex-wrap gap-1.5">
            <Skeleton className="h-7 w-16" rounded="lg" accent />
            <Skeleton className="h-7 w-20" rounded="lg" />
            <Skeleton className="h-7 w-20" rounded="lg" />
          </div>
          <Skeleton className="h-8 w-44" rounded="xl" />
        </div>
      )}

      <div className="divide-y divide-[var(--border-color)] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)]">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className={`flex items-start justify-between gap-3 ${compact ? 'p-3' : 'p-4'}`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <Skeleton
                className={compact ? 'h-8 w-8' : 'h-10 w-10'}
                rounded="xl"
                accent={idx === 0}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-4 w-14" rounded="full" />
                </div>
                <Skeleton className="h-3 w-4/5" />
                {!compact && <Skeleton className="h-2.5 w-1/3" rounded="full" />}
              </div>
            </div>
            <Skeleton className="h-6 w-16 shrink-0" rounded="lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FormSkeleton({ sections = 2, fields = 4, label, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`space-y-4 ${className}`}
    >
      {label && <StatusCaption label={label} />}

      {Array.from({ length: sections }).map((_, sIdx) => (
        <div
          key={sIdx}
          className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-3 border-b border-[var(--border-soft)] pb-3">
            <Skeleton className="h-9 w-9" rounded="xl" accent />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-2.5 w-60" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: fields }).map((__, fIdx) => (
              <div key={fIdx} className="space-y-2">
                <Skeleton className="h-3 w-28" rounded="full" />
                <Skeleton className="h-10 w-full" rounded="xl" />
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex justify-end gap-2 pt-1">
        <Skeleton className="h-10 w-24" rounded="xl" />
        <Skeleton className="h-10 w-36" rounded="xl" accent />
      </div>
    </div>
  );
}

/**
 * Unified default Loader component.
 * Preserves full backward-compatibility (`fullPage`, `size`, `text`, `className`)
 * while unlocking all typed variants via `variant`.
 */
const Loader = ({
  variant = 'spinner',
  fullPage = false,
  size = 'md',
  text,
  subtext,
  className = '',
  ...rest
}) => {
  switch (variant) {
    case 'gate':
      return <AppGateLoader text={text} subtitle={subtext} className={className} {...rest} />;
    case 'dots':
      return <DotsLoader text={text} size={size} className={className} {...rest} />;
    case 'bars':
    case 'wave':
      return <WaveLoader text={text} subtext={subtext} size={size} className={className} {...rest} />;
    case 'progress':
      return <ProgressBarLoader text={text} subtext={subtext} className={className} {...rest} />;
    case 'overlay':
      return <OverlayLoader text={text} subtext={subtext} className={className} {...rest} />;
    case 'dashboard':
      return <DashboardSkeleton label={text} className={className} {...rest} />;
    case 'table':
      return <TableSkeleton label={text} className={className} {...rest} />;
    case 'cards':
      return <CardGridSkeleton label={text} className={className} {...rest} />;
    case 'profile':
      return <ProfileSkeleton label={text} className={className} {...rest} />;
    case 'detail':
      return <DetailSplitSkeleton label={text} className={className} {...rest} />;
    case 'list':
      return <ListFeedSkeleton label={text} className={className} {...rest} />;
    case 'form':
      return <FormSkeleton label={text} className={className} {...rest} />;
    case 'chart':
      return <ChartSkeleton label={text} className={className} {...rest} />;
    case 'skeleton':
      return <Skeleton className={className} {...rest} />;
    case 'spinner':
    default:
      return (
        <SpinnerLoader
          fullPage={fullPage}
          size={size}
          text={text}
          subtext={subtext}
          className={className}
          {...rest}
        />
      );
  }
};

export default Loader;
