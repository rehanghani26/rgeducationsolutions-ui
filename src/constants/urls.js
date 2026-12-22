/**
 * @file urls.js
 * @description Centralized API endpoint URL constants.
 *
 * All services import endpoint strings from here.
 * Changing a backend route only requires editing ONE place.
 *
 * Usage:
 *   import { API_URLS } from '../constants/urls.js';
 *   api.get(API_URLS.TEACHERS.BASE)
 */

// ─── Auth ────────────────────────────────────────────────────────────────────
export const AUTH_URLS = {
  LOGIN:                      '/auth/login',
  LOGIN_VERIFY_OTP:           '/auth/login/verify-otp',
  LOGIN_VERIFY_BACKUP_CODE:   '/auth/login/verify-backup-code',
  LOGIN_RESEND_OTP:           '/auth/login/resend-otp',
  FORGOT_SEND_OTP:      '/auth/forgot-password/send-otp',
  FORGOT_VERIFY_OTP:    '/auth/forgot-password/verify-otp',
  FORGOT_RESEND_OTP:    '/auth/forgot-password/resend-otp',
  FORGOT_RESET:         '/auth/forgot-password/reset',
  LOGOUT:               '/auth/logout',
  SIGNUP:               '/auth/signup',
  REFRESH:              '/auth/refresh',
  ME:                   '/auth/me',
};

// ─── Students ─────────────────────────────────────────────────────────────────
export const STUDENT_URLS = {
  BASE:          '/students',
  BY_ID:         (id)  => `/students/${id}`,
  ACTIVITY:      (id)  => `/students/${id}/activity`,
  BULK_DELETE:   '/students/bulk-delete',
  BULK_PROMOTE:  '/students/bulk-promote',
  BULK_IMPORT:   '/students/bulk-import',
  EXPORT_CSV:    '/students/export/csv',
  UPLOAD_FILE:   '/students/upload-file',
  SEND_EMAIL_OTP: '/students/send-email-otp',
  VERIFY_EMAIL_OTP: '/students/verify-email-otp',
};

// ─── Teachers ─────────────────────────────────────────────────────────────────
export const TEACHER_URLS = {
  BASE:           '/teachers',
  BY_ID:          (id)  => `/teachers/${id}`,
  ACTIVITY:       (id)  => `/teachers/${id}/activity`,
  BULK_DELETE:    '/teachers/bulk-delete',
  EXPORT_CSV:     '/teachers/export/csv',
  RESET_PASSWORD: (id)  => `/teachers/${id}/reset-password`,
};

// ─── Finance / Fees ───────────────────────────────────────────────────────────
export const FEE_URLS = {
  BASE:      '/finance/fees',
  BY_ID:     (id)  => `/finance/fees/${id}`,
  ACTIVITY:  (id)  => `/finance/fees/${id}/activity`,
  COLLECT:   '/finance/fees/collect',
  EXPORT:    '/finance/fees/export/csv',
};

export const FINANCE_URLS = {
  DASHBOARD:            '/finance/dashboard',
  DIRECTORY:            '/finance/directory',
  MY_FEES:              '/finance/my-fees',
  STUDENT_LEDGER:       (studentId) => `/finance/students/${studentId}/ledger`,
  STUDENT_SYNC:         (studentId) => `/finance/students/${studentId}/sync`,
  BULK_SYNC:            '/finance/sync-bulk',
  OPT_IN:               (studentId) => `/finance/students/${studentId}/opt-in`,
  STUDENT_CONCESSIONS:  (studentId) => `/finance/students/${studentId}/concessions`,
  REMOVE_CONCESSION:    (studentId, entryId) => `/finance/students/${studentId}/concessions/${entryId}`,
  HOSTEL_REBATE:        (studentId) => `/finance/students/${studentId}/hostel-rebate`,
  CUSTOM_CHARGE:        '/finance/charges/custom',
  FROM_LIBRARY_FINE:    (loanId) => `/finance/charges/from-library/${loanId}`,
  FROM_INVENTORY_ISSUE: (issuanceId) => `/finance/charges/from-inventory/${issuanceId}`,
  WAIVE_INVOICE:        (id) => `/finance/invoices/${id}/waive`,
  INVOICE_PDF:          (id) => `/finance/invoices/${id}/pdf`,
  PAYMENTS:             '/finance/payments',
  CHEQUE_ACTION:        (id) => `/finance/payments/${id}/cheque`,
  VOID_PAYMENT:         (id) => `/finance/payments/${id}/void`,
  RECEIPT_PDF:          (id) => `/finance/payments/${id}/receipt-pdf`,
  PAYMENT_REQUESTS:     '/finance/payment-requests',
  CONCESSIONS:          '/finance/concessions',
  CONCESSION_BY_ID:     (id) => `/finance/concessions/${id}`,
  REFUNDS:              '/finance/refunds',
  MISC_INCOME:          '/finance/misc-income',
  SEND_REMINDERS:       '/finance/reminders/send',
  CLEARANCE:            (studentId) => `/finance/clearance/${studentId}`,
};

