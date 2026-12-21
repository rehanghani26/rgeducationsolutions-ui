import { memo, useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
  useOutlet,
  useOutletContext,
} from "react-router-dom";
import { ArrowLeft, Save, ChevronRight, CheckCircle2, Edit3, X } from "lucide-react";
import { toast } from "react-toastify";

import { FormSkeleton, SpinnerLoader } from "../../components/index.js";
import { useSchoolBranding } from "../../context/SchoolBrandingContext.jsx";
import api from "../../services/api.js";

import {
  SchoolProfileSettings,
  MasterPeriodSettings,
  ClassTimetableSettings,
  SessionManagementSettings,
  ClassSyllabusSettings,
  AcademicSettings,
  FinanceSettings,
  BudgetAllocationSettings,
  PortalManagementSettings,
  NoticeSettings,
  PolicySettings,
  InventorySettings,
  NotificationSettings,
  BackupSettings,
  RoleAndAccessSettings,
  TimesheetSettings,
  SettingsOverview,
  ProfileSettings,
  PasswordSecuritySettings,
} from "./pages.js";

import { StudentProfileView } from "../students/index.js";
import AuditLogList from "../audit-logs/AuditLogList.jsx";
import { getUserFromStorage, useRoleAccess } from "../../config/access.jsx";
import { SetupWizardPage } from "../setup/index.js";
import { EmailHome, EmailModuleWorkspace } from "./email/index.js";
import SchedulerSettings from "./SchedulerSettings.jsx";
import { notifyApiError } from "../../services/apiErrors.js";
import { setGlobalCampusAddress } from "../../utils/globalAddress.js";

// Re-export all SVG icons following requested pattern
export * from "./settingIcons.jsx";

const legacySettingsPaths = {
  access: "role-access",
  security: "role-access",
  "class-syllabus": "syllabus",
};

const RoleGovernanceRedirect = () => <Navigate to="/settings/role-access" replace />;

export const MyProfileSettingRoute = (props) => {
  const authUser = useSelector((state) => state.auth?.user);
  const userRole = (authUser?.role || getUserFromStorage()?.role || "").toLowerCase().replace(/_/g, '-');
  if (userRole === 'student') {
    return <StudentProfileView authUser={authUser} />;
  }
  return <ProfileSettings {...props} />;
};

/**
 * Higher-order component wrapping individual setting page components
 * to inject shared settings state, props, and standard bottom save action.
 */
