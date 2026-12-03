import { column, dateColumn, groupName, statusColumn } from '../reportColumns.js';
import { average, breakdown, count, equals, expandChildren, month, rate, register, total } from './reportCase.js';

const listCount = (key, status) => (row) => row[key]?.filter((item) => item.status === status).length || 0;
const onlineMetrics = [count('Sessions'), count('Completed sessions', equals('status', 'completed')), total('Attended marks', listCount('attendance', 'attended'))];
const participation = expandChildren('attendance', (row) => ({
  sessionTitle: row.title, subject: row.subject, group: groupName(row), scheduledDate: row.scheduledDate,
}));
const participationColumns = [
  column('Student', 'studentName'), column('Session', 'sessionTitle'), column('Subject', 'subject'),
  column('Class', 'group'), dateColumn('Class date', 'scheduledDate'), statusColumn,
];
const time = (row) => [row.startTime, row.endTime].filter(Boolean).join(' – ');
const delivery = [column('Class', 'title'), dateColumn('Date', 'scheduledDate'), column('Time', time),
  column('Time zone', 'timezone'), column('Platform', 'platform'), column('Capacity', 'capacity'), statusColumn];

export const onlineCases = [
  register('Online class register', { metrics: onlineMetrics }),
  register('Scheduled online classes', { where: equals('status', 'scheduled') }),
  register('Live online classes', { where: equals('status', 'live') }),
  register('Completed online classes', { where: equals('status', 'completed') }),
  register('Cancelled online classes', { where: equals('status', 'cancelled') }),
  register('Online schedule and platform', { columns: delivery }),
  register('Completed classes with no attendance marks', { where: (row) => row.status === 'completed' && !row.attendance?.length }),
  register('Classes at or above attendance capacity', { where: (row) => row.capacity > 0 && listCount('attendance', 'attended')(row) >= row.capacity, columns: delivery }),
  register('Classes with missing resources', { where: (row) => !row.resources?.length }),
  register('Online participation register', { expand: participation, columns: participationColumns }),
  register('Attendance in online classes', { expand: participation, columns: participationColumns, where: equals('status', 'attended') }),
  register('Absence marks in online classes', { expand: participation, columns: participationColumns, where: equals('status', 'absent') }),
  register('Registered participants', { expand: participation, columns: participationColumns, where: equals('status', 'registered') }),
  breakdown('Online classes by teacher', 'Teacher', 'teacherName', onlineMetrics),
  breakdown('Online classes by class and section', 'Class', groupName, onlineMetrics),
  breakdown('Online classes by subject', 'Subject', 'subject', onlineMetrics),
  breakdown('Online class platform usage', 'Platform', 'platform', onlineMetrics),
  breakdown('Online sessions by month', 'Month', month('scheduledDate'), onlineMetrics),
  breakdown('Online session status distribution', 'Status', 'status', [count('Sessions')]),
  breakdown('Participation by class and status', 'Class and status',
    (row) => [row.group, row.status].filter(Boolean).join(' · '), [count('Participation marks')], { expand: participation, columns: participationColumns }),
  breakdown('Attended sessions per student', 'Student and admission number',
    (row) => [row.studentName, row.admissionNumber].filter(Boolean).join(' · '), [count('Attended sessions')],
    { expand: participation, columns: participationColumns, where: equals('status', 'attended') }),
];

const graded = equals('status', 'graded');
const submittedLate = (row) => {
  if (row.status === 'late') return true;
  const submitted = new Date(row.submittedAt).getTime();
  const deadline = new Date(row.dueDate).getTime();
  return Boolean(row.dueDate && row.submittedAt && Number.isFinite(deadline) && submitted > deadline);
};
const homeworkMetrics = [count('Assignments'), total('Submissions', (row) => row.submissions?.length || 0),
  total('Graded submissions', listCount('submissions', 'graded'))];
const submissions = expandChildren('submissions', (row) => ({
  assignment: row.title, subject: row.subject, group: groupName(row), dueDate: row.dueDate, maxMarks: row.totalMarks,
}));
const submissionColumns = [
  column('Student', 'studentName'), column('Assignment', 'assignment'), column('Class', 'group'),
  dateColumn('Submitted', 'submittedAt'), column('Marks', 'marks'), column('Maximum marks', 'maxMarks'), statusColumn,
];

export const homeworkCases = [
  register('Homework assignment register', { metrics: homeworkMetrics }),
  register('Published homework', { where: equals('status', 'published') }),
  register('Draft homework', { where: equals('status', 'draft') }),
  register('Closed assignments', { where: equals('status', 'closed') }),
  register('High priority assignments', { where: equals('priority', 'high') }),
  register('Published assignments past their due date', { where: (row) => row.status === 'published' && row.dueDate && new Date(row.dueDate) < new Date() }),
  register('Published homework with no submissions', { where: (row) => row.status === 'published' && !row.submissions?.length }),
  register('Assignments with work awaiting grading', { where: (row) => row.submissions?.some((item) => ['submitted', 'late'].includes(item.status)) }),
  register('Homework submission register', { expand: submissions, columns: submissionColumns }),
  register('Late homework submissions', { expand: submissions, columns: submissionColumns, where: submittedLate }),
  register('Graded homework submissions', { expand: submissions, columns: submissionColumns, where: graded }),
  register('Returned homework', { expand: submissions, columns: submissionColumns, where: equals('status', 'returned') }),
  register('Homework awaiting grading', { expand: submissions, columns: submissionColumns, where: (row) => ['submitted', 'late'].includes(row.status) }),
  breakdown('Homework by class and section', 'Class', groupName, homeworkMetrics),
  breakdown('Homework by teacher', 'Teacher', 'teacherName', homeworkMetrics),
  breakdown('Homework by subject', 'Subject', 'subject', homeworkMetrics),
  breakdown('Assignments by due month', 'Month', month('dueDate'), homeworkMetrics),
  breakdown('Assignments by priority', 'Priority', 'priority', homeworkMetrics),
  breakdown('Submission status breakdown', 'Status', 'status', [count('Submissions')], { expand: submissions, columns: submissionColumns }),
  breakdown('Grade performance by subject', 'Subject', 'subject',
    [count('Graded submissions'), average('Mean marks', 'marks'), rate('Overall points earned', 'marks', 'maxMarks')],
    { expand: submissions, columns: submissionColumns, where: graded }),
  breakdown('Late submissions by class', 'Class', 'group', [count('Late submissions')],
    { expand: submissions, columns: submissionColumns, where: submittedLate }),
];