export const EXPENSE_URLS = {
  BASE:      '/finance/expenses',
};

export const PAYMENT_CONFIG_URLS = {
  WORKSPACE:          '/finance/config',
  GLOBAL:             '/finance/config/global',
  SCHOOL_FEES:        '/finance/config/school-fees',
  SCHOOL_FEES_BULK:   '/finance/config/school-fees/bulk',
  TRANSPORT:          '/finance/config/transport',
  TRANSPORT_SIMULATE: '/finance/config/transport/simulate',
  HOSTEL:             '/finance/config/hostel',
  FEE_HEADS:          '/finance/config/fee-heads',
  FEE_HEAD_BY_ID:     (id) => `/finance/config/fee-heads/${id}`,
  CLONE:              '/finance/config/clone',
};

// ─── Inventory ────────────────────────────────────────────────────────────────
export const INVENTORY_URLS = {
  BASE:              '/inventory',
  BULK:              '/inventory/bulk',
  UPLOAD_ATTACHMENT: '/inventory/upload-attachment',
  BY_ID:             (id)  => `/inventory/${id}`,
  ACTIVITY:          (id)  => `/inventory/${id}/activity`,
  SUMMARY:           '/inventory/summary',
  ALERTS:            '/inventory/alerts',
  STOCK_ADJUST:      '/inventory/stock-adjust',
  TRANSACTIONS:      '/inventory/transactions',
  PURCHASES:         '/inventory/purchases',
  VENDORS:           '/vendors',
};

// ─── Vendors ──────────────────────────────────────────────────────────────────
export const VENDOR_URLS = {
  BASE:   '/vendors',
  BY_ID:  (id) => `/vendors/${id}`,
  BILLS:  (id) => `/vendors/${id}/bills`,
  PAY:    (id) => `/vendors/${id}/pay`,
};

// ─── Exams ────────────────────────────────────────────────────────────────────
export const EXAM_URLS = {
  BASE:      '/exams',
  BY_ID:     (id)  => `/exams/${id}`,
  ACTIVITY:  (id)  => `/exams/${id}/activity`,
};

// ─── Results ──────────────────────────────────────────────────────────────────
export const RESULT_URLS = {
  BASE:                '/results',
  BULK:                '/results/bulk',
  BY_ID:               (id)          => `/results/${id}`,
  STUDENT_HISTORY:     (studentId)   => `/results/student/${studentId}`,
  STUDENT_EXAM:        (examId, sid) => `/results/exam/${examId}/student/${sid}`,
  CLASS_RESULTS:       (examId, cid) => `/results/exam/${examId}/class/${cid}`,
  PUBLISH:             (examId, cid) => `/results/exam/${examId}/class/${cid}/publish`,
  STATS:               (examId)      => `/results/stats/${examId}`,
};

// ─── Attendance ───────────────────────────────────────────────────────────────
export const ATTENDANCE_URLS = {
  BASE:   '/attendance',
  BY_ID:  (id) => `/attendance/${id}`,
  STATS:  '/attendance/stats',
  STATUS: '/attendance/status',
};

