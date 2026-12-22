/**
 * @file academicOptions.js
 * @description Canonical class (NURSERY..CLASS_12) and section (SECTION_A..SECTION_Z) enums and helpers.
 */

export const CLASS_ENUM = [
  'NURSERY',
  'LKG',
  'UKG',
  'CLASS_1',
  'CLASS_2',
  'CLASS_3',
  'CLASS_4',
  'CLASS_5',
  'CLASS_6',
  'CLASS_7',
  'CLASS_8',
  'CLASS_9',
  'CLASS_10',
  'CLASS_11',
  'CLASS_12',
];

export const CLASS_LABELS = {
  NURSERY: 'Nursery',
  LKG: 'LKG',
  UKG: 'UKG',
  CLASS_1: 'Class 1',
  CLASS_2: 'Class 2',
  CLASS_3: 'Class 3',
  CLASS_4: 'Class 4',
  CLASS_5: 'Class 5',
  CLASS_6: 'Class 6',
  CLASS_7: 'Class 7',
  CLASS_8: 'Class 8',
  CLASS_9: 'Class 9',
  CLASS_10: 'Class 10',
  CLASS_11: 'Class 11',
  CLASS_12: 'Class 12',
};

export const SECTION_LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));

export const SECTION_ENUM = SECTION_LETTERS.map((letter) => `SECTION_${letter}`);

export const SECTION_LABELS = Object.fromEntries(
  SECTION_LETTERS.map((letter) => [`SECTION_${letter}`, `Section ${letter}`])
);

export function normalizeClassEnum(value) {
  if (!value && value !== 0) return '';
  if (typeof value === 'object') {
    return normalizeClassEnum(value.className || value.name || value.value || value.label || '');
  }
  const raw = String(value).trim();
  if (!raw) return '';
  const upper = raw.toUpperCase().replace(/[\s-]+/g, '_');
  if (CLASS_ENUM.includes(upper)) return upper;

  const key = raw.toLowerCase().trim();
  if (key === 'nursery' || key === 'nursary' || key === 'nur') return 'NURSERY';
  if (key === 'lkg') return 'LKG';
  if (key === 'ukg') return 'UKG';
  if (key === 'passout') return 'Passout';

  const match = key.match(/^(?:class|grade|std|standard)?[\s._-]*(\d{1,2})$/i);
  if (match) {
    const num = Number(match[1]);
    if (num >= 1 && num <= 12) return `CLASS_${num}`;
  }
  return '';
}

export function formatClassLabel(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    return value.label || formatClassLabel(value.className || value.name || value.value || '');
  }
  const normalized = normalizeClassEnum(value);
  if (normalized && CLASS_LABELS[normalized]) return CLASS_LABELS[normalized];
  if (String(value).trim().toLowerCase() === 'passout') return 'Passout';
  return String(value).trim();
}

const CUSTOM_SECTION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._\-/&()]{0,39}$/;

export function normalizeSectionEnum(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    return normalizeSectionEnum(value.sectionName || value.name || value.value || value.label || '');
  }
  const raw = String(value).trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  const upper = raw.toUpperCase().replace(/[\s-]+/g, '_');
  if (SECTION_ENUM.includes(upper)) return upper;
  if (upper === 'ALL_SECTIONS' || raw.toLowerCase() === 'all sections') return 'ALL_SECTIONS';
  if (/^(?:n\/a|null|undefined|section_id)$/i.test(raw)) return '';

  const letterMatch = raw.match(/^(?:section|sec)?[\s._-]*([a-z])$/i);
  if (letterMatch) return `SECTION_${letterMatch[1].toUpperCase()}`;

  const numberMatch = raw.match(/^(?:section|sec)?[\s._-]*(\d{1,2})$/i);
  if (numberMatch) {
    const num = Number(numberMatch[1]);
    if (num >= 1 && num <= 99) return `SECTION_${num}`;
  }

  if (CUSTOM_SECTION_PATTERN.test(raw)) return raw;
  return '';
}

export function formatSectionLabel(value) {
  if (!value) return '';
  if (typeof value === 'object') {
    return value.label || formatSectionLabel(value.sectionName || value.name || value.value || '');
  }
  const raw = String(value).trim();
  const normalized = normalizeSectionEnum(raw);
  if (normalized === 'ALL_SECTIONS') return 'All Sections';
  if (normalized && SECTION_LABELS[normalized]) return SECTION_LABELS[normalized];
  const numberMatch = /^SECTION_(\d{1,2})$/.exec(normalized || '');
  if (numberMatch) return `Section ${numberMatch[1]}`;
  return normalized || raw;
}

export const CLASS_OPTIONS = CLASS_ENUM.map((name, sortOrder) => ({
  name,
  value: name,
  label: CLASS_LABELS[name],
  sortOrder,
}));

export const SECTION_OPTIONS = SECTION_ENUM.map((name) => ({
  name,
  value: name,
  label: SECTION_LABELS[name],
  letter: name.slice(-1),
}));

export const CLASS_SECTION_COMBINED_OPTIONS = CLASS_OPTIONS.flatMap((cls) =>
  SECTION_OPTIONS.map((sec) => ({
    label: `${cls.label} - ${sec.label}`,
    value: `${cls.name}_${sec.name}`,
    className: cls.name,
    classLabel: cls.label,
    sectionName: sec.name,
    sectionLabel: sec.label,
    key: `${cls.name}_${sec.name}`,
  }))
);

export function resolveClassSectionSelector(rooms = [], selectedClass = '') {
  if (!selectedClass) {
    return { options: [], lockedDefault: false, defaultSection: '' };
  }
  const normalizedClass = normalizeClassEnum(selectedClass) || selectedClass;
  const seen = new Map();
  for (const room of rooms) {
    const roomClass = normalizeClassEnum(room.className || room.class) || room.className || room.class;
    if (roomClass !== normalizedClass) continue;
    const rawName = room.sectionName || room.name || room.value || '';
    const canonical = normalizeSectionEnum(rawName) || rawName;
    if (!canonical) continue;
    const key = canonical.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, {
        value: canonical,
        label: room.label || formatSectionLabel(canonical) || canonical,
      });
    }
  }
  const createdOptions = [...seen.values()].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { numeric: true })
  );
  const onlyDefaultA =
    createdOptions.length === 0 ||
    (createdOptions.length === 1 && createdOptions[0].value === 'SECTION_A');

  if (onlyDefaultA) {
    return {
      options: [{ value: 'SECTION_A', label: 'Section A' }],
      lockedDefault: true,
      defaultSection: 'SECTION_A',
    };
  }
  return {
    options: createdOptions,
    lockedDefault: false,
    defaultSection: createdOptions.length === 1 ? createdOptions[0].value : '',
  };
}

export default {
  CLASS_ENUM,
  CLASS_LABELS,
  SECTION_ENUM,
  SECTION_LABELS,
  CLASS_OPTIONS,
  SECTION_OPTIONS,
  CLASS_SECTION_COMBINED_OPTIONS,
  normalizeClassEnum,
  formatClassLabel,
  normalizeSectionEnum,
  formatSectionLabel,
};
