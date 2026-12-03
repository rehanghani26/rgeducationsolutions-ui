import { column, dateColumn, groupName, statusColumn } from '../reportColumns.js';
import { breakdown, count, equals, missing, month, register } from './reportCase.js';

const students = [count('Students')];
const teachers = [count('Teachers')];
const graduated = (row) => ['passout', 'pass out', 'graduated'].includes(String(row.status).toLowerCase());
const legacy = (row) => row.isLegacyStudent === true;
const rosterColumns = [column('Student', 'name'), column('Admission no.', 'admissionNumber'), column('Class', groupName)];
const teacherColumns = [column('Teacher', 'name'), column('Employee ID', 'employeeId'), column('Department', 'department')];
const withField = (base, label, key) => [...base, column(label, key)];

export const studentCases = [
  register('Student enrollment register'),
  register('Active student roster', { where: equals('status', 'active') }),
  register('Inactive student roster', { where: equals('status', 'inactive') }),
  register('Graduated and passout students', { where: graduated }),
  register('Legacy enrollment register', { where: legacy }),
  register('Admissions with a transfer certificate', { where: (row) => !missing('transferCertificateNumber')(row),
    columns: withField(rosterColumns, 'Certificate date', (row) => row.transferCertificateDate?.slice(0, 10)) }),
  register('Missing class placement', { where: (row) => !row.classId && !row.className && !row.class }),
  register('Missing section placement', { where: (row) => !row.sectionId && !row.sectionName && !row.section }),
  register('Missing roll numbers', { where: missing('rollNumber') }),
  register('Missing parent contact', { where: (row) => !row.parentContact && !row.parentEmail, columns: rosterColumns }),
  breakdown('Enrollment by class', 'Class', (row) => row.className || row.class, students),
  breakdown('Enrollment by class and section', 'Class and section', groupName, students),
  breakdown('Enrollment by gender', 'Gender', 'gender', students),
  breakdown('Enrollment status distribution', 'Enrollment status', 'enrollmentStatus', students),
  breakdown('Admissions by month', 'Admission month', month('admissionDate'), students),
  breakdown('Joining by month', 'Joining month', month('joiningDate'), students),
  breakdown('Admission types', 'Admission type', 'admissionType', students),
  breakdown('House enrollment', 'House', 'houseName', students),
  breakdown('Student types', 'Student type', 'studentType', students),
  breakdown('Previous schools', 'Previous school', 'previousSchoolName', students, { where: (row) => !missing('previousSchoolName')(row) }),
  breakdown('Medium of instruction', 'Medium', 'mediumOfInstruction', students),
];

export const teacherCases = [
  register('Teacher staff register'),
  register('Active teaching staff', { where: equals('status', 'active') }),
  register('Inactive teaching staff', { where: equals('status', 'inactive') }),
  register('Class teachers', { where: (row) => Boolean(row.isClassTeacher || row.currentClassRoomName),
    columns: withField(teacherColumns, 'Classroom', 'currentClassRoomName') }),
  register('Missing department', { where: missing('department') }),
  register('Missing qualification', { where: missing('qualification') }),
  register('Missing joining date', { where: missing('joiningDate') }),
  register('Missing employment type', { where: missing('employmentType') }),
  register('No subjects assigned', { where: (row) => !row.subjectsAssigned?.length }),
  register('No classes assigned', { where: (row) => !row.classesAssigned?.length && !row.currentClassRoomName }),
  register('Teacher qualifications', { columns: withField(teacherColumns, 'Qualification', 'qualification') }),
  register('Teacher class assignments', { columns: withField(teacherColumns, 'Classes', (row) => row.classesAssigned?.join(', ')) }),
  register('Teacher subject assignments', { columns: withField(teacherColumns, 'Subjects', (row) => row.subjectsAssigned?.join(', ')) }),
  register('Employment register', { columns: [...teacherColumns, column('Employment type', 'employmentType'), dateColumn('Joined', 'joiningDate'), statusColumn] }),
  breakdown('Staff by department', 'Department', 'department', teachers),
  breakdown('Staff by designation', 'Designation', 'designation', teachers),
  breakdown('Staff by employment type', 'Employment type', 'employmentType', teachers),
  breakdown('Staff by specialization', 'Specialization', 'specialization', teachers),
  breakdown('Teachers per subject', 'Subject', 'subjectsAssigned', teachers, { where: (row) => Boolean(row.subjectsAssigned?.length) }),
  breakdown('Teachers per assigned class', 'Class', 'classesAssigned', teachers, { where: (row) => Boolean(row.classesAssigned?.length) }),
  breakdown('Joining trends by month', 'Joining month', month('joiningDate'), teachers),
];
