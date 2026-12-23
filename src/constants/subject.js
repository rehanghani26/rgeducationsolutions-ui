/**
 * @file subject.js
 * @description Standardized school subject catalog (38 subjects) used for timetable
 * period assignment suggestions and Subject Master quick-entry.
 */

export const SUBJECT_OPTIONS = [
  { value: 'English', label: 'English', code: 'ENG', type: 'theory', category: 'Languages' },
  { value: 'English Grammar', label: 'English Grammar', code: 'ENGG', type: 'theory', category: 'Languages' },
  { value: 'English Literature', label: 'English Literature', code: 'ENGL', type: 'theory', category: 'Languages' },
  { value: 'Hindi', label: 'Hindi', code: 'HIN', type: 'theory', category: 'Languages' },
  { value: 'Sanskrit', label: 'Sanskrit', code: 'SAN', type: 'theory', category: 'Languages' },
  { value: 'Urdu', label: 'Urdu', code: 'URD', type: 'theory', category: 'Languages' },
  { value: 'Arabic', label: 'Arabic', code: 'ARB', type: 'theory', category: 'Languages' },
  { value: 'French', label: 'French', code: 'FRE', type: 'theory', category: 'Languages' },
  { value: 'Mathematics', label: 'Mathematics', code: 'MATH', type: 'theory', category: 'Mathematics' },
  { value: 'Applied Mathematics', label: 'Applied Mathematics', code: 'AMTH', type: 'theory', category: 'Mathematics' },
  { value: 'Mental Mathematics', label: 'Mental Mathematics', code: 'MMTH', type: 'theory', category: 'Mathematics' },
  { value: 'Science', label: 'Science', code: 'SCI', type: 'theory', category: 'Sciences' },
  { value: 'Environmental Studies (EVS)', label: 'Environmental Studies (EVS)', code: 'EVS', type: 'theory', category: 'Sciences' },
  { value: 'Physics', label: 'Physics', code: 'PHY', type: 'theory', category: 'Sciences' },
  { value: 'Chemistry', label: 'Chemistry', code: 'CHEM', type: 'theory', category: 'Sciences' },
  { value: 'Biology', label: 'Biology', code: 'BIO', type: 'theory', category: 'Sciences' },
  { value: 'Physics Lab', label: 'Physics Lab', code: 'PHYL', type: 'practical', category: 'Labs & Practical' },
  { value: 'Chemistry Lab', label: 'Chemistry Lab', code: 'CHML', type: 'practical', category: 'Labs & Practical' },
  { value: 'Biology Lab', label: 'Biology Lab', code: 'BIOL', type: 'practical', category: 'Labs & Practical' },
  { value: 'Computer Science', label: 'Computer Science', code: 'CS', type: 'theory', category: 'Technology' },
  { value: 'Information Technology', label: 'Information Technology', code: 'IT', type: 'theory', category: 'Technology' },
  { value: 'Computer Lab', label: 'Computer Lab', code: 'CSL', type: 'practical', category: 'Labs & Practical' },
  { value: 'Social Science', label: 'Social Science', code: 'SST', type: 'theory', category: 'Humanities' },
  { value: 'History', label: 'History', code: 'HIS', type: 'theory', category: 'Humanities' },
  { value: 'Geography', label: 'Geography', code: 'GEO', type: 'theory', category: 'Humanities' },
  { value: 'Civics & Political Science', label: 'Civics & Political Science', code: 'CIV', type: 'theory', category: 'Humanities' },
  { value: 'Economics', label: 'Economics', code: 'ECO', type: 'theory', category: 'Commerce & Humanities' },
  { value: 'Accountancy', label: 'Accountancy', code: 'ACC', type: 'theory', category: 'Commerce & Humanities' },
  { value: 'Business Studies', label: 'Business Studies', code: 'BST', type: 'theory', category: 'Commerce & Humanities' },
  { value: 'Psychology', label: 'Psychology', code: 'PSY', type: 'theory', category: 'Humanities' },
  { value: 'Sociology', label: 'Sociology', code: 'SOC', type: 'theory', category: 'Humanities' },
  { value: 'General Knowledge', label: 'General Knowledge', code: 'GK', type: 'theory', category: 'Co-Curricular' },
  { value: 'Moral Science', label: 'Moral Science', code: 'MSC', type: 'theory', category: 'Co-Curricular' },
  { value: 'Islamic Studies', label: 'Islamic Studies', code: 'ISL', type: 'theory', category: 'Languages & Culture' },
  { value: 'Drawing & Art', label: 'Drawing & Art', code: 'ART', type: 'practical', category: 'Arts & Activities' },
  { value: 'Music & Vocal', label: 'Music & Vocal', code: 'MUS', type: 'practical', category: 'Arts & Activities' },
  { value: 'Physical Education', label: 'Physical Education', code: 'PE', type: 'practical', category: 'Sports & Health' },
  { value: 'Yoga & Wellness', label: 'Yoga & Wellness', code: 'YOG', type: 'practical', category: 'Sports & Health' },
];

export const SUBJECT_SUGGESTION_NAMES = SUBJECT_OPTIONS.map((item) => item.label);

export function findSubjectOption(value) {
  const key = String(value || '').trim().toLowerCase();
  if (!key) return null;
  return SUBJECT_OPTIONS.find(
    (item) =>
      item.value.toLowerCase() === key ||
      item.label.toLowerCase() === key ||
      item.code.toLowerCase() === key
  ) || null;
}

export default {
  SUBJECT_OPTIONS,
  SUBJECT_SUGGESTION_NAMES,
  findSubjectOption,
};
