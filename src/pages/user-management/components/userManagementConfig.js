import {
  BookOpen,
  GraduationCap,
  Library,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserCog,
  Wallet,
} from 'lucide-react';

export const EXCLUDED_STAFF_ROLES = ['student', 'parent'];

export const ROLE_CONFIG = {
  'super-admin': {
    label: 'Super Admin (Director)',
    shortLabel: 'Super Admin',
    description:
      'Master institutional governor & Director (strictly 1 account; permanent role, cannot be changed or demoted).',
    category: 'Executive & Governance',
    badge:
      'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    heroBadge:
      'bg-purple-500/20 text-purple-200 border-purple-400/40',
    pillActive:
      'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/25',
    icon: ShieldAlert,
    canCreate: false,
    maxCount: 1,
    immutable: true,
  },
  'school-admin': {
    label: 'Admin',
    shortLabel: 'Admin',
    description:
      'School administration, staff assignments, operational records, and daily module oversight.',
    category: 'Administration',
    badge:
      'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    heroBadge:
      'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    pillActive:
      'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/25',
    icon: ShieldCheck,
    canCreate: true,
    maxCount: 'multiple',
  },
  admin: {
    label: 'Admin',
    shortLabel: 'Admin',
    description:
      'School administration, staff assignments, operational records, and daily module oversight.',
    category: 'Administration',
    badge:
      'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    heroBadge:
      'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    pillActive:
      'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/25',
    icon: ShieldCheck,
    canCreate: true,
    maxCount: 'multiple',
  },
  principal: {
    label: 'Principal',
    shortLabel: 'Principal',
    description:
      'Institutional head and academic dean (strictly 1 Principal permitted for the entire school).',
    category: 'Institutional Leadership',
    badge:
      'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    heroBadge:
      'bg-blue-500/20 text-blue-200 border-blue-400/40',
    pillActive:
      'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25',
    icon: GraduationCap,
    canCreate: true,
    maxCount: 1,
  },
  teacher: {
    label: 'Teacher',
    shortLabel: 'Teacher',
    description:
      'Faculty instructor, subject teacher, classroom management, and Class Teacher assignments.',
    category: 'Academic Faculty',
    badge:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    heroBadge:
      'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    pillActive:
      'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/25',
    icon: BookOpen,
    canCreate: true,
    maxCount: 'multiple',
  },
  'class-teacher': {
    label: 'Class Teacher',
    shortLabel: 'Class Teacher',
    description:
      'Faculty lead accountable for homeroom attendance, class supervision, and parent coordination.',
    category: 'Academic Faculty',
    badge:
      'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    heroBadge:
      'bg-teal-500/20 text-teal-200 border-teal-400/40',
    pillActive:
      'bg-teal-600 text-white border-teal-600 shadow-sm shadow-teal-500/25',
    icon: BookOpen,
    canCreate: true,
    maxCount: 'multiple',
  },
  accountant: {
    label: 'Accountant',
    shortLabel: 'Accountant',
    description:
      'Fee processing, ledger audits, balance sheets, invoice verification, and staff payroll.',
    category: 'Finance',
    badge:
      'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    heroBadge:
      'bg-amber-500/20 text-amber-200 border-amber-400/40',
    pillActive:
      'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/25',
    icon: Wallet,
    canCreate: true,
    maxCount: 'multiple',
  },
  librarian: {
    label: 'Librarian',
    shortLabel: 'Librarian',
    description:
      'Book cataloging, student lending records, physical inventory, and library management.',
    category: 'Operations',
    badge:
      'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    heroBadge:
      'bg-rose-500/20 text-rose-200 border-rose-400/40',
    pillActive:
      'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/25',
    icon: Library,
    canCreate: true,
    maxCount: 'multiple',
  },
  peon: {
    label: 'Peon / Support Staff',
    shortLabel: 'Support Staff',
    description:
      'Campus maintenance, facility logistics, messenger assistance, and classroom upkeep.',
    category: 'Support Staff',
    badge:
      'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    heroBadge:
      'bg-orange-500/20 text-orange-200 border-orange-400/40',
    pillActive:
      'bg-orange-600 text-white border-orange-600 shadow-sm shadow-orange-500/25',
    icon: UserCheck,
    canCreate: true,
    maxCount: 'multiple',
  },
};

export const DEFAULT_ROLE_CONFIG = {
  label: 'Custom Staff Role',
  shortLabel: 'Staff',
  description: 'Custom institutional staff access role.',
  category: 'Custom Roles',
  badge:
    'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  heroBadge: 'bg-white/10 text-slate-200 border-white/20',
  pillActive:
    'bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/25',
  icon: UserCog,
  canCreate: true,
  maxCount: 'multiple',
};

export const STAFF_FILTER_ROLE_ORDER = [
  'super-admin',
  'school-admin',
  'principal',
  'teacher',
  'accountant',
  'librarian',
  'peon',
];

export const PROMOTION_ROLES = [
  { id: 'school-admin', label: 'Admin', desc: 'Full school administration & module operations' },
  { id: 'principal', label: 'Principal', desc: 'Institutional head & academic dean (Max 1)' },
  { id: 'teacher', label: 'Teacher', desc: 'Academic faculty & classroom instruction' },
  { id: 'accountant', label: 'Accountant', desc: 'Fee collections, invoices & staff payroll' },
  { id: 'librarian', label: 'Librarian', desc: 'Library inventory & book lending oversight' },
  { id: 'peon', label: 'Peon / Support Staff', desc: 'Campus facilities & logistical support' },
];

export const AVAILABLE_SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export const AVAILABLE_SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'Hindi',
  'Social Studies',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Physical Education',
  'Art & Craft',
  'Music',
  'Sanskrit',
  'History',
  'Geography',
  'Economics',
  'Accountancy',
  'Business Studies',
];

export const GENDER_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' },
];

export const normalizeStaffRole = (role) => {
  const clean = String(role || '').trim().toLowerCase().replace(/_/g, '-');
  if (clean === 'superadmin') return 'super-admin';
  if (clean === 'admin') return 'school-admin';
  return clean;
};

const formatFallbackRoleLabel = (role) =>
  String(role || 'Staff')
    .replace(/^custom-/, '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || 'Custom Role';

export const getRoleConfig = (role, customName = '') => {
  const normalized = normalizeStaffRole(role);
  const direct = ROLE_CONFIG[normalized] || ROLE_CONFIG[String(role || '').toLowerCase()];
  if (direct) return direct;
  const label = customName || formatFallbackRoleLabel(normalized);
  return {
    ...DEFAULT_ROLE_CONFIG,
    label,
    shortLabel: label,
  };
};

export const generateSecurePassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  for (let i = 0; i < 6; i += 1) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const digits = Math.floor(100 + Math.random() * 900);
  return `Rges@${randomPart}${digits}`;
};

export const getUserId = (user) => String(user?._id || user?.id || '');

export const getUserInitials = (name, username = '') => {
  const source = String(name || username || 'ST').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

export const normalizeUserFromResponse = (res) =>
  res?.user || res?.data?.user || null;

export const isStaffRoleExcluded = (role) =>
  EXCLUDED_STAFF_ROLES.includes(normalizeStaffRole(role));

export const isTeachingStaff = (user) => {
  const role = normalizeStaffRole(user?.role);
  return (
    Boolean(user?.isClassTeacher) ||
    ['teacher', 'class-teacher', 'principal', 'head-teacher', 'hod', 'coordinator'].includes(
      role
    )
  );
};

