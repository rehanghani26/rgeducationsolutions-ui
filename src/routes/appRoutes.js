/**
 * @file appRoutes.js
 * @description Application route configuration objects array.
 * Mirrors the EODSrc/routes/appRoutes.js pattern.
 */

import {
  Login,
  Signup,
  Dashboard,
  AllStudents,
  StudentBulkImport,
  StudentDetails,
  StudentEdit,
  AllTeacher,
  TeacherBulkImport,
  TeacherDetails,
  TeacherEdit,
  AllFees,
  FeeDetails,
  FeeEdit,
  AllInventory,
  InventoryDetails,
  InventoryEdit,
  InventoryPurchase,
  AllVendors,
  VendorDetails,
  AllClasses,
  ClassDetails,
  ClassSyllabusPage,
  AcademicManagement,
  AttendanceManagement,
  AllExams,
  ExamDetails,
  // TimetableManagement, // Moved to Settings → Class Timetable Builder tab
  ResultsManagement,
  LeaveManagement,
  AllPayroll,
  StaffPayrollDetails,
  LibraryManagement,
  LibraryBookLists,
  AllTransport,
  TransportDetails,
  AllHostels,
  HostelDetails,
  CertificatesManagement,
  NoticeBoardPage,
  NotificationsManagement,
  ReportsManagement,
  reportDefinitions,
  // AuditLogList, // Moved to Settings -> Security Audit Logs tab
  Settings,
  settingPageRoutes,
  ProfileSettings,
  OnlineClassesManagement,
  HomeworkManagement,
  AllUsers,
  UserDetails,
  AiMode,
  VerifyCertificatePage,
  SuspendedPage,
} from '../pages/index.js';

import { ROUTES } from './routes.js';
import { ServerMaintenance } from '../components/index.js';

