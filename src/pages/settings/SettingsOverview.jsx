import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  Search,
  User,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Bot,
  MoreHorizontal,
  Check,
  X,
} from "lucide-react";
import api from "../../services/api.js";
import { updateUserProfile } from "../../store/slices/authSlice.js";
import { getUserFromStorage, useRoleAccess } from "../../config/access.jsx";
import { getStudents, getStudentById } from "../../services/studentService.js";
import useSetupWizard from "../../hooks/useSetupWizard.js";
import { useAcademicSession } from "../../context/AcademicSessionContext.jsx";
import { SetupWizardModal } from "../setup/index.js";
import SettingsCard from "./SettingsCard";
import {
  schoolSVG,
  periodSVG,
  timetableSVG,
  sessionSVG,
  syllabusSVG,
  academicSVG,
  studentSVG,
  teacherSVG,
  financeSVG,
  portalSVG,
  noticeSVG,
  policySVG,
  inventorySVG,
  securitySVG,
  notificationSVG,
  backupSVG,
  profileSVG,
} from "./settingIcons";
import { Input } from '../../components/ui/FormControls.jsx';
import { Skeleton } from '../../components/ui/Loader.jsx';

// Helper to resolve absolute or relative image URLs
const resolveImageUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const clean = url.trim().replace(/\\/g, "/");
  if (!clean) return "";

  if (
    clean.startsWith("http://") ||
    clean.startsWith("https://") ||
    clean.startsWith("data:") ||
    clean.startsWith("blob:")
  ) {
    return clean;
  }

  if (clean.startsWith("/uploads/") || clean.startsWith("uploads/")) {
    const norm = clean.startsWith("/") ? clean : `/${clean}`;
    return `http://localhost:5000${norm}`;
  }

  // S3 key or file ID redirect through backend stream/presign endpoint
  return `http://localhost:5000/api/v1/students/file/${clean}?redirect=true`;
};

