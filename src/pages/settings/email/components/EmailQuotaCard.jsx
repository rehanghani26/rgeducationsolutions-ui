import PropTypes from "prop-types";

const numFmt = new Intl.NumberFormat("en-IN");

function formatLimit(limit) {
  if (limit === null || limit === undefined) return "Unlimited";
  const n = Number(limit);
  if (!Number.isFinite(n)) return "Unlimited";
  return numFmt.format(n);
}

/**
 * Displays live email usage against an admin-configured quota (daily, monthly, or overall)
 * with a color-coded progress bar or an Unlimited status track.
 */
function EmailQuotaCard({ label, subtitle = "", used = 0, limit = null }) {
  const numericUsed = Math.max(0, Number(used || 0));
  const hasLimit = limit !== null && limit !== undefined && Number.isFinite(Number(limit));
  const numericLimit = hasLimit ? Math.max(0, Number(limit)) : null;
  const pct = hasLimit
    ? numericLimit > 0
      ? Math.min(100, Math.round((numericUsed / numericLimit) * 1000) / 10)
      : numericUsed > 0
        ? 100
        : 0
    : 0;
  const barPct = hasLimit ? Math.min(100, Math.round(pct)) : 100;
  const isAtCap = hasLimit && numericUsed >= numericLimit;
  const isNear = hasLimit && !isAtCap && pct >= 75;
  const remaining = hasLimit ? Math.max(0, numericLimit - numericUsed) : null;

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/55 p-3.5 transition hover:border-orange-500/35">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {label}
          </span>
          {subtitle && (
            <span className="block truncate text-[11px] text-[var(--text-secondary)]">{subtitle}</span>
          )}
        </div>
        {hasLimit ? (
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
              isAtCap
                ? "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                : isNear
                  ? "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-300"
            }`}
          >
            {isAtCap ? "Limit hit" : `${pct}% used`}
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
            Unlimited
          </span>
        )}
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-base font-extrabold tabular-nums text-[var(--text-primary)]">
          {numFmt.format(numericUsed)}
          <span className="ml-1 text-xs font-semibold text-[var(--text-secondary)]">
            / {formatLimit(numericLimit)}
          </span>
        </div>
        <span className="text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
          {hasLimit
            ? isAtCap
              ? "0 remaining"
              : `${numFmt.format(remaining)} left`
            : "No limit configured"}
        </span>
      </div>

      <div
        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-1)] ring-1 ring-inset ring-[var(--border-color)]"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={hasLimit ? numericLimit : undefined}
        aria-valuenow={hasLimit ? Math.min(numericUsed, numericLimit) : undefined}
      >
        {hasLimit ? (
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isAtCap
                ? "bg-rose-500"
                : isNear
                  ? "bg-gradient-to-r from-amber-500 to-orange-500"
                  : "bg-gradient-to-r from-orange-500 to-amber-400"
            }`}
            style={{ width: `${Math.max(numericUsed > 0 ? 4 : 0, barPct)}%` }}
          />
        ) : (
          <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500/25 via-emerald-400/20 to-teal-500/25" />
        )}
      </div>
    </div>
  );
}

EmailQuotaCard.propTypes = {
  label: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
  used: PropTypes.number,
  limit: PropTypes.number,
};

export default EmailQuotaCard;