const appRoutes = [
  // ─── Public Authentication Routes ──────────────────────────────────────────
  { path: ROUTES.LOGIN, element: Login, name: 'login', public: true },
  { path: ROUTES.SIGNUP, element: Signup, name: 'signup', public: true },
  { path: ROUTES.SUSPENDED, element: SuspendedPage, name: 'suspended', public: true },
  { path: ROUTES.VERIFY_CERTIFICATE, element: VerifyCertificatePage, name: 'verify-certificate', public: true },

  // ─── Protected Application Routes ───────────────────────────────────────────
  { path: ROUTES.DASHBOARD, element: Dashboard, name: 'dashboard', module: 'dashboard', navTitle: 'Dashboard' },

  // Students
  { path: ROUTES.STUDENTS.LIST, element: AllStudents, name: 'student-list', module: 'students' },
  { path: ROUTES.STUDENTS.CREATE, element: StudentEdit, name: 'student-create', module: 'students', action: 'ADD_STUDENT' },
  { path: ROUTES.STUDENTS.BULK_IMPORT, element: StudentBulkImport, name: 'student-import', module: 'students', action: 'BULK_IMPORT_STUDENTS' },
  { path: ROUTES.STUDENTS.DETAIL_PARAM, element: StudentDetails, name: 'student-detail', module: 'students' },
  { path: ROUTES.STUDENTS.EDIT_PARAM, element: StudentEdit, name: 'student-edit', module: 'students', action: 'EDIT_STUDENT' },

  // Teachers
  { path: ROUTES.TEACHERS.LIST, element: AllTeacher, name: 'teacher-list', module: 'teachers' },
  { path: ROUTES.TEACHERS.CREATE, element: TeacherEdit, name: 'teacher-create', module: 'teachers', action: 'ADD_TEACHER' },
  { path: ROUTES.TEACHERS.BULK_IMPORT, element: TeacherBulkImport, name: 'teacher-import', module: 'teachers', action: 'BULK_IMPORT_TEACHERS' },
  { path: ROUTES.TEACHERS.DETAIL_PARAM, element: TeacherDetails, name: 'teacher-detail', module: 'teachers' },
  { path: ROUTES.TEACHERS.EDIT_PARAM, element: TeacherEdit, name: 'teacher-edit', module: 'teachers', action: 'EDIT_TEACHER' },

  // Fees / Finance
  { path: ROUTES.FEES.LIST, element: AllFees, name: 'fee-list', module: 'fees' },
  { path: ROUTES.FEES.CREATE, element: FeeEdit, name: 'fee-create', module: 'fees', action: 'COLLECT_FEE' },
  { path: ROUTES.FEES.DETAIL_PARAM, element: FeeDetails, name: 'fee-detail', module: 'fees' },
  { path: ROUTES.FEES.EDIT_PARAM, element: FeeEdit, name: 'fee-edit', module: 'fees', action: 'EDIT_FEE_RECORD' },

  // Inventory
  { path: ROUTES.INVENTORY.LIST, element: AllInventory, name: 'inventory-list', module: 'inventory' },
  { path: ROUTES.INVENTORY.BUY, element: InventoryPurchase, name: 'inventory-buy', module: 'inventory', action: 'CREATE_PURCHASE_ORDER' },
  { path: ROUTES.INVENTORY.ADD_STOCK, element: InventoryEdit, name: 'inventory-add-stock', module: 'inventory', action: 'ADD_INVENTORY_ITEM' },
  { path: ROUTES.INVENTORY.DETAIL_PARAM, element: InventoryDetails, name: 'inventory-detail', module: 'inventory' },
  { path: ROUTES.INVENTORY.EDIT_PARAM, element: InventoryEdit, name: 'inventory-edit', module: 'inventory', action: 'EDIT_INVENTORY_ITEM' },

  // Vendors
  { path: ROUTES.VENDORS.LIST, element: AllVendors, name: 'vendor-list', module: 'vendors' },
  { path: ROUTES.VENDORS.DETAIL_PARAM, element: VendorDetails, name: 'vendor-detail', module: 'vendors' },

  // Academics
  { path: ROUTES.ACADEMICS.BASE, element: AcademicManagement, name: 'academic-overview', module: 'academics' },
  { path: ROUTES.ACADEMICS.CLASSES, element: AllClasses, name: 'class-list', module: 'academics' },
  { path: ROUTES.ACADEMICS.CLASS_PARAM, element: ClassDetails, name: 'class-detail', module: 'academics' },
  { path: ROUTES.ACADEMICS.SYLLABUS, element: ClassSyllabusPage, name: 'class-syllabus', module: 'syllabus' },
  { path: ROUTES.ACADEMICS.SECTIONS, element: AcademicManagement, name: 'academic-sections', module: 'academics' },
  { path: ROUTES.ACADEMICS.SUBJECTS, element: AcademicManagement, name: 'academic-subjects', module: 'academics' },

  // Attendance
  { path: ROUTES.ATTENDANCE, element: AttendanceManagement, name: 'attendance', module: 'attendance' },

  // Exams
  { path: ROUTES.EXAMS.LIST, element: AllExams, name: 'exam-list', module: 'exams' },
  { path: ROUTES.EXAMS.DETAIL_PARAM, element: ExamDetails, name: 'exam-detail', module: 'exams' },

  // Other Modules
  // Timetable — moved into Settings > Class Timetable Builder
  // { path: ROUTES.TIMETABLE, element: TimetableManagement, name: 'timetable', module: 'timetable' },
  { path: ROUTES.RESULTS, element: ResultsManagement, name: 'results', module: 'results' },
  { path: ROUTES.LEAVE, element: LeaveManagement, name: 'leave', module: 'leave' },
  { path: ROUTES.PAYROLL, element: AllPayroll, name: 'payroll', module: 'payroll' },
  { path: ROUTES.PAYROLL_DETAIL, element: StaffPayrollDetails, name: 'payroll-detail', module: 'payroll' },
  { path: ROUTES.LIBRARY, element: LibraryManagement, name: 'library', module: 'library' },
  { path: ROUTES.LIBRARY_BOOK_LISTS, element: LibraryBookLists, name: 'prescribed-book-lists', module: 'library' },
  { path: ROUTES.TRANSPORT, element: AllTransport, name: 'transport', module: 'transport' },
  { path: ROUTES.TRANSPORT + '/vehicles/:vehicleId', element: TransportDetails, name: 'transport-vehicle', module: 'transport' },
  { path: ROUTES.TRANSPORT + '/routes/:routeId', element: TransportDetails, name: 'transport-route', module: 'transport' },
  { path: ROUTES.HOSTEL, element: AllHostels, name: 'hostel', module: 'hostel' },
  { path: ROUTES.HOSTEL + '/:hostelId', element: HostelDetails, name: 'hostel-details', module: 'hostel' },
  { path: ROUTES.CERTIFICATES, element: CertificatesManagement, name: 'certificates', module: 'certificates' },
  { path: ROUTES.NOTICES, element: NoticeBoardPage, name: 'notices', module: 'notifications' },
  { path: ROUTES.NOTIFICATIONS, element: NotificationsManagement, name: 'notifications', module: 'notifications' },
  { path: ROUTES.REPORTS, element: ReportsManagement, name: 'reports', module: 'reports' },
  ...reportDefinitions.map(({ module, path }) => ({
    path, element: ReportsManagement, name: module + '-report', module: 'reports',
  })),

  // System
  { path: ROUTES.USER_MANAGEMENT, element: AllUsers, name: 'user-management', module: 'user-management', action: 'VIEW_STAFF_ACCOUNTS' },
  { path: ROUTES.USER_DETAIL, element: UserDetails, name: 'user-detail', module: 'user-management', action: 'VIEW_STAFF_ACCOUNTS' },
  // Audit Logs moved to Settings -> /settings/audit-logs
  { path: ROUTES.PROFILE, element: ProfileSettings, name: 'profile', module: 'profile' },
  { path: ROUTES.SETTINGS, element: Settings, name: 'settings', children: settingPageRoutes },

  // Learning Modules
  { path: ROUTES.ONLINE_CLASSES, element: OnlineClassesManagement, name: 'online-classes', module: 'online-classes' },
  { path: ROUTES.HOMEWORK, element: HomeworkManagement, name: 'homework', module: 'homework' },

  // AI Hub
  { path: ROUTES.AI_MODE, element: AiMode, name: 'ai-mode', module: 'ai-mode', fullScreen: true },

  // Maintenance Page (Public)
  { path: ROUTES.MAINTENANCE, element: ServerMaintenance, name: 'maintenance', public: true, fullScreen: true },
];

export default appRoutes;
