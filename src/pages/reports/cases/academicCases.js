import { column, dateColumn, groupName, statusColumn } from '../reportColumns.js';
import { average, breakdown, count, equals, expandChildren, month, rate, register, total } from './reportCase.js';

const attendanceDate = (row) => row.attendanceDateKey || row.attendanceDate || row.date || row.attendanceTakenDate;
const registers = [count('Registers'), total('Present marks', 'present'), total('Absent marks', 'absent'),
  total('Leave marks', 'leave'), rate('Present rate', 'present', 'total')];
const personMarks = expandChildren('students', (row) => ({ date: attendanceDate(row), group: groupName(row), registerType: row.type }));
const marksColumns = [column('Name', 'name'), dateColumn('Date', 'date'), column('Register', 'registerType'), column('Group', 'group'), statusColumn];
const marks = (status) => ({ expand: personMarks, columns: marksColumns, where: equals('status', status) });

export const attendanceCases = [
  register('Attendance register', { metrics: registers }),
  register('Student attendance registers', { where: equals('type', 'student'), metrics: registers }),
  register('Teacher attendance registers', { where: equals('type', 'teacher'), metrics: registers }),
  register('Registers with absences', { where: (row) => row.absent > 0, metrics: registers }),
  register('Registers with approved leave marks', { where: (row) => row.leave > 0, metrics: registers }),
  register('Registers with late marks', { where: (row) => row.late > 0,
    columns: [dateColumn('Date', attendanceDate), column('Group', groupName), column('Late marks', 'late'), column('Marked', 'total')] }),
  register('Registers with half days', { where: (row) => row.halfDay > 0,
    columns: [dateColumn('Date', attendanceDate), column('Group', groupName), column('Half days', 'halfDay'), column('Marked', 'total')] }),
  register('Registers with fewer than 75% present', { where: (row) => row.total > 0 && row.present / row.total < 0.75, metrics: registers }),
  register('Registers with everyone present', { where: (row) => row.total > 0 && row.present === row.total, metrics: registers }),
  register('Individual attendance marks', { expand: personMarks, columns: marksColumns }),
  register('Individual absence marks', marks('absent')),
  register('Individual late marks', marks('late')),
  register('Individual leave marks', marks('leave')),
  breakdown('Attendance by day', 'Day', (row) => String(attendanceDate(row) || '').slice(0, 10), registers),
  breakdown('Monthly attendance summary', 'Month', month(attendanceDate), registers),
  breakdown('Student attendance by class', 'Class', 'className', registers, { where: equals('type', 'student') }),
  breakdown('Attendance by class and section', 'Class and section', groupName, registers, { where: equals('type', 'student') }),
  breakdown('Attendance by register type', 'Register', 'type', registers),
  breakdown('Attendance recorded by staff member', 'Recorded by', (row) => row.takenBy?.name, registers),
  breakdown('Individual attendance mark distribution', 'Mark', 'status', [count('Marks')], { expand: personMarks, columns: marksColumns }),
  breakdown('Late and half day marks by month', 'Month', month(attendanceDate), [total('Late marks', 'late'), total('Half days', 'halfDay')]),
];

const exams = [count('Exams')];
const examTargets = (row) => row.classTargets?.length ? row.classTargets.map(groupName).filter(Boolean) : row.classNames?.length ? row.classNames : row.classes;
const examSubjects = (row) => row.subjectSchedule?.length ? row.subjectSchedule.map(({ subjectName }) => subjectName) : row.subjects;
const examSchedule = expandChildren('subjectSchedule', (row) => ({ examName: row.name, term: row.term }));
const examScheduleColumns = [column('Exam', 'examName'), column('Subject', 'subjectName'), dateColumn('Date', 'examDate'),
  column('Start', 'startTime'), column('End', 'endTime'), column('Maximum marks', 'maxMarks'), column('Pass marks', 'passMarks')];
const examVenue = [column('Exam', 'name'), dateColumn('Start', 'date'), column('Venue', 'venue'), column('Supervisor', 'supervisor')];

