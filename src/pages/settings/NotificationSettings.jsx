import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Bell,
  BellRing,
  Cake,
  CalendarCheck,
  CheckCircle2,
  Mail,
  Megaphone,
  MessageSquare,
  Palmtree,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from "lucide-react";
import {
  Input,
  SelectInput,
  SwitchInput,
} from "../../components/ui/FormControls.jsx";
import { useNotifications } from "../../context/NotificationContext.jsx";
import { SpinnerLoader } from "../../components/ui/Loader.jsx";
import {
  getNotificationPreferences,
  sendTestNotification,
  updateNotificationPreferences,
} from "../../services/notificationService.js";

const channels = [
  {
    name: "enableInAppNotifications",
    label: "In-app & real-time bell alerts",
    description:
      "Store alerts in the Notification Center and push live updates to active sessions.",
    icon: Bell,
    defaultChecked: true,
  },
  {
    name: "enableEmailAlerts",
    label: "Email notifications (AWS SES)",
    description:
      "Send attendance alerts, leave decisions, and summaries via AWS SES SMTP.",
    icon: Mail,
    defaultChecked: true,
  },
  {
    name: "enableSmsAlerts",
    label: "SMS alerts (AWS SNS)",
    description:
      "Deliver absence and urgent leave alerts via Amazon SNS Text Messaging.",
    icon: MessageSquare,
    defaultChecked: false,
  },
  {
    name: "enablePushNotifications",
    label: "Browser & mobile push notifications",
    description:
      "Deliver browser Web Push (VAPID) and mobile device push via Amazon SNS.",
    icon: Send,
    defaultChecked: true,
  },
];

