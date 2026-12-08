import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  Clock,
  Globe2,
  Mail,
  Megaphone,
  MessageSquare,
  Pin,
  Save,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { CanButton, useRoleAccess } from '../../config/access.jsx';
import noticeService from '../../services/noticeService.js';
import { formatDateTime } from '../../utils/formatters.js';
import { Input, SelectInput, SwitchInput, TextareaInput } from '../ui/FormControls.jsx';
import { SpinnerLoader } from '../ui/Loader.jsx';
import {
  FALLBACK_ROLE_OPTIONS,
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  formatRoleLabel,
  getCategoryIcon,
  toLocalDateTimeValue,
} from './noticeConstants.js';

const buildInitialForm = (initialNotice = null) => {
  if (!initialNotice) {
    return {
      title: '',
      content: '',
      category: 'General',
      icon: '📢',
      priority: 'medium',
      targetRoles: ['all'],
      scheduleMode: 'immediate',
      status: 'published',
      publishAt: '',
      expiresAt: '',
      pinned: false,
      requiresAcknowledgement: false,
      sendNotification: true,
      notifyOnUpdate: false,
      channels: {
        inApp: true,
        push: true,
        email: false,
        sms: false,
      },
    };
  }

  const effStatus = initialNotice.effectiveStatus || initialNotice.status || 'published';
  const isSched = effStatus === 'scheduled';
  return {
    title: initialNotice.title || '',
    content: initialNotice.content || '',
    category: initialNotice.category || 'General',
    icon: initialNotice.icon || getCategoryIcon(initialNotice.category),
    priority: initialNotice.priority || 'medium',
    targetRoles:
      Array.isArray(initialNotice.targetRoles) && initialNotice.targetRoles.length
        ? initialNotice.targetRoles
        : ['all'],
    scheduleMode: isSched ? 'scheduled' : 'immediate',
    status: effStatus === 'draft' ? 'draft' : isSched ? 'scheduled' : 'published',
    publishAt: isSched && initialNotice.publishAt ? toLocalDateTimeValue(initialNotice.publishAt) : '',
    expiresAt: initialNotice.expiresAt ? toLocalDateTimeValue(initialNotice.expiresAt) : '',
    pinned: Boolean(initialNotice.pinned),
    requiresAcknowledgement: Boolean(initialNotice.requiresAcknowledgement),
    sendNotification: initialNotice.notificationConfig?.sendNotification !== false,
    notifyOnUpdate: false,
    channels: {
      inApp: initialNotice.notificationConfig?.channels?.inApp ?? true,
      push: initialNotice.notificationConfig?.channels?.push ?? true,
      email: initialNotice.notificationConfig?.channels?.email ?? false,
      sms: initialNotice.notificationConfig?.channels?.sms ?? false,
    },
  };
};

