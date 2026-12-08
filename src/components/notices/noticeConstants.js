export const NOTICE_CATEGORIES = [
  { value: 'General', label: 'General', icon: '📢' },
  { value: 'Academic', label: 'Academic', icon: '📅' },
  { value: 'Exam', label: 'Exam & Results', icon: '📝' },
  { value: 'Event', label: 'Event & Celebration', icon: '🎉' },
  { value: 'Holiday', label: 'Holiday & Break', icon: '🌴' },
  { value: 'Fee', label: 'Fee & Finance', icon: '💳' },
  { value: 'Transport', label: 'Transport & Fleet', icon: '🚌' },
  { value: 'Urgent', label: 'Urgent Alert', icon: '🚨' },
  { value: 'HR & Staff', label: 'HR & Staff', icon: '👔' },
  { value: 'Library', label: 'Library', icon: '📚' },
];

export const NOTICE_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const FALLBACK_ROLE_OPTIONS = [
  { role: 'super-admin', label: 'Super Admin', group: 'Leadership' },
  { role: 'school-admin', label: 'School Admin', group: 'Leadership' },
  { role: 'principal', label: 'Principal', group: 'Leadership' },
  { role: 'director', label: 'Director', group: 'Leadership' },
  { role: 'teacher', label: 'Teacher', group: 'Teaching & Academic' },
  { role: 'head-teacher', label: 'Head Teacher', group: 'Teaching & Academic' },
  { role: 'hod', label: 'HOD (Head of Dept)', group: 'Teaching & Academic' },
  { role: 'coordinator', label: 'Coordinator', group: 'Teaching & Academic' },
  { role: 'accountant', label: 'Accountant', group: 'Operations & Support' },
  { role: 'librarian', label: 'Librarian', group: 'Operations & Support' },
  { role: 'peon', label: 'Peon / Support Staff', group: 'Operations & Support' },
  { role: 'student', label: 'Student', group: 'Students & Families' },
  { role: 'parent', label: 'Parent / Guardian', group: 'Students & Families' },
];

export function formatRoleLabel(role, catalogRoles = []) {
  const norm = String(role || '').trim().toLowerCase().replace(/_/g, '-');
  if (!norm || norm === 'all') return 'All Roles';
  const match = catalogRoles.find((r) => r.role === norm);
  if (match?.label) return match.label;
  const fallback = FALLBACK_ROLE_OPTIONS.find((r) => r.role === norm);
  if (fallback?.label) return fallback.label;
  return norm
    .replace(/^custom-/, '')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getCategoryIcon(category) {
  const found = NOTICE_CATEGORIES.find(
    (c) => c.value.toLowerCase() === String(category || 'General').toLowerCase()
  );
  return found?.icon || '📢';
}

export function toLocalDateTimeValue(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatRelativeSchedule(targetDate, prefix = 'In') {
  if (!targetDate) return '';
  const d = new Date(targetDate);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = d.getTime() - Date.now();
  if (diffMs <= 0) return 'Due now';
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${prefix} ${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${prefix} ${hrs}h`;
  const days = Math.round(hrs / 24);
  return `${prefix} ${days}d`;
}