export const SETTINGS_ITEMS = [
  {
    path: "profile",
    priority: 1,
    category: "institution",
    label: "School Profile & Identity",
    icon: () => schoolSVG,
    badge: "Core Setup",
    description:
      "Institutional identity, contact information, postal address, affiliation numbers, logos, and banners.",
  },
  {
    path: "session",
    priority: 2,
    category: "academic",
    label: "Academic Session & Calendar",
    icon: () => sessionSVG,
    stepBadge: "Core Setup",
    stepNum: 1,
    description:
      "Set academic year start/end dates, activate the current session, and run bulk whole-school class promotions.",
  },
  {
    path: "master-period",
    priority: 3,
    category: "academic",
    label: "Master Period & Bell Schedule",
    icon: () => periodSVG,
    stepBadge: "Period Slots",
    stepNum: 2,
    description:
      "Define daily period structure — school timings, bell intervals, Regular & Exam timetable slots inherited by all classes.",
  },
  {
    path: "class-timetable",
    priority: 4,
    category: "academic",
    label: "Class Timetable Builder",
    icon: () => timetableSVG,
    stepBadge: "Timetable",
    stepNum: 3,
    description:
      "Assign subjects and teachers to each class period slot per class-section — with real-time teacher conflict detection.",
  },
  {
    path: "academic",
    priority: 5,
    category: "academic",
    label: "Academic & Grading Rules",
    icon: () => academicSVG,
    badge: "Grading Scale",
    description:
      "Default passing percentage, GPA grading scale (4.0/10.0), and examination grade distribution analytics.",
  },
  {
    path: "finance",
    priority: 6,
    category: "operations",
    label: "Payment Configuration",
    icon: () => financeSVG,
    badge: "4-Tab Fee Engine",
    description:
      "Configure class-wise school fees, zone/distance/vehicle transport fares, hostel room tariffs, custom fee heads, and billing policies.",
  },
  {
    path: "budget-allocation",
    priority: 6.5,
    category: "operations",
    label: "Session Budget Allocation",
    icon: () => financeSVG,
    badge: "Budget Control",
    description:
      "Session-wise operational caps for staff salary, school equipment, and buffer with revised budget logs.",
  },
  {
    path: "teacher",
    priority: 7,
    category: "operations",
    label: "Faculty & Staff",
    icon: () => teacherSVG,
    description:
      "Automated teacher employee ID series, prefix rules, and class staffing allocation limits.",
  },
  {
    path: "syllabus",
    priority: 8,
    category: "academic",
    label: "Class Syllabus & Books",
    badge: "Curriculum Core",
    icon: () => syllabusSVG,
    description:
      "Define class-wise curriculum, subjects, prescribed textbooks, full marks, and pass marks.",
  },
  {
    path: "policy",
    priority: 9,
    category: "operations",
    label: "Staff & HR Policies",
    icon: () => policySVG,
    description:
      "Staff timesheet cycles, overtime multipliers, minimum attendance requirement, and annual leave quotas.",
  },
  {
    path: "inventory",
    priority: 10,
    category: "operations",
    label: "Inventory Control",
    icon: () => inventorySVG,
    description:
      "Stock movements tracking, low stock reorder alerts, threshold counts, and barcode scanning support.",
  },
  {
    path: "portal",
    priority: 11,
    category: "portal",
    label: "Public School Portal",
    icon: () => portalSVG,
    badge: "Public Website",
    description:
      "Standalone school website builder, hero banners, director/principal messages, facilities, and contact details.",
  },
  {
    path: "notice",
    priority: 12,
    category: "portal",
    label: "Notice Board & Bulletins",
    icon: () => noticeSVG,
    description:
      "Publish official school notices, news announcements, urgent circulars, and institutional bulletins.",
  },
  {
    path: "role-access",
    priority: 13.5,
    category: "system",
    label: "Role & Permission Governance",
    icon: () => securitySVG,
    badge: "RBAC Hub",
    description:
      "Manage shared module access, actions, and leave review scope for each role.",
  },
  {
    path: "audit-logs",
    priority: 13.7,
    category: "system",
    label: "Security Audit Logs",
    icon: () => securitySVG,
    badge: "Audit Trail",
    description:
      "Inspect security logs, user actions, record mutations, and system-wide administrative activity.",
  },
  {
    path: "email-configuration",
    priority: 14,
    category: "system",
    label: "Email Configuration",
    icon: () => notificationSVG,
    description: "Edit school email templates, choose sending events, and send a test email.",
  },
  {
    path: "notifications",
    priority: 14,
    category: "system",
    label: "Notifications & Alerts",
    icon: () => notificationSVG,
    description:
      "Multi-channel institutional messaging: SMTP email alerts, SMS gateway integration, and browser push notices.",
  },
  {
    path: "backup",
    priority: 15,
    category: "system",
    label: "System Backup & Data",
    icon: () => backupSVG,
    description:
      "Automated cloud database snapshots, backup frequency schedules, and disaster recovery configurations.",
  },
  {
    path: "my-profile",
    priority: 16,
    category: "account",
    label: "My Profile & Credentials",
    icon: () => profileSVG,
    badge: "Personal",
    description:
      "View your user profile details, employee identification, update profile picture, and change or reset password.",
  },
  {
    path: "password-security",
    priority: 17,
    category: "account",
    label: "My Password & Security",
    icon: () => securitySVG,
    badge: "Security",
    description:
      "Send password change requests to the Super Admin, write notes, track approval status, and inspect security history.",
  },
];

export const CATEGORIES = [
  { id: "all", label: "All Settings", shortLabel: "All" },
  { id: "account", label: "My Account", shortLabel: "Account" },
  { id: "institution", label: "School Identity", shortLabel: "School" },
  { id: "academic", label: "Academic & Schedules", shortLabel: "Academic" },
  { id: "operations", label: "Operations & HR", shortLabel: "Operations" },
  { id: "portal", label: "Portal & Notices", shortLabel: "Portal" },
  { id: "system", label: "Security & System", shortLabel: "System" },
];

