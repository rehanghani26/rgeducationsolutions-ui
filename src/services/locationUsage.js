import { API_BASE_URL } from './api.js';

const pending = new Map();
let currentSchoolId;
let flushTimer;

function getToken() {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('token');
  return token && token !== 'undefined' && token !== 'null' ? token : null;
}

function getSchoolKey() {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('rges_school_id') || localStorage.getItem('rges_school_collection') || '';
}

function flushUsage() {
  window.clearTimeout(flushTimer);
  flushTimer = undefined;
  const events = [...pending.values()];
  pending.clear();
  const token = getToken();
  if (!events.length || !token) return;
  void fetch(`${API_BASE_URL}/telemetry/location`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ events }),
  }).catch(() => {});
}

export function recordLocationUsage(provider, operation, status = null) {
  if (!getToken()) return;
  const schoolKey = getSchoolKey();
  if (schoolKey !== currentSchoolId) {
    pending.clear();
    currentSchoolId = schoolKey;
  }
  const key = `${provider}:${operation}:${status}`;
  const event = pending.get(key) || { provider, operation, status, count: 0 };
  event.count += 1;
  pending.set(key, event);
  if (pending.size >= 100 || event.count === 10000) flushUsage();
  else if (!flushTimer) flushTimer = window.setTimeout(flushUsage, 3000);
}

export async function fetchLocation(provider, operation, input, options) {
  try {
    const response = await fetch(input, options);
    recordLocationUsage(provider, operation, response.status);
    return response;
  } catch (error) {
    recordLocationUsage(provider, operation, error.name === 'AbortError' ? 499 : 502);
    throw error;
  }
}

export function recordMapResource(url) {
  if (/^https:\/\/maps\.geo\.[\w-]+\.amazonaws\.com\//.test(url)) recordLocationUsage('Amazon Location', 'Map resource');
  else if (/^mapbox:\/\/|^https:\/\/(?:[\w-]+\.)?mapbox\.com\//.test(url)) recordLocationUsage('Mapbox', 'Map resource');
  else if (/^https:\/\/maps\.geoapify\.com\//.test(url)) recordLocationUsage('Geoapify', 'Map resource');
  else if (/^https:\/\/tile\.openstreetmap\.org\//.test(url)) recordLocationUsage('OpenStreetMap', 'Map resource');
}

if (typeof window !== 'undefined') window.addEventListener('pagehide', flushUsage);
