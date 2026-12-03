import { formatCurrency, formatDateShort } from '../../utils/formatters.js';

export const column = (label, field) => ({
  label,
  read: typeof field === 'function' ? field : (row) => row[field],
});

export const dateColumn = (label, field) => column(label, (row) => {
  const value = typeof field === 'function' ? field(row) : row[field];
  // Report dates denote school calendar days, including when the viewer is in another time zone.
  const day = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
  return formatDateShort(day ? day + 'T00:00:00' : value);
});

export const money = (value) => value == null ? null : formatCurrency(value);
export const countItems = (items) => Array.isArray(items) ? items.length : null;
export const groupName = (row) => [row.className || row.class, row.sectionName || row.section].filter(Boolean).join(' · ');
export const reportId = (row) => String(row?._id || row?.id || '');
export const attendanceRate = (present, total) => total > 0 ? Math.round(100 * present / total) + '%' : null;
export const statusColumn = column('Status', (row) => row.status?.replace(/([a-z])([A-Z])/g, '$1 $2'));