const StatusPill = ({ ready, label }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
      ready
        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
    }`}
  >
    {ready ? <CheckCircle2 size={12} /> : <WifiOff size={12} />}
    {label}
  </span>
);

export default function NotificationSettings({
  settings = {},
  setSettings,
  handleChange,
  isEditing = false,
}) {
  const authUser = useSelector((state) => state.auth?.user);
  const normalizedRole = String(authUser?.role || "")
    .toLowerCase()
    .replace(/_/g, "-");
  const isAdmin = [
    "super-admin",
    "superadmin",
    "school-admin",
    "admin",
  ].includes(normalizedRole);
  const canEditGlobal = isAdmin && isEditing;

  const {
    pushConfig,
    browserPushState,
    pushBusy,
    enableBrowserPush,
    disableBrowserPush,
    refreshPushConfig,
  } = useNotifications();

  const [personalPref, setPersonalPref] = useState(null);
  const [isSavingPref, setSavingPref] = useState(false);

  const [testChannels, setTestChannels] = useState({
    inApp: true,
    push: true,
    email: false,
    sms: false,
  });
  const [testEmail, setTestEmail] = useState(authUser?.email || "");
  const [testPhone, setTestPhone] = useState(authUser?.phone || "");
  const [isTesting, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    refreshPushConfig();
    getNotificationPreferences()
      .then((res) => {
        if (res?.preference) setPersonalPref(res.preference);
      })
      .catch(() => {});
  }, [refreshPushConfig]);

  const moduleSettings = settings?.notificationModuleSettings || {};
  const attendanceCfg = {
    enabled: true,
    studentAbsentOrLate: true,
    staffAbsentOrLate: true,
    ...(moduleSettings.attendance || {}),
  };
  const leaveCfg = {
    enabled: true,
    onApply: true,
    onReview: true,
    onCancel: true,
    onAttendanceSync: true,
    ...(moduleSettings.leave || {}),
  };
  const noticeCfg = {
    enabled: true,
    onPublish: true,
    onScheduledPublish: true,
    onUpdate: false,
    ...(moduleSettings.notices || {}),
  };
  const securityCfg = {
    enabled: true,
    onRequestSubmitted: true,
    onRequestReviewed: true,
    onRequestCancelled: true,
    onDirectReset: true,
    onOwnChange: true,
    ...(moduleSettings.security || {}),
  };
  const birthdayCfg = {
    enabled: true,
    inApp: true,
    email: true,
    push: true,
    ...(moduleSettings.birthday || {}),
  };

  const updateModuleFlag = useCallback(
    (moduleKey, field, checked) => {
      if (typeof setSettings === "function") {
        setSettings((prev) => {
          const prevMod = prev?.notificationModuleSettings?.[moduleKey] || {};
          return {
            ...prev,
            notificationModuleSettings: {
              ...(prev?.notificationModuleSettings || {}),
              [moduleKey]: {
                ...prevMod,
                [field]: checked,
              },
            },
          };
        });
      } else if (typeof handleChange === "function") {
        handleChange({
          target: {
            name: "notificationModuleSettings",
            type: "text",
            value: {
              ...moduleSettings,
              [moduleKey]: {
                ...(moduleSettings[moduleKey] || {}),
                [field]: checked,
              },
            },
          },
        });
      }
    },
    [setSettings, handleChange, moduleSettings]
  );

  const handlePersonalChannelToggle = async (channelKey, checked) => {
    setSavingPref(true);
    try {
      const next = {
        channels: {
          ...(personalPref?.channels || {
            inApp: true,
            email: true,
            sms: true,
            push: true,
          }),
          [channelKey]: checked,
        },
      };
      const res = await updateNotificationPreferences(next);
      setPersonalPref(res?.preference || next);
      toast.success("Personal notification preference updated.");
    } catch {
      toast.error("Unable to update personal preference.");
    } finally {
      setSavingPref(false);
    }
  };

  const handleRunTest = async () => {
    const selected = Object.entries(testChannels)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (selected.length === 0) {
      toast.warning("Select at least one channel to test.");
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await sendTestNotification({
        channels: selected,
        testEmail,
        testPhone,
        module: "attendance",
      });
      const delivery = res?.delivery;
      if (!delivery) {
        toast.error("The server could not confirm the test result.");
        return;
      }
      setTestResult({ ...delivery, inApp: Boolean(res.notification) });
      if (selected.includes("email") && delivery.email?.failed > 0) {
        toast.error(
          "The test email failed to send. Check the server email log."
        );
      } else if (selected.includes("email") && !delivery.email?.sent) {
        toast.warning(
          "The server skipped the email. Check the recipient and the server email settings."
        );
      } else {
        toast.success(
          selected.includes("email")
            ? "Successfully sent email"
            : "Notification test completed."
        );
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Test notification failed."
      );
    } finally {
      setTesting(false);
    }
  };

  const channelHealth = pushConfig?.channels || {};
  const modulesCatalog = pushConfig?.modules || [];

  return (
    <div className=" space-y-4">
      {/* 1. Personal Device & Browser Push */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3 text-base font-bold">
          <BellRing
            size={18}
            className="text-[var(--brand-primary)]"
            aria-hidden="true"
          />{" "}
          This device & personal preferences
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4">
          <div className="space-y-1">
            <p className="text-sm font-bold">
              Browser Push Notifications (Web Push VAPID)
            </p>
            <p className="text-xs text-slate-500">
              {browserPushState === "unsupported"
                ? "Your current browser does not support Web Push."
                : browserPushState === "denied"
                  ? "Notifications are blocked in your browser site settings. Allow notifications in the address bar and retry."
                  : browserPushState === "subscribed"
                    ? "This browser is subscribed and will receive instant Attendance & Leave push alerts even when the tab is in the background."
                    : browserPushState === "desktop_only"
                      ? 'Desktop notifications are active while the portal tab is open. (Background Push Service was blocked — if using Brave, turn on "Use Google services for push messaging" in brave://settings/privacy, or avoid Incognito/VPNs.)'
                      : "Subscribe this browser to receive desktop/mobile web push alerts even when the tab is in the background."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {browserPushState === "desktop_only" && (
              <button
                type="button"
                disabled={pushBusy}
                onClick={enableBrowserPush}
                className="rounded-xl border border-[var(--border-color)] px-3 py-2 text-xs font-semibold hover:border-orange-500/40 disabled:opacity-60"
              >
                Retry background push
              </button>
            )}
            {browserPushState === "subscribed" ||
            browserPushState === "desktop_only" ? (
              <button
                type="button"
                disabled={pushBusy}
                onClick={disableBrowserPush}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/20 disabled:opacity-60"
              >
                {pushBusy && <SpinnerLoader size="xs" />}
                {pushBusy ? "Updating…" : "Disable on this browser"}
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  pushBusy ||
                  browserPushState === "unsupported" ||
                  browserPushState === "denied"
                }
                onClick={enableBrowserPush}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-orange-600 disabled:opacity-50"
              >
                {pushBusy && <SpinnerLoader size="xs" tone="white" />}
                {pushBusy ? "Subscribing…" : "Enable on this browser"}
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { key: "inApp", label: "Personal in-app alerts" },
            { key: "email", label: "Personal email alerts" },
            { key: "push", label: "Personal push alerts" },
            { key: "sms", label: "Personal SMS alerts" },
          ].map(({ key, label }) => (
            <SwitchInput
              key={key}
              name={`personal_${key}`}
              label={label}
              disabled={isSavingPref}
              checked={personalPref?.channels?.[key] ?? true}
              onChange={(e) =>
                handlePersonalChannelToggle(key, e.target.checked)
              }
              className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3"
            />
          ))}
        </div>
      </section>

      {/* 2. Institution Channels (Admin Configurable) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <Bell
              size={18}
              className="text-[var(--brand-primary)]"
              aria-hidden="true"
            />{" "}
            School notification channels
          </h3>
          {!isAdmin ? (
            <span className="text-[11px] font-semibold text-slate-500">
              View-only (School Admin can save global rules)
            </span>
          ) : !isEditing ? (
            <span className="text-[11px] font-semibold text-slate-500">
              Click Edit above to modify school rules
            </span>
          ) : null}
        </div>

        <div className="grid gap-2">
          {channels.map(
            ({ name, label, description, icon: Icon, defaultChecked }) => (
              <SwitchInput
                key={name}
                name={name}
                disabled={!canEditGlobal}
                label={
                  <span className="flex items-center gap-2">
                    <Icon size={14} aria-hidden="true" /> {label}
                  </span>
                }
                description={description}
                checked={
                  settings[name] !== undefined
                    ? Boolean(settings[name])
                    : defaultChecked
                }
                onChange={handleChange}
                className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3"
              />
            )
          )}
        </div>
      </section>

      {/* 3. Active Modules: Attendance & Leave */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3 text-base font-bold">
          <Sparkles
            size={18}
            className="text-[var(--brand-primary)]"
            aria-hidden="true"
          />{" "}
          Connected modules & rules
        </h3>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Attendance Rules */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <CalendarCheck size={16} className="text-amber-500" />{" "}
                Attendance Alerts
              </span>
              <StatusPill
                ready={attendanceCfg.enabled !== false}
                label={attendanceCfg.enabled !== false ? "Active" : "Paused"}
              />
            </div>

            <SwitchInput
              name="att_enabled"
              disabled={!canEditGlobal}
              label="Enable Attendance notifications"
              checked={attendanceCfg.enabled !== false}
              onChange={(e) =>
                updateModuleFlag("attendance", "enabled", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="att_student"
              disabled={!canEditGlobal}
              label="Alert on Student Absent / Late"
              checked={attendanceCfg.studentAbsentOrLate !== false}
              onChange={(e) =>
                updateModuleFlag(
                  "attendance",
                  "studentAbsentOrLate",
                  e.target.checked
                )
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="att_staff"
              disabled={!canEditGlobal}
              label="Alert on Staff Absent / Late"
              checked={attendanceCfg.staffAbsentOrLate !== false}
              onChange={(e) =>
                updateModuleFlag(
                  "attendance",
                  "staffAbsentOrLate",
                  e.target.checked
                )
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="notifyParentOnAbsence"
              disabled={!canEditGlobal}
              label="Notify Parents via Email / SMS"
              checked={settings.notifyParentOnAbsence !== false}
              onChange={handleChange}
              className="w-full justify-between text-xs"
            />
          </div>

          {/* Leave Rules */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Palmtree size={16} className="text-indigo-500" /> Leave
                Management Alerts
              </span>
              <StatusPill
                ready={leaveCfg.enabled !== false}
                label={leaveCfg.enabled !== false ? "Active" : "Paused"}
              />
            </div>

            <SwitchInput
              name="leave_enabled"
              disabled={!canEditGlobal}
              label="Enable Leave notifications"
              checked={leaveCfg.enabled !== false}
              onChange={(e) =>
                updateModuleFlag("leave", "enabled", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="leave_apply"
              disabled={!canEditGlobal}
              label="On Leave Applied (Class Teacher & Admin)"
              checked={leaveCfg.onApply !== false}
              onChange={(e) =>
                updateModuleFlag("leave", "onApply", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="leave_review"
              disabled={!canEditGlobal}
              label="On Approved / Rejected (Applicant)"
              checked={leaveCfg.onReview !== false}
              onChange={(e) =>
                updateModuleFlag("leave", "onReview", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="leave_cancel"
              disabled={!canEditGlobal}
              label="On Leave Cancelled"
              checked={leaveCfg.onCancel !== false}
              onChange={(e) =>
                updateModuleFlag("leave", "onCancel", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="leave_sync"
              disabled={!canEditGlobal}
              label="On Approved Leave Synced to Attendance"
              checked={leaveCfg.onAttendanceSync !== false}
              onChange={(e) =>
                updateModuleFlag("leave", "onAttendanceSync", e.target.checked)
              }
              className="w-full justify-between text-xs"
            />
            <SwitchInput
              name="notifyParentOnLeaveReview"
              disabled={!canEditGlobal}
              label="Notify Parents on Student Leave Decision"
              checked={settings.notifyParentOnLeaveReview !== false}
              onChange={handleChange}
              className="w-full justify-between text-xs"
            />
          </div>

          {/* Notice Board Rules */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Megaphone size={16} className="text-orange-500" /> Notice Board
                &amp; Circular Alerts
              </span>
              <StatusPill
                ready={noticeCfg.enabled !== false}
                label={noticeCfg.enabled !== false ? "Active" : "Paused"}
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <SwitchInput
                name="notices_enabled"
                disabled={!canEditGlobal}
                label="Enable Notice Board notifications"
                checked={noticeCfg.enabled !== false}
                onChange={(e) =>
                  updateModuleFlag("notices", "enabled", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="notices_publish"
                disabled={!canEditGlobal}
                label="Notify target roles when published"
                checked={noticeCfg.onPublish !== false}
                onChange={(e) =>
                  updateModuleFlag("notices", "onPublish", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="notices_scheduled"
                disabled={!canEditGlobal}
                label="Auto-notify when scheduled notice goes live"
                checked={noticeCfg.onScheduledPublish !== false}
                onChange={(e) =>
                  updateModuleFlag(
                    "notices",
                    "onScheduledPublish",
                    e.target.checked
                  )
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="notices_update"
                disabled={!canEditGlobal}
                label="Notify on live notice updates (when opted in)"
                checked={Boolean(noticeCfg.onUpdate)}
                onChange={(e) =>
                  updateModuleFlag("notices", "onUpdate", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
            </div>
          </div>

          {/* Password & Security Rules */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck size={16} className="text-emerald-500" /> Password
                &amp; Security Alerts
              </span>
              <StatusPill
                ready={securityCfg.enabled !== false}
                label={securityCfg.enabled !== false ? "Active" : "Paused"}
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <SwitchInput
                name="security_enabled"
                disabled={!canEditGlobal}
                label="Enable Password & Security notifications"
                checked={securityCfg.enabled !== false}
                onChange={(e) =>
                  updateModuleFlag("security", "enabled", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="security_request_submitted"
                disabled={!canEditGlobal}
                label="On Password Request Submitted (Authorized Reviewers)"
                checked={securityCfg.onRequestSubmitted !== false}
                onChange={(e) =>
                  updateModuleFlag(
                    "security",
                    "onRequestSubmitted",
                    e.target.checked
                  )
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="security_request_reviewed"
                disabled={!canEditGlobal}
                label="On Request Approved / Rejected (Requester)"
                checked={securityCfg.onRequestReviewed !== false}
                onChange={(e) =>
                  updateModuleFlag(
                    "security",
                    "onRequestReviewed",
                    e.target.checked
                  )
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="security_request_cancelled"
                disabled={!canEditGlobal}
                label="On Pending Request Cancelled (Reviewers)"
                checked={securityCfg.onRequestCancelled !== false}
                onChange={(e) =>
                  updateModuleFlag(
                    "security",
                    "onRequestCancelled",
                    e.target.checked
                  )
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="security_direct_reset"
                disabled={!canEditGlobal}
                label="On Direct Administrative Password Reset (Target User)"
                checked={securityCfg.onDirectReset !== false}
                onChange={(e) =>
                  updateModuleFlag(
                    "security",
                    "onDirectReset",
                    e.target.checked
                  )
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="security_own_change"
                disabled={!canEditGlobal}
                label="On Self-Service Password Update Confirmation"
                checked={securityCfg.onOwnChange !== false}
                onChange={(e) =>
                  updateModuleFlag("security", "onOwnChange", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
            </div>
          </div>

          {/* Birthday Wishes Rules */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Cake size={16} className="text-orange-500" /> Birthday Wishes
                (Students, Teachers &amp; Staff)
              </span>
              <StatusPill
                ready={birthdayCfg.enabled !== false}
                label={birthdayCfg.enabled !== false ? "Active" : "Paused"}
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <SwitchInput
                name="birthday_enabled"
                disabled={!canEditGlobal}
                label="Enable automatic birthday wishes"
                checked={birthdayCfg.enabled !== false}
                onChange={(e) =>
                  updateModuleFlag("birthday", "enabled", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="birthday_email"
                disabled={!canEditGlobal}
                label="Send birthday wish emails"
                checked={birthdayCfg.email !== false}
                onChange={(e) =>
                  updateModuleFlag("birthday", "email", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
              <SwitchInput
                name="birthday_inapp"
                disabled={!canEditGlobal}
                label="Send in-app & push wishes"
                checked={birthdayCfg.inApp !== false}
                onChange={(e) =>
                  updateModuleFlag("birthday", "inApp", e.target.checked)
                }
                className="w-full justify-between text-xs"
              />
            </div>
          </div>
        </div>

        {/* Future Module Readiness */}
        {modulesCatalog.length > 0 && (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3.5">
            <p className="mb-2 text-xs font-bold text-slate-500">
              Modular Event Hub Coverage (plug-and-play ready for upcoming
              modules)
            </p>
            <div className="flex flex-wrap gap-2">
              {modulesCatalog.map((m) => (
                <span
                  key={m.key}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    m.active
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-[var(--border-color)] text-slate-500"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      m.active ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {m.label}
                  {!m.active && (
                    <span className="text-[10px] opacity-75">(Ready)</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. AWS SNS & Gateway Status */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 border-b border-[var(--border-color)] pb-3 text-base font-bold">
          <Smartphone
            size={18}
            className="text-[var(--brand-primary)]"
            aria-hidden="true"
          />{" "}
          AWS SNS & Gateway Status
        </h3>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3">
            <div>
              <p className="text-xs font-bold">AWS SES Email</p>
              <p className="text-[11px] text-slate-500">Transactional SMTP</p>
            </div>
            <StatusPill
              ready={Boolean(channelHealth.email?.ready)}
              label={
                channelHealth.email?.ready ? "Connected" : "Missing SES vars"
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3">
            <div>
              <p className="text-xs font-bold">Browser Web Push</p>
              <p className="text-[11px] text-slate-500">
                VAPID ({channelHealth.browserPush?.keySource || "auto"})
              </p>
            </div>
            <StatusPill
              ready={Boolean(channelHealth.browserPush?.ready)}
              label={channelHealth.browserPush?.ready ? "Ready" : "Unavailable"}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3">
            <div>
              <p className="text-xs font-bold">AWS SNS Text Messaging (SMS)</p>
              <p className="text-[11px] text-slate-500">
                Region: {channelHealth.snsSms?.region || "not set"}
              </p>
            </div>
            <StatusPill
              ready={Boolean(channelHealth.snsSms?.ready)}
              label={
                channelHealth.snsSms?.ready ? "AWS Ready" : "Missing AWS keys"
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-3">
            <div>
              <p className="text-xs font-bold">AWS SNS Mobile Push</p>
              <p className="text-[11px] text-slate-500">
                FCM / APNs Platform Applications
              </p>
            </div>
            <StatusPill
              ready={Boolean(channelHealth.snsMobilePush?.ready)}
              label={
                channelHealth.snsMobilePush?.ready
                  ? "ARN Configured"
                  : "Needs Platform ARN"
              }
            />
          </div>
        </div>

        {isAdmin && (
          <div className="grid gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:grid-cols-2">
            <Input
              name="snsSmsSenderId"
              label="AWS SNS SMS Sender ID"
              placeholder="e.g. RGES"
              maxLength={11}
              value={settings.snsSmsSenderId ?? "RGES"}
              onChange={handleChange}
              readOnly={!canEditGlobal}
              readOnlyDisplay={!canEditGlobal}
              hint="Up to 11 alphanumeric characters (subject to country regulations)"
            />
            <SelectInput
              name="snsSmsType"
              label="AWS SNS SMS Delivery Type"
              value={settings.snsSmsType || "Transactional"}
              onChange={handleChange}
              readOnly={!canEditGlobal}
              options={[
                {
                  value: "Transactional",
                  label: "Transactional (High Reliability)",
                },
                { value: "Promotional", label: "Promotional" },
              ]}
            />
            <Input
              name="snsPlatformApplicationArn"
              label="AWS SNS Android / FCM Platform Application ARN"
              placeholder="arn:aws:sns:ap-south-1:...:app/GCM/..."
              value={settings.snsPlatformApplicationArn || ""}
              onChange={handleChange}
              readOnly={!canEditGlobal}
              readOnlyDisplay={!canEditGlobal}
              hint="Paste the Platform Application ARN once created in Amazon SNS Console"
            />
            <Input
              name="snsPlatformApplicationArnIos"
              label="AWS SNS iOS / APNs Platform Application ARN"
              placeholder="arn:aws:sns:ap-south-1:...:app/APNS/..."
              value={settings.snsPlatformApplicationArnIos || ""}
              onChange={handleChange}
              readOnly={!canEditGlobal}
              readOnlyDisplay={!canEditGlobal}
              hint="Optional iOS APNs Platform Application ARN for mobile apps"
            />
          </div>
        )}
      </section>

      {/* 5. Test Notification Tool */}
      <section className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4">
        <h3 className="text-sm font-bold">Test Notification Pipeline</h3>
        <div className="flex flex-wrap gap-3 text-xs">
          {[
            { key: "inApp", label: "In-App + Bell" },
            { key: "push", label: "Browser / Mobile Push" },
            { key: "email", label: "Email (AWS SES)" },
            { key: "sms", label: "SMS (AWS SNS)" },
          ].map(({ key, label }) => (
            <label
              key={key}
              className="inline-flex items-center gap-1.5 font-semibold cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(testChannels[key])}
                onChange={(e) =>
                  setTestChannels((prev) => ({
                    ...prev,
                    [key]: e.target.checked,
                  }))
                }
              />
              {label}
            </label>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {testChannels.email && (
            <Input
              label="Test Recipient Email"
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="name@example.com"
            />
          )}
          {testChannels.sms && (
            <Input
              label="Test Recipient Mobile (E.164 or 10-digit)"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
              placeholder="+919876543210"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isTesting}
            onClick={handleRunTest}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
          >
            {isTesting ? (
              <SpinnerLoader size="xs" tone="white" />
            ) : (
              <Send size={13} />
            )}{" "}
            {isTesting ? "Sending test…" : "Send Test Notification"}
          </button>

          {testResult && (
            <span className="text-xs text-slate-500">
              {testResult.inApp && "In-App sent • "}Email (
              {testResult.email?.sent || 0} sent /{" "}
              {testResult.email?.failed || 0} failed) • Push (
              {testResult.push?.sent || 0} sent / {testResult.push?.failed || 0}{" "}
              failed) • SMS ({testResult.sms?.sent || 0} sent /{" "}
              {testResult.sms?.failed || 0} failed)
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
