/**
 * @file feeService.js
 * @description Centralized API calls for dynamic Fees & Finance, Payment Configuration sync,
 *              Cashfree online payments, PDF receipts/challans, concessions, refunds, and cashbook.
 */
import api from './api.js';
import { EXPENSE_URLS, FEE_URLS, FINANCE_URLS } from '../constants/urls.js';

const unwrap = (response) => response?.data?.data ?? response?.data ?? {};

const buildQuery = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
};

export const getFeeErrorMessage = (error, fallback = 'Something went wrong while processing fee action.') =>
  error?.response?.data?.message || error?.message || fallback;

// ─── Backward-Compatible Endpoints (for hooks/useFees & existing callers) ───
export const getFees = async (params = {}) => {
  const response = await api.get(`${FEE_URLS.BASE}${buildQuery(params)}`);
  return response.data;
};

export const getFeeById = async (id, options = {}) => {
  const response = await api.get(FEE_URLS.BY_ID(id), { signal: options.signal });
  return response.data;
};

export const getFeeActivity = async (id, options = {}) => {
  const response = await api.get(FEE_URLS.ACTIVITY(id), { signal: options.signal });
  return response.data;
};

export const updateFee = async (id, data) => {
  const response = await api.put(FEE_URLS.BY_ID(id), data);
  return response.data;
};

export const collectFee = async (data) => {
  const response = await api.post(FEE_URLS.COLLECT, data);
  return response.data;
};

export const exportFeesCsv = async (params = {}) => {
  const response = await api.get(`${FEE_URLS.EXPORT}${buildQuery(params)}`, {
    responseType: 'blob',
  });
  return response.data;
};

export const getExpenses = async (params = {}, options = {}) => {
  const response = await api.get(`${EXPENSE_URLS.BASE}${buildQuery(params)}`, {
    signal: options.signal,
  });
  return response.data;
};

export const createExpense = async (data) => {
  const response = await api.post(EXPENSE_URLS.BASE, data);
  return response.data;
};

// ─── Dynamic Finance Dashboard & Directory ────────────────────────────────────
export const getFinanceDashboard = async (params = {}, options = {}) => {
  const response = await api.get(`${FINANCE_URLS.DASHBOARD}${buildQuery(params)}`, {
    signal: options.signal,
    localErrorUi: options.localErrorUi,
  });
  return unwrap(response);
};

export const getStudentFeeDirectory = async (params = {}, options = {}) => {
  const response = await api.get(`${FINANCE_URLS.DIRECTORY}${buildQuery(params)}`, {
    signal: options.signal,
    localErrorUi: options.localErrorUi,
  });
  return unwrap(response);
};

export const getMyFees = async (options = {}) => {
  const response = await api.get(FINANCE_URLS.MY_FEES, {
    signal: options.signal,
    localErrorUi: options.localErrorUi,
  });
  return unwrap(response);
};

// ─── Student Fee Ledger, Sync & Opt-In ────────────────────────────────────────
export const getStudentLedger = async (studentId, params = {}, options = {}) => {
  const response = await api.get(
    `${FINANCE_URLS.STUDENT_LEDGER(studentId)}${buildQuery(params)}`,
    { signal: options.signal, localErrorUi: options.localErrorUi }
  );
  return unwrap(response);
};

export const syncStudentLedger = async (studentId, payload = {}) => {
  const response = await api.post(FINANCE_URLS.STUDENT_SYNC(studentId), payload);
  return unwrap(response);
};

export const syncBulkLedgers = async (payload = {}) => {
  const response = await api.post(FINANCE_URLS.BULK_SYNC, payload);
  return unwrap(response);
};

export const toggleOptIn = async (studentId, payload) => {
  const response = await api.post(FINANCE_URLS.OPT_IN(studentId), payload);
  return unwrap(response);
};

// ─── Custom Charges, Cross-Module Posting & Waivers ───────────────────────────
export const addCustomCharge = async (payload) => {
  const response = await api.post(FINANCE_URLS.CUSTOM_CHARGE, payload);
  return unwrap(response);
};

export const postLibraryFineToFees = async (loanId) => {
  const response = await api.post(FINANCE_URLS.FROM_LIBRARY_FINE(loanId), {});
  return unwrap(response);
};

export const postInventoryIssuanceToFees = async (issuanceId) => {
  const response = await api.post(FINANCE_URLS.FROM_INVENTORY_ISSUE(issuanceId), {});
  return unwrap(response);
};

export const waiveInvoice = async (invoiceId, payload) => {
  const response = await api.post(FINANCE_URLS.WAIVE_INVOICE(invoiceId), payload);
  return unwrap(response);
};

// ─── Concessions, Rebates & Refunds ───────────────────────────────────────────
export const getConcessions = async (params = {}, options = {}) => {
  const response = await api.get(`${FINANCE_URLS.CONCESSIONS}${buildQuery(params)}`, {
    signal: options.signal,
  });
  return unwrap(response);
};

export const saveConcessionMaster = async (id, payload) => {
  const response = id
    ? await api.put(FINANCE_URLS.CONCESSION_BY_ID(id), payload)
    : await api.post(FINANCE_URLS.CONCESSIONS, payload);
  return unwrap(response);
};

