import api from './api.js';
import { NOTICE_URLS } from '../constants/urls.js';

export async function getNotices(params = {}) {
  const { data } = await api.get(NOTICE_URLS.BASE, { params });
  return data?.data && !data?.notices ? data.data : data;
}

export async function getNoticeRoles() {
  const { data } = await api.get(NOTICE_URLS.ROLES, { localErrorUi: true });
  return data?.data && !data?.roles ? data.data : data;
}

export async function getNoticeTimeline(params = {}) {
  const { data } = await api.get(NOTICE_URLS.TIMELINE, { params });
  return data?.data && !data?.events ? data.data : data;
}

export async function getNoticeById(id) {
  const { data } = await api.get(NOTICE_URLS.BY_ID(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function createNotice(payload) {
  const { data } = await api.post(NOTICE_URLS.BASE, payload);
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function updateNotice(id, payload) {
  const { data } = await api.put(NOTICE_URLS.BY_ID(id), payload);
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function togglePinNotice(id) {
  const { data } = await api.patch(NOTICE_URLS.PIN(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function archiveNotice(id) {
  const { data } = await api.patch(NOTICE_URLS.ARCHIVE(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function restoreNotice(id) {
  const { data } = await api.patch(NOTICE_URLS.RESTORE(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function publishNoticeNow(id) {
  const { data } = await api.post(NOTICE_URLS.PUBLISH(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function resendNoticeNotification(id, channels = null) {
  const { data } = await api.post(NOTICE_URLS.NOTIFY(id), channels ? { channels } : {});
  return data?.data || data;
}

export async function markNoticeRead(id) {
  const { data } = await api.post(NOTICE_URLS.READ(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function acknowledgeNotice(id) {
  const { data } = await api.post(NOTICE_URLS.ACKNOWLEDGE(id));
  return data?.notice || data?.data?.notice || data?.data || data;
}

export async function deleteNotice(id) {
  const { data } = await api.delete(NOTICE_URLS.BY_ID(id));
  return data?.data || data;
}

const noticeService = {
  getNotices,
  getNoticeRoles,
  getNoticeTimeline,
  getNoticeById,
  createNotice,
  updateNotice,
  togglePinNotice,
  archiveNotice,
  restoreNotice,
  publishNoticeNow,
  resendNoticeNotification,
  markNoticeRead,
  acknowledgeNotice,
  deleteNotice,
};

export default noticeService;