const SettingsOverview = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user: authUser } = useSelector((state) => state.auth);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("all");
  const [isMobileCatMenuOpen, setMobileCatMenuOpen] = useState(false);
  const mobileCatRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (mobileCatRef.current && !mobileCatRef.current.contains(e.target)) {
        setMobileCatMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const primaryCategories = CATEGORIES.slice(0, 3);
  const overflowCategories = CATEGORIES.slice(3);
  const isOverflowCategoryActive = overflowCategories.some(
    (c) => c.id === activeCategoryFilter
  );
  const activeOverflowCat = overflowCategories.find(
    (c) => c.id === activeCategoryFilter
  );

  const userRole = (authUser?.role || getUserFromStorage()?.role || "")
    .toLowerCase()
    .replace(/_/g, "-");
  const isStudent = userRole === "student";
  const { hasModule, can, policy } = useRoleAccess();
  const canSetupSettings = Boolean(policy && !isStudent && hasModule("settings"));
  const canReadSessions = Boolean(policy && !isStudent && hasModule("sessions"));
  const wizard = useSetupWizard(canSetupSettings);
  const [isWizardModalOpen, setWizardModalOpen] = useState(false);
  const [wizardModalMode, setWizardModalMode] = useState("manual");

  // ── Academic Setup live state (for the progress banner) ──
  const [activeSession, setActiveSession] = useState(null);
  const [isSetupLoading, setSetupLoading] = useState(true);

  useEffect(() => {
    if (!canReadSessions) {
      setSetupLoading(false);
      return;
    }
    const fetchSetupState = async () => {
      try {
        // Try the fast /active endpoint first, fall back to full list
        const res =
          (await api.get("/sessions/active").catch(() => null)) ||
          (await api.get("/sessions").catch(() => null));
        const session =
          res?.data?.session ||
          (res?.data?.sessions || []).find((s) => s.isCurrent) ||
          null;
        setActiveSession(session);
      } catch (_) {
        // non-critical — banner is cosmetic
      } finally {
        setSetupLoading(false);
      }
    };
    fetchSetupState();
  }, [canReadSessions]);

  // Derive step completion from active session metadata
  const { schoolClasses } = useAcademicSession();
  const step1Done = Boolean(activeSession && schoolClasses.classRange);
  const step2Done = !!activeSession?.hasMasterSchedule;
  const step3Done = (activeSession?.timetableCount || 0) > 0;

  const userFromStorage = getUserFromStorage();
  const initialPhoto =
    authUser?.photo ||
    authUser?.avatar ||
    authUser?.imagesRef?.img ||
    authUser?.photoUrl ||
    userFromStorage?.photo ||
    userFromStorage?.avatar ||
    userFromStorage?.imagesRef?.img ||
    "";

  const [userPhoto, setUserPhoto] = useState(initialPhoto);
  const [hasPhotoError, setPhotoError] = useState(false);

  useEffect(() => {
    const current =
      authUser?.photo || authUser?.avatar || authUser?.imagesRef?.img || "";
    if (current) {
      setUserPhoto(current);
      setPhotoError(false);
    }
  }, [authUser?.photo, authUser?.avatar, authUser?.imagesRef?.img]);

  useEffect(() => {
    if (!policy || !hasModule("profile")) {
      return undefined;
    }
    let active = true;
    const canReadStudents = hasModule("students");
    const fetchFreshPhoto = async () => {
      try {
        let resolved = "";

        // 1. Fetch by profile me / userId (works for all roles including student)
        try {
          const res = await api.get(
            `/profile/${authUser?._id || authUser?.id || "me"}`
          );
          const p = res.data?.profile;
          resolved = p?.avatar || p?.photo || p?.imagesRef?.img || "";
        } catch (e) {}

        // 2. If student and has profileId, fetch student by id
        const targetProfileId =
          authUser?.profileId || userFromStorage?.profileId;
        if (!resolved && isStudent && canReadStudents && targetProfileId) {
          try {
            const sRes = await getStudentById(targetProfileId);
            const std = sRes?.student || sRes?.data || sRes;
            resolved =
              std?.photo ||
              std?.imagesRef?.img ||
              std?.avatar ||
              (std?.imagesRef?.id ? std.imagesRef.id : "");
          } catch (e) {}
        }

        // 3. Fallback: getStudents (only when role has students module access)
        if (!resolved && isStudent && canReadStudents) {
          try {
            const sRes = await getStudents({ limit: 10 });
            const list =
              Array.isArray(sRes?.students) && sRes.students.length > 0
                ? sRes.students
                : Array.isArray(sRes?.data)
                  ? sRes.data
                  : [];

            const matched =
              list.find(
                (s) =>
                  (s.email &&
                    authUser?.email &&
                    s.email.toLowerCase() === authUser.email.toLowerCase()) ||
                  (s.admissionNumber &&
                    authUser?.admissionNumber &&
                    s.admissionNumber === authUser.admissionNumber)
              ) || list[0];

            if (matched) {
              resolved =
                matched.photo ||
                matched.imagesRef?.img ||
                matched.avatar ||
                (matched.imagesRef?.id ? matched.imagesRef.id : "");
            }
          } catch (e) {}
        }

        if (resolved && active) {
          setUserPhoto(resolved);
          setPhotoError(false);
          dispatch(updateUserProfile({ avatar: resolved, photo: resolved }));
          try {
            const stored = JSON.parse(localStorage.getItem("user") || "{}");
            localStorage.setItem(
              "user",
              JSON.stringify({ ...stored, avatar: resolved, photo: resolved })
            );
          } catch (_) {}
        }
      } catch (e) {
        console.warn("Could not fetch fresh user photo:", e);
      }
    };

    fetchFreshPhoto();
    return () => {
      active = false;
    };
  }, [authUser?._id, authUser?.profileId, authUser?.email, isStudent]);

  const studentAllowedPaths = ["profile", "password-security", "my-profile"];

  const filteredItems = SETTINGS_ITEMS.filter((item) => {
    const module = {
      'my-profile': 'profile', 'password-security': 'profile', session: 'sessions',
      'master-period': 'academics', 'class-timetable': 'academics', syllabus: 'syllabus',
      'budget-allocation': 'budget', portal: 'portal', notice: 'notifications',
      'role-access': 'role-access', 'audit-logs': 'audit-logs',
    }[item.path] || 'settings';
    if (!hasModule(module) || (isStudent && !studentAllowedPaths.includes(item.path))) {
      return false;
    }
    if (item.path === "finance" && !hasModule("fees")) {
      return false;
    }
    if (item.path === "email-configuration" && !can("UPDATE_SETTINGS")) return false;
    if (item.path === "audit-logs" && !can("VIEW_AUDIT_LOGS")) {
      return false;
    }
    if (
      item.path === "notice" &&
      !(
        can("CREATE_NOTIFICATION") ||
        can("EDIT_NOTICE") ||
        can("DELETE_NOTICE") ||
        can("MANAGE_ALL_NOTICES")
      )
    ) {
      return false;
    }
    if (
      activeCategoryFilter !== "all" &&
      item.category !== activeCategoryFilter
    ) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.label.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      (item.badge && item.badge.toLowerCase().includes(query)) ||
      (item.stepBadge && item.stepBadge.toLowerCase().includes(query)) ||
      `priority ${item.priority}`.includes(query) ||
      `p${item.priority}`.includes(query) ||
      item.path.toLowerCase().includes(query)
    );
  }).sort((a, b) => (a.priority || 99) - (b.priority || 99));

  // Determine stepDone per item from live session and wizard state
  const profileDone = wizard.steps.find(
    (s) => s.key === "schoolProfile"
  )?.complete;
  const academicRulesDone = wizard.steps.find(
    (s) => s.key === "academicRules"
  )?.complete;
  const financePoliciesDone = wizard.steps.find(
    (s) => s.key === "financePolicies"
  )?.complete;

  const getStepDone = (item) => {
    if (item.path === "profile") return profileDone;
    if (item.path === "session") return step1Done;
    if (item.path === "master-period") return step2Done;
    if (item.path === "class-timetable") return step3Done;
    if (item.path === "academic") return academicRulesDone;
    if (item.path === "finance") return financePoliciesDone;
    return false;
  };

  // Determine next incomplete step for CTA
  const nextStep = !step1Done
    ? { label: "Set up Academic Session", path: "/settings/session", num: 1 }
    : !step2Done
      ? {
          label: "Configure Master Bell Schedule",
          path: "/settings/master-period",
          num: 2,
        }
      : !step3Done
        ? {
            label: "Build Class Timetables",
            path: "/settings/class-timetable",
            num: 3,
          }
        : null;

  // Show academic banner when academic category is visible
  const showAcademicBanner =
    !isStudent &&
    !isSetupLoading &&
    (activeCategoryFilter === "all" || activeCategoryFilter === "academic") &&
    !searchQuery.trim();

  const handleWizardModalOpenChange = () => {
    setWizardModalOpen(false);
    wizard.refreshStatus();
  };

  const handleWizardModalModeChange = () => {
    setWizardModalMode("ai");
    setWizardModalOpen(true);
  };

  const handleWizardModalModeChange2 = () => {
    setWizardModalMode("manual");
    setWizardModalOpen(true);
  };

  const handleSearchQueryChange = () => {
    setSearchQuery("");
    setActiveCategoryFilter("all");
  };

  return (
    <div className="space-y-4">
      {/* My Profile Quick-Access Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#181716] via-[#24160C] to-[#1A130D] p-3.5 sm:p-5 text-white shadow-md border border-orange-500/20">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {userPhoto && !hasPhotoError ? (
              <img
                key={userPhoto}
                src={resolveImageUrl(userPhoto)}
                alt={authUser?.name || "User"}
                className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl object-cover ring-2 ring-orange-500/40 shadow-md shrink-0"
                onError={() => setPhotoError(true)}
              />
            ) : (
              <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-sm sm:text-base font-black text-white ring-2 ring-orange-500/30 shadow-md shrink-0">
                {(authUser?.name || authUser?.username || "U")
                  .trim()
                  .split(/\s+/)
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase() || "US"}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate max-w-[150px] sm:max-w-none">
                  {authUser?.name || authUser?.username || "Administrator"}
                </h3>
                <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-400/30 shrink-0">
                  {authUser?.role || "Super Admin"}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-stone-300 mt-0.5 truncate max-w-[200px] sm:max-w-md">
                {authUser?.email ||
                  "Manage your personal profile & credentials"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/settings/my-profile")}
            className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs shadow-sm shadow-orange-500/25 transition shrink-0 cursor-pointer"
          >
            <User size={13} className="shrink-0" />
            <span className="hidden min-[380px]:inline">My Profile</span>
            <ChevronRight size={13} className="shrink-0" />
          </button>
        </div>
      </div>

      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            System Settings
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
            Configure school profile, academic grading standards, curricula, fee
            policies, and security controls.
          </p>
        </div>

        {/* Quick Search */}
        <div className="relative w-full md:w-auto md:min-w-[280px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings (e.g. syllabus, fees, 2FA, Priority 3)..."
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-9 py-2 sm:py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs: Desktop full row, Mobile three-dot menu */}
      {/* Desktop view */}
      <div className="hidden sm:flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategoryFilter(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap border cursor-pointer ${
              activeCategoryFilter === cat.id
                ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-transparent shadow-xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Mobile view with Three-Dot Overflow */}
      <div
        className="flex sm:hidden items-center justify-between gap-1.5 relative"
        ref={mobileCatRef}
      >
        <div className="flex items-center gap-1 flex-1 min-w-0">
          {primaryCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategoryFilter(cat.id)}
              className={`flex-1 min-w-0 py-1.5 px-2 rounded-xl text-xs font-bold transition text-center truncate border ${
                activeCategoryFilter === cat.id
                  ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-transparent shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80"
              }`}
            >
              <span className="truncate">{cat.shortLabel || cat.label}</span>
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMobileCatMenuOpen((prev) => !prev)}
            className={`flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
              isOverflowCategoryActive
                ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-transparent shadow-xs"
                : isMobileCatMenuOpen
                  ? "border-orange-400 bg-orange-500/10 text-orange-600 dark:text-orange-400"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80"
            }`}
            aria-expanded={isMobileCatMenuOpen}
            aria-label="More categories"
          >
            {isOverflowCategoryActive && activeOverflowCat ? (
              <>
                <span className="max-w-[70px] truncate">
                  {activeOverflowCat.shortLabel || activeOverflowCat.label}
                </span>
                <MoreHorizontal size={13} className="shrink-0 opacity-80" />
              </>
            ) : (
              <>
                <MoreHorizontal size={14} className="shrink-0" />
                <span className="text-[11px] font-bold">More</span>
              </>
            )}
          </button>

          {/* Dropdown Menu */}
          {isMobileCatMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 p-1.5 space-y-1 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  More Categories
                </span>
                <span className="text-[9px] font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded-full">
                  {overflowCategories.length} categories
                </span>
              </div>
              {overflowCategories.map((cat) => {
                const isActive = activeCategoryFilter === cat.id;
                const handleActiveCategoryFilterChange = () => {
                  setActiveCategoryFilter(cat.id);
                  setMobileCatMenuOpen(false);
                };

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={handleActiveCategoryFilterChange}
                    className={`flex w-full items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow-xs"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{cat.label}</span>
                    {isActive && (
                      <Check size={14} className="text-white shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Foundational Setup & Priority Hub */}
      {!isStudent && !searchQuery.trim() && (
        <div className="rounded-2xl border border-orange-200/70 dark:border-orange-900/40 bg-gradient-to-br from-orange-50/70 via-stone-50/50 to-amber-50/40 dark:from-stone-900/90 dark:via-stone-900 dark:to-orange-950/20 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 text-[10px] font-black uppercase rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs">
                  Initial Setup Wizard
                </span>
                <span className="text-xs font-bold text-orange-700 dark:text-orange-400">
                  2 Core Steps • Priority Settings Indexed Below
                </span>
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                Configure School Profile (P1) & Academic Year (P2) via the
                wizard, or manage all Priority 1–6 settings below.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleWizardModalModeChange}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-stone-800 border border-orange-200 dark:border-orange-800/60 text-orange-700 dark:text-orange-300 font-bold text-xs hover:bg-orange-50 dark:hover:bg-orange-950/40 shadow-xs transition cursor-pointer"
              >
                <Bot size={14} className="text-orange-500" />
                <span>✨ AI Setup</span>
              </button>
              <button
                type="button"
                onClick={handleWizardModalModeChange2}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs shadow-sm shadow-orange-500/20 transition cursor-pointer"
              >
                <Sparkles size={14} />
                <span>2-Step Wizard</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Priority setup quick-access pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
            {[
              {
                num: 1,
                key: "profile",
                label: "School Profile",
                path: "/settings/profile",
              },
              {
                num: 2,
                key: "session",
                label: "Academic Year",
                path: "/settings/session",
              },
              {
                num: 3,
                key: "master-period",
                label: "Bell Schedule",
                path: "/settings/master-period",
              },
              {
                num: 4,
                key: "class-timetable",
                label: "Timetables",
                path: "/settings/class-timetable",
              },
              {
                num: 5,
                key: "academic",
                label: "Academic Rules",
                path: "/settings/academic",
              },
              {
                num: 6,
                key: "finance",
                label: "Fee Policies",
                path: "/settings/finance",
              },
            ].map((s) => {
              const isDone =
                s.key === "profile"
                  ? profileDone
                  : s.key === "session"
                    ? step1Done
                    : s.key === "master-period"
                      ? step2Done
                      : s.key === "class-timetable"
                        ? step3Done
                        : s.key === "academic"
                          ? academicRulesDone
                          : financePoliciesDone;

              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => navigate(s.path)}
                  className={`flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isDone
                      ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60 hover:border-emerald-500"
                      : "bg-white/80 dark:bg-stone-800/60 border-stone-200 dark:border-stone-800 hover:border-orange-300 dark:hover:border-orange-800"
                  }`}
                >
                  {isSetupLoading ? (
                    <Skeleton className="w-5 h-5" circle accent />
                  ) : (
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                        isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold"
                      }`}
                    >
                      {isDone ? "✓" : `P${s.num}`}
                    </div>
                  )}
                  <span
                    className={`text-[11px] font-bold truncate ${
                      isDone
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-stone-700 dark:text-stone-300"
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Settings Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredItems.map((item) => {
          let label = item.label;

          if (
            item.path === "password-security" &&
            (can("REVIEW_PASSWORD_REQUESTS") || can("DIRECT_PASSWORD_RESET"))
          ) {
            label = "Password Requests & Security";
          }

          const stepDone = getStepDone(item);

          return (
            <SettingsCard
              key={item.path}
              icon={item.icon}
              title={label}
              stepDone={stepDone}
              onClick={() => navigate(`/settings/${item.path}`)}
            />
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="font-semibold text-sm text-slate-500 dark:text-slate-400">
            No settings found matching &quot;{searchQuery}&quot;
          </p>
          <button
            type="button"
            onClick={handleSearchQueryChange}
            className="mt-2 text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
          >
            Reset search & filters
          </button>
        </div>
      )}

      {/* ── Initial ERP Setup Wizard Modal ── */}
      <SetupWizardModal
        isOpen={isWizardModalOpen}
        initialMode={wizardModalMode}
        onClose={() => setWizardModalOpen(false)}
        onComplete={handleWizardModalOpenChange}
      />
    </div>
  );
};

export default SettingsOverview;
