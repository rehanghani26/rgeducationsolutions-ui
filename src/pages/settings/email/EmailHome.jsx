import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Image as ImageIcon,
  Mail,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { Input } from "../../../components/ui/FormControls.jsx";
import { SpinnerLoader } from "../../../components/ui/Loader.jsx";
import api from "../../../services/api.js";
import {
  DEFAULT_BRANDING,
  EMAIL_API_ENDPOINT,
  HOME_TABS,
  MODULE_DESCRIPTIONS,
  MODULE_ICONS,
  getEventsForModule,
  moduleSlugFor,
} from "./emailConstants.js";
import { useEmailStudio } from "./useEmailStudio.js";
import EmailBrandingPanel from "./components/EmailBrandingPanel.jsx";
import SchoolEmailComposer from "./components/SchoolEmailComposer.jsx";
import EmailRulesPanel from "./components/EmailRulesPanel.jsx";
import EmailMonitoring from "./components/EmailMonitoring.jsx";
import { EmailStickySaveBar } from "./components/EmailEditBar.jsx";
import "./emailStudio.css";

const CATEGORY_FILTERS = [
  { id: "all", label: "All Modules" },
  { id: "finance", label: "Fees & Finance", ids: ["feeReminder", "fees"] },
  { id: "academics", label: "Exams & Academics", ids: ["exams", "results", "attendance"] },
  { id: "communication", label: "Notices & Messaging", ids: ["notices", "teachers", "custom"] },
  { id: "security", label: "Leave & Security", ids: ["leave", "verification", "security"] },
];

