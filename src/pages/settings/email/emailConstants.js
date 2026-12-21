import {
  Activity,
  Bell,
  BookOpen,
  Cake,
  CalendarCheck,
  FileText,
  GraduationCap,
  KeyRound,
  Layout,
  Mail,
  Megaphone,
  Palette,
  Receipt,
  Send,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

export const EMAIL_API_ENDPOINT = "/erp/settings/email";

export const MODULE_ICONS = {
  verification: KeyRound,
  feeReminder: Wallet,
  fees: Receipt,
  notices: Megaphone,
  exams: BookOpen,
  results: GraduationCap,
  teachers: Users,
  custom: Mail,
  attendance: CalendarCheck,
  leave: FileText,
  security: ShieldCheck,
  birthday: Cake,
};

export const MODULE_SLUGS = {
  verification: "student-verification",
  feeReminder: "fee-reminder",
  fees: "fee-transactions",
  notices: "notices",
  exams: "exams",
  results: "results",
  teachers: "teachers",
  custom: "custom",
  attendance: "attendance",
  leave: "leave",
  security: "security",
  birthday: "birthday",
};

const SLUG_ALIASES = {
  "student-verification": "verification",
  verification: "verification",
  "fee-reminder": "feeReminder",
  feereminder: "feeReminder",
  feeconfigure: "feeReminder",
  "fee-configure": "feeReminder",
  "fee-transactions": "fees",
  feetransactions: "fees",
  fees: "fees",
  notices: "notices",
  "notice-board": "notices",
  exams: "exams",
  results: "results",
  teachers: "teachers",
  custom: "custom",
  attendance: "attendance",
  leave: "leave",
  security: "security",
  birthday: "birthday",
  "birthday-wishes": "birthday",
};

export function moduleSlugFor(typeId) {
  return MODULE_SLUGS[typeId] || String(typeId || "custom");
}

export function resolveModuleIdFromSlug(slug = "") {
  const clean = String(slug || "").trim().toLowerCase();
  if (SLUG_ALIASES[clean]) return SLUG_ALIASES[clean];
  return Object.keys(MODULE_SLUGS).find((key) => key.toLowerCase() === clean) || null;
}

export const MODULE_DESCRIPTIONS = {
  verification: "6-digit student email verification OTP passcodes.",
  feeReminder: "Automated due date reminders and overdue fee alerts.",
  fees: "Fee payment receipts, confirmations, and cheque alerts.",
  notices: "School circulars, urgent announcements, and scheduled bulletins.",
  exams: "Examination timetables, reporting times, and admit notices.",
  results: "Term result publications and student report card alerts.",
  teachers: "Faculty memos, meeting invitations, and staff notices.",
  custom: "General announcements, invitations, and custom school emails.",
  attendance: "Student and staff absence or late arrival alerts.",
  leave: "Leave request submissions, approvals, rejections, and syncs.",
  security: "Password change alerts, reset requests, and security notices.",
  birthday: "Automated birthday wish emails for students, teachers, and staff.",
};

export const TEMPLATE_COPY_FIELDS = [
  ["subject", "Subject"],
  ["heading", "Heading"],
  ["body", "Message body"],
  ["button", "Portal button"],
  ["footer", "Signature / footer"],
];

export const HOME_TABS = [
  ["overview", "Overview", Layout],
  ["branding", "Logo & Sender", Palette],
  ["compose", "Compose & Send", Send],
  ["rules", "Sending Rules", Bell],
  ["monitoring", "Monitoring & Timeline", Activity],
];

export const MODULE_TABS = [
  ["templates", "Templates & HTML Editor", Layout],
  ["branding", "Logo & Sender", Palette],
  ["compose", "Compose & Send", Send],
  ["rules", "Sending Rules", Bell],
  ["monitoring", "Monitoring & Timeline", Activity],
];

export const ACCENT_PRESETS = [
  { color: "#ea580c", name: "Amber Orange" },
  { color: "#1d4ed8", name: "Royal Blue" },
  { color: "#047857", name: "Emerald" },
  { color: "#7c3aed", name: "Indigo" },
  { color: "#be123c", name: "Crimson" },
  { color: "#0f172a", name: "Executive Slate" },
];

export const DEFAULT_BRANDING = {
  showLogo: true,
  accentColor: "#ea580c",
  senderName: "",
  replyTo: "",
  globalFooter: "",
};

export function getEventsForModule(events = [], moduleId) {
  if (!moduleId || moduleId === "overview") return events;
  if (moduleId === "feeReminder") {
    return events.filter((e) => ["fees.due_reminder", "fees.overdue_alert"].includes(e.key));
  }
  if (moduleId === "fees") {
    return events.filter(
      (e) =>
        e.key.startsWith("fees.") &&
        !["fees.due_reminder", "fees.overdue_alert"].includes(e.key)
    );
  }
  if (moduleId === "exams") {
    return events.filter((e) => e.key === "exams.scheduled");
  }
  if (moduleId === "results") {
    return events.filter((e) => e.key === "exams.results_published");
  }
  return events.filter((e) => e.key.startsWith(moduleId + "."));
}

export function serializeEmailConfig(cfg) {
  return JSON.stringify({
    version: cfg?.version ?? 0,
    template: cfg?.template || {},
    disabledEvents: [...(cfg?.disabledEvents || [])].sort(),
    disabledModules: [...(cfg?.disabledModules || [])].sort(),
    byType: cfg?.byType || {},
    branding: { ...DEFAULT_BRANDING, ...(cfg?.branding || {}) },
  });
}