export const examCases = [
  register('Exam register'),
  register('Upcoming exams', { where: equals('status', 'upcoming') }),
  register('Exams in progress', { where: equals('status', 'ongoing') }),
  register('Completed exams', { where: equals('status', 'completed') }),
  register('Multi-day exams', { where: (row) => row.endDate?.slice(0, 10) > row.date?.slice(0, 10) }),
  register('Exams with no class assignment', { where: (row) => !examTargets(row)?.length }),
  register('Exams with no subject schedule', { where: (row) => !row.subjectSchedule?.length }),
  register('Exams with no venue', { where: (row) => !row.venue, columns: examVenue }),
  register('Exams with no supervisor', { where: (row) => !row.supervisor, columns: examVenue }),
  register('Exam venue and supervisor register', { columns: examVenue }),
  register('Subject timetable', { expand: examSchedule, columns: examScheduleColumns }),
  register('Subjects with missing timetable date', { expand: examSchedule, columns: examScheduleColumns, where: (row) => !row.examDate }),
  register('Subjects with incomplete timetable times', { expand: examSchedule, columns: examScheduleColumns, where: (row) => !row.startTime || !row.endTime }),
  breakdown('Exams by term', 'Term', 'term', exams),
  breakdown('Exams by lifecycle status', 'Status', 'status', exams),
  breakdown('Exams by start month', 'Month', month('date'), exams),
  breakdown('Exams by class or section', 'Class or section', examTargets, exams),
  breakdown('Exams by subject', 'Subject', examSubjects, exams),
  breakdown('Exams per venue', 'Venue', 'venue', exams, { where: (row) => Boolean(row.venue) }),
  breakdown('Exams per supervisor', 'Supervisor', 'supervisor', exams, { where: (row) => Boolean(row.supervisor) }),
  breakdown('Scheduled subjects per exam', 'Exam', 'examName', [count('Scheduled subjects')], { expand: examSchedule, columns: examScheduleColumns }),
];

const published = equals('status', 'published');
const isPassing = (row) => row.isPassed === true;
const isFailed = (row) => row.isPassed === false;
const scores = [count('Results'), count('Passed', isPassing), count('Failed', isFailed),
  average('Average score (%)', 'percentage'),
  rate('Pass rate', (row) => Number(isPassing(row)), (row) => Number(typeof row.isPassed === 'boolean'))];
const subjectMarks = expandChildren('marks', (row) => ({ exam: row.examName, student: row.studentName, group: groupName(row), published: published(row) }));
const subjectColumns = [column('Student', 'student'), column('Exam', 'exam'), column('Subject', 'subjectName'),
  column('Marks obtained', 'obtained'), column('Maximum marks', 'maxMarks'), column('Grade', 'grade')];

export const resultCases = [
  register('Results register', { metrics: scores }),
  register('Published results', { where: published, metrics: scores }),
  register('Draft results', { where: equals('status', 'draft'), metrics: scores }),
  register('Passing results', { where: (row) => published(row) && isPassing(row), metrics: scores }),
  register('Results requiring remediation', { where: (row) => published(row) && isFailed(row), metrics: scores }),
  register('Top three ranks', { where: (row) => published(row) && row.rank >= 1 && row.rank <= 3 }),
  register('Scores of 90% or higher', { where: (row) => published(row) && row.percentage >= 90 }),
  register('Scores below 50%', { where: (row) => published(row) && row.totalMaxMarks > 0 && row.percentage < 50 }),
  register('Results with missing grades', { where: (row) => published(row) && !row.grade }),
  register('Individual subject results', { expand: subjectMarks, columns: subjectColumns, where: (row) => row.published }),
  register('Failed subject results', { expand: subjectMarks, columns: subjectColumns, where: (row) => row.published && row.isPassed === false }),
  breakdown('Exam performance summary', 'Exam', 'examName', scores, { where: published }),
  breakdown('Class performance summary', 'Class', 'className', scores, { where: published }),
  breakdown('Section performance summary', 'Class and section', groupName, scores, { where: published }),
  breakdown('Grade distribution', 'Grade', 'grade', [count('Published results')], { where: published }),
  breakdown('Results by publication status', 'Status', 'status', [count('Results')]),
  breakdown('Results published by month', 'Publication month', month('publishedAt'), scores, { where: published }),
  breakdown('Performance by exam term', 'Term', 'examTerm', scores, { where: published }),
  breakdown('Exam performance by class', 'Exam and class', (row) => [row.examName, row.className].filter(Boolean).join(' · '), scores, { where: published }),
  breakdown('Subject performance summary', 'Subject', 'subjectName',
    [count('Marksheets'), average('Average marks', 'obtained'), rate('Overall points earned', 'obtained', 'maxMarks')],
    { expand: subjectMarks, columns: subjectColumns, where: (row) => row.published }),
  breakdown('Failed subjects by class', 'Class and section', 'group', [count('Failed subject entries')],
    { expand: subjectMarks, columns: subjectColumns, where: (row) => row.published && row.isPassed === false }),
];