function EmailHome() {
  const navigate = useNavigate();
  const location = useLocation();
  const studio = useEmailStudio();
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [brandingPreview, setBrandingPreview] = useState(null);

  useEffect(() => {
    if (tab !== "branding" || !studio.draft) return undefined;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(
          EMAIL_API_ENDPOINT + "/preview",
          { type: "notices", configuration: studio.draft },
          { signal: abort.signal }
        );
        if (!abort.signal.aborted) setBrandingPreview(data.data);
      } catch {
        // Ignore transient preview errors while typing
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [tab, studio.draft]);

  const basePath = location.pathname.includes("/settings/email-configuration")
    ? "/settings/email-configuration"
    : "/settings/email";

  const handleTabChange = (nextTab) => {
    if (studio.isEditing && !studio.hasUnsavedChanges) {
      studio.cancelEditing();
    }
    setTab(nextTab);
  };

  if (studio.loadError) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm"
      >
        <span>{studio.loadError}</span>
        <button type="button" className="mail-button" onClick={studio.reload}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  if (!studio.initial || !studio.draft) {
    return (
      <div className="flex items-center justify-center py-12">
        <SpinnerLoader size="sm" text="Loading Email Studio…" />
      </div>
    );
  }

  const { initial, draft, overviewStats } = studio;
  const branding = { ...DEFAULT_BRANDING, ...(draft.branding || {}) };
  const layouts = initial.layouts || [];
  const usage = overviewStats?.school?.usage || {};
  const policy = overviewStats?.school?.policy || { dailyLimit: null, monthlyLimit: null };
  const moduleStatsMap = new Map((overviewStats?.byModule || []).map((m) => [m.key, m]));

  const totalEnabledRules = initial.events.filter(
    (e) => !draft.disabledEvents.includes(e.key)
  ).length;
  const dailyLimitLabel =
    policy.dailyLimit == null ? "Unlimited" : Number(policy.dailyLimit).toLocaleString("en-IN");
  const monthlyLimitLabel =
    policy.monthlyLimit == null ? "Unlimited" : Number(policy.monthlyLimit).toLocaleString("en-IN");

  const activeCategoryObj = CATEGORY_FILTERS.find((c) => c.id === category);
  const query = search.trim().toLowerCase();
  const visibleModules = initial.types.filter((item) => {
    if (activeCategoryObj?.ids && !activeCategoryObj.ids.includes(item.id)) return false;
    if (!query) return true;
    const desc = MODULE_DESCRIPTIONS[item.id] || "";
    return item.label.toLowerCase().includes(query) || desc.toLowerCase().includes(query);
  });

  const previewType = initial.types.find((t) => t.id === "notices") || initial.types[0];

  return (
    <div className="email-studio">
      {/* Executive Email Home Header with Essential Configuration Summary */}
      <section className="mail-panel space-y-4 !p-5">
        <div className="mail-heading">
          <div className="flex min-w-0 items-center gap-3.5">
            {initial.hasSchoolLogo && initial.schoolLogoUrl ? (
              <img
                src={initial.schoolLogoUrl}
                alt={initial.schoolName || "School logo"}
                className="h-12 w-12 shrink-0 rounded-2xl border border-[var(--border-color)] bg-white object-contain p-1.5 shadow-xs"
              />
            ) : (
              <span className="mail-icon shrink-0">
                <Mail size={22} />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2>{initial.schoolName || "School"} Email Studio</h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    initial.ready && initial.emailEnabled
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {initial.ready && initial.emailEnabled ? "Delivery Ready" : "Action Needed"}
                </span>
                {initial.hasSchoolLogo && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                    <ImageIcon size={11} className="text-orange-500" />
                    Logo Embedded
                  </span>
                )}
              </div>
              <p className="mt-0.5">
                Central email configuration, module templates, HTML editor, branding, bulk mailing, and live delivery monitoring.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleTabChange("compose")}
              className="mail-button"
            >
              <Send size={14} className="text-orange-500" />
              <span>Compose Email</span>
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("monitoring")}
              className="mail-primary"
            >
              <Activity size={14} />
              <span>Live Monitoring</span>
            </button>
          </div>
        </div>

        {/* Essential School Email Details Strip */}
        <div className="grid gap-2.5 border-t border-[var(--border-color)] pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Sender Identity
            </span>
            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
              {branding.senderName
                ? `${branding.senderName} (${initial.sender || "Unconfigured"})`
                : initial.sender || "Sender unconfigured"}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Reply-To Address
            </span>
            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
              {branding.replyTo || "Default sender address"}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Daily Quota (IST)
            </span>
            <p className="text-xs font-bold tabular-nums text-[var(--text-primary)]">
              {Number(overviewStats?.school?.daily ?? usage.today ?? 0).toLocaleString("en-IN")} / {dailyLimitLabel}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 px-3 py-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Monthly Quota (IST)
            </span>
            <p className="text-xs font-bold tabular-nums text-[var(--text-primary)]">
              {Number(overviewStats?.school?.monthly ?? usage.month ?? 0).toLocaleString("en-IN")} / {monthlyLimitLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Modern Studio Home Tab Bar */}
      <div className="mail-tab-bar">
        <nav className="mail-tabs" aria-label="Email home sections">
          {HOME_TABS.map(([id, label, TabIcon]) => {
            const badge =
              id === "overview"
                ? `${initial.types.length}`
                : id === "rules"
                  ? `${totalEnabledRules}/${initial.events.length}`
                  : "";
            return (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => handleTabChange(id)}
              >
                <TabIcon size={15} />
                <span>{label}</span>
                {badge && <span className="mail-tab-badge">{badge}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {studio.actionError && <p role="alert">{studio.actionError}</p>}
      {studio.conflict && (
        <button type="button" className="mail-button" onClick={studio.reload}>
          Discard draft and reload
        </button>
      )}

      {/* TAB: OVERVIEW HOME */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: "Sent Today",
                value: Number(usage.today || 0).toLocaleString("en-IN"),
                tone: "text-orange-600 dark:text-orange-400",
              },
              {
                label: "This Month",
                value: Number(usage.month || 0).toLocaleString("en-IN"),
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Total Accepted",
                value: Number(usage.accepted || 0).toLocaleString("en-IN"),
                tone: "text-emerald-600 dark:text-emerald-400",
              },
              {
                label: "Success Rate",
                value: `${usage.successRate ?? 100}%`,
                tone: "text-emerald-600 dark:text-emerald-400",
              },
              {
                label: "Active Rules",
                value: `${totalEnabledRules} / ${initial.events.length}`,
                tone: "text-[var(--text-primary)]",
              },
              {
                label: "Templates Library",
                value: `${initial.types.length * 10}`,
                tone: "text-orange-600 dark:text-orange-400",
              },
            ].map((stat) => (
              <div key={stat.label} className="mail-panel !p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  {stat.label}
                </div>
                <div className={`mt-1 text-xl font-extrabold tabular-nums ${stat.tone}`}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          {/* Module Directory */}
          <section className="mail-panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3>Configure by Email Module</h3>
                <p className="mail-muted">
                  Click any module below to open its dedicated workspace with 10 layout templates, HTML editor, rules, composer, and module monitoring.
                </p>
              </div>
              <div className="w-full sm:w-64">
                <Input
                  type="search"
                  placeholder="Search modules (e.g. Fees, Exam)…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  icon={<Search size={14} />}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    category === cat.id
                      ? "border-transparent bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs"
                      : "border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleModules.map((item) => {
                const ModIcon = MODULE_ICONS[item.id] || Mail;
                const modSel = draft.byType?.[item.id];
                const modActiveId = modSel?.active || item.presets[0].id;
                const modPreset =
                  item.presets.find((p) => p.id === modActiveId) || item.presets[0];
                const modEdit = modSel?.edits?.[modActiveId];
                const modLayoutId = modEdit?.layout || modPreset.layout || modActiveId;
                const modLayout = layouts.find((l) => l.id === String(modLayoutId));
                const isCustomHtml = modEdit?.htmlMode && modEdit.htmlMode !== "structured";
                const modEvents = getEventsForModule(initial.events, item.id);
                const modEnabled = modEvents.filter(
                  (e) => !draft.disabledEvents.includes(e.key)
                ).length;
                const modSent = moduleStatsMap.get(item.id)?.accepted || 0;
                const targetUrl = `${basePath}/${moduleSlugFor(item.id)}`;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(targetUrl)}
                    className="group flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-2)]/35 p-4 text-left transition hover:border-orange-500/60 hover:bg-orange-500/5 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400">
                          <ModIcon size={18} />
                        </span>
                        <div>
                          <div className="text-sm font-extrabold text-[var(--text-primary)] group-hover:text-orange-600 dark:group-hover:text-orange-400">
                            {item.label}
                          </div>
                          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                            {modPreset.name} · {modLayout?.name || `Layout #${modLayoutId}`}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        size={16}
                        className="mt-1 shrink-0 text-[var(--text-secondary)] transition group-hover:translate-x-0.5 group-hover:text-orange-500"
                      />
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {MODULE_DESCRIPTIONS[item.id]}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-2.5 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-0.5 font-semibold text-[var(--text-secondary)]">
                          {modEvents.length > 0
                            ? `${modEnabled}/${modEvents.length} rules`
                            : item.id === "verification"
                              ? "OTP auto-send"
                              : "Direct send"}
                        </span>
                        {isCustomHtml && (
                          <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 font-bold text-orange-600 dark:text-orange-300">
                            Custom HTML
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-[var(--text-primary)]">
                        {modSent.toLocaleString("en-IN")} sent
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB: LOGO & SENDER */}
      {tab === "branding" && (
        <EmailBrandingPanel
          initial={initial}
          draft={draft}
          preview={brandingPreview}
          typeLabel={previewType.label}
          isEditing={studio.isEditing}
          hasUnsavedChanges={studio.hasUnsavedChanges}
          busy={studio.busy}
          conflict={studio.conflict}
          onStartEdit={studio.startEditing}
          onCancelEdit={studio.cancelEditing}
          onSave={studio.saveChanges}
          onUpdateBranding={(patch) =>
            studio.setDraft((prev) => ({
              ...prev,
              branding: { ...DEFAULT_BRANDING, ...(prev.branding || {}), ...patch },
            }))
          }
        />
      )}

      {/* TAB: COMPOSE & SEND */}
      {tab === "compose" && (
        <SchoolEmailComposer
          initial={initial}
          storageKey={studio.storageKey}
          initialType="custom"
          onMailingSent={studio.refreshMonitoring}
          onOpenMonitoring={() => handleTabChange("monitoring")}
        />
      )}

      {/* TAB: ALL SENDING RULES */}
      {tab === "rules" && (
        <EmailRulesPanel
          events={initial.events}
          disabledEvents={draft.disabledEvents}
          moduleId="overview"
          moduleLabel="All Modules"
          isEditing={studio.isEditing}
          hasUnsavedChanges={studio.hasUnsavedChanges}
          busy={studio.busy}
          conflict={studio.conflict}
          onStartEdit={studio.startEditing}
          onCancelEdit={studio.cancelEditing}
          onSave={studio.saveChanges}
          onToggleEvent={(key, checked) =>
            studio.setDraft((prev) => ({
              ...prev,
              disabledEvents: checked
                ? prev.disabledEvents.filter((k) => k !== key)
                : [...prev.disabledEvents, key],
            }))
          }
          onToggleGroup={(groupEvents, enableAll) => {
            const keys = groupEvents.map((e) => e.key);
            studio.setDraft((prev) => ({
              ...prev,
              disabledEvents: enableAll
                ? prev.disabledEvents.filter((k) => !keys.includes(k))
                : [...new Set([...prev.disabledEvents, ...keys])],
            }));
          }}
        />
      )}

      {/* TAB: OVERALL MONITORING & TIMELINE */}
      {tab === "monitoring" && (
        <EmailMonitoring refreshToken={studio.monitoringRefresh} />
      )}

      <EmailStickySaveBar
        isEditing={studio.isEditing}
        hasUnsavedChanges={studio.hasUnsavedChanges}
        scopeLabel="school email configuration"
        busy={studio.busy}
        conflict={studio.conflict}
        onCancel={studio.cancelEditing}
        onSave={studio.saveChanges}
      />
    </div>
  );
}

export default EmailHome;
