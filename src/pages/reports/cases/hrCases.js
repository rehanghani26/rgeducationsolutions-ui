import { column, dateColumn, groupName, money, statusColumn } from '../reportColumns.js';
import { average, breakdown, count, equals, month, register, total } from './reportCase.js';

const pending = equals('status', 'pending');
const leaveMetrics = [count('Applications'), total('Requested days', 'totalDays'),
  total('Approved days', (row) => row.status === 'approved' ? row.totalDays : 0)];
const applicant = (row) => [row.applicantName, row.applicantRole].filter(Boolean).join(' · ');
const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const containsToday = (row) => {
  const today = todayKey();
  return row.startDate?.slice(0, 10) <= today && row.endDate?.slice(0, 10) >= today;
};

export const leaveCases = [
  register('Leave application register', { metrics: leaveMetrics }),
  register('Pending leave approvals', { where: pending, metrics: leaveMetrics }),
  register('Approved leave applications', { where: equals('status', 'approved'), metrics: leaveMetrics }),
  register('Rejected leave applications', { where: equals('status', 'rejected'), metrics: leaveMetrics }),
  register('Cancelled leave applications', { where: equals('status', 'cancelled'), metrics: leaveMetrics }),
  register('Student leave applications', { where: equals('applicantRole', 'student'), metrics: leaveMetrics }),
  register('Teacher leave applications', { where: equals('applicantRole', 'teacher'), metrics: leaveMetrics }),
  register('Staff and admin leave applications', { where: (row) => ['staff', 'admin'].includes(row.applicantRole), metrics: leaveMetrics }),
  register('Approved leave in effect today', { where: (row) => row.status === 'approved' && containsToday(row), metrics: leaveMetrics }),
  register('Leave requests longer than five days', { where: (row) => row.totalDays > 5, metrics: leaveMetrics }),
  register('Single day leave requests', { where: (row) => row.totalDays === 1, metrics: leaveMetrics }),
  register('Pending requests whose start date has passed', { where: (row) => pending(row) && row.startDate && row.startDate.slice(0, 10) < todayKey(),
    columns: [column('Applicant', 'applicantName'), dateColumn('Requested on', 'createdAt'), dateColumn('Start', 'startDate'), column('Days', 'totalDays'), statusColumn] }),
  breakdown('Leave days by applicant', 'Applicant and role', applicant, leaveMetrics),
  breakdown('Leave requests by role', 'Role', 'applicantRole', leaveMetrics),
  breakdown('Leave days by category', 'Category', 'category', leaveMetrics),
  breakdown('Leave approval outcomes', 'Outcome', 'status', leaveMetrics),
  breakdown('Leave requests by start month', 'Start month', month('startDate'), leaveMetrics),
  breakdown('Leave filing trends', 'Application month', month('createdAt'), leaveMetrics),
  breakdown('Student leave by class', 'Class and section', groupName, leaveMetrics, { where: equals('applicantRole', 'student') }),
  breakdown('Approved leave days by teacher', 'Teacher', 'applicantName', leaveMetrics, { where: (row) => row.status === 'approved' && row.applicantRole === 'teacher' }),
  breakdown('Pending requests by leave category', 'Category', 'category', leaveMetrics, { where: pending }),
];

const paid = equals('paymentStatus', 'paid');
const pendingPay = equals('paymentStatus', 'pending');
const gross = (row) => row.disbursementDetails?.grossPay ?? row.salaryStructure?.grossPay;
const net = (row) => row.disbursementDetails?.netPay ?? row.salaryStructure?.adjustedNetPay;
const lop = (row) => row.disbursementDetails?.lopDeduction ?? row.attendanceMetrics?.lopDeduction;
const staff = [column('Staff member', 'name'), column('Employee ID', 'employeeId'), column('Department', 'department')];
const component = (label, key) => column(label, (row) => money(row.disbursementDetails?.[key] ?? row.salaryStructure?.[key]));
const financeMetrics = [count('Staff'), total('Gross pay (INR)', gross), total('Net pay (INR)', net)];
const payIndicators = [...financeMetrics, count('Paid staff', paid), count('Pending staff', pendingPay)];
const payrollAttendance = [
  ...staff,
  column('Working days', (row) => row.disbursementDetails?.workingDays ?? row.attendanceMetrics?.workingDays),
  column('Present days', (row) => row.disbursementDetails?.presentDays ?? row.attendanceMetrics?.presentDays),
  column('Loss of pay days', (row) => row.disbursementDetails?.lopDays ?? row.attendanceMetrics?.lopDays),
  column('Loss of pay amount', (row) => money(lop(row))),
];

export const payrollCases = [
  register('Salary register', { metrics: payIndicators }),
  register('Paid payroll register', { where: paid, metrics: financeMetrics }),
  register('Pending payroll register', { where: pendingPay, metrics: financeMetrics }),
  register('Staff with configured salaries', { where: (row) => row.isSalaryConfigured === true }),
  register('Staff missing salary configuration', { where: (row) => row.isSalaryConfigured === false }),
  register('Staff with zero net pay', { where: (row) => net(row) === 0 }),
  register('Basic pay and allowances', { columns: [...staff, component('Basic pay', 'basicPay'), component('HRA', 'hra'), component('DA', 'da'), component('Other allowances', 'specialAllowance')] }),
  register('Statutory and other deductions', { columns: [...staff, component('PF', 'pfDeduction'), component('Tax', 'taxDeduction'), component('Other deductions', 'otherDeductions')] }),
  register('Payroll attendance and leave deductions', { columns: payrollAttendance }),
  register('Staff with loss of pay deductions', { where: (row) => lop(row) > 0, columns: payrollAttendance, metrics: [total('Loss of pay (INR)', lop)] }),
  register('Disbursed payment modes', { where: paid, columns: [...staff, column('Payment mode', (row) => row.disbursementDetails?.paymentMode)] }),
  breakdown('Payroll cost by department', 'Department', 'department', payIndicators),
  breakdown('Payroll by role', 'Role', 'role', financeMetrics),
  breakdown('Payroll by designation', 'Designation', 'designation', financeMetrics),
  breakdown('Payroll disbursement status', 'Payment status', 'paymentStatus', financeMetrics),
  breakdown('Disbursement by payment mode', 'Mode', (row) => row.disbursementDetails?.paymentMode, financeMetrics, { where: paid }),
  breakdown('Pending amount by department', 'Department', 'department', financeMetrics, { where: pendingPay }),
  breakdown('Paid amount by department', 'Department', 'department', financeMetrics, { where: paid }),
  breakdown('Loss of pay by department', 'Department', 'department', [count('Staff affected'), total('Loss of pay (INR)', lop)], { where: (row) => lop(row) > 0 }),
  breakdown('Average net pay by department', 'Department', 'department', [count('Staff'), average('Mean net pay (INR)', net)]),
  breakdown('Salary configuration coverage', 'Salary configuration', (row) => row.isSalaryConfigured ? 'Configured' : 'Unconfigured', [count('Staff')]),
];
