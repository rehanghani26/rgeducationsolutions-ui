import api from './api.js';
import { LIBRARY_URLS } from '../constants/urls.js';

const unwrap = (response) => {
  const body = response?.data || {};
  const inner = body?.data && typeof body.data === 'object' ? body.data : {};
  return { ...body, ...inner };
};

export function getLibraryErrorMessage(error, fallback = 'Unable to complete library operation.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export async function getLibraryWorkspace({ sessionId, signal } = {}) {
  const params = sessionId ? { sessionId } : undefined;
  const res = await api.get(LIBRARY_URLS.WORKSPACE, { params, signal, localErrorUi: true });
  return unwrap(res);
}

export async function getLibraryBooks(params = {}, config = {}) {
  const res = await api.get(LIBRARY_URLS.BOOKS, { params, ...config, localErrorUi: true });
  return unwrap(res);
}

export async function saveLibraryBook(payload, bookId = null) {
  const url = bookId ? LIBRARY_URLS.BOOK_BY_ID(bookId) : LIBRARY_URLS.BOOKS;
  const method = bookId ? 'put' : 'post';
  const res = await api.request({ url, method, data: payload, localErrorUi: true });
  return unwrap(res);
}

export async function updateLibraryBookStatus(bookId, status) {
  const res = await api.patch(LIBRARY_URLS.BOOK_STATUS(bookId), { status }, { localErrorUi: true });
  return unwrap(res);
}

export async function deleteLibraryBook(bookId) {
  const res = await api.delete(LIBRARY_URLS.BOOK_BY_ID(bookId), { localErrorUi: true });
  return unwrap(res);
}

export async function searchLibraryBorrowers(params = {}, config = {}) {
  const res = await api.get(LIBRARY_URLS.BORROWERS, { params, ...config, localErrorUi: true });
  return unwrap(res);
}

export async function getStudentLibraryProfile(studentId = 'me', config = {}) {
  const res = await api.get(LIBRARY_URLS.STUDENT_LIBRARY(studentId), { ...config, localErrorUi: true });
  return unwrap(res);
}

export async function getLibraryIssues(params = {}, config = {}) {
  const res = await api.get(LIBRARY_URLS.ISSUES, { params, ...config, localErrorUi: true });
  return unwrap(res);
}

export async function issueLibraryBook(payload) {
  const res = await api.post(LIBRARY_URLS.ISSUE, payload, { localErrorUi: true });
  return unwrap(res);
}

export async function returnLibraryBook(loanId, payload = {}) {
  const res = await api.patch(LIBRARY_URLS.RETURN(loanId), payload, { localErrorUi: true });
  return unwrap(res);
}

export async function renewLibraryBook(loanId, payload = {}) {
  const res = await api.patch(LIBRARY_URLS.RENEW(loanId), payload, { localErrorUi: true });
  return unwrap(res);
}

export async function settleLibraryFine(loanId, payload = {}) {
  const res = await api.patch(LIBRARY_URLS.FINE(loanId), payload, { localErrorUi: true });
  return unwrap(res);
}

export async function getLibraryHistory(params = {}, config = {}) {
  const res = await api.get(LIBRARY_URLS.HISTORY, { params, ...config, localErrorUi: true });
  return unwrap(res);
}

export async function getLibrarySettings(config = {}) {
  const res = await api.get(LIBRARY_URLS.SETTINGS, { ...config, localErrorUi: true });
  return unwrap(res);
}

export async function saveLibrarySettings(payload) {
  const res = await api.put(LIBRARY_URLS.SETTINGS, payload, { localErrorUi: true });
  return unwrap(res);
}

const libraryService = {
  getLibraryWorkspace,
  getLibraryBooks,
  saveLibraryBook,
  updateLibraryBookStatus,
  deleteLibraryBook,
  searchLibraryBorrowers,
  getStudentLibraryProfile,
  getLibraryIssues,
  issueLibraryBook,
  returnLibraryBook,
  renewLibraryBook,
  settleLibraryFine,
  getLibraryHistory,
  getLibrarySettings,
  saveLibrarySettings,
  getLibraryErrorMessage,
};

export default libraryService;
