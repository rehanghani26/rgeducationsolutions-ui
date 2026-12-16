import {
  Award, BadgeCheck, BarChart3, Bell, BookMarked, BookOpen, Briefcase, Building2, Bus,
  CalendarCheck, CreditCard, FileText, GraduationCap, LayoutDashboard, Library,
  NotebookPen, Palmtree, Settings as SettingsIcon, Shield, ShieldAlert, ShieldCheck,
  Truck, User, UserCheck, UserCog, Users, Video, Wallet, Warehouse,
} from "lucide-react";

export const MODULE_ICON_MAP = {
  dashboard: LayoutDashboard,
  students: GraduationCap,
  teachers: Users,
  academics: BookOpen,
  attendance: CalendarCheck,
  leave: Palmtree,
  exams: FileText,
  results: Award,
  syllabus: BookMarked,
  "online-classes": Video,
  homework: NotebookPen,
  fees: CreditCard,
  budget: Wallet,
  payroll: Briefcase,
  inventory: Warehouse,
  vendors: Truck,
  library: Library,
  transport: Bus,
  hostel: Building2,
  certificates: BadgeCheck,
  notifications: Bell,
  reports: BarChart3,
  "user-management": UserCog,
  "audit-logs": Shield,
  profile: User,
  settings: SettingsIcon,
};

// Display metadata for the built-in roles.
const ROLE_CONFIG = {
  "super-admin": {
    label: "Super Admin (Director)",
    badge:
      "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800",
    icon: ShieldAlert,
    category: "Executive & Master Governance",
  },
  "school-admin": {
    label: "Admin (School Admin)",
    badge:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
    icon: ShieldCheck,
    category: "Operational Administration",
  },
  principal: {
    label: "Principal",
    badge:
      "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800",
    icon: GraduationCap,
    category: "Institutional Leadership",
  },
  director: {
    label: "Director",
    badge:
      "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-300 dark:border-violet-800",
    icon: Shield,
    category: "Executive Board",
  },
  teacher: {
    label: "Teacher / Faculty",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
    icon: BookOpen,
    category: "Academic Faculty",
  },
  "head-teacher": {
    label: "Head Teacher",
    badge:
      "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800",
    icon: BookOpen,
    category: "Senior Faculty",
  },
  hod: {
    label: "Head of Dept (HOD)",
    badge:
      "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-300 dark:border-teal-800",
    icon: BookOpen,
    category: "Senior Faculty",
  },
  coordinator: {
    label: "Academic Coordinator",
    badge:
      "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800",
    icon: BookOpen,
    category: "Academic Operations",
  },
  accountant: {
    label: "Accountant",
    badge:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
    icon: Wallet,
    category: "Finance & Treasury",
  },
  librarian: {
    label: "Librarian",
    badge:
      "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
    icon: Library,
    category: "Campus Facilities",
  },
  peon: {
    label: "Peon / Support Staff",
    badge:
      "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300 border-orange-300 dark:border-orange-800",
    icon: UserCheck,
    category: "Support Staff",
  },
  student: {
    label: "Student Portal",
    badge:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300 dark:border-sky-800",
    icon: User,
    category: "Student Portal",
  },
  parent: {
    label: "Parent Portal",
    badge:
      "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-800",
    icon: Users,
    category: "Parent Portal",
  },
};

// The catalog supplies the available roles.
const ROLE_GROUPS = [
  {
    title: "Executive & Administration",
    roles: ["super-admin", "school-admin", "principal", "director"],
  },
  {
    title: "Academic Faculty",
    roles: ["teacher", "head-teacher", "hod", "coordinator"],
  },
  {
    title: "Support & Operations",
    roles: ["accountant", "librarian", "peon"],
  },
  {
    title: "Portals (Students & Parents)",
    roles: ["student", "parent"],
  },
];

export function getRoleDisplay({ role, name, isCustom }) {
  const display = Object.hasOwn(ROLE_CONFIG, role) ? ROLE_CONFIG[role] : null;
  return {
    badge: display?.badge || "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    icon: display?.icon || User,
    label: name || display?.label || role,
    category: display?.category || (isCustom ? "Custom Role" : "School Role"),
  };
}

export function groupRoles(roles) {
  const rolesByKey = new Map(roles.map((role) => [role.role, role]));
  const groups = ROLE_GROUPS.map(({ title, roles: keys }) => ({
    title,
    roles: keys.map((key) => rolesByKey.get(key)).filter(Boolean),
  }));
  const customRoles = roles.filter(({ isCustom }) => isCustom);
  const otherRoles = roles.filter(({ role, isCustom }) => !isCustom && !Object.hasOwn(ROLE_CONFIG, role));
  groups.push({ title: "Custom Roles", roles: customRoles }, { title: "Other Roles", roles: otherRoles });
  return groups.filter((group) => group.roles.length > 0);
}
