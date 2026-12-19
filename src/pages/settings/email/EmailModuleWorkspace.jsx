import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowLeft,
  Code2,
  KeyRound,
  LayoutGrid,
  Mail,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Power,
  RefreshCw,
  RotateCcw,
  Send,
  Smartphone,
  X,
} from "lucide-react";
import { Input, TextareaInput } from "../../../components/ui/FormControls.jsx";
import { SpinnerLoader } from "../../../components/ui/Loader.jsx";
import {
  DEFAULT_BRANDING,
  EMAIL_API_ENDPOINT,
  MODULE_DESCRIPTIONS,
  MODULE_ICONS,
  MODULE_TABS,
  TEMPLATE_COPY_FIELDS,
  getEventsForModule,
  moduleSlugFor,
  resolveModuleIdFromSlug,
} from "./emailConstants.js";
import { useEmailStudio } from "./useEmailStudio.js";
import EmailLayoutThumb from "./components/EmailLayoutThumb.jsx";
import EmailHtmlEditor from "./components/EmailHtmlEditor.jsx";
import EmailBrandingPanel from "./components/EmailBrandingPanel.jsx";
import SchoolEmailComposer from "./components/SchoolEmailComposer.jsx";
import EmailRulesPanel from "./components/EmailRulesPanel.jsx";
import EmailMonitoring from "./components/EmailMonitoring.jsx";
import EmailEditControls, { EmailStickySaveBar } from "./components/EmailEditBar.jsx";
import api from "../../../services/api.js";
import "./emailStudio.css";

