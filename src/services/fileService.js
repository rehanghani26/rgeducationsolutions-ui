import api, { API_BASE_URL } from './api.js';

const fileKeyPattern = /^(?:school-erp|company\/logos)\/[A-Za-z0-9_./%-]+$/;

export function getFileId(value) {
  if (value && typeof value === 'object') {
    return getFileId(value.id) || getFileId(value.key) || getFileId(value.url || value.img || value.pdf);
  }
  if (typeof value !== 'string') return '';
  if (fileKeyPattern.test(value)) return value;
  try {
    const url = new URL(value, API_BASE_URL);
    if (/\/api(?:\/v1)?\/portal\/media$/.test(url.pathname)) return getFileId(url.searchParams.get('id'));
    if (!url.hostname.endsWith('amazonaws.com')) return '';
    const path = decodeURIComponent(url.pathname);
    const match = path.match(/\/(school-erp\/.*|company\/logos\/.*)$/);
    return match && fileKeyPattern.test(match[1]) ? match[1] : '';
  } catch {
    return '';
  }
}

export function fileReference(value) {
  const id = getFileId(value);
  if (id) return id;
  const source = typeof value === 'object' ? value?.url || value?.img || value?.pdf : value;
  if (typeof source !== 'string') return '';
  if (/^\/?uploads\//.test(source)) {
    return new URL('/' + source.replace(/^\//, ''), API_BASE_URL).href;
  }
  return source;
}

export async function uploadFiles(endpoint, files, { field = 'file', fields = {}, onUploadProgress } = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  for (const file of Array.isArray(files) ? files : [files]) form.append(field, file);
  const response = await api.post(endpoint, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

const pendingFiles = new Map();

async function requestFile(id) {
  try {
    return (await api.get('/files', { params: { id }, responseType: 'blob', localErrorUi: true })).data;
  } catch (error) {
    if (error.response && error.response.status < 500) throw error;
    return (await api.get('/files', { params: { id }, responseType: 'blob', localErrorUi: true })).data;
  }
}

export function getFileBlob(id) {
  const scope = localStorage.getItem('token') || '';
  const key = scope + ':' + id;
  if (!pendingFiles.has(key)) {
    const request = requestFile(id).finally(() => pendingFiles.delete(key));
    pendingFiles.set(key, request);
  }
  return pendingFiles.get(key);
}
