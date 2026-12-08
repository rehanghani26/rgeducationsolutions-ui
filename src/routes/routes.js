/**
 * @file routes.js
 * @description Centralized frontend route path constants.
 *
 * All route paths are defined here as plain strings or helper functions.
 */

export const ROUTES = {
  // ── Auth ────────────────────────────────────────────────────────────────
  LOGIN:     '/login',
  SIGNUP:    '/signup',
  SUSPENDED: '/suspended',

  // ── Dashboard ────────────────────────────────────────────────────────────
  DASHBOARD: '/',

  // ── Students ─────────────────────────────────────────────────────────────
  STUDENTS: {
    LIST:         '/students',
    CREATE:       '/students/new',
    BULK_IMPORT:  '/students/import',
    DETAIL_PARAM: '/students/:studentId',
    EDIT_PARAM:   '/students/:studentId/edit',
    detail: (id = ':studentId') => `/students/${id}`,
    edit:   (id = ':studentId') => `/students/${id}/edit`,
  },

  // ── Teachers ─────────────────────────────────────────────────────────────
  TEACHERS: {
    LIST:         '/teachers',
    CREATE:       '/teachers/new',
    BULK_IMPORT:  '/teachers/import',
    DETAIL_PARAM: '/teachers/:teacherId',
    EDIT_PARAM:   '/teachers/:teacherId/edit',
    detail: (id = ':teacherId') => `/teachers/${id}`,
    edit:   (id = ':teacherId') => `/teachers/${id}/edit`,
  },

  // ── Fees & Finance ───────────────────────────────────────────────────────
  FEES: {
    LIST:         '/fees',
    CREATE:       '/fees/new',
    DETAIL_PARAM: '/fees/:id',
    EDIT_PARAM:   '/fees/:id/edit',
    detail: (id = ':id') => `/fees/${id}`,
    edit:   (id = ':id') => `/fees/${id}/edit`,
  },

  // ── Inventory ────────────────────────────────────────────────────────────
  INVENTORY: {
    LIST:         '/inventory',
    BUY:          '/inventory/new',
    ADD_STOCK:    '/inventory/stock/new',
    DETAIL_PARAM: '/inventory/:id',
    EDIT_PARAM:   '/inventory/:id/edit',
    detail: (id = ':id') => `/inventory/${id}`,
    edit:   (id = ':id') => `/inventory/${id}/edit`,
  },

  // ── Vendors ──────────────────────────────────────────────────────────────
  VENDORS: {
    LIST:         '/vendors',
    CREATE:       '/vendors/new',
    DETAIL_PARAM: '/vendors/:id',
    detail: (id = ':id') => `/vendors/${id}`,
  },

  // ── Academics ────────────────────────────────────────────────────────────
  ACADEMICS: {
    BASE:         '/academics',
    OVERVIEW:     '/academics',
    CLASSES:      '/academics/classes',
    CLASS_PARAM:  '/academics/classes/:classId',
    SECTIONS:     '/academics/sections',
    SUBJECTS:     '/academics/subjects',
    SYLLABUS:     '/academics/syllabus',
    classDetail: (id = ':classId') => `/academics/classes/${id}`,
  },

  // ── Attendance ───────────────────────────────────────────────────────────
  ATTENDANCE: '/attendance',

  // ── Exams ────────────────────────────────────────────────────────────────
  EXAMS: {
    LIST:         '/exams',
    DETAIL_PARAM: '/exams/:id',
    detail: (id = ':id') => `/exams/${id}`,
  },

  // ── Module Routes (Direct String Paths) ──────────────────────────────────────────────
  TIMETABLE:     '/timetable',
  RESULTS:       '/results',
  LEAVE:         '/leave',
  PROFILE:       '/profile',
  PAYROLL:       '/payroll',
  PAYROLL_DETAIL: '/payroll/:id',
  payrollDetail: (id = ':id') => `/payroll/${id}`,
  LIBRARY:       '/library',
  LIBRARY_BOOK_LISTS: '/library/prescribed-books',
  TRANSPORT:     '/transport',
  HOSTEL:        '/hostel',
  CERTIFICATES:  '/certificates',
  NOTICES:       '/notices',
  NOTIFICATIONS: '/notifications',
  REPORTS:       '/reports',

  // ── Certificate Sub-routes ──────────────────────────────────────────────────────────────
  // Public verification page — no authentication required
  VERIFY_CERTIFICATE: '/verify/certificate/:token',
  verifyCertificate: (token = ':token') => `/verify/certificate/${token}`,

  // ── System ───────────────────────────────────────────────────────────────
  AUDIT_LOGS: '/settings/audit-logs',
  SETTINGS:   '/settings',
  SETUP_WIZARD: '/settings/wizard',
  ROLE_ACCESS: '/settings/role-access',
  BUDGET: '/settings/budget-allocation',
  PASSWORD_REQUESTS: '/settings/password-security',
  USER_MANAGEMENT: '/user-management',
  USERS:           '/user-management',
  USER_DETAIL:     '/user-management/:id',
  userDetail: (id = ':id') => `/user-management/${id}`,

  // ── Learning Modules ─────────────────────────────────────────────────────
  ONLINE_CLASSES: '/online-classes',
  HOMEWORK:       '/homework',

  // ── AI Hub & Maintenance ──────────────────────────────────────────────────
  AI_MODE:        '/ai-mode',
  MAINTENANCE:    '/maintenance',
};

export default ROUTES;