const withSettingsWrapper = (
  Component,
  { selfManaged = false, title = "" } = {}
) => {
  const WrappedSettingPage = (props) => {
    const context = useOutletContext() || {};
    const navigate = useNavigate();
    const location = useLocation();
    const mergedProps = { ...context, ...props };
    const { can } = useRoleAccess();
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
      setIsEditing(false);
    }, [location.pathname]);

    const canEdit = !selfManaged && can('UPDATE_SETTINGS') && !mergedProps.loadingInitial;

    const handleCancelEdit = () => {
      mergedProps.handleResetChanges?.();
      setIsEditing(false);
    };

    const handleSaveClick = async (e) => {
      const ok = await mergedProps.handleSubmit?.(e);
      if (ok) {
        setIsEditing(false);
      }
    };

    return (
      <div className="space-y-5">
        {/* Unified Subpage Header & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-color)]">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate("/settings")}
              className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:border-orange-500/40 text-[var(--text-primary)] font-bold text-xs transition shadow-sm cursor-pointer border border-[var(--border-color)]"
              title="Return to Settings Overview"
            >
              <ArrowLeft size={14} className="text-[var(--text-secondary)] group-hover:text-orange-500 group-hover:-translate-x-0.5 transition-all" />
              <span>Back to Settings</span>
            </button>

            <span className="text-[var(--border-color)] select-none">/</span>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
              <button
                type="button"
                onClick={() => navigate("/settings")}
                className="text-[var(--text-secondary)] hover:text-orange-500 font-semibold transition cursor-pointer shrink-0"
              >
                Settings
              </button>
              <ChevronRight size={12} className="text-[var(--text-secondary)] opacity-60 shrink-0" />
              <span className="font-extrabold text-[var(--text-primary)] truncate">
                {title}
              </span>
            </nav>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2 shrink-0">
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs shadow-sm shadow-orange-500/20 transition cursor-pointer"
                >
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
              ) : (
                <>
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-600 dark:text-orange-400">
                    Editing Mode
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={mergedProps.saving}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] hover:border-rose-500/40 text-[var(--text-primary)] font-bold text-xs transition cursor-pointer disabled:opacity-50"
                  >
                    <X size={13} />
                    <span>Cancel</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Setting Page Component Body */}
        {!selfManaged && mergedProps.loadingInitial ? (
          <FormSkeleton sections={2} fields={4} label={`Loading ${title || 'configuration'}…`} />
        ) : (
          <Component
            {...mergedProps}
            isEditing={selfManaged ? true : isEditing}
            canEdit={canEdit}
            onStartEdit={() => setIsEditing(true)}
            onNavigateToSyllabus={() => navigate("/settings/syllabus")}
          />
        )}

        {/* Standardized Bottom Save Bar — Visible only in Edit Mode */}
        {canEdit && isEditing && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/25 bg-[var(--surface-2)]/80 px-4 py-3.5 sm:px-5">
            <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <CheckCircle2 size={14} className="shrink-0 text-orange-500" aria-hidden="true" />
              <span>Changes sync across school headers, portals, and generated documents.</span>
            </p>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={handleCancelEdit}
                type="button"
                disabled={mergedProps.saving}
                className="inline-flex items-center gap-1.5 border border-[var(--border-color)] bg-[var(--surface-1)] hover:border-rose-500/40 disabled:opacity-50 text-[var(--text-primary)] font-bold py-2.5 px-4 rounded-xl text-xs transition cursor-pointer"
              >
                <X size={14} /> Cancel
              </button>
              <button
                onClick={handleSaveClick}
                type="button"
                disabled={mergedProps.saving}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60 text-white font-bold py-2.5 px-5 rounded-xl shadow-md shadow-orange-500/20 text-xs transition cursor-pointer"
              >
                {mergedProps.saving ? (
                  <SpinnerLoader size="xs" tone="white" text="Saving Changes..." />
                ) : (
                  <>
                    <Save size={14} /> Save Configuration
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  WrappedSettingPage.displayName = `SettingPage(${Component.displayName || Component.name || "Component"})`;
  return WrappedSettingPage;
};

/**
 * settingPageRoutes array matching requested architecture
 */
export const settingPageRoutes = [
  {
    path: "",
    index: true,
    Component: SettingsOverview,
    title: "Overview",
  },
  {
    path: "wizard",
    module: 'settings',
    Component: SetupWizardPage,
    title: "Initial Setup Wizard",
  },
  {
    path: "my-profile",
    module: 'profile',
    Component: MyProfileSettingRoute,
    title: "My Profile",
  },
  {
    path: "password-security",
    module: 'profile',
    Component: withSettingsWrapper(PasswordSecuritySettings, {
      selfManaged: true,
      title: "Password & Security",
    }),
    title: "Password & Security",
  },
  {
    path: "security-requests",
    module: 'profile',
    action: 'REVIEW_PASSWORD_REQUESTS',
    Component: withSettingsWrapper(PasswordSecuritySettings, {
      selfManaged: true,
      title: "Password & Security",
    }),
    title: "Password & Security",
  },
  {
    path: "profile",
    module: 'settings',
    Component: withSettingsWrapper(SchoolProfileSettings, {
      selfManaged: false,
      title: "School Profile & Identity",
    }),
    title: "School Profile & Identity",
  },
  {
    path: "school-profile",
    module: 'settings',
    Component: withSettingsWrapper(SchoolProfileSettings, {
      selfManaged: false,
      title: "School Profile & Identity",
    }),
    title: "School Profile & Identity",
  },
  {
    path: "session",
    module: 'sessions',
    Component: withSettingsWrapper(SessionManagementSettings, {
      selfManaged: true,
      title: "Academic Session & Calendar",
    }),
    title: "Academic Session & Calendar",
  },
  {
    path: "master-period",
    module: 'academics',
    Component: withSettingsWrapper(MasterPeriodSettings, {
      selfManaged: true,
      title: "Master Period & Bell Schedule",
    }),
    title: "Master Period & Bell Schedule",
  },
  {
    path: "class-timetable",
    module: 'academics',
    Component: withSettingsWrapper(ClassTimetableSettings, {
      selfManaged: true,
      title: "Class Timetable Builder",
    }),
    title: "Class Timetable Builder",
  },
  {
    path: "syllabus",
    module: 'syllabus',
    Component: withSettingsWrapper(ClassSyllabusSettings, {
      selfManaged: true,
      title: "Class Syllabus & Books",
    }),
    title: "Class Syllabus & Books",
  },
  {
    path: "academic",
    module: 'settings',
    Component: withSettingsWrapper(AcademicSettings, {
      selfManaged: false,
      title: "Academic & Grading Rules",
    }),
    title: "Academic & Grading Rules",
  },
  {
    path: "finance",
    module: 'settings',
    Component: withSettingsWrapper(FinanceSettings, {
      selfManaged: true,
      title: "Payment Configuration",
    }),
    title: "Payment Configuration",
  },
  {
    path: "payment-configuration",
    module: 'settings',
    Component: withSettingsWrapper(FinanceSettings, {
      selfManaged: true,
      title: "Payment Configuration",
    }),
    title: "Payment Configuration",
  },
  {
    path: "budget-allocation",
    module: 'budget',
    Component: withSettingsWrapper(BudgetAllocationSettings, {
      selfManaged: true,
      title: "Session Budget Allocation & Revisions",
    }),
    title: "Budget Allocation",
  },
  {
    path: "budget",
    module: 'budget',
    Component: withSettingsWrapper(BudgetAllocationSettings, {
      selfManaged: true,
      title: "Session Budget Allocation & Revisions",
    }),
    title: "Budget Allocation",
  },
  {
    path: "portal",
    module: 'portal',
    Component: withSettingsWrapper(PortalManagementSettings, {
      selfManaged: true,
      title: "Public School Portal",
    }),
    title: "Public School Portal",
  },
  {
    path: "notice",
    module: 'notifications',
    Component: withSettingsWrapper(NoticeSettings, {
      selfManaged: true,
      title: "Notice Board & Bulletins",
    }),
    title: "Notice Board & Bulletins",
  },
  {
    path: "policy",
    module: 'settings',
    Component: withSettingsWrapper(PolicySettings, {
      selfManaged: false,
      title: "Staff & HR Policies",
    }),
    title: "Staff & HR Policies",
  },
  {
    path: "hr",
    module: 'settings',
    Component: withSettingsWrapper(PolicySettings, {
      selfManaged: false,
      title: "Staff & HR Policies",
    }),
    title: "Staff & HR Policies",
  },
  {
    path: "inventory",
    module: 'settings',
    Component: withSettingsWrapper(InventorySettings, {
      selfManaged: false,
      title: "Inventory Control",
    }),
    title: "Inventory Control",
  },
  {
    path: "email",
    module: "settings",
    action: "UPDATE_SETTINGS",
    Component: withSettingsWrapper(EmailHome, { selfManaged: true, title: "Email Studio" }),
    title: "Email Studio",
  },
  {
    path: "email/:moduleSlug",
    module: "settings",
    action: "UPDATE_SETTINGS",
    Component: withSettingsWrapper(EmailModuleWorkspace, { selfManaged: true, title: "Email Module Configuration" }),
    title: "Email Module Configuration",
  },
  {
    path: "email-configuration",
    module: "settings",
    action: "UPDATE_SETTINGS",
    Component: withSettingsWrapper(EmailHome, { selfManaged: true, title: "Email Studio" }),
    title: "Email Studio",
  },
  {
    path: "email-configuration/:moduleSlug",
    module: "settings",
    action: "UPDATE_SETTINGS",
    Component: withSettingsWrapper(EmailModuleWorkspace, { selfManaged: true, title: "Email Module Configuration" }),
    title: "Email Module Configuration",
  },
  {
    path: "notifications",
    module: 'settings',
    Component: withSettingsWrapper(NotificationSettings, {
      selfManaged: false,
      title: "Notifications & Alerts",
    }),
    title: "Notifications & Alerts",
  },
  {
    path: "scheduler",
    module: 'settings',
    action: 'UPDATE_SETTINGS',
    Component: withSettingsWrapper(SchedulerSettings, {
      selfManaged: true,
      title: "Scheduler Settings",
    }),
    title: "Scheduler Settings",
  },
  {
    path: "backup",
    module: 'settings',
    Component: withSettingsWrapper(BackupSettings, {
      selfManaged: false,
      title: "System Backup & Data",
    }),
    title: "System Backup & Data",
  },
  {
    path: "role-access",
    module: 'role-access',
    Component: withSettingsWrapper(RoleAndAccessSettings, {
      selfManaged: true,
      title: "Role & Permission Governance",
    }),
    title: "Role & Permission Governance",
  },
  {
    path: "audit-logs",
    module: 'audit-logs',
    action: 'VIEW_AUDIT_LOGS',
    Component: withSettingsWrapper(AuditLogList, {
      selfManaged: true,
      title: "Security Audit Logs",
    }),
    title: "Security Audit Logs",
  },
  { path: "access", Component: RoleGovernanceRedirect },
  { path: "security", Component: RoleGovernanceRedirect },
  {
    path: "timesheet",
    module: 'settings',
    Component: withSettingsWrapper(TimesheetSettings, {
      selfManaged: false,
      title: "Staff Timesheets",
    }),
    title: "Staff Timesheets",
  },
];

/**
 * Settings Main Layout Component
 */
const Settings = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const outlet = useOutlet();
  const { updateBranding } = useSchoolBranding();


  const { hasModule } = useRoleAccess();
  const canReadSettings = hasModule("settings");
  const [settings, setSettings] = useState({});
  const [savedSettings, setSavedSettings] = useState({});
  const [isSaving, setSaving] = useState(false);
  const [isLoadingInitial, setLoadingInitial] = useState(true);

  // Backward compatibility: redirect query param ?tab=XYZ only on the bare /settings index route
  useEffect(() => {
    if (outlet) return;
    const tabFromUrl = searchParams.get("tab");
    if (tabFromUrl) {
      const targetPath = Object.hasOwn(legacySettingsPaths, tabFromUrl)
        ? legacySettingsPaths[tabFromUrl]
        : tabFromUrl;
      navigate(`/settings/${targetPath}`, { replace: true });
    }
  }, [outlet, searchParams, navigate]);

  // Load initial settings and synchronize school branding
  const refreshSettings = useCallback(() => {
    if (!canReadSettings) {
      setLoadingInitial(false);
      return;
    }
    setLoadingInitial(true);
    api
      .get("/erp/settings")
      .then((res) => {
        if (res.data?.settings) {
          const s = res.data.settings;
          setSettings((prev) => ({ ...prev, ...s }));
          setSavedSettings((prev) => ({ ...prev, ...s }));
          const campus = setGlobalCampusAddress(s);
          updateBranding({
            schoolName: s.schoolName,
            schoolLogo: s.companyLogo || s.schoolLogo || "",
            schoolMotto: s.schoolMotto,
            schoolAddress: campus?.label || "",
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoadingInitial(false));
  }, [canReadSettings, updateBranding]);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);



  const handleResetChanges = useCallback(() => {
    setSettings(savedSettings);
    const campus = setGlobalCampusAddress(savedSettings);
    updateBranding({
      schoolName: savedSettings.schoolName,
      schoolLogo: savedSettings.companyLogo || savedSettings.schoolLogo || "",
      schoolMotto: savedSettings.schoolMotto,
      schoolAddress: campus?.label || "",
    });
  }, [savedSettings, updateBranding]);

  // Global change handler for input controls
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }, []);

  // Global submit handler for standard configuration subpages
  const handleSubmit = useCallback(
    async (e) => {
      if (e && e.preventDefault) e.preventDefault();

      const pathname = location.pathname.toLowerCase();
      if (
        pathname.includes("/profile") ||
        pathname.includes("/school-profile")
      ) {
        const missing = [];
        if (!settings.schoolName?.trim()) missing.push("School Name");
        if (!settings.contactEmail?.trim()) missing.push("Email Address");
        if (!settings.schoolPhone?.trim()) missing.push("Phone Number");
        if (!settings.addressLine1?.trim()) missing.push("Address Line 1");
        if (!settings.city?.trim()) missing.push("City");
        if (!settings.state?.trim()) missing.push("State/Province");
        if (!settings.country?.trim()) missing.push("Country");
        if (!settings.postalCode?.trim()) missing.push("Postal Code");

        if (missing.length > 0) {
          toast.error(
            `Please fill mandatory fields: ${missing.slice(0, 3).join(", ")}${
              missing.length > 3 ? ` (+${missing.length - 3} more)` : ""
            }`
          );
          return false;
        }
      }

      if (pathname.includes("/academic")) {
        const passVal = settings.defaultPassingPercentage;
        if (passVal !== "" && passVal !== null && passVal !== undefined) {
          const num = Number(passVal);
          if (!Number.isFinite(num) || num < 0 || num > 100) {
            toast.error("Default Passing Percentage must be between 0% and 100%.");
            return false;
          }
        }
        const gpaVal = settings.gradePointScale;
        if (gpaVal !== "" && gpaVal !== null && gpaVal !== undefined) {
          const num = Number(gpaVal);
          if (!Number.isFinite(num) || num < 1 || num > 10) {
            toast.error("Grade Point Scale (GPA) must be between 1 and 10.");
            return false;
          }
        }
      }

      setSaving(true);
      try {
        const {
          _id,
          __v,
          createdAt,
          updatedAt,
          portalSettings,
          defaultDocumentTemplates,
          ...cleanSettings
        } = settings;

        const res = await api.put("/erp/settings", cleanSettings);
        if (res.data?.success === false) return false;
        toast.success(res.data?.message || "Settings saved successfully!");

        if (res.data?.settings) {
          setSettings((prev) => ({ ...prev, ...res.data.settings }));
          setSavedSettings((prev) => ({ ...prev, ...res.data.settings }));
          const campus = setGlobalCampusAddress(res.data.settings);
          updateBranding({
            schoolName: res.data.settings.schoolName,
            schoolLogo:
              res.data.settings.companyLogo ||
              res.data.settings.schoolLogo ||
              "",
            schoolMotto: res.data.settings.schoolMotto,
            schoolAddress: campus?.label || "",
          });
        } else {
          setSavedSettings(settings);
        }
        return true;
      } catch (err) {
        notifyApiError(err, "Failed to save settings.");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [location.pathname, settings, updateBranding]
  );

  const outletContext = {
    settings,
    setSettings,
    handleChange,
    handleSubmit,
    handleResetChanges,
    saving: isSaving,
    loadingInitial: isLoadingInitial,
    refreshSettings,
  };

  return (
    <div className="p-3.5 sm:p-5 min-h-full bg-[var(--surface-1)] border border-[var(--border-color)] rounded-2xl shadow-sm space-y-5">
      {outlet ? <Outlet context={outletContext} /> : <SettingsOverview />}
    </div>
  );
};

export default memo(Settings);
