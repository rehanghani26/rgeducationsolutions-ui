import { useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Filter,
  Inbox,
  Mail,
  MailCheck,
  MailX,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../services/api.js";
import { notifyApiError } from "../../services/apiErrors.js";
import Button from "../ui/Button.jsx";
import {
  Input,
  SelectInput,
  SwitchInput,
  TextareaInput,
} from "../ui/FormControls.jsx";
import { SpinnerLoader } from "../ui/Loader.jsx";

const BASE_PATH_BY_ENTITY = {
  student: "/students",
  teacher: "/teachers",
  user: "/users",
};

const STATUS_META = {
  accepted: {
    label: "Delivered / Accepted",
    short: "Accepted",
    badge:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    node: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/35",
    Icon: CheckCircle2,
  },
  partial: {
    label: "Partially Accepted",
    short: "Partial",
    badge:
      "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
    node: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/35",
    Icon: AlertTriangle,
  },
  failed: {
    label: "Failed",
    short: "Failed",
    badge:
      "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
    node: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35",
    Icon: XCircle,
  },
  blocked: {
    label: "Blocked / Service Off",
    short: "Blocked",
    badge:
      "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
    node: "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/35",
    Icon: Ban,
  },
  pending: {
    label: "Pending",
    short: "Pending",
    badge: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
    node: "bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/35",
    Icon: Clock,
  },
  unknown: {
    label: "Outcome Unconfirmed",
    short: "Unconfirmed",
    badge:
      "bg-stone-500/12 text-stone-700 dark:text-stone-300 border-stone-500/25",
    node: "bg-stone-500/15 text-stone-600 dark:text-stone-300 border-stone-500/35",
    Icon: ShieldAlert,
  },
};

const SOURCE_BADGES = {
  direct:
    "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
  automated:
    "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  mailing:
    "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25",
  verification:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  test: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...Object.entries(STATUS_META).map(([value, meta]) => ({
    value,
    label: meta.short,
  })),
];

const SOURCE_OPTIONS = [
  { value: "", label: "All sources" },
  { value: "direct", label: "Direct Email" },
  { value: "automated", label: "Automated Trigger" },
  { value: "mailing", label: "Bulk Composer" },
  { value: "verification", label: "Verification OTP" },
  { value: "test", label: "Test Send" },
];

const DEFAULT_MODULE_OPTIONS = [
  { value: "", label: "All email types" },
  { value: "custom", label: "Personal Message" },
  { value: "notices", label: "Notice Board" },
  { value: "feeReminder", label: "Fee Reminders" },
  { value: "fees", label: "Fee Transactions" },
  { value: "attendance", label: "Attendance Alerts" },
  { value: "leave", label: "Leave Management" },
  { value: "exams", label: "Exam Schedule" },
  { value: "results", label: "Exam Results" },
  { value: "teachers", label: "Teacher Communication" },
  { value: "birthday", label: "Birthday Wishes" },
  { value: "verification", label: "Student Verification" },
  { value: "security", label: "Account Security" },
  { value: "test", label: "Configuration Test" },
];

const istDateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function formatDateIst(date) {
  if (!date) return "—";
  try {
    return istDateFormatter.format(new Date(date));
  } catch {
    return "—";
  }
}

function formatRelative(timestamp) {
  const diffSec = Math.round(
    (Date.now() - new Date(timestamp).getTime()) / 1000
  );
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
    .map((part) => part[0].toUpperCase())
    .join("");
}

function EntityTimelineItem({ mail, isLast }) {
  const [isExpanded, setExpanded] = useState(false);
  const meta = STATUS_META[mail.status] || STATUS_META.unknown;
  const StatusIcon = meta.Icon;
  const recipients = Array.isArray(mail.recipients) ? mail.recipients : [];
  const rejectedSet = new Set(
    (mail.rejected || []).map((r) => String(r).toLowerCase())
  );
  const relative = formatRelative(mail.createdAt);
  const actorName = mail.actor?.name || "System Automation";
  const actorRole = String(mail.actor?.role || "system").replaceAll("-", " ");
  const sourceBadge = SOURCE_BADGES[mail.source] || SOURCE_BADGES.automated;
  const subjectText = mail.subject || mail.event || "Email notification";

  return (
    <li className="group relative flex gap-3.5 px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:px-5">
      <div className="relative flex shrink-0 flex-col items-center pt-1">
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border shadow-2xs ${meta.node}`}
        >
          <StatusIcon size={15} aria-hidden="true" />
        </span>
        {!isLast && (
          <span
            className="mt-2 w-px flex-1 bg-slate-200 dark:bg-slate-800"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2.5 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition group-hover:border-orange-500/35 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                {subjectText}
              </strong>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badge}`}
              >
                {meta.short} · {mail.acceptedCount ?? 0}/
                {mail.count ?? recipients.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${sourceBadge}`}
              >
                {mail.sourceLabel || mail.source || "Automated"}
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {mail.moduleLabel || mail.module || "General"}
              </span>
              {mail.templateName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{mail.templateName}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
            <time
              dateTime={new Date(mail.createdAt).toISOString()}
              className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400"
            >
              {relative ? `${relative} · ` : ""}
              {formatDateIst(mail.createdAt)} IST
            </time>
            {mail.durationMs != null && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {mail.durationMs} ms
              </span>
            )}
          </div>
        </div>

        {mail.previewText && (
          <p className="rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            {mail.previewText}
          </p>
        )}

        {mail.reason && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {mail.reason}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-xs dark:border-slate-800">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-1 pr-2.5 dark:border-slate-700 dark:bg-slate-800/80">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/15 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                {initialsOf(actorName)}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {actorName}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                ({actorRole})
              </span>
            </div>

            {recipients[0] && (
              <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-slate-200 bg-slate-50/70 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200">
                <span className="font-sans text-[10px] font-bold uppercase text-slate-400">
                  To
                </span>
                <span className="truncate">{recipients[0]}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-orange-600 transition hover:border-orange-500/45 hover:bg-orange-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-orange-400"
          >
            <span>{isExpanded ? "Hide trace" : "Inspect trace"}</span>
            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {isExpanded && (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recipients ({recipients.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recipients.map((addr) => {
                  const isRejected = rejectedSet.has(
                    String(addr).toLowerCase()
                  );
                  return (
                    <span
                      key={addr}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] ${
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

            <dl className="grid gap-2 border-t border-slate-200 pt-2 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
              {[
                ["Sender", mail.sender],
                ["Reply-To", mail.replyTo],
                ["Event Key", mail.event],
                ["Message ID", mail.messageId],
                ["Attempt ID", mail._id],
                [
                  "Completed (IST)",
                  mail.completedAt ? formatDateIst(mail.completedAt) : "",
                ],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {label}
                    </dt>
                    <dd className="break-all font-mono text-[11px] text-slate-800 dark:text-slate-200">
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

EntityTimelineItem.propTypes = {
  mail: PropTypes.object.isRequired,
  isLast: PropTypes.bool,
};

function EntityEmailSection({
  entityType,
  entityId,
  entityName = "",
  entityEmail = "",
  isEmailVerified = false,
  canManage = false,
  onServiceChanged,
}) {
  const basePath = BASE_PATH_BY_ENTITY[entityType];

  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [isRefreshing, setRefreshing] = useState(false);

  // Direct composer state — Personal Message defaults first
  const [selectedType, setSelectedType] = useState("custom");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSending, setSending] = useState(false);

  // Email service toggle state
  const [isUpdatingService, setUpdatingService] = useState(false);
  const [updatingModuleId, setUpdatingModuleId] = useState("");
  const [showModuleControls, setShowModuleControls] = useState(false);

  // Timeline filter state
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    module: "",
    source: "",
    from: "",
    to: "",
    page: 1,
  });
  const [searchDraft, setSearchDraft] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchDraft
          ? prev
          : { ...prev, search: searchDraft, page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  const fetchEntityEmails = useCallback(
    async ({ silent = false } = {}) => {
      if (!basePath || !entityId) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError("");
      try {
        const params = { page: filters.page };
        if (filters.search) params.search = filters.search;
        if (filters.status) params.status = filters.status;
        if (filters.module) params.module = filters.module;
        if (filters.source) params.source = filters.source;
        if (filters.from) params.from = filters.from;
        if (filters.to) params.to = filters.to;

        const res = await api.get(`${basePath}/${entityId}/emails`, {
          params,
          localErrorUi: true,
        });
        const payload = res.data?.data || res.data || null;
        setData(payload);
      } catch (err) {
        setLoadError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load email history."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      basePath,
      entityId,
      filters.from,
      filters.module,
      filters.page,
      filters.search,
      filters.source,
      filters.status,
      filters.to,
    ]
  );

  useEffect(() => {
    fetchEntityEmails({ silent: Boolean(data) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchEntityEmails]);

  const templates = useMemo(() => {
    const raw = Array.isArray(data?.templates) ? [...data.templates] : [];
    // Put Personal Message ('custom') first in the direct-send template list
    return raw.sort((a, b) => {
      if (a.id === "custom") return -1;
      if (b.id === "custom") return 1;
      return 0;
    });
  }, [data?.templates]);

  const templateOptions = useMemo(() => {
    if (!templates.length) {
      return [{ value: "custom", label: "Personal Message" }];
    }
    return templates.map((t) => ({
      value: t.id,
      label: t.disabledBySchool ? `${t.label} (School Disabled)` : t.label,
    }));
  }, [templates]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedType) || templates[0] || null,
    [templates, selectedType]
  );

  const moduleFilterOptions = useMemo(() => {
    const merged = new Map(
      DEFAULT_MODULE_OPTIONS.map((opt) => [opt.value, opt.label])
    );
    for (const item of data?.byModule || []) {
      if (item?.key && !merged.has(item.key)) {
        merged.set(item.key, item.label || item.key);
      }
    }
    return Array.from(merged.entries()).map(([value, label]) => ({
      value,
      label,
    }));
  }, [data?.byModule]);

  const serviceStatus = data?.serviceStatus || {};
  const entityInfo = data?.entity || {};
  const summary = data?.summary || {};
  const byModule = useMemo(() => data?.byModule || [], [data?.byModule]);
  const messages = data?.messages || [];
  const total = Number(data?.total || 0);
  const pageSize = Number(data?.pageSize || 20);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const resolvedEmail = entityInfo.email ?? entityEmail ?? "";
  const resolvedVerified = Boolean(
    entityInfo.isEmailVerified ?? isEmailVerified
  );
  const emailServiceEnabled = serviceStatus.emailServiceEnabled !== false;
  const schoolEmailEnabled = serviceStatus.schoolEmailEnabled !== false;
  const smtpConfigured = serviceStatus.smtpConfigured !== false;
  const resolvedName = entityInfo.name || entityName || "this profile";

  const moduleList = useMemo(
    () => serviceStatus.modules || [],
    [serviceStatus.modules]
  );
  const activeModuleCount = useMemo(
    () =>
      moduleList.filter(
        (m) => m.schoolModuleEnabled && m.personEmailEnabled
      ).length,
    [moduleList]
  );

  const selectedModuleState = useMemo(
    () => moduleList.find((m) => m.id === selectedType) || null,
    [moduleList, selectedType]
  );

  const directSendBlockReason = useMemo(() => {
    if (!resolvedEmail) return "No email address is saved on this profile.";
    if (!resolvedVerified) {
      return "Email address must be verified before sending direct emails.";
    }
    if (!smtpConfigured) {
      return "SMTP settings are not configured for this school yet.";
    }
    if (!schoolEmailEnabled) {
      return "School-wide email alerts are paused in Email Studio.";
    }
    if (!emailServiceEnabled) {
      return `Email service is turned OFF for ${resolvedName}. Turn it ON to resume delivery.`;
    }
    if (selectedTemplate?.disabledBySchool) {
      return `${selectedTemplate.label} is disabled in school Email Studio settings.`;
    }
    if (selectedModuleState && !selectedModuleState.personEmailEnabled) {
      return `${selectedModuleState.label} notifications are muted for ${resolvedName}.`;
    }
    return "";
  }, [
    emailServiceEnabled,
    resolvedEmail,
    resolvedName,
    resolvedVerified,
    schoolEmailEnabled,
    selectedModuleState,
    selectedTemplate,
    smtpConfigured,
  ]);

  const handleMasterToggle = async (nextChecked) => {
    if (!canManage || !basePath || !entityId || isUpdatingService) return;
    setUpdatingService(true);
    try {
      const res = await api.patch(
        `${basePath}/${entityId}/email-service`,
        { emailServiceEnabled: Boolean(nextChecked) },
        { localErrorUi: true }
      );
      const updated = res.data?.data || res.data;
      setData((prev) =>
        prev
          ? {
              ...prev,
              entity: updated?.entity || prev.entity,
              serviceStatus: updated?.serviceStatus || prev.serviceStatus,
            }
          : prev
      );
      toast.success(
        nextChecked
          ? `Email service enabled for ${resolvedName}`
          : `Email service disabled for ${resolvedName}`
      );
      onServiceChanged?.(Boolean(nextChecked), updated);
    } catch (err) {
      notifyApiError(err, "Unable to update email service status.");
    } finally {
      setUpdatingService(false);
    }
  };

  const handleModuleToggle = async (moduleId, nextEnabled) => {
    if (!canManage || !basePath || !entityId || updatingModuleId) return;
    setUpdatingModuleId(moduleId);
    try {
      const res = await api.patch(
        `${basePath}/${entityId}/email-service`,
        { moduleId, moduleEmailEnabled: Boolean(nextEnabled) },
        { localErrorUi: true }
      );
      const updated = res.data?.data || res.data;
      setData((prev) =>
        prev
          ? {
              ...prev,
              entity: updated?.entity || prev.entity,
              serviceStatus: updated?.serviceStatus || prev.serviceStatus,
            }
          : prev
      );
      toast.success(
        nextEnabled
          ? "Module email notifications enabled"
          : "Module email notifications muted"
      );
    } catch (err) {
      notifyApiError(err, "Unable to update module preference.");
    } finally {
      setUpdatingModuleId("");
    }
  };

  const handleSendDirectEmail = async (e) => {
    e.preventDefault();
    if (!canManage || isSending) return;
    if (directSendBlockReason) {
      toast.error(directSendBlockReason);
      return;
    }
    if (!message.trim()) {
      toast.error("Enter a message to send.");
      return;
    }

    setSending(true);
    try {
      const cleanSubject = subject.trim();
      const res = await api.post(
        `${basePath}/${entityId}/emails/send`,
        {
          type: selectedType,
          subject: cleanSubject,
          title: cleanSubject || undefined,
          message: message.trim(),
        },
        { localErrorUi: true }
      );
      toast.success(res.data?.message || `Email sent to ${resolvedEmail}`);
      setMessage("");
      setSubject("");
      await fetchEntityEmails({ silent: true });
    } catch (err) {
      notifyApiError(err, "Failed to send email.");
      await fetchEntityEmails({ silent: true });
    } finally {
      setSending(false);
    }
  };

  const clearFilters = () => {
    setSearchDraft("");
    setFilters({
      search: "",
      status: "",
      module: "",
      source: "",
      from: "",
      to: "",
      page: 1,
    });
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.module ||
      filters.source ||
      filters.from ||
      filters.to
  );

  if (isLoading && !data) {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/50">
        <SpinnerLoader />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Compact Email Service Status & Preferences Card */}
      <div className="rounded-2xl border border-slate-200/85 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${
                emailServiceEnabled
                  ? "border-orange-500/25 bg-gradient-to-br from-orange-500/15 to-amber-500/10 text-orange-600 dark:text-orange-400"
                  : "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              <Mail size={20} />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Email Controls & Preferences
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    emailServiceEnabled
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {emailServiceEnabled ? (
                    <>
                      <CheckCircle2 size={11} /> Service Active
                    </>
                  ) : (
                    <>
                      <MailX size={11} /> Service Paused
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  {resolvedEmail || "No email address on profile"}
                </span>

                {resolvedEmail && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      resolvedVerified
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {resolvedVerified ? (
                      <>
                        <MailCheck size={12} /> Verified
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={12} /> Unverified
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls Strip */}
          <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={SlidersHorizontal}
              iconRight={showModuleControls ? ChevronUp : ChevronDown}
              onClick={() => setShowModuleControls((prev) => !prev)}
            >
              Module Rules ({activeModuleCount}/{moduleList.length})
            </Button>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 dark:border-slate-700/80 dark:bg-slate-800/50">
              <SwitchInput
                label="Email Delivery"
                description={
                  emailServiceEnabled
                    ? "All enabled alerts active"
                    : "Non-OTP emails blocked"
                }
                checked={emailServiceEnabled}
                disabled={!canManage || isUpdatingService}
                onChange={(e) => handleMasterToggle(e.target.checked)}
                color="primary"
              />
            </div>
          </div>
        </div>

        {/* Collapsible Per-Module Toggle Grid */}
        {showModuleControls && (
          <div className="border-t border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/35 sm:px-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Choose which email categories {resolvedName} can receive when email delivery is ON.
              </p>
              {!emailServiceEnabled && (
                <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  Turn Email Delivery ON above to edit individual modules
                </span>
              )}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {moduleList.map((mod) => {
                const isActive = mod.schoolModuleEnabled && mod.personEmailEnabled;
                return (
                  <div
                    key={mod.id}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition ${
                      isActive
                        ? "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/70"
                        : "border-slate-200/60 bg-slate-100/60 opacity-75 dark:border-slate-800/70 dark:bg-slate-900/30"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            !mod.schoolModuleEnabled
                              ? "bg-slate-400"
                              : mod.personEmailEnabled
                                ? "bg-emerald-500"
                                : "bg-rose-500"
                          }`}
                        />
                        <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {mod.label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {!mod.schoolModuleEnabled
                          ? "Paused school-wide"
                          : mod.personEmailEnabled
                            ? "Active"
                            : "Muted"}
                      </p>
                    </div>
                    <SwitchInput
                      aria-label={`Toggle ${mod.label} emails`}
                      size="sm"
                      checked={Boolean(mod.personEmailEnabled)}
                      disabled={
                        !canManage ||
                        !emailServiceEnabled ||
                        !mod.schoolModuleEnabled ||
                        updatingModuleId === mod.id
                      }
                      onChange={(e) =>
                        handleModuleToggle(mod.id, e.target.checked)
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          <span>{loadError}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => fetchEntityEmails({ silent: true })}
          >
            Retry
          </Button>
        </div>
      )}

      {/* 2. Composer + Activity Metrics Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Direct Send Composer */}
        <div className="flex flex-col rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 sm:p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/75 pb-3.5 dark:border-slate-800">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Direct Message Composer
                </h4>
                <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                  <Sparkles size={10} /> Personal & Branded
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sends with school letterhead, clean recipient strip, and logs directly to timeline.
              </p>
            </div>
          </div>

          {directSendBlockReason && (
            <div className="mb-3.5 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{directSendBlockReason}</span>
            </div>
          )}

          {canManage ? (
            <form
              onSubmit={handleSendDirectEmail}
              className="flex flex-1 flex-col justify-between space-y-3.5"
            >
              <div className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectInput
                    label="Message Type"
                    value={selectedType}
                    options={templateOptions}
                    onChange={(e) => setSelectedType(e?.target?.value || "custom")}
                    disabled={isSending}
                  />
                  <Input
                    label="Subject Line"
                    placeholder="e.g. Parent-Teacher Meeting Update"
                    hint="Optional — defaults to Personal Message"
                    value={subject}
                    maxLength={160}
                    onChange={(e) => setSubject(e.target.value)}
                    disabled={isSending}
                  />
                </div>

                <TextareaInput
                  label="Personal Message"
                  placeholder={`Write a clear message to ${resolvedName}...`}
                  rows={4}
                  value={message}
                  limit={8000}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={isSending}
                  required
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/75 pt-3.5 dark:border-slate-800">
                <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
                  <span>To: </span>
                  <strong className="font-mono text-slate-800 dark:text-slate-200">
                    {resolvedEmail || "Not set"}
                  </strong>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  icon={Send}
                  loading={isSending}
                  disabled={Boolean(directSendBlockReason) || !message.trim()}
                >
                  Send Email Now
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              You have view-only access. Staff members with edit permission can send direct emails or change delivery settings.
            </div>
          )}
        </div>

        {/* Summary & Breakdown Card */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 sm:p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200/75 pb-3.5 dark:border-slate-800">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Delivery Snapshot
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lifetime email telemetry for this profile
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <Activity size={11} /> {summary.successRate ?? 100}% Success
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Emails
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {summary.totalAttempts ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Delivered
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                {summary.accepted ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
              <div className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                Failed
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                {summary.failed ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3">
              <div className="text-[11px] font-medium text-orange-700 dark:text-orange-300">
                Blocked / Off
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-orange-600 dark:text-orange-400">
                {summary.blocked ?? 0}
              </div>
            </div>
          </div>

          {byModule.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Categories Sent
              </div>
              <div className="flex flex-wrap gap-1.5">
                {byModule.slice(0, 6).map((mod) => (
                  <span
                    key={mod.key}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <span>{mod.label || mod.key}</span>
                    <span className="font-bold text-orange-600 dark:text-orange-400">
                      {mod.attempts}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/75 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Last activity</span>
            <strong className="font-semibold text-slate-800 dark:text-slate-200">
              {summary.lastSentAt
                ? `${formatDateIst(summary.lastSentAt)} IST`
                : "No emails yet"}
            </strong>
          </div>
        </div>
      </div>

      {/* 3. Unified Email History Timeline */}
      <div className="rounded-2xl border border-slate-200/85 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Inbox size={16} />
            </span>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Complete Email History Timeline
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {messages.length} of {total} recorded emails across every module
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button size="sm" variant="ghost" icon={X} onClick={clearFilters}>
                Reset Filters
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              onClick={() => fetchEntityEmails({ silent: true })}
              loading={isRefreshing}
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid gap-2.5 border-b border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/30 sm:grid-cols-2 lg:grid-cols-5 sm:px-5">
          <Input
            aria-label="Search email history"
            placeholder="Search subject, body, actor..."
            value={searchDraft}
            icon={<Search size={14} />}
            onChange={(e) => setSearchDraft(e.target.value)}
          />
          <SelectInput
            aria-label="Filter by email module"
            value={filters.module}
            options={moduleFilterOptions}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                module: e.target.value,
                page: 1,
              }))
            }
          />
          <SelectInput
            aria-label="Filter by source"
            value={filters.source}
            options={SOURCE_OPTIONS}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                source: e.target.value,
                page: 1,
              }))
            }
          />
          <SelectInput
            aria-label="Filter by delivery status"
            value={filters.status}
            options={STATUS_OPTIONS}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                status: e.target.value,
                page: 1,
              }))
            }
          />
          <div className="grid grid-cols-2 gap-1.5">
            <Input
              aria-label="From date"
              type="date"
              value={filters.from}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  from: e.target.value,
                  page: 1,
                }))
              }
            />
            <Input
              aria-label="To date"
              type="date"
              value={filters.to}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  to: e.target.value,
                  page: 1,
                }))
              }
            />
          </div>
        </div>

        {/* Timeline Rows */}
        {messages.length > 0 ? (
          <ul className="divide-y divide-transparent py-1">
            {messages.map((mail, idx) => (
              <EntityTimelineItem
                key={mail._id || `${mail.createdAt}-${idx}`}
                mail={mail}
                isLast={idx === messages.length - 1}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Filter size={18} />
            </span>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No email records match these filters
            </p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">
              Direct personal messages, birthday wishes, attendance/fee/notice alerts, bulk sends, and security OTPs to{" "}
              {resolvedEmail || "this profile"} appear here chronologically.
            </p>
          </div>
        )}

        {/* Pagination */}
        {total > pageSize && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-5">
            <span>
              Page{" "}
              <strong className="text-slate-900 dark:text-white">
                {filters.page}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-900 dark:text-white">
                {totalPages}
              </strong>{" "}
              ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={ChevronLeft}
                disabled={filters.page <= 1}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: Math.max(1, prev.page - 1),
                  }))
                }
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                iconRight={ChevronRight}
                disabled={filters.page >= totalPages}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: Math.min(totalPages, prev.page + 1),
                  }))
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

EntityEmailSection.propTypes = {
  entityType: PropTypes.oneOf(["student", "teacher", "user"]).isRequired,
  entityId: PropTypes.string.isRequired,
  entityName: PropTypes.string,
  entityEmail: PropTypes.string,
  isEmailVerified: PropTypes.bool,
  canManage: PropTypes.bool,
  onServiceChanged: PropTypes.func,
};

export default EntityEmailSection;
