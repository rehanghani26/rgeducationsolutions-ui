import {
  SECTION_OPTIONS,
  formatClassLabel,
  formatSectionLabel,
  normalizeClassEnum,
  normalizeSectionEnum,
} from '../../../../constants/academicOptions.js';
import { DAYS_OF_WEEK, WEEKDAYS } from '../../../../constants/dateTime.js';
import { getSlotTypeMeta } from '../../../timetable/timetableUtils.js';
import { periodTypes } from '../../../settings/masterPeriods/masterPeriodValues.js';

export const scheduleType = 'regular';
export const textKey = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

export function timetableClass(row, classes) {
  const [keyClass, keySection] = (row.classSectionKey || '').split(/\s+[-\u2013\u2014]\s+/i, 2);
  const normalizedClass = normalizeClassEnum(row.className || keyClass);
  const grade = classes.find((item) => item.name === normalizedClass);
  const normalizedSection = normalizeSectionEnum(row.sectionName || keySection);
  const section = SECTION_OPTIONS.find((item) => item.name === normalizedSection);
  return {
    className: grade?.name || normalizedClass || (keySection ? keyClass : row.className || keyClass) || 'CLASS_1',
    classLabel: grade?.label || formatClassLabel(grade?.name || normalizedClass || row.className || keyClass),
    sectionName: section?.name || normalizedSection || row.sectionName || keySection || '',
    sectionLabel: section?.label || formatSectionLabel(section?.name || normalizedSection || row.sectionName || keySection),
  };
}

export function classesWithAvailableSections(classes, timetables, rooms = []) {
  const savedSections = new Map();
  for (const timetable of timetables) {
    const { className, sectionName } = timetableClass(timetable, classes);
    if (!className || !sectionName) continue;
    if (!savedSections.has(className)) savedSections.set(className, new Set());
    savedSections.get(className).add(textKey(sectionName));
  }
  return classes.map((grade) => {
    const configured = rooms
      .filter((room) => room.className === grade.name && room.status !== 'archived')
      .map((room) => ({
        id: room._id || room.id,
        name: room.sectionName,
        label: formatSectionLabel(room.sectionName) || room.sectionName,
      }));
    return {
      ...grade,
      hasSavedSections: Boolean(savedSections.get(grade.name)?.size),
      sections: configured.filter(({ name }) => !savedSections.get(grade.name)?.has(textKey(name))),
    };
  }).filter((grade) => grade.sections.length > 0);
}

export const classLabel = ({ className, classLabel: labelOverride, sectionName, sectionLabel }) => {
  const clsText = labelOverride || formatClassLabel(className) || className;
  const secText = sectionLabel || formatSectionLabel(sectionName) || sectionName;
  return secText ? clsText + ' - ' + secText : clsText;
};

export function timetableDays(schedule) {
  if (!schedule) return [];
  const days = schedule.days?.length ? DAYS_OF_WEEK.filter((day) => schedule.days.includes(day.id)) : WEEKDAYS;
  return days.map((day) => {
    const custom = schedule.daySchedules?.[day.id];
    const config = custom?.enabled !== false && custom?.periods?.length ? custom : schedule;
    let teachingNumber = 0;
    const slots = (config.periods || []).map((period, index) => {
      const type = period.type || 'class';
      const number = type === 'class' ? ++teachingNumber : null;
      const label = number ? 'Period ' + number
        : period.customLabel || period.name || periodTypes.find((item) => item.value === type)?.label || getSlotTypeMeta(type).label;
      return { ...period, type, number, label, key: day.id + '_' + index, order: index + 1 };
    });
    return { ...day, slots, start: config.schoolStartTime, end: config.schoolEndTime, halfDay: Boolean(config.isHalfDay) };
  });
}

export const emptyAllocation = { subject: '', teacherId: '', teacherName: '', roomNo: '', bookName: '', subjectCode: '' };

export function readAllocations(timetable) {
  return Object.fromEntries((timetable?.allocations || []).map((slot) => [
    slot.day + '_' + (slot.periodOrder - 1),
    {
      subject: slot.subject || '', teacherId: slot.teacherId || '', teacherName: slot.teacherName || '',
      roomNo: slot.roomNo || '', bookName: slot.bookName || '', subjectCode: slot.subjectCode || '',
    },
  ]));
}

export function timetableAllocations(days, assignments) {
  return days.flatMap((day) => day.slots.map((slot) => ({
    day: day.id,
    periodOrder: slot.order,
    periodId: slot._id || slot.id || 'p-' + day.id + '-' + slot.order,
    periodType: slot.type,
    customLabel: slot.customLabel || slot.name || '',
    startTime: slot.startTime || '',
    endTime: slot.endTime || '',
    ...(assignments[slot.key] || emptyAllocation),
  })));
}

export const hasAssignment = (assignment) =>
  Boolean(assignment && (assignment.subject?.trim() || assignment.teacherId || assignment.teacherName || assignment.roomNo?.trim()));

export function copyTeachingPeriods(days, source, assignments) {
  const byNumber = new Map(source.slots
    .filter((slot) => slot.number && hasAssignment(assignments[slot.key]))
    .map((slot) => [slot.number, assignments[slot.key]]));
  return Object.fromEntries(days.filter((day) => day.id !== source.id)
    .flatMap((day) => day.slots.filter((slot) => byNumber.has(slot.number))
      .map((slot) => [slot.key, byNumber.get(slot.number)])));
}

export function timetableProgress(days, assignments) {
  const teaching = days.flatMap((day) => day.slots.filter((slot) => slot.number));
  return { total: teaching.length, assigned: teaching.filter((slot) => assignments[slot.key]?.subject?.trim()).length };
}

export function downloadTimetable(name, days, assignments) {
  const count = Math.max(0, ...days.map((day) => day.slots.length));
  const rows = [['Timetable for ' + name], [], ['Period Slot', ...days.map((day) => day.label)]];
  for (let index = 0; index < count; index += 1) {
    rows.push(['Slot #' + (index + 1), ...days.map((day) => {
      const slot = day.slots[index];
      if (!slot) return '[ Day Ended / Dismissed ]';
      const time = slot.startTime + '-' + slot.endTime;
      if (!slot.number) return '[ ' + slot.label + ' (' + time + ') ]';
      const assignment = assignments[slot.key];
      if (!assignment?.subject) return 'Free Period (' + time + ')';
      const book = assignment.bookName ? ' [Book: ' + assignment.bookName + ']' : '';
      return assignment.subject + book + ' (' + (assignment.teacherName || 'No Teacher') + ')';
    })]);
  }
  const cell = (value) => {
    const text = String(value ?? '');
    const safe = /^[\s]*[=+\-@]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const csv = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/\s+/g, '_') + '_Timetable.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
