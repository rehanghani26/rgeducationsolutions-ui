import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import {
  Activity,
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Layers,
  Mail,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../../../../services/api.js";
import { Input, SelectInput } from "../../../../components/ui/FormControls.jsx";
import { SpinnerLoader } from "../../../../components/ui/Loader.jsx";

const MONITORING_ENDPOINT = "/erp/settings/email/monitoring";

const STATUS_META = {
  accepted: {
    label: "Delivered / Accepted",
    short: "Accepted",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    node: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/35",
    Icon: CheckCircle2,
  },
  partial: {
    label: "Partially Accepted",
    short: "Partial",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
    node: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/35",
    Icon: AlertTriangle,
  },
  failed: {
    label: "Failed",
    short: "Failed",
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25",
    node: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35",
    Icon: XCircle,
  },
  blocked: {
    label: "Blocked by Quota / Policy",
    short: "Blocked",
    badge: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/25",
    node: "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/35",
    Icon: Ban,
  },
  pending: {
    label: "Pending",
    short: "Pending",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
    node: "bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/35",
    Icon: Clock,
  },
  unknown: {
    label: "Outcome Unconfirmed",
    short: "Unconfirmed",
    badge: "bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/25",
    node: "bg-stone-500/15 text-stone-600 dark:text-stone-300 border-stone-500/35",
    Icon: ShieldAlert,
  },
};

const SOURCE_BADGES = {
  automated: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20",
  mailing: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20",
  verification: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  test: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(STATUS_META).map(([value, meta]) => ({ value, label: meta.short })),
];

const SOURCE_OPTIONS = [
  { value: "", label: "All sources" },
  { value: "automated", label: "Automated Trigger" },
  { value: "mailing", label: "Bulk Composer" },
  { value: "verification", label: "Verification OTP" },
  { value: "test", label: "Test Send" },
];

const istDateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const numberFmt = new Intl.NumberFormat("en-IN");

function formatNumber(val) {
  return numberFmt.format(Number(val || 0));
}

function formatDate(date) {
  if (!date) return "â€”";
  try {
    return istDateFormatter.format(new Date(date));
  } catch {
    return "â€”";
  }
}

function formatRelative(timestamp) {
  const diffSec = Math.round((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (!Number.isFinite(diffSec) || diffSec < 0) return "";
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  return days <= 14 ? `${days}d ago` : "";
}

function initialsOf(name = "SY") {
  return (name || "SY")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function QuotaProgress({ label, used, limit }) {
  const hasLimit = limit !== null && limit !== undefined;
  const pct = hasLimit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const isNear = hasLimit && limit > 0 && pct >= 85;
  const isReached = hasLimit && used >= limit;

  return (
    <div className="space-y-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--text-primary)]">{label}</span>
        <span className="font-mono font-bold tabular-nums text-[var(--text-secondary)]">
          {formatNumber(used)} / {hasLimit ? formatNumber(limit) : "Unlimited"}
        </span>
      </div>
      {hasLimit ? (
        <div className="h-2 overflow-hidden rounded-full bg-[var(--border-color)]">
          <div
            className={`h-full rounded-full transition-all ${
              isReached ? "bg-rose-500" : isNear ? "bg-amber-500" : "bg-gradient-to-r from-orange-500 to-amber-500"
            }`}
            style={{ width: `${Math.max(used > 0 ? 3 : 0, pct)}%` }}
          />
        </div>
      ) : (
        <div className="text-[11px] text-[var(--text-secondary)]">No platform cap configured for this period.</div>
      )}
    </div>
  );
}

QuotaProgress.propTypes = {
  label: PropTypes.string.isRequired,
  used: PropTypes.number,
  limit: PropTypes.number,
};

function TimelineMessageItem({ mail, isLast }) {
  const [isExpanded, setExpanded] = useState(false);
  const meta = STATUS_META[mail.status] || STATUS_META.unknown;
  const StatusIcon = meta.Icon;
  const recipients = Array.isArray(mail.recipients) ? mail.recipients : [];
  const rejectedSet = new Set((mail.rejected || []).map((r) => String(r).toLowerCase()));
  const relative = formatRelative(mail.createdAt);
  const actorName = mail.actor?.name || "System Automation";
  const actorRole = mail.actor?.role ? mail.actor.role.replaceAll("-", " ") : "system";
  const sourceBadge = SOURCE_BADGES[mail.source] || SOURCE_BADGES.automated;

  return (
    <li className="relative flex gap-3.5 px-4 py-4 transition-colors hover:bg-[var(--surface-2)]/50 sm:px-5">
      <div className="relative flex shrink-0 flex-col items-center">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border ${meta.node}`}>
          <StatusIcon size={16} aria-hidden="true" />
        </span>
        {!isLast && <span className="mt-2 w-px flex-1 bg-[var(--border-color)]" aria-hidden="true" />}
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="break-words text-sm font-extrabold text-[var(--text-primary)]">
                {mail.subject || mail.event || "Email notification"}
              </strong>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badge}`}>
                {meta.short} Â· {mail.acceptedCount ?? 0}/{mail.count ?? recipients.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-bold ${sourceBadge}`}>
                {mail.sourceLabel || mail.source || "Automated"}
              </span>
              <span className="inline-flex items-center rounded-md border border-[var(--border-color)] bg-[var(--surface-2)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                Where: {mail.moduleLabel || mail.module || "General"}
              </span>
              {mail.templateName && (
                <span className="inline-flex items-center rounded-md border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
                  Template: {mail.templateName}
                </span>
              )}
              {mail.entityLabel && (
                <span className="inline-flex items-center rounded-md border border-orange-500/20 bg-orange-500/10 px-2 py-0.5 font-semibold text-orange-700 dark:text-orange-300">
                  {mail.entityLabel}
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <time
              dateTime={new Date(mail.createdAt).toISOString()}
              className="block text-xs font-semibold tabular-nums text-[var(--text-secondary)]"
            >
              {relative ? `${relative} Â· ` : ""}
              {formatDate(mail.createdAt)} IST
            </time>
            {mail.durationMs != null && (
              <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                Processed in {mail.durationMs} ms
              </span>
            )}
          </div>
        </div>

        {mail.previewText && (
          <p className="rounded-lg border-l-2 border-orange-500/50 bg-[var(--surface-2)]/70 px-3 py-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {mail.previewText}
          </p>
        )}

        {mail.reason && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            Outcome note: {mail.reason}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] text-[10px] font-extrabold text-[var(--text-primary)]">
              {initialsOf(actorName)}
            </span>
            <span className="font-bold text-[var(--text-primary)]">Who: {actorName}</span>
            <span className="rounded-md border border-[var(--border-color)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {actorRole}
            </span>
            {mail.actor?.email && (
              <span className="hidden text-[11px] text-[var(--text-secondary)] sm:inline">
                ({mail.actor.email})
              </span>
            )}
            <span className="text-[var(--text-secondary)]">â†’</span>
            <span className="font-semibold text-[var(--text-primary)]">
              To: {recipients[0] || "â€”"}
              {recipients.length > 1 ? ` +${recipients.length - 1} more` : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-[11px] font-bold text-orange-600 hover:underline dark:text-orange-400"
          >
            {isExpanded ? "Hide full details" : "Inspect full trace"}
          </button>
        </div>

        {isExpanded && (
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/70 p-3 text-xs">
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Recipients ({recipients.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recipients.map((addr) => {
                  const isRejected = rejectedSet.has(String(addr).toLowerCase());
                  return (
                    <span
                      key={addr}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                        isRejected
                          ? "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {addr}
                      {isRejected ? " (rejected)" : ""}
                    </span>
                  );
                })}
              </div>
            </div>

            <dl className="grid gap-2 border-t border-[var(--border-color)] pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Sender", mail.sender],
                ["Reply-To", mail.replyTo],
                ["Event Key", mail.event],
                ["Message ID", mail.messageId],
                ["Attempt ID", mail._id],
                ["Entity Reference", mail.entityType ? `${mail.entityType}${mail.entityId ? ` (${mail.entityId})` : ""}` : ""],
                ["Completed (IST)", mail.completedAt ? formatDate(mail.completedAt) : ""],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      {label}
                    </dt>
                    <dd className="break-all font-mono text-[11px] text-[var(--text-primary)]">
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
          </div>
        )}
      </div>
    </li>
  );
}

TimelineMessageItem.propTypes = {
  mail: PropTypes.object.isRequired,
  isLast: PropTypes.bool,
};

function EmailMonitoring({ refreshToken = 0, moduleScope = "", moduleLabel = "", onClearScope }) {
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    module: moduleScope || "",
    source: "",
    from: "",
    to: "",
    actor: "",
  });
  const [draftSearch, setDraftSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [data, setData] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
    setFilters((prev) => ({ ...prev, module: moduleScope || "" }));
  }, [moduleScope]);

  const fetchMonitoring = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const params = { page };
        Object.entries(filters).forEach(([k, v]) => {
          if (v) params[k] = v;
        });
        const res = await api.get(MONITORING_ENDPOINT, { params, signal, localErrorUi: true });
        if (!signal?.aborted) {
          setData(res.data?.data || null);
        }
      } catch (err) {
        if (!signal?.aborted) {
          setError(err.response?.data?.message || err.message || "Unable to load email monitoring.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [filters, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchMonitoring(controller.signal);
    return () => controller.abort();
  }, [fetchMonitoring, reloadTick, refreshToken]);

  const updateFilter = (key, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetAllFilters = () => {
    setDraftSearch("");
    setPage(1);
    setFilters({ search: "", status: "", module: "", source: "", from: "", to: "", actor: "" });
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);
  const school = data?.school;
  const usage = (filters.module && data?.scopedUsage) ? data.scopedUsage : (school?.usage || {});
  const policy = school?.policy || { enabled: true, dailyLimit: null, monthlyLimit: null };
  const byModule = data?.byModule || [];
  const byActor = data?.byActor || [];
  const dailyTrend = data?.dailyTrend || [];
  const messages = data?.messages || [];
  const total = data?.total || 0;
  const pageSize = data?.pageSize || 25;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const moduleOptions = [
    { value: "", label: "All modules (Where)" },
    ...byModule.map((m) => ({ value: m.key, label: `${m.label} (${m.attempts})` })),
  ];

  const maxModuleCount = Math.max(1, ...byModule.map((m) => m.attempts || 0));

  return (
    <div className="space-y-4">
      {/* Error state */}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="rounded-lg border border-rose-500/35 px-3 py-1 font-bold hover:bg-rose-500/15"
          >
            Retry
          </button>
        </div>
      )}

      {/* Quota & Summary Overview */}
      <section className="mail-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
              <Activity size={18} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold">
                  {moduleScope ? `${moduleLabel || moduleScope} â€” Email Monitoring` : "Overall School Email Monitoring"}
                </h3>
                {moduleScope && (
                  <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-300">
                    Module Scope
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Live delivery totals, sender audit trail, module attribution, and chronological timeline (IST).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {moduleScope && onClearScope && (
              <button
                type="button"
                onClick={onClearScope}
                className="mail-button"
              >
                View Overall (All Modules)
              </button>
            )}
            {school && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  school.held || !policy.enabled
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    school.held || !policy.enabled ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                />
                {school.held
                  ? "School on Hold"
                  : !policy.enabled
                    ? "Email Access Paused by Platform"
                    : "Sending Active"}
              </span>
            )}
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              disabled={isLoading}
              className="mail-button"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 6 KPI Cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Sent Today", value: formatNumber(usage.today), tone: "text-orange-600 dark:text-orange-400" },
            { label: "This Month", value: formatNumber(usage.month), tone: "text-[var(--text-primary)]" },
            { label: "Total Accepted", value: formatNumber(usage.accepted), tone: "text-emerald-600 dark:text-emerald-400" },
            { label: "Delivery Rate", value: `${usage.successRate ?? 100}%`, tone: "text-emerald-600 dark:text-emerald-400" },
            { label: "Failed", value: formatNumber(usage.failed), tone: usage.failed > 0 ? "text-rose-600 dark:text-rose-400" : "text-[var(--text-primary)]" },
            { label: "Blocked / Pending", value: formatNumber((usage.blocked || 0) + (usage.unresolved || 0)), tone: (usage.blocked || 0) > 0 ? "text-amber-600 dark:text-amber-400" : "text-[var(--text-primary)]" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 p-3"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {kpi.label}
              </div>
              <div className={`mt-1 text-xl font-extrabold tabular-nums ${kpi.tone}`}>{kpi.value}</div>
            </div>
          ))}
        </div>

        {school && (
          <div className="grid gap-3 sm:grid-cols-2">
            <QuotaProgress label="Daily Recipient Quota (Today IST)" used={school.daily ?? usage.today} limit={policy.dailyLimit} />
            <QuotaProgress label="Monthly Recipient Quota (This Month IST)" used={school.monthly ?? usage.month} limit={policy.monthlyLimit} />
          </div>
        )}
      </section>

      {/* Trend Chart + Where / Who Breakdown */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* 14-day Trend Chart */}
        <section className="mail-panel space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold">14-Day Email Delivery Trend</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Daily accepted, failed, and blocked recipients over the last 14 days (IST).
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> Accepted</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Failed</span>
              <span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Blocked</span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,113,108,0.2)" />
                <XAxis
                  dataKey="day"
                  tickFormatter={(val) => String(val).slice(5)}
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface-1)",
                    borderColor: "var(--border-color)",
                    borderRadius: "0.75rem",
                    fontSize: "12px",
                    color: "var(--text-primary)",
                  }}
                />
                <Bar dataKey="accepted" name="Accepted" stackId="a" fill="#f97316" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" name="Failed" stackId="a" fill="#f43f5e" />
                <Bar dataKey="blocked" name="Blocked" stackId="a" fill="#fbbf24" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Where + Who summary panels */}
        <div className="space-y-4">
          <section className="mail-panel space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                <Layers size={14} className="text-orange-500" /> Where Emails Come From
              </span>
              {filters.module && (
                <button
                  type="button"
                  onClick={() => updateFilter("module", "")}
                  className="text-[11px] font-bold text-orange-500 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            {byModule.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No module emails recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {byModule.slice(0, 6).map((mod) => {
                  const active = filters.module === mod.key;
                  const widthPct = Math.max(8, Math.round((mod.attempts / maxModuleCount) * 100));
                  return (
                    <li key={mod.key}>
                      <button
                        type="button"
                        onClick={() => updateFilter("module", active ? "" : mod.key)}
                        className={`w-full rounded-lg border p-2 text-left transition ${
                          active
                            ? "border-orange-500 bg-orange-500/10"
                            : "border-[var(--border-color)] bg-[var(--surface-2)]/50 hover:border-orange-400/50"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="truncate font-bold text-[var(--text-primary)]">{mod.label}</span>
                          <span className="shrink-0 font-mono font-bold tabular-nums text-[var(--text-secondary)]">
                            {formatNumber(mod.accepted)} sent ({mod.attempts})
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--border-color)]">
                          <div className="h-full rounded-full bg-orange-500" style={{ width: `${widthPct}%` }} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mail-panel space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                <UserCheck size={14} className="text-orange-500" /> Who Sent Emails
              </span>
              {filters.actor && (
                <button
                  type="button"
                  onClick={() => updateFilter("actor", "")}
                  className="text-[11px] font-bold text-orange-500 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            {byActor.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No senders recorded yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {byActor.slice(0, 5).map((person) => {
                  const actorFilterKey = person.userId || person.name;
                  const active = filters.actor === actorFilterKey;
                  return (
                    <li key={person.key}>
                      <button
                        type="button"
                        onClick={() => updateFilter("actor", active ? "" : actorFilterKey)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                          active
                            ? "border-orange-500 bg-orange-500/10"
                            : "border-[var(--border-color)] bg-[var(--surface-2)]/50 hover:border-orange-400/50"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-orange-500/15 text-[10px] font-extrabold text-orange-600 dark:text-orange-300">
                            {initialsOf(person.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-bold text-[var(--text-primary)]">{person.name}</div>
                            <div className="truncate text-[10px] uppercase text-[var(--text-secondary)]">
                              {String(person.role || "system").replaceAll("-", " ")}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono font-bold tabular-nums text-[var(--text-secondary)]">
                          {formatNumber(person.attempts)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Full Chronological Timeline Email History */}
      <section className="mail-panel overflow-hidden !p-0">
        <header className="space-y-3 border-b border-[var(--border-color)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
                <Send size={15} />
              </span>
              <div>
                <h3 className="text-sm font-extrabold">Complete Email Timeline History</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Every email attempt showing who triggered it, which template/subject was sent, where from, when, and to whom.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                {formatNumber(total)} records
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2.5 py-1 text-xs font-bold text-orange-600 hover:bg-orange-500/10 dark:text-orange-400"
                >
                  <X size={12} /> Clear filters
                </button>
              )}
            </div>
          </div>

          <form
            className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6"
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter("search", draftSearch.trim());
            }}
          >
            <div className="relative lg:col-span-2">
              <Input
                type="search"
                label="Search recipient, subject, sender or ID"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search email, subject, actorâ€¦"
                icon={<Search size={14} />}
              />
            </div>

            <SelectInput
              label="Status"
              options={STATUS_OPTIONS}
              value={filters.status}
              onValueChange={(v) => updateFilter("status", v)}
              showPlaceholder={false}
            />

            <SelectInput
              label="Module (Where)"
              options={moduleOptions}
              value={filters.module}
              onValueChange={(v) => updateFilter("module", v)}
              showPlaceholder={false}
            />

            <SelectInput
              label="Source"
              options={SOURCE_OPTIONS}
              value={filters.source}
              onValueChange={(v) => updateFilter("source", v)}
              showPlaceholder={false}
            />

            <div className="flex items-end gap-2">
              <button type="submit" className="mail-primary h-9 w-full justify-center">
                <Filter size={14} /> Apply
              </button>
            </div>
          </form>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:w-1/2">
            <Input
              type="date"
              label="From date (IST)"
              value={filters.from}
              max={filters.to || undefined}
              icon={<Calendar size={14} />}
              onChange={(e) => updateFilter("from", e.target.value)}
            />
            <Input
              type="date"
              label="Through date (IST)"
              value={filters.to}
              min={filters.from || undefined}
              icon={<Calendar size={14} />}
              onChange={(e) => updateFilter("to", e.target.value)}
            />
          </div>
        </header>

        {isLoading && !data ? (
          <div className="flex items-center justify-center gap-2 p-10 text-xs text-[var(--text-secondary)]">
            <SpinnerLoader size="sm" text="Loading email timelineâ€¦" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--surface-2)] text-[var(--text-secondary)]">
              <Mail size={20} />
            </span>
            <p className="text-sm font-bold text-[var(--text-primary)]">No email history matches this view</p>
            <p className="max-w-sm text-xs text-[var(--text-secondary)]">
              Emails sent via automated alerts, verification OTPs, test sends, and bulk mailings will appear here with full sender and delivery timelines.
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={resetAllFilters} className="mail-button mt-1">
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            <ol className="divide-y divide-[var(--border-color)]">
              {messages.map((mail, idx) => (
                <TimelineMessageItem
                  key={mail._id || `${mail.createdAt}-${idx}`}
                  mail={mail}
                  isLast={idx === messages.length - 1}
                />
              ))}
            </ol>

            {totalPages > 1 && (
              <nav
                aria-label="Email timeline pages"
                className="flex items-center justify-between border-t border-[var(--border-color)] bg-[var(--surface-2)]/50 px-4 py-2.5 text-xs"
              >
                <span className="text-[var(--text-secondary)]">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({formatNumber(total)} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="mail-button"
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="mail-button"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}

EmailMonitoring.propTypes = {
  refreshToken: PropTypes.number,
  moduleScope: PropTypes.string,
  moduleLabel: PropTypes.string,
  onClearScope: PropTypes.func,
};

export default EmailMonitoring;