// ─── Audit Logs ───────────────────────────────────────────────────────────────
export const AUDIT_LOG_URLS = {
  BASE: '/audit-logs',
};

// ─── ERP (Classes, Sections, Dashboard, Settings) ─────────────────────────────
export const ERP_URLS = {
  CLASSES:   '/erp/classes',
  SECTIONS:  '/erp/sections',
  SUBJECTS:  '/erp/subjects',
  SETTINGS:  '/erp/settings',
  DASHBOARD: '/dashboard',
};

// ─── Library & Circulation ────────────────────────────────────────────────────
export const LIBRARY_URLS = {
  WORKSPACE:       '/erp/library/workspace',
  BOOKS:           '/erp/library/books',
  BOOK_BY_ID:      (id) => `/erp/library/books/${id}`,
  BOOK_STATUS:     (id) => `/erp/library/books/${id}/status`,
  BORROWERS:       '/erp/library/borrowers',
  STUDENT_LIBRARY: (studentId) => `/erp/library/students/${studentId}`,
  ISSUES:          '/erp/library/issues',
  ISSUE:           '/erp/library/issue',
  RETURN:          (id) => `/erp/library/issues/${id}/return`,
  RENEW:           (id) => `/erp/library/issues/${id}/renew`,
  FINE:            (id) => `/erp/library/issues/${id}/fine`,
  HISTORY:         '/erp/library/history',
  SETTINGS:        '/erp/library/settings',
};

// ─── Online Classes ───────────────────────────────────────────────────────────
export const ONLINE_CLASS_URLS = {
  BASE:      '/online-classes',
  BY_ID:     (id) => `/online-classes/${id}`,
  ACTIVITY:  (id) => `/online-classes/${id}/activity`,
  JOIN:      (id) => `/online-classes/${id}/join`,
};

// ─── Homework ─────────────────────────────────────────────────────────────────
export const HOMEWORK_URLS = {
  BASE:      '/homework',
  BY_ID:     (id) => `/homework/${id}`,
  ACTIVITY:  (id) => `/homework/${id}/activity`,
  SUBMIT:    (id) => `/homework/${id}/submit`,
  GRADE:     (id, submId) => `/homework/${id}/grade/${submId}`,
};

// ─── Class Syllabus / Curriculum ──────────────────────────────────────────────
export const SYLLABUS_URLS = {
  BASE:     '/syllabus',
  BY_CLASS: (className) => `/syllabus/${encodeURIComponent(className)}`,
};

// ─── ClassRooms & Sessions ────────────────────────────────────────────────────
export const CLASSROOM_URLS = {
  BASE:                 '/classes',
  BY_ID:                (id) => `/classes/${id}`,
  BY_SESSION:           (sessionId) => `/classes/session/${sessionId}`,
  CLASS_STUDENTS:       (className) => `/classes/by-class/${encodeURIComponent(className)}/students`,
  BULK_ASSIGN_TEACHER:  '/classes/bulk-assign-teacher',
  STUDENT_HISTORY:      (studentId) => `/classes/student/${studentId}/history`,
  TEACHER_HISTORY:      (teacherId) => `/classes/teacher/${teacherId}/class-history`,
  STUDENTS:             (id) => `/classes/${id}/students`,
  MOVE_STUDENT:         (id, studentId) => `/classes/${id}/students/${studentId}/move`,
  BULK_MOVE_STUDENTS:   (id) => `/classes/${id}/students/move`,
  TIMETABLE:            (id) => `/classes/${id}/timetable`,
  TEACHER_LOGS:         (id) => `/classes/${id}/teacher-history`,
  ASSIGN_TEACHER:       (id) => `/classes/${id}/assign-teacher`,
  REMOVE_TEACHER:       (id) => `/classes/${id}/remove-teacher`,
  ASSIGN_TIMETABLE:     (id) => `/classes/${id}/assign-timetable`,
  ENROLL:               (id) => `/classes/${id}/enroll`,
  REMOVE_STUDENT:       (id, studentId) => `/classes/${id}/students/${studentId}`,
  PROMOTE:              (id) => `/classes/${id}/promote`,
};