export const applyConcession = async (studentId, payload) => {
  const response = await api.post(FINANCE_URLS.STUDENT_CONCESSIONS(studentId), payload);
  return unwrap(response);
};

export const removeConcession = async (studentId, entryId) => {
  const response = await api.delete(FINANCE_URLS.REMOVE_CONCESSION(studentId, entryId));
  return unwrap(response);
};

export const applyHostelRebate = async (studentId, payload) => {
  const response = await api.post(FINANCE_URLS.HOSTEL_REBATE(studentId), payload);
  return unwrap(response);
};

export const issueRefund = async (payload) => {
  const response = await api.post(FINANCE_URLS.REFUNDS, payload);
  return unwrap(response);
};

// ─── Collections, Cheques, Voids & Cashfree Gateway ───────────────────────────
export const collectPayment = async (payload, legacyBody = null) => {
  if (legacyBody && typeof payload === 'string') {
    const response = await api.post(FEE_URLS.COLLECT, { feeId: payload, ...legacyBody });
    return unwrap(response);
  }
  const response = await api.post(FINANCE_URLS.PAYMENTS, payload);
  return unwrap(response);
};

export const updateChequeStatus = async (paymentId, payload) => {
  const response = await api.post(FINANCE_URLS.CHEQUE_ACTION(paymentId), payload);
  return unwrap(response);
};

export const voidReceipt = async (paymentId, payload) => {
  const response = await api.post(FINANCE_URLS.VOID_PAYMENT(paymentId), payload);
  return unwrap(response);
};

export const getGatewayStatus = async (options = {}) => {
  const response = await api.get(FINANCE_URLS.GATEWAY_STATUS, { signal: options.signal });
  return unwrap(response);
};

export const createCashfreeOrder = async (payload) => {
  const response = await api.post(FINANCE_URLS.CASHFREE_ORDER, payload);
  return unwrap(response);
};

export const verifyCashfreeOrder = async (orderId) => {
  const response = await api.post(FINANCE_URLS.CASHFREE_VERIFY, { orderId });
  return unwrap(response);
};

// ─── Misc Income, Reminders, Clearance & Authenticated PDF Blobs ──────────────
export const getMiscIncome = async (params = {}, options = {}) => {
  const response = await api.get(`${FINANCE_URLS.MISC_INCOME}${buildQuery(params)}`, {
    signal: options.signal,
  });
  return unwrap(response);
};

export const createMiscIncome = async (payload) => {
  const response = await api.post(FINANCE_URLS.MISC_INCOME, payload);
  return unwrap(response);
};

export const sendReminders = async (payload) => {
  const response = await api.post(FINANCE_URLS.SEND_REMINDERS, payload);
  return unwrap(response);
};

export const getStudentClearance = async (studentId, options = {}) => {
  const response = await api.get(FINANCE_URLS.CLEARANCE(studentId), { signal: options.signal });
  return unwrap(response);
};

async function fetchPdfBlobUrl(apiPath, fallbackFilename) {
  const response = await api.get(apiPath, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const disposition = response.headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;
  return { url: blobUrl, filename, revoke: () => URL.revokeObjectURL(blobUrl) };
}

export const fetchReceiptPdfBlobUrl = (paymentId, receiptNumber = 'fee-receipt') =>
  fetchPdfBlobUrl(FINANCE_URLS.RECEIPT_PDF(paymentId), `${receiptNumber}.pdf`);

export const fetchInvoicePdfBlobUrl = (invoiceId, invoiceNumber = 'fee-challan') =>
  fetchPdfBlobUrl(FINANCE_URLS.INVOICE_PDF(invoiceId), `${invoiceNumber}.pdf`);

export async function downloadFeesCsvFile(params = {}, filename = 'fees-ledger.csv') {
  const blob = await exportFeesCsv(params);
  const url = URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const feeService = {
  getFees,
  getAll: getFees,
  getFeeById,
  getById: getFeeById,
  getFeeActivity,
  getActivity: getFeeActivity,
  updateFee,
  update: updateFee,
  collectFee,
  collect: collectFee,
  collectPayment,
  exportFeesCsv,
  exportCsv: exportFeesCsv,
  downloadFeesCsvFile,
  getExpenses,
  createExpense,
  getFinanceDashboard,
  getStudentFeeDirectory,
  getMyFees,
  getStudentLedger,
  syncStudentLedger,
  syncBulkLedgers,
  toggleOptIn,
  addCustomCharge,
  postLibraryFineToFees,
  postInventoryIssuanceToFees,
  waiveInvoice,
  getConcessions,
  saveConcessionMaster,
  applyConcession,
  removeConcession,
  applyHostelRebate,
  issueRefund,
  updateChequeStatus,
  voidReceipt,
  getGatewayStatus,
  createCashfreeOrder,
  verifyCashfreeOrder,
  getMiscIncome,
  createMiscIncome,
  sendReminders,
  getStudentClearance,
  fetchReceiptPdfBlobUrl,
  fetchInvoicePdfBlobUrl,
};

export default feeService;