function NoticeAdvancedSettingsModal({
  isOpen,
  initialTab = 'audience',
  form,
  isEditing,
  canSchedule,
  canPin,
  roleList,
  presets,
  onApply,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  const [draft, setDraft] = useState(form);

  useEffect(() => {
    if (isOpen) {
      setDraft({
        ...form,
        targetRoles: [...(form.targetRoles || ['all'])],
        channels: { ...(form.channels || {}) },
      });
      setTab(initialTab || 'audience');
    }
  }, [isOpen, form, initialTab]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onEsc, true);
    return () => window.removeEventListener('keydown', onEsc, true);
  }, [isOpen, onClose]);

  const groupedRoles = useMemo(() => {
    const groups = new Map();
    for (const r of roleList) {
      const grp = r.group || 'Other Roles';
      if (!groups.has(grp)) groups.set(grp, []);
      groups.get(grp).push(r);
    }
    return Array.from(groups.entries());
  }, [roleList]);

  const isAllRolesSelected = draft.targetRoles?.includes('all');

  const toggleRole = (roleSlug) => {
    setDraft((prev) => {
      if (roleSlug === 'all') {
        return { ...prev, targetRoles: ['all'] };
      }
      const withoutAll = (prev.targetRoles || []).filter((r) => r !== 'all');
      const exists = withoutAll.includes(roleSlug);
      const next = exists ? withoutAll.filter((r) => r !== roleSlug) : [...withoutAll, roleSlug];
      return {
        ...prev,
        targetRoles: next.length ? next : ['all'],
      };
    });
  };

  const applyPreset = (presetRoles) => {
    setDraft((prev) => ({
      ...prev,
      targetRoles: presetRoles?.length ? [...presetRoles] : ['all'],
    }));
  };

  const applyQuickScheduleOffset = (mode) => {
    const d = new Date();
    if (mode === '1h') d.setHours(d.getHours() + 1);
    else if (mode === 'tomorrow8') {
      d.setDate(d.getDate() + 1);
      d.setHours(8, 0, 0, 0);
    } else if (mode === 'nextMon9') {
      const daysUntilMon = (8 - d.getDay()) % 7 || 7;
      d.setDate(d.getDate() + daysUntilMon);
      d.setHours(9, 0, 0, 0);
    }
    setDraft((prev) => ({
      ...prev,
      scheduleMode: 'scheduled',
      status: 'scheduled',
      publishAt: toLocalDateTimeValue(d),
    }));
  };

  const handleModeSelect = (nextMode) => {
    if (nextMode === 'scheduled' && !canSchedule) {
      toast.warning('Your role does not have permission to schedule future notices.');
      return;
    }
    if (nextMode === 'draft') {
      setDraft((prev) => ({ ...prev, status: 'draft', scheduleMode: 'immediate' }));
      return;
    }
    if (nextMode === 'scheduled') {
      const defaultFuture =
        draft.publishAt || toLocalDateTimeValue(new Date(Date.now() + 60 * 60 * 1000));
      setDraft((prev) => ({
        ...prev,
        status: 'scheduled',
        scheduleMode: 'scheduled',
        publishAt: defaultFuture,
      }));
      return;
    }
    setDraft((prev) => ({ ...prev, status: 'published', scheduleMode: 'immediate' }));
  };

  const handleResetDefaults = () => {
    setDraft((prev) => ({
      ...prev,
      targetRoles: ['all'],
      scheduleMode: 'immediate',
      status: 'published',
      publishAt: '',
      expiresAt: '',
      pinned: false,
      requiresAcknowledgement: false,
      sendNotification: true,
      notifyOnUpdate: false,
      channels: { inApp: true, push: true, email: false, sms: false },
    }));
  };

  const handleConfirmApply = () => {
    if (draft.status === 'scheduled') {
      if (!draft.publishAt || new Date(draft.publishAt) <= new Date()) {
        toast.error('Scheduled publish date/time must be in the future.');
        setTab('schedule');
        return;
      }
    }
    if (draft.expiresAt) {
      const refDate =
        draft.status === 'scheduled' && draft.publishAt ? new Date(draft.publishAt) : new Date();
      if (new Date(draft.expiresAt) <= refDate) {
        toast.error('Expiry date/time must be later than the publish date/time.');
        setTab('schedule');
        return;
      }
    }
    onApply?.(draft);
    onClose?.();
  };

  const activeMode =
    draft.status === 'draft'
      ? 'draft'
      : draft.status === 'scheduled'
        ? 'scheduled'
        : 'immediate';

  const enabledChannelsCount = Object.values(draft.channels || {}).filter(Boolean).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-advanced-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
                  <SlidersHorizontal size={17} />
                </span>
                <div>
                  <h3
                    id="notice-advanced-title"
                    className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]"
                  >
                    Advanced Notice Settings
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Configure role-wise audience, scheduling, expiry, and notification delivery.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border-color)] p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close advanced settings"
              >
                <X size={16} />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-color)] bg-[var(--surface-2)] px-5 py-2.5">
              {[
                {
                  id: 'audience',
                  label: 'Target Roles',
                  badge: isAllRolesSelected ? 'All' : `${draft.targetRoles.length}`,
                  icon: Users,
                },
                {
                  id: 'schedule',
                  label: 'Schedule & Validity',
                  badge:
                    activeMode === 'scheduled'
                      ? 'Scheduled'
                      : activeMode === 'draft'
                        ? 'Draft'
                        : 'Now',
                  icon: CalendarClock,
                },
                {
                  id: 'notifications',
                  label: 'Notification Alerts',
                  badge: draft.sendNotification ? `${enabledChannelsCount} Active` : 'Silent',
                  icon: Bell,
                },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                        : 'border border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{t.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                        active ? 'bg-white/20 text-white' : 'bg-[var(--surface-2)] text-[var(--text-primary)]'
                      }`}
                    >
                      {t.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {tab === 'audience' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Select <strong>All Roles</strong> or pick individual built-in and custom roles.
                    </p>
                    <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-bold text-orange-600 dark:text-orange-300">
                      {isAllRolesSelected
                        ? 'All Roles Selected'
                        : `${draft.targetRoles.length} Role${draft.targetRoles.length === 1 ? '' : 's'} Selected`}
                    </span>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((preset) => {
                      const isActive =
                        preset.roles.length === draft.targetRoles.length &&
                        preset.roles.every((r) => draft.targetRoles.includes(r));
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset.roles)}
                          title={preset.description}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                            isActive
                              ? 'border-orange-500 bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                              : 'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-primary)] hover:border-orange-400'
                          }`}
                        >
                          {preset.id === 'all' ? <Globe2 size={12} /> : <Sparkles size={12} />}
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Role Groups */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {groupedRoles.map(([groupName, roles]) => (
                      <div
                        key={groupName}
                        className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3 space-y-2"
                      >
                        <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-secondary)]">
                          {groupName}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {roles.map((r) => {
                            const selected =
                              !isAllRolesSelected && draft.targetRoles.includes(r.role);
                            return (
                              <button
                                key={r.role}
                                type="button"
                                onClick={() => toggleRole(r.role)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                  selected
                                    ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300 font-bold'
                                    : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-primary)] hover:border-orange-400'
                                }`}
                              >
                                {selected && <Check size={11} className="text-orange-500" />}
                                {r.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'schedule' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-1">
                    {[
                      { id: 'immediate', label: 'Publish Immediately' },
                      { id: 'scheduled', label: 'Schedule Role', disabled: !canSchedule },
                      { id: 'draft', label: 'Save as Draft' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={opt.disabled}
                        onClick={() => handleModeSelect(opt.id)}
                        className={`rounded-lg px-2.5 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          activeMode === opt.id
                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {activeMode === 'scheduled' && (
                    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] p-3.5 space-y-2.5">
                      <Input
                        required
                        type="datetime-local"
                        label="Scheduled Publish Date & Time"
                        value={draft.publishAt}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, publishAt: e.target.value }))
                        }
                        hint="Notice stays hidden until this time, then publishes & notifies target roles automatically."
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: '1h', label: '+1 Hour' },
                          { id: 'tomorrow8', label: 'Tomorrow 8:00 AM' },
                          { id: 'nextMon9', label: 'Next Monday 9:00 AM' },
                        ].map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => applyQuickScheduleOffset(q.id)}
                            className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-orange-400 hover:text-orange-600 cursor-pointer"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <Input
                    type="datetime-local"
                    label="Auto-Expire Date & Time (Optional)"
                    value={draft.expiresAt}
                    onChange={(e) => setDraft((p) => ({ ...p, expiresAt: e.target.value }))}
                    hint="After expiry, the circular moves cleanly into Past & Expired Timeline History."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {canPin && (
                      <SwitchInput
                        name="adv_pinned"
                        label="Pin circular to top"
                        checked={draft.pinned}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, pinned: e.target.checked }))
                        }
                        className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                      />
                    )}
                    <SwitchInput
                      name="adv_ack"
                      label="Require read acknowledgement"
                      checked={draft.requiresAcknowledgement}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          requiresAcknowledgement: e.target.checked,
                        }))
                      }
                      className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                    />
                  </div>
                </div>
              )}

              {tab === 'notifications' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3.5">
                    <div>
                      <p className="text-xs font-extrabold text-[var(--text-primary)]">
                        Send Notification Alert to Target Roles
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {activeMode === 'scheduled'
                          ? 'Dispatched automatically when the scheduled publish time arrives.'
                          : activeMode === 'draft'
                            ? 'Drafts remain silent until published.'
                            : 'Sent immediately upon publishing.'}
                      </p>
                    </div>
                    <SwitchInput
                      name="adv_sendNotification"
                      label={draft.sendNotification ? 'Enabled' : 'Silent'}
                      checked={draft.sendNotification}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, sendNotification: e.target.checked }))
                      }
                      className="text-xs font-bold"
                    />
                  </div>

                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity ${
                      !draft.sendNotification ? 'opacity-45 pointer-events-none' : ''
                    }`}
                  >
                    {[
                      { key: 'inApp', label: 'In-App Bell & Live SSE Feed', icon: Bell },
                      { key: 'push', label: 'Browser / Mobile Push', icon: Send },
                      { key: 'email', label: 'Email (AWS SES)', icon: Mail },
                      { key: 'sms', label: 'SMS Text (AWS SNS)', icon: MessageSquare },
                    ].map(({ key, label, icon: Icon }) => (
                      <label
                        key={key}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold cursor-pointer transition ${
                          draft.channels?.[key]
                            ? 'border-orange-500/45 bg-orange-500/10 text-[var(--text-primary)]'
                            : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(draft.channels?.[key])}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              channels: { ...(p.channels || {}), [key]: e.target.checked },
                            }))
                          }
                        />
                        <Icon size={14} className="text-orange-500 shrink-0" />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>

                  {isEditing && activeMode === 'immediate' && (
                    <SwitchInput
                      name="adv_notifyOnUpdate"
                      label="Send an update alert to target roles when saving"
                      checked={draft.notifyOnUpdate}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, notifyOnUpdate: e.target.checked }))
                      }
                      className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
                    />
                  )}

                  <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
                    <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                    <span>
                      Respects global school channel readiness and each user&apos;s personal notification preferences.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] bg-[var(--surface-2)] px-5 py-3.5">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-xs font-bold text-[var(--text-secondary)] hover:text-orange-600 cursor-pointer"
              >
                Reset to Defaults
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApply}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
                >
                  <Check size={14} /> Apply Settings
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function NoticeComposerForm({
  initialNotice = null,
  rolesCatalog = null,
  onSaved,
  onCancel,
  inline = false,
  onAdvancedStateChange,
}) {
  const { can } = useRoleAccess();
  const canSchedule = can('SCHEDULE_NOTICE');
  const canPin = can('PIN_NOTICE');

  const [form, setForm] = useState(() => buildInitialForm(initialNotice));
  const [catalog, setCatalog] = useState(rolesCatalog);
  const [isSubmitting, setSubmitting] = useState(false);
  const [advancedModal, setAdvancedModal] = useState({ open: false, tab: 'audience' });

  const isEditing = Boolean(initialNotice?._id || initialNotice?.id);

  useEffect(() => {
    setForm(buildInitialForm(initialNotice));
  }, [initialNotice]);

  useEffect(() => {
    onAdvancedStateChange?.(advancedModal.open);
  }, [advancedModal.open, onAdvancedStateChange]);

  useEffect(() => {
    if (rolesCatalog) {
      setCatalog(rolesCatalog);
      return;
    }
    noticeService
      .getNoticeRoles()
      .then((res) => {
        if (res?.roles) setCatalog(res);
      })
      .catch(() => null);
  }, [rolesCatalog]);

  const roleList = useMemo(
    () => (catalog?.roles?.length ? catalog.roles : FALLBACK_ROLE_OPTIONS),
    [catalog]
  );

  const presets = useMemo(
    () =>
      catalog?.presets?.length
        ? catalog.presets
        : [
            { id: 'all', label: 'All Roles (School-Wide)', roles: ['all'] },
            {
              id: 'faculty',
              label: 'Faculty & Academic',
              roles: ['principal', 'teacher', 'head-teacher', 'hod', 'coordinator'],
            },
            { id: 'students_parents', label: 'Students & Parents', roles: ['student', 'parent'] },
            {
              id: 'leadership',
              label: 'Leadership',
              roles: ['super-admin', 'school-admin', 'principal', 'director'],
            },
          ],
    [catalog]
  );

  const handleCategoryChange = (e) => {
    const category = e.target.value;
    setForm((prev) => ({
      ...prev,
      category,
      icon: getCategoryIcon(category),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Please enter both a notice title and content.');
      return;
    }

    if (form.status === 'scheduled') {
      if (!form.publishAt || new Date(form.publishAt) <= new Date()) {
        toast.error('Scheduled publish date/time must be in the future.');
        setAdvancedModal({ open: true, tab: 'schedule' });
        return;
      }
    }

    if (form.expiresAt) {
      const refDate =
        form.status === 'scheduled' && form.publishAt ? new Date(form.publishAt) : new Date();
      if (new Date(form.expiresAt) <= refDate) {
        toast.error('Expiry date/time must be later than the publish date/time.');
        setAdvancedModal({ open: true, tab: 'schedule' });
        return;
      }
    }

    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      icon: form.icon,
      priority: form.priority,
      targetRoles: form.targetRoles,
      status: form.status,
      scheduleMode: form.status === 'scheduled' ? 'scheduled' : 'immediate',
      publishAt:
        form.status === 'scheduled' && form.publishAt
          ? new Date(form.publishAt).toISOString()
          : undefined,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      pinned: canPin ? Boolean(form.pinned) : false,
      requiresAcknowledgement: Boolean(form.requiresAcknowledgement),
      sendNotification: Boolean(form.sendNotification),
      notifyOnUpdate: isEditing ? Boolean(form.notifyOnUpdate) : false,
      channels: form.channels,
    };

    setSubmitting(true);
    try {
      let saved;
      if (isEditing) {
        saved = await noticeService.updateNotice(initialNotice._id || initialNotice.id, payload);
        toast.success('Notice updated successfully!');
      } else {
        saved = await noticeService.createNotice(payload);
        toast.success(
          saved?.effectiveStatus === 'scheduled'
            ? 'Notice scheduled! Notifications will dispatch automatically at publish time.'
            : saved?.effectiveStatus === 'draft'
              ? 'Draft saved successfully.'
              : 'Notice published & notifications queued!'
        );
      }
      if (!isEditing) setForm(buildInitialForm(null));
      onSaved?.(saved);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Unable to save notice.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeMode =
    form.status === 'draft'
      ? 'draft'
      : form.status === 'scheduled'
        ? 'scheduled'
        : 'immediate';

  const isAllRoles = form.targetRoles.includes('all');
  const audienceSummary = isAllRoles
    ? 'All Roles (School-Wide)'
    : form.targetRoles.length <= 2
      ? form.targetRoles.map((r) => formatRoleLabel(r, roleList)).join(', ')
      : `${form.targetRoles.length} Selected Roles`;

  const enabledChannels = Object.entries(form.channels || {})
    .filter(([, on]) => on)
    .map(([k]) => (k === 'inApp' ? 'In-App' : k === 'push' ? 'Push' : k.toUpperCase()));

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Row 1: Essential Fields */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Input
              required
              label="Notice Title"
              placeholder="e.g. School Annual Day Celebration"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="lg:col-span-3">
            <SelectInput
              label="Category & Icon"
              value={form.category}
              onChange={handleCategoryChange}
              options={NOTICE_CATEGORIES.map((c) => ({
                value: c.value,
                label: `${c.icon} ${c.label}`,
              }))}
            />
          </div>
          <div className="lg:col-span-3">
            <SelectInput
              label="Priority Level"
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              options={NOTICE_PRIORITIES}
            />
          </div>
        </div>

        {/* Row 2: Announcement Body */}
        <TextareaInput
          required
          rows={3}
          label="Notice Announcement Content"
          placeholder="Write clear circular details, venue, timings, or action steps..."
          value={form.content}
          onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
        />

        {/* Row 3: Compact Summary Pills + Advanced Settings Trigger + Submit */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAdvancedModal({ open: true, tab: 'audience' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-orange-400 transition cursor-pointer"
              title="Edit target roles"
            >
              {isAllRoles ? (
                <Globe2 size={12} className="text-orange-500" />
              ) : (
                <Users size={12} className="text-orange-500" />
              )}
              <span>{audienceSummary}</span>
            </button>

            <button
              type="button"
              onClick={() => setAdvancedModal({ open: true, tab: 'schedule' })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                activeMode === 'scheduled'
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-primary)] hover:border-orange-400'
              }`}
              title="Edit schedule & validity"
            >
              <CalendarClock size={12} className="text-indigo-500" />
              <span>
                {activeMode === 'scheduled'
                  ? `Scheduled: ${formatDateTime(form.publishAt)}`
                  : activeMode === 'draft'
                    ? 'Save as Draft'
                    : 'Publish Immediately'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdvancedModal({ open: true, tab: 'notifications' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-orange-400 transition cursor-pointer"
              title="Edit notification channels"
            >
              {form.sendNotification ? (
                <Bell size={12} className="text-orange-500" />
              ) : (
                <BellOff size={12} className="text-[var(--text-secondary)]" />
              )}
              <span>
                {form.sendNotification
                  ? enabledChannels.length
                    ? enabledChannels.join(' + ')
                    : 'Notifications On'
                  : 'Silent'}
              </span>
            </button>

            {form.pinned && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-orange-500/35 bg-orange-500/10 px-2 py-1 text-[10px] font-bold text-orange-700 dark:text-orange-300">
                <Pin size={10} /> Pinned
              </span>
            )}
            {form.expiresAt && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-1 text-[10px] font-bold text-[var(--text-secondary)]">
                <Clock size={10} /> Expires {formatDateTime(form.expiresAt)}
              </span>
            )}
            {form.requiresAcknowledgement && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <UserCheck size={10} /> Ack Required
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setAdvancedModal({ open: true, tab: 'audience' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition cursor-pointer"
            >
              <SlidersHorizontal size={14} />
              <span>Advanced Settings</span>
            </button>

            {(!inline || isEditing) && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-2)] cursor-pointer"
              >
                Cancel
              </button>
            )}

            <CanButton id={isEditing ? 'EDIT_NOTICE' : 'CREATE_NOTIFICATION'}>
              <button
                disabled={isSubmitting}
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-orange-500/20 transition cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <SpinnerLoader size="xs" tone="white" />
                ) : activeMode === 'scheduled' ? (
                  <CalendarClock size={14} />
                ) : activeMode === 'draft' ? (
                  <Save size={14} />
                ) : (
                  <Megaphone size={14} />
                )}
                {isSubmitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : activeMode === 'scheduled'
                      ? 'Schedule Notice'
                      : activeMode === 'draft'
                        ? 'Save Draft'
                        : 'Publish Notice'}
              </button>
            </CanButton>
          </div>
        </div>
      </form>

      <NoticeAdvancedSettingsModal
        isOpen={advancedModal.open}
        initialTab={advancedModal.tab}
        form={form}
        isEditing={isEditing}
        canSchedule={canSchedule}
        canPin={canPin}
        roleList={roleList}
        presets={presets}
        onApply={(updatedDraft) => setForm(updatedDraft)}
        onClose={() => setAdvancedModal((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export default function NoticeComposerModal({
  isOpen,
  onClose,
  initialNotice = null,
  rolesCatalog = null,
  onSaved,
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    if (!isOpen || advancedOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, advancedOpen, onClose]);

  const isEditing = Boolean(initialNotice?._id || initialNotice?.id);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            if (!advancedOpen) onClose?.();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-composer-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
                  <Megaphone size={18} />
                </span>
                <div>
                  <h2
                    id="notice-composer-title"
                    className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]"
                  >
                    {isEditing ? 'Edit Notice' : 'Publish New Notice'}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Write your announcement below, or click Advanced Settings for role targeting &amp; scheduling.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border-color)] p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close notice composer"
              >
                <X size={16} />
              </button>
            </div>

            <NoticeComposerForm
              initialNotice={initialNotice}
              rolesCatalog={rolesCatalog}
              onAdvancedStateChange={setAdvancedOpen}
              onSaved={(saved) => {
                onSaved?.(saved);
                onClose?.();
              }}
              onCancel={onClose}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
