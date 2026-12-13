import api from './api.js';
import { SYLLABUS_URLS } from '../constants/urls.js';

const base = SYLLABUS_URLS.BASE;
const byClass = SYLLABUS_URLS.BY_CLASS;
const roomPath = (id) => base + '/classrooms/' + encodeURIComponent(id);
const read = (url, config) => api.get(url, config).then(({ data }) => data.data);
const send = (method, url, payload) => api[method](url, payload).then(({ data }) => data.data);

export async function getSyllabusByClass(className, signal) {
  if (!className) return null;
  const { syllabus } = await read(byClass(className), { signal });
  return syllabus;
}

export const getAcademicWorkspace = (signal) => read(base + '/workspace', { signal });
export const getPublishedSyllabuses = (signal) => read(base, { signal });
export const getMyAcademics = (studentId, signal) => read(base + '/mine', { params: { studentId: studentId || undefined }, signal });
export const getClassroomAcademics = (roomId, signal) => read(roomPath(roomId), { signal });
export const getSyllabusDraft = (className, signal) => read(byClass(className) + '/draft', { signal });
export const copySyllabus = (className, sourceSessionId) => read(byClass(className) + '/copy', { params: { sourceSessionId } });
export const saveSyllabusDraft = (className, payload) => send('put', byClass(className), payload);
export const changeSyllabusStatus = (className, payload) => send('post', byClass(className) + '/status', payload);

export const changeClassroomSubject = (roomId, subjectId, action, payload) => send(
  ['request', 'resolve'].includes(action) ? 'post' : 'put',
  roomPath(roomId) + '/subjects/' + encodeURIComponent(subjectId) + '/' + action,
  payload,
);

export default { getSyllabusByClass };
