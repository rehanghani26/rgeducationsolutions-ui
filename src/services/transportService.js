import api from './api.js';

export async function transportRequest(path, { method = 'get', sessionId, signal, payload, search } = {}) {
  const { data } = await api.request({
    url: '/erp/transport' + path, method, data: payload, signal,
    params: { sessionId: sessionId || undefined, search }, localErrorUi: true,
  });
  return data.data;
}

export const transportError = (error) =>
  error?.response?.data?.message || error?.message || 'Unable to load or save the transport record.';

export const idOf = (record) => String(record?._id || record?.id || '');
export const journeyName = (direction) => direction === 'dropoff' ? 'Drop-off' : 'Pickup';
export function runLabel(run) {
  if (!run.sharedStops) {
    return [journeyName(run.direction), [run.startTime, run.endTime].filter(Boolean).join('–')].filter(Boolean).join(' · ');
  }
  const pickup = run.points.find((point) => point.expectedPickupTime)?.expectedPickupTime;
  const dropoff = run.points.find((point) => point.expectedDropoffTime)?.expectedDropoffTime;
  if (!pickup && !dropoff) return 'Pickup & drop-off';
  return ['Pickup', pickup, '·', 'Drop-off', dropoff].filter(Boolean).join(' ');
}
export const newPoint = (label = '') => ({ id: crypto.randomUUID(), label, placeId: '', travelMinutes: 0, waitMinutes: 0 });
export const pointName = (index, total) => index === 0 ? 'Start place' : index === total - 1 ? 'End place' : 'Stop ' + index;
export const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];