function EmailModuleWorkspace() {
  const { moduleSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const studio = useEmailStudio();

  const [tab, setTab] = useState("templates");
  const [isLeftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [isRightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [peekPresetId, setPeekPresetId] = useState(null);
  const [device, setDevice] = useState("web");
  const [showRawHtml, setShowRawHtml] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const activeFieldRef = useRef(null);

  const basePath = location.pathname.includes("/settings/email-configuration")
    ? "/settings/email-configuration"
    : "/settings/email";

  const resolvedTypeId = resolveModuleIdFromSlug(moduleSlug);

  useEffect(() => {
    if (studio.user?.email && !recipient) {
      setRecipient(studio.user.email);
    }
  }, [studio.user?.email, recipient]);

  // Reset temporary peek preview when navigating between module URLs
  useEffect(() => {
    setPeekPresetId(null);
    setShowRawHtml(false);
    setPreviewError("");
    if (studio.isEditing && !studio.hasUnsavedChanges) {
      studio.cancelEditing();
    }
  }, [resolvedTypeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeConfig = studio.draft;
  const type = useMemo(() => {
    if (!studio.initial || !resolvedTypeId) return null;
    return studio.initial.types.find((t) => t.id === resolvedTypeId) || null;
  }, [studio.initial, resolvedTypeId]);

  const savedSelection = activeConfig?.byType?.[resolvedTypeId];
  const savedActiveId = savedSelection?.active || type?.presets?.[0]?.id || "1";
  const displayedPresetId = !studio.isEditing && peekPresetId ? peekPresetId : savedActiveId;

  // Build preview configuration (incorporating peekPresetId cleanly without dirtying draft)
  const previewConfig = useMemo(() => {
    if (!activeConfig || !type) return null;
    if (studio.isEditing || !peekPresetId || peekPresetId === savedActiveId) {
      return activeConfig;
    }
    return {
      ...activeConfig,
      byType: {
        ...activeConfig.byType,
        [type.id]: {
          active: peekPresetId,
          edits: activeConfig.byType?.[type.id]?.edits || {},
        },
      },
    };
  }, [activeConfig, type, studio.isEditing, peekPresetId, savedActiveId]);

  useEffect(() => {
    if (!["templates", "branding"].includes(tab) || !previewConfig || !type) return undefined;
    const abort = new AbortController();
    setPreviewError("");
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(
          EMAIL_API_ENDPOINT + "/preview",
          { type: type.id, configuration: previewConfig },
          { signal: abort.signal }
        );
        if (!abort.signal.aborted) setPreview(data.data);
      } catch (err) {
        if (!abort.signal.aborted) {
          setPreviewError(err.response?.data?.message || err.message);
        }
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [previewConfig, type, tab]);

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
        <SpinnerLoader size="sm" text="Loading module workspace…" />
      </div>
    );
  }

  if (!type) {
    return (
      <div className="mail-panel space-y-3 text-center py-10">
        <h3 className="text-base font-extrabold">Email module not found</h3>
        <p className="text-xs text-[var(--text-secondary)]">
          The requested module URL does not match a configured email module.
        </p>
        <Link to={basePath} className="mail-primary inline-flex">
          <ArrowLeft size={14} />
          <span>Back to Email Home</span>
        </Link>
      </div>
    );
  }

  const { initial, draft } = studio;
  const Icon = MODULE_ICONS[type.id] || Mail;
  const preset = type.presets.find((p) => p.id === displayedPresetId) || type.presets[0];
  const content = {
    ...preset,
    ...(initial.current?.[type.id] && !savedSelection ? initial.current[type.id] : {}),
    ...(savedSelection?.edits?.[displayedPresetId] || {}),
  };
  const branding = { ...DEFAULT_BRANDING, ...(draft.branding || {}) };
  const layouts = initial.layouts || [];
  const activeLayoutId = content.layout || content.style || preset.layout || preset.id;
  const activeLayoutMeta = layouts.find((l) => l.id === String(activeLayoutId)) || layouts[0];

  const tokens =
    type.id === "verification" ? [...initial.tokens, "otp", "minutes"] : initial.tokens;
  const htmlTokens =
    type.id === "verification"
      ? [...(initial.htmlTokens || initial.tokens), "otp", "minutes"]
      : initial.htmlTokens || initial.tokens;

  const moduleEvents = getEventsForModule(initial.events, type.id);
  const enabledRulesCount = moduleEvents.filter(
    (e) => !draft.disabledEvents.includes(e.key)
  ).length;
  const isModuleEnabled = !(draft.disabledModules || []).includes(type.id);
  const isSchoolEmailEnabled = initial.emailEnabled !== false;
  const isPlatformPaused = initial.platformPolicy?.enabled === false || Boolean(initial.platformPolicy?.held);
  const canModuleSendEmail = isSchoolEmailEnabled && isModuleEnabled && !isPlatformPaused;
  const showRightTemplateSidebar = tab === "templates" && isRightSidebarOpen;

  function updatePresetState(activeId, updates = {}) {
    const basePreset = type.presets.find((p) => p.id === activeId) || preset;
    const currentData = {
      ...basePreset,
      ...(savedSelection?.edits?.[activeId] || {}),
    };
    const edits = { ...(savedSelection?.edits || {}) };
    if (Object.keys(updates).length > 0) {
      edits[activeId] = {
        subject: updates.subject ?? currentData.subject ?? "",
        heading: updates.heading ?? currentData.heading ?? "",
        body: updates.body ?? currentData.body ?? "",
        button: updates.button ?? currentData.button ?? "",
        footer: updates.footer ?? currentData.footer ?? "",
        layout: updates.layout ?? currentData.layout ?? activeId,
        htmlMode: updates.htmlMode ?? currentData.htmlMode ?? "structured",
        htmlContent: updates.htmlContent ?? currentData.htmlContent ?? "",
      };
    }
    studio.setDraft((prev) => ({
      ...prev,
      byType: { ...prev.byType, [type.id]: { active: activeId, edits } },
    }));
  }

  function handleSelectTemplate(templateId) {
    if (!studio.isEditing) {
      setPeekPresetId(templateId === savedActiveId ? null : templateId);
      return;
    }
    if (templateId === savedActiveId && savedSelection?.active === templateId) return;
    if (templateId === savedActiveId && !savedSelection && templateId === type.presets[0].id) return;
    updatePresetState(templateId);
  }

  function handleFieldUpdate(field, value, extraUpdates = {}) {
    if (!studio.isEditing) return;
    updatePresetState(savedActiveId, { [field]: value, ...extraUpdates });
  }

  function handleStartEdit() {
    if (peekPresetId && peekPresetId !== savedActiveId) {
      updatePresetState(peekPresetId);
      setPeekPresetId(null);
    }
    studio.startEditing();
  }

  function handleCancelEdit() {
    setPeekPresetId(null);
    studio.cancelEditing();
  }

  function resetPresetToDefault() {
    const edits = { ...(savedSelection?.edits || {}) };
    delete edits[savedActiveId];
    studio.setDraft((prev) => ({
      ...prev,
      byType: { ...prev.byType, [type.id]: { active: savedActiveId, edits } },
    }));
    toast.info(`Reset “${preset.name}” to default template.`);
  }

  function insertTokenInField(token) {
    if (!studio.isEditing) return;
    const el = activeFieldRef.current;
    const text = `{{${token}}}`;
    if (!el || !TEMPLATE_COPY_FIELDS.some(([k]) => k === el.dataset?.field)) {
      handleFieldUpdate("body", (content.body || "") + " " + text);
      return;
    }
    const fieldKey = el.dataset.field;
    const curVal = String(content[fieldKey] || "");
    const start = el.selectionStart ?? curVal.length;
    const end = el.selectionEnd ?? curVal.length;
    handleFieldUpdate(fieldKey, curVal.slice(0, start) + text + curVal.slice(end));
  }

  const handleTabChange = (nextTab) => {
    if (studio.isEditing && !studio.hasUnsavedChanges) {
      studio.cancelEditing();
    }
    setTab(nextTab);
  };

  return (
    <div className="email-studio">
      {/* Module Header + Dual Sidebar Toggles */}
      <section className="mail-panel !p-4">
        <div className="mail-heading">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={basePath}
              className="mail-button !px-2.5"
              title="Back to Email Home"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Email Home</span>
            </Link>

            <span className="mail-icon shrink-0">
              <Icon size={20} />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate">{type.label}</h2>
                <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-bold text-orange-600 dark:text-orange-300">
                  Preset #{displayedPresetId} · {activeLayoutMeta?.name || `Layout ${activeLayoutId}`}
                </span>
              </div>
              <p className="truncate">
                {MODULE_DESCRIPTIONS[type.id]}
              </p>
            </div>
          </div>

          {/* Open/Close Controls for Both Sidebars */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Module Email Delivery Enable/Disable Switch */}
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-1.5 transition ${
                canModuleSendEmail
                  ? "border-emerald-500/35 bg-emerald-500/10"
                  : "border-rose-500/35 bg-rose-500/10"
              }`}
            >
              <Power
                size={13}
                className={canModuleSendEmail ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}
              />
              <span className="text-xs font-extrabold text-[var(--text-primary)]">
                {isModuleEnabled ? "Module Enabled" : "Module Disabled"}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isModuleEnabled}
                aria-label={`${isModuleEnabled ? "Disable" : "Enable"} ${type.label} emails`}
                disabled={studio.togglingKey === type.id}
                onClick={() => studio.toggleModuleEmail(type.id, !isModuleEnabled, type.label)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  isModuleEnabled
                    ? "border-emerald-600 bg-emerald-500"
                    : "border-rose-500/60 bg-rose-500/80"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    isModuleEnabled ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLeftSidebarOpen((v) => !v)}
              aria-pressed={isLeftSidebarOpen}
              className="mail-button"
              title={isLeftSidebarOpen ? "Close modules sidebar" : "Open modules sidebar"}
            >
              {isLeftSidebarOpen ? (
                <PanelLeftClose size={15} className="text-orange-500" />
              ) : (
                <PanelLeftOpen size={15} />
              )}
              <span>{isLeftSidebarOpen ? "Close Modules" : "Open Modules"}</span>
            </button>

            {tab === "templates" && (
              <button
                type="button"
                onClick={() => setRightSidebarOpen((v) => !v)}
                aria-pressed={isRightSidebarOpen}
                className="mail-button"
                title={isRightSidebarOpen ? "Close templates sidebar" : "Open templates sidebar"}
              >
                {isRightSidebarOpen ? (
                  <PanelRightClose size={15} className="text-orange-500" />
                ) : (
                  <PanelRightOpen size={15} />
                )}
                <span>{isRightSidebarOpen ? "Close Templates" : "Open Templates (10)"}</span>
              </button>
            )}
          </div>
        </div>
        {!canModuleSendEmail && (
          <div
            role="status"
            className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle size={15} className="shrink-0" />
            <span>
              {isPlatformPaused
                ? "Platform administration has paused email for this school."
                : !isSchoolEmailEnabled
                  ? "School email delivery is disabled on Email Home. Enable Email globally before sending."
                  : `${type.label} emails are disabled. Turn on the Module Enabled switch above to allow sending.`}
            </span>
          </div>
        )}
      </section>

      {/* Modern Module Tabs */}
      <div className="mail-tab-bar">
        <nav className="mail-tabs" aria-label="Module email workspace">
          {MODULE_TABS.map(([id, label, TabIcon]) => {
            let badge = "";
            if (id === "templates") badge = "10";
            else if (id === "rules" && moduleEvents.length > 0) {
              badge = `${enabledRulesCount}/${moduleEvents.length}`;
            }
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

      {/* 3-COLUMN WORKBENCH: LEFT COLLAPSIBLE MODULES + CENTER STUDIO + RIGHT COLLAPSIBLE TEMPLATES */}
      <div className="mail-workbench">
        {/* LEFT SIDEBAR: MODULES NAVIGATION */}
        {isLeftSidebarOpen && (
          <aside className="mail-sidebar-left" aria-label="Email modules">
            <div className="mail-sidebar-head">
              <div>
                <h3 className="!text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                  Modules
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">Switch module URL</p>
              </div>
              <button
                type="button"
                onClick={() => setLeftSidebarOpen(false)}
                className="mail-sidebar-close"
                aria-label="Close modules sidebar"
                title="Close sidebar"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mail-nav-list">
              <Link to={basePath} className="mail-nav-item">
                <span className="flex min-w-0 items-center gap-2">
                  <LayoutGrid size={16} />
                  <span className="truncate">Email Home</span>
                </span>
                <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                  Home
                </span>
              </Link>

              <div className="my-1 border-t border-[var(--border-color)]" />

              {initial.types.map((item) => {
                const Glyph = MODULE_ICONS[item.id] || Mail;
                const itemSel = draft.byType?.[item.id];
                const itemActiveId = itemSel?.active || item.presets[0].id;
                const itemEdit = itemSel?.edits?.[itemActiveId];
                const isCustomHtml = itemEdit?.htmlMode && itemEdit.htmlMode !== "structured";
                const isCurrent = item.id === type.id;
                return (
                  <Link
                    key={item.id}
                    to={`${basePath}/${moduleSlugFor(item.id)}`}
                    aria-current={isCurrent ? "page" : undefined}
                    className="mail-nav-item"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Glyph size={16} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                      {isCustomHtml ? "HTML" : `#${itemActiveId}`}
                    </span>
                  </Link>
                );
              })}
            </div>
          </aside>
        )}

        {/* CENTER WORKSPACE */}
        <div className="mail-center-canvas space-y-4">
          {/* TAB 1: TEMPLATES & HTML EDITOR */}
          {tab === "templates" && (
            <div className="space-y-4">
              {!studio.isEditing && peekPresetId && peekPresetId !== savedActiveId && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-500/35 bg-orange-500/10 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Previewing template <strong>#{peekPresetId} ({preset.name})</strong> — saved active template is still <strong>#{savedActiveId}</strong>.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="mail-button !py-1 !text-xs"
                      onClick={() => setPeekPresetId(null)}
                    >
                      Back to Saved (#{savedActiveId})
                    </button>
                    <button
                      type="button"
                      className="mail-primary !py-1 !text-xs"
                      onClick={handleStartEdit}
                    >
                      Edit &amp; Apply #{peekPresetId}
                    </button>
                  </div>
                </div>
              )}

              <section className="mail-panel space-y-3.5">
                <div className="mail-section-head justify-between flex-wrap">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3>{studio.isEditing ? `Editing: ${preset.name}` : "Live Email Preview"}</h3>
                    {preview?.hasLogo && branding.showLogo !== false && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        School Logo Embedded
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="mail-button"
                      aria-pressed={showRawHtml}
                      onClick={() => setShowRawHtml((v) => !v)}
                    >
                      <Code2 size={14} />
                      <span>{showRawHtml ? "Visual" : "HTML Code"}</span>
                    </button>

                    <div className="mail-device">
                      {[
                        ["web", Monitor],
                        ["phone", Smartphone],
                      ].map(([id, Glyph]) => (
                        <button
                          key={id}
                          type="button"
                          aria-label={id + " preview"}
                          aria-pressed={device === id}
                          onClick={() => setDevice(id)}
                        >
                          <Glyph size={14} />
                          {id}
                        </button>
                      ))}
                    </div>

                    <EmailEditControls
                      isEditing={studio.isEditing}
                      hasUnsavedChanges={studio.hasUnsavedChanges}
                      busy={studio.busy}
                      conflict={studio.conflict}
                      onStartEdit={handleStartEdit}
                      onCancelEdit={handleCancelEdit}
                      onSave={studio.saveChanges}
                      editLabel="Edit Template"
                    />
                  </div>
                </div>

                {/* Editor Tool — ONLY shown after user clicks Edit */}
                {studio.isEditing && (
                  <div className="space-y-4 rounded-xl border border-orange-500/25 bg-[var(--surface-2)]/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-sm">
                          Editing “{preset.name}” ({type.label})
                        </strong>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Pick another preset from the Templates sidebar, change layout structure, or edit HTML content below.
                        </p>
                      </div>
                      {savedSelection?.edits?.[savedActiveId] && (
                        <button type="button" className="mail-button" onClick={resetPresetToDefault}>
                          <RotateCcw size={13} />
                          <span>Reset preset</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                          Structural Email Layout
                        </label>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          {activeLayoutMeta?.summary}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {layouts.map((lay) => {
                          const isSelected = String(activeLayoutId) === lay.id;
                          return (
                            <button
                              key={lay.id}
                              type="button"
                              onClick={() => handleFieldUpdate("layout", lay.id)}
                              className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                                isSelected
                                  ? "border-orange-500 bg-orange-500/12 font-bold text-[var(--text-primary)]"
                                  : "border-[var(--border-color)] bg-[var(--surface-1)] font-medium text-[var(--text-secondary)] hover:border-orange-400/50"
                              }`}
                            >
                              <div className="truncate">
                                {lay.id}. {lay.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <EmailHtmlEditor
                      content={content}
                      tokens={tokens}
                      htmlTokens={htmlTokens}
                      defaultFullHtml={preview?.defaultFullHtml || ""}
                      preview={preview}
                      previewError={previewError}
                      isVerification={type.id === "verification"}
                      onUpdateField={handleFieldUpdate}
                      onResetHtml={() =>
                        handleFieldUpdate("htmlMode", "structured", { htmlContent: "" })
                      }
                    />

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                          Insert token:
                        </span>
                        {tokens.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => insertTokenInField(t)}
                            className="rounded-md border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-0.5 font-mono text-[11px] font-semibold text-orange-600 hover:border-orange-500/50 dark:text-orange-400"
                          >
                            {`{{${t}}}`}
                          </button>
                        ))}
                      </div>

                      {TEMPLATE_COPY_FIELDS.filter(([key]) => {
                        if (!type.route && key === "button") return false;
                        if (content.htmlMode === "full" && ["heading", "body"].includes(key)) {
                          return false;
                        }
                        if (content.htmlMode === "body" && key === "body") {
                          return false;
                        }
                        return true;
                      }).map(([field, label]) => {
                        const Field =
                          field === "body" || field === "footer" ? TextareaInput : Input;
                        return (
                          <Field
                            key={field}
                            label={label}
                            data-field={field}
                            value={content[field] ?? ""}
                            onFocus={(e) => {
                              activeFieldRef.current = e.target;
                            }}
                            onChange={(e) => handleFieldUpdate(field, e.target.value)}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {previewError ? (
                  <p role="alert" className="my-3">
                    {previewError}
                  </p>
                ) : preview ? (
                  <div className="mail-canvas">
                    <div className={"mail-envelope " + device}>
                      <div className="mail-subject">
                        <span>Subject</span>
                        {preview.subject}
                      </div>
                      {showRawHtml ? (
                        <pre className="max-h-[27rem] overflow-auto bg-[#141312] p-4 font-mono text-[11px] leading-relaxed text-amber-50">
                          {preview.html}
                        </pre>
                      ) : (
                        <iframe
                          sandbox=""
                          title="Email preview"
                          className="mail-preview"
                          srcDoc={preview.html}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <p role="status" className="py-6 text-center text-xs text-[var(--text-secondary)]">
                    Updating preview…
                  </p>
                )}

                <div className="mail-test">
                  <Input
                    type="email"
                    label="Send test email to"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Enter recipient email address"
                  />
                  <button
                    type="button"
                    className="mail-primary h-9"
                    disabled={!recipient.trim() || !initial.ready || !canModuleSendEmail || !preview || !!studio.busy}
                    title={
                      !canModuleSendEmail
                        ? !isSchoolEmailEnabled
                          ? "Enable Email on Email Home before sending test emails"
                          : `Enable the ${type.label} module toggle before sending test emails`
                        : !initial.ready
                          ? `Server email SMTP is not configured${initial.missingEnv?.length ? `: ${initial.missingEnv.join(", ")}` : "."}`
                          : !recipient.trim()
                            ? "Enter a test recipient email address"
                            : !preview
                              ? "Wait for email preview to finish rendering"
                              : "Send test email"
                    }
                    onClick={() =>
                      studio.sendTestEmail({
                        typeId: type.id,
                        recipient,
                        configurationOverride: previewConfig,
                      })
                    }
                  >
                    <Send size={15} />
                    <span>{studio.busy === "test" ? "Sending test…" : "Send test email"}</span>
                  </button>
                </div>
                {(!initial.ready || !canModuleSendEmail) && (
                  <p className="mail-muted mt-2" role="status">
                    {!canModuleSendEmail
                      ? `Test sending is disabled because ${
                          !isSchoolEmailEnabled
                            ? "school email delivery is turned off on Email Home"
                            : `${type.label} emails are turned off`
                        }.`
                      : `Test sending is disabled because the backend server is missing or has placeholder SMTP configuration${
                          initial.missingEnv?.length
                            ? ` (${initial.missingEnv.join(", ")})`
                            : " (SES_SMTP_HOST, SES_SMTP_USER, SES_SMTP_PASS, EMAIL_FROM)"
                        }.`}
                  </p>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: LOGO & SENDER */}
          {tab === "branding" && (
            <EmailBrandingPanel
              initial={initial}
              draft={draft}
              preview={preview}
              typeLabel={type.label}
              isEditing={studio.isEditing}
              hasUnsavedChanges={studio.hasUnsavedChanges}
              busy={studio.busy}
              conflict={studio.conflict}
              onStartEdit={studio.startEditing}
              onCancelEdit={handleCancelEdit}
              onSave={studio.saveChanges}
              onUpdateBranding={(patch) =>
                studio.setDraft((prev) => ({
                  ...prev,
                  branding: { ...DEFAULT_BRANDING, ...(prev.branding || {}), ...patch },
                }))
              }
            />
          )}

          {/* TAB 3: COMPOSE & SEND */}
          {tab === "compose" && (
            <>
              {type.id === "verification" ? (
                <section className="mail-panel space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="mail-icon">
                      <KeyRound size={20} />
                    </span>
                    <div>
                      <h3>Student Verification OTP</h3>
                      <p className="mail-muted">
                        Verification emails contain a secure 6-digit passcode and are sent automatically whenever a student requests email verification.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`${basePath}/${moduleSlugFor("custom")}`}
                      className="mail-primary"
                    >
                      <Send size={14} />
                      <span>Open Custom Email Composer</span>
                    </Link>
                    <button
                      type="button"
                      className="mail-button"
                      onClick={() => handleTabChange("templates")}
                    >
                      View Verification Template
                    </button>
                  </div>
                </section>
              ) : (
                <SchoolEmailComposer
                  initial={initial}
                  storageKey={studio.storageKey}
                  initialType={type.id}
                  onMailingSent={studio.refreshMonitoring}
                  onOpenMonitoring={() => handleTabChange("monitoring")}
                />
              )}
            </>
          )}

          {/* TAB 4: SENDING RULES */}
          {tab === "rules" && (
            <EmailRulesPanel
              events={initial.events}
              disabledEvents={draft.disabledEvents}
              moduleId={type.id}
              moduleLabel={type.label}
              isEditing={studio.isEditing}
              hasUnsavedChanges={studio.hasUnsavedChanges}
              busy={studio.busy}
              conflict={studio.conflict}
              onStartEdit={studio.startEditing}
              onCancelEdit={handleCancelEdit}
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

          {/* TAB 5: MONITORING & TIMELINE */}
          {tab === "monitoring" && (
            <EmailMonitoring
              refreshToken={studio.monitoringRefresh}
              moduleScope={type.id}
              moduleLabel={type.label}
              onClearScope={() => navigate(basePath)}
            />
          )}
        </div>

        {/* RIGHT SIDEBAR: 10 TEMPLATES GALLERY (OPENABLE & CLOSABLE) */}
        {showRightTemplateSidebar && (
          <aside className="mail-sidebar-right" aria-label="Email templates">
            <div className="mail-sidebar-head">
              <div className="min-w-0">
                <h3 className="!text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                  Templates (10)
                </h3>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {studio.isEditing ? "Click to select in draft" : "Click to preview layout"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRightSidebarOpen(false)}
                className="mail-sidebar-close"
                aria-label="Close templates sidebar"
                title="Close sidebar"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mail-template-rail">
              {type.presets.map((p) => {
                const presetOverride = savedSelection?.edits?.[p.id];
                const thumbLayout = presetOverride?.layout || p.layout || p.id;
                const layoutMeta = layouts.find((l) => l.id === String(thumbLayout));
                const isCustom =
                  presetOverride?.htmlMode && presetOverride.htmlMode !== "structured";
                const isSavedActive = p.id === savedActiveId;
                const isDisplayed = p.id === displayedPresetId;

                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isDisplayed}
                    onClick={() => handleSelectTemplate(p.id)}
                    className="mail-template-card"
                  >
                    <EmailLayoutThumb
                      layoutId={thumbLayout}
                      accentColor={branding.accentColor}
                    />
                    <div className="mt-1.5 flex items-center justify-between gap-1.5 px-0.5">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                          {p.id}. {p.name}
                        </div>
                        <div className="truncate text-[10px] font-medium text-[var(--text-secondary)]">
                          {layoutMeta?.name || `Layout ${thumbLayout}`}
                        </div>
                      </div>
                      {isCustom ? (
                        <span className="shrink-0 rounded bg-orange-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-orange-600 dark:text-orange-300">
                          HTML
                        </span>
                      ) : isSavedActive ? (
                        <span className="shrink-0 rounded-full bg-orange-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          Active
                        </span>
                      ) : isDisplayed ? (
                        <span className="shrink-0 rounded-full border border-orange-500/40 bg-orange-500/10 px-1.5 py-0.5 text-[9px] font-bold text-orange-600 dark:text-orange-300">
                          Preview
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      <EmailStickySaveBar
        isEditing={studio.isEditing}
        hasUnsavedChanges={studio.hasUnsavedChanges}
        scopeLabel={type.label}
        busy={studio.busy}
        conflict={studio.conflict}
        onCancel={handleCancelEdit}
        onSave={studio.saveChanges}
      />
    </div>
  );
}

export default EmailModuleWorkspace;
