import { attendanceCases, examCases, resultCases } from './academicCases.js';
import { leaveCases, payrollCases } from './hrCases.js';
import { homeworkCases, onlineCases } from './learningCases.js';
import { hostelCases, libraryCases, transportCases } from './logisticsCases.js';
import { studentCases, teacherCases } from './peopleCases.js';

export const reportCatalog = {
  students: { group: 'People', cases: studentCases },
  teachers: { group: 'People', cases: teacherCases },
  attendance: { group: 'Academics', cases: attendanceCases },
  exams: { group: 'Academics', cases: examCases },
  results: { group: 'Academics', cases: resultCases },
  'online-classes': { group: 'Academics', cases: onlineCases },
  homework: { group: 'Academics', cases: homeworkCases },
  leave: { group: 'HR and Payroll', cases: leaveCases },
  payroll: { group: 'HR and Payroll', cases: payrollCases },
  transport: { group: 'Operations', cases: transportCases },
  hostel: { group: 'Operations', cases: hostelCases },
  library: { group: 'Operations', cases: libraryCases },
};
