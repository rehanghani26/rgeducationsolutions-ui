import {
  ATTENDANCE_URLS, EXAM_URLS, HOMEWORK_URLS, LEAVE_URLS,
  ONLINE_CLASS_URLS, RESULT_URLS, STUDENT_URLS, TEACHER_URLS,
} from '../../constants/urls.js';
import { ROUTES } from '../../routes/routes.js';
import { attendanceRate, column, countItems, dateColumn, groupName, money, reportId, statusColumn } from './reportColumns.js';
import { hostelReport, libraryReport, transportReport } from './reportWorkspaces.js';

const statusFilter = (...values) => ({ name: 'status', label: 'Status', values });
const searchFilter = { name: 'search', label: 'Search', type: 'search' };
const classFilter = { name: 'className', label: 'Class', type: 'class' };

export const academicReport = {
  title: 'Class-wise Academic Reports', module: 'reports', action: 'VIEW_ACADEMIC_REPORTS',
  url: '/erp/reports/academic', key: 'classes',
  columns: [
    column('Class', 'className'), column('Students', 'students'), column('Passout', 'passout'),
    column('Attendance', (row) => attendanceRate(row.present, row.attendanceTotal)),
    column('Fees paid', (row) => money(row.amountPaid)),
    column('Passed results', (row) => row.passed + ' / ' + row.graded),
  ],
};