// ─── Documents (Certificates & ID Cards) ──────────────────────────────────────
export const DOCUMENT_URLS = {
  CERTIFICATES:            '/documents/certificates',
  BY_ID:                   (id)    => `/documents/certificates/${id}`,
  ISSUE:                   '/documents/certificates/issue',
  BULK_ISSUE:              '/documents/certificates/bulk-issue',
  REVOKE:                  (id)    => `/documents/certificates/${id}/revoke`,
  VERIFY:                  (token) => `/documents/verify/${token}`,
  CUSTOM_TEMPLATES:        '/documents/templates/custom',
  CUSTOM_TEMPLATE_BY_ID:   (id)    => `/documents/templates/custom/${id}`,
  DEFAULT_TEMPLATE:        (cat)   => `/documents/templates/default/${cat}`,
  SET_DEFAULT_TEMPLATE:    '/documents/templates/default',
};

// ─── Leaves ───────────────────────────────────────────────────────────────────
export const LEAVE_URLS = {
  BASE:           '/leaves',
  MY:             '/leaves/my',
  ALL:            '/leaves/all',
  REQUEST:        '/leaves/request',
  BY_ID:          (id)  => `/leaves/${id}`,
  APPLICANT:      (id)  => `/leaves/applicant/${id}`,
  REVIEW:         (id)  => `/leaves/${id}/review`,
  ACTIVE_ON_DATE: '/leaves/active-on-date',
};

// ─── Notices ──────────────────────────────────────────────────────────────────
export const NOTICE_URLS = {
  BASE:        '/notices',
  ROLES:       '/notices/roles',
  TIMELINE:    '/notices/timeline',
  BY_ID:       (id) => `/notices/${id}`,
  PIN:         (id) => `/notices/${id}/pin`,
  ARCHIVE:     (id) => `/notices/${id}/archive`,
  RESTORE:     (id) => `/notices/${id}/restore`,
  PUBLISH:     (id) => `/notices/${id}/publish`,
  NOTIFY:      (id) => `/notices/${id}/notify`,
  READ:        (id) => `/notices/${id}/read`,
  ACKNOWLEDGE: (id) => `/notices/${id}/acknowledge`,
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const NOTIFICATION_URLS = {
  BASE:             '/notifications',
  UNREAD_COUNT:     '/notifications/unread-count',
  STREAM:           '/notifications/stream',
  READ_ALL:         '/notifications/read-all',
  READ:             (id) => `/notifications/${id}/read`,
  BY_ID:            (id) => `/notifications/${id}`,
  PREFERENCES:      '/notifications/preferences',
  MODULES:          '/notifications/modules',
  PUSH_CONFIG:      '/notifications/push/config',
  PUSH_SUBSCRIBE:   '/notifications/push/subscribe',
  PUSH_UNSUBSCRIBE: '/notifications/push/unsubscribe',
  TEST:             '/notifications/test',
};

// ─── Aggregated export ────────────────────────────────────────────────────────
export const API_URLS = {
  AUTH:           AUTH_URLS,
  STUDENTS:       STUDENT_URLS,
  TEACHERS:       TEACHER_URLS,
  CLASSES:        CLASSROOM_URLS,
  FEES:           FEE_URLS,
  EXPENSES:       EXPENSE_URLS,
  PAYMENT_CONFIG: PAYMENT_CONFIG_URLS,
  INVENTORY:      INVENTORY_URLS,
  VENDORS:        VENDOR_URLS,
  EXAMS:          EXAM_URLS,
  RESULTS:        RESULT_URLS,
  SYLLABUS:       SYLLABUS_URLS,
  ATTENDANCE:     ATTENDANCE_URLS,
  LEAVES:         LEAVE_URLS,
  NOTICES:        NOTICE_URLS,
  NOTIFICATIONS:  NOTIFICATION_URLS,
  AUDIT_LOGS:     AUDIT_LOG_URLS,
  ERP:            ERP_URLS,
  ONLINE_CLASSES: ONLINE_CLASS_URLS,
  HOMEWORK:       HOMEWORK_URLS,
  DOCUMENTS:      DOCUMENT_URLS,
};

export default API_URLS;