export const reportDefinitions = [
  {
    title: 'Students', module: 'students', path: 'student', source: ROUTES.STUDENTS.LIST,
    url: STUDENT_URLS.BASE, key: 'students', isPaged: true, filters: [searchFilter, classFilter],
    recordLink: (row) => ROUTES.STUDENTS.detail(reportId(row)),
    columns: [
      column('Student', 'name'), column('Admission no.', 'admissionNumber'), column('Class', groupName),
      column('Roll no.', 'rollNumber'), dateColumn('Admission date', 'admissionDate'), statusColumn,
    ],
  },
  {
    title: 'Teachers', module: 'teachers', path: 'teacher', source: ROUTES.TEACHERS.LIST,
    url: TEACHER_URLS.BASE, key: 'teachers', isPaged: true, filters: [searchFilter, statusFilter('active', 'inactive')],
    recordLink: (row) => ROUTES.TEACHERS.detail(reportId(row)),
    columns: [
      column('Teacher', 'name'), column('Employee ID', 'employeeId'), column('Department', 'department'),
      column('Designation', 'designation'), dateColumn('Joining date', 'joiningDate'), statusColumn,
    ],
  },
  {
    title: 'Attendance', module: 'attendance', action: 'VIEW_ATTENDANCE_REGISTER',
    url: ATTENDANCE_URLS.BASE, source: ROUTES.ATTENDANCE, key: 'records', isPaged: true,
    filters: [
      { name: 'type', label: 'Register', values: ['student', 'teacher'] },
      { name: 'startDate', label: 'From', type: 'date' },
      { name: 'endDate', label: 'To', type: 'date' },
    ],
    columns: [
      dateColumn('Date', (row) => row.attendanceDateKey || row.attendanceDate || row.attendanceTakenDate || row.date),
      column('Register', 'type'), column('Class or department', (row) => groupName(row) || row.department),
      column('Present', 'present'), column('Absent', 'absent'), column('On leave', 'leave'),
      column('Marked', 'total'), column('Attendance', (row) => attendanceRate(row.present, row.total)),
    ],
  },
  {
    title: 'Exams', module: 'exams', url: EXAM_URLS.BASE, source: ROUTES.EXAMS.LIST, key: 'exams', isPaged: true,
    recordLink: (row) => ROUTES.EXAMS.detail(reportId(row)),
    filters: [searchFilter, statusFilter('upcoming', 'ongoing', 'completed')],
    columns: [
      column('Exam', 'name'), column('Term', 'term'), dateColumn('Start date', 'date'), dateColumn('End date', 'endDate'),
      column('Classes', (row) => [...new Set(row.classTargets?.length
        ? row.classTargets.map(groupName).filter(Boolean) : row.classNames?.length ? row.classNames : row.classes || [])].join(', ')),
      column('Subjects', (row) => countItems(row.subjectSchedule?.length ? row.subjectSchedule : row.subjects)), statusColumn,
    ],
  },
  {
    title: 'Results', module: 'results', action: 'VIEW_CLASS_RESULTS', url: RESULT_URLS.BASE,
    source: ROUTES.RESULTS, key: 'results', isPaged: true, filters: [classFilter, statusFilter('draft', 'published')],
    columns: [
      column('Student', 'studentName'), column('Exam', 'examName'), column('Class', groupName),
      column('Marks', (row) => row.totalMaxMarks > 0 ? row.totalObtained + ' / ' + row.totalMaxMarks : null),
      column('Score', (row) => row.percentage == null ? null : row.percentage + '%'),
      column('Grade', 'grade'), column('Rank', 'rank'),
      column('Outcome', (row) => row.isPassed == null ? null : row.isPassed ? 'Passed' : 'Failed'), statusColumn,
    ],
  },
  {
    title: 'Online Classes', module: 'online-classes', url: ONLINE_CLASS_URLS.BASE, source: ROUTES.ONLINE_CLASSES,
    key: 'onlineClasses', isPaged: true, filters: [searchFilter, statusFilter('scheduled', 'live', 'completed', 'cancelled')],
    columns: [
      column('Class title', 'title'), column('Subject', 'subject'), column('Class', groupName),
      column('Teacher', 'teacherName'), dateColumn('Scheduled date', 'scheduledDate'),
      column('Time', (row) => [row.startTime, row.endTime].filter(Boolean).join(' – ')),
      column('Attended', (row) => countItems(row.attendance?.filter((item) => item.status === 'attended'))), statusColumn,
    ],
  },
  {
    title: 'Homework', module: 'homework', url: HOMEWORK_URLS.BASE, source: ROUTES.HOMEWORK,
    key: 'homework', isPaged: true, filters: [searchFilter, statusFilter('draft', 'published', 'closed')],
    columns: [
      column('Assignment', 'title'), column('Subject', 'subject'), column('Class', groupName),
      column('Teacher', 'teacherName'), dateColumn('Due date', 'dueDate'),
      column('Submissions', (row) => countItems(row.submissions)),
      column('Graded', (row) => countItems(row.submissions?.filter((item) => item.status === 'graded'))), statusColumn,
    ],
  },
  {
    title: 'Leave', module: 'leave', action: 'VIEW_ALL_LEAVES', url: LEAVE_URLS.ALL, source: ROUTES.LEAVE,
    key: 'leaves', isPaged: true, filters: [searchFilter, statusFilter('pending', 'approved', 'rejected', 'cancelled')],
    columns: [
      column('Applicant', 'applicantName'), column('Role', 'applicantRole'), column('Category', 'category'),
      dateColumn('From', 'startDate'), dateColumn('To', 'endDate'), column('Days', 'totalDays'), statusColumn,
    ],
  },
  {
    title: 'Payroll', module: 'payroll', url: '/payroll/staff', source: ROUTES.PAYROLL, key: 'staff',
    filters: [searchFilter, { name: 'period', label: 'Pay period', type: 'month' }],
    recordLink: (row) => ROUTES.PAYROLL_DETAIL.replace(':id', encodeURIComponent(reportId(row))),
    columns: [
      column('Staff member', 'name'), column('Employee ID', 'employeeId'), column('Department', 'department'),
      column('Gross pay', (row) => money(row.disbursementDetails?.grossPay ?? row.salaryStructure?.grossPay)),
      column('Net pay', (row) => money(row.disbursementDetails?.netPay ?? row.salaryStructure?.adjustedNetPay)),
      column('Payment', 'paymentStatus'),
    ],
  },
  transportReport,
  hostelReport,
  libraryReport,
].map((report) => ({
  ...report,
  path: '/' + (report.path || report.module) + '/reports',
}));

export function canViewReport(report, { hasModule, can }) {
  return hasModule(report.module) && (!report.action || can(report.action));
}
