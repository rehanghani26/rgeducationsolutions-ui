import { useEffect, useState } from 'react';
import { addressReference, formatAddressLine, validLocation } from './addressReference.js';

const CAMPUS_KEY_PREFIX = 'rges_global_campus_address:';
const SYNC_EVENT = 'rges_global_address_updated';

function activeSchoolKey() {
  if (typeof window === 'undefined') return 'default';
  try {
    const rawUser = window.localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.schoolId) return String(parsed.schoolId).trim().toUpperCase();
    }
    const rawSchool = window.localStorage.getItem('rges_school_info');
    if (rawSchool) {
      const parsed = JSON.parse(rawSchool);
      if (parsed?.schoolId) return String(parsed.schoolId).trim().toUpperCase();
    }
  } catch {
    // Ignore invalid JSON in storage
  }
  return 'default';
}

function readStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function emitGlobalAddressChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }
}

const cleanText = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

/** Split a formatted label into a primary Ola-style title and secondary subtitle. */
export function splitAddressLabel(label, explicitTitle = '') {
  const normalized = cleanText(label);
  const title = cleanText(explicitTitle);
  if (title && normalized.toLowerCase().startsWith(title.toLowerCase())) {
    const rest = cleanText(normalized.slice(title.length).replace(/^[,\s-]+/, ''));
    return { title, subtitle: rest };
  }
  const parts = normalized.split(',').map((part) => part.trim()).filter(Boolean);
  if (!parts.length) return { title: title || '', subtitle: '' };
  return {
    title: title || parts[0],
    subtitle: (title ? parts : parts.slice(1)).join(', '),
  };
}

/** Normalize any provider or saved address entry into one canonical global shape. */
export function normalizeAddressOption(raw = {}, source = raw.source || 'search') {
  const location = validLocation(raw.location) ? { lng: Number(raw.location.lng), lat: Number(raw.location.lat) } : null;
  const label = cleanText(
    raw.label || [raw.title, raw.subtitle, raw.addressLine1 || raw.streetAddress, raw.city, raw.state, raw.postalCode, raw.country].filter(Boolean).join(', ')
  );
  if (!label) return null;

  const { title, subtitle } = splitAddressLabel(label, raw.title);
  const streetAddress = cleanText(raw.addressLine1 || raw.streetAddress);
  const city = cleanText(raw.city);
  const state = cleanText(raw.state);
  const country = cleanText(raw.country);
  const postalCode = cleanText(raw.postalCode);
  const placeId = cleanText(raw.placeId) || addressReference(label, location);

  return {
    value: String(raw.value || placeId || label),
    label,
    title: title || label,
    subtitle: cleanText(raw.subtitle) || subtitle,
    streetAddress,
    addressLine2: cleanText(raw.addressLine2),
    city,
    state,
    country,
    postalCode,
    location,
    placeId,
    source,
    fromSearch: Boolean(raw.fromSearch),
  };
}

export function formatCampusAddress(settings = {}) {
  return formatAddressLine(settings.addressLine1, settings.addressLine2, settings.city, settings.state, settings.postalCode, settings.country);
}

export function getGlobalCampusAddress() {
  return readStorage(CAMPUS_KEY_PREFIX + activeSchoolKey(), null);
}

/** Persist the school's canonical campus address synced from Settings or Setup. */
export function setGlobalCampusAddress(input) {
  const key = CAMPUS_KEY_PREFIX + activeSchoolKey();
  if (!input) {
    writeStorage(key, null);
    emitGlobalAddressChange();
    return null;
  }

  const label = cleanText(input.addressDetails?.label || input.label || formatCampusAddress(input));
  if (!label) return setGlobalCampusAddress(null);

  const existing = getGlobalCampusAddress();
  const persistedLocation = input.addressDetails?.location ?? input.location;
  const location = validLocation(persistedLocation)
    ? persistedLocation
    : !Object.hasOwn(input, 'addressDetails') && existing?.label?.toLowerCase() === label.toLowerCase()
      ? existing.location
      : null;

  const normalized = normalizeAddressOption(
    {
      ...input,
      value: 'global-campus',
      title: cleanText(input.schoolName) || cleanText(input.addressLine1) || 'School Campus',
      subtitle: [input.addressLine1, input.addressLine2, input.city, input.state, input.postalCode, input.country]
        .map(cleanText)
        .filter(Boolean)
        .join(', '),
      label,
      streetAddress: cleanText(input.addressLine1 || input.streetAddress),
      location,
    },
    'campus'
  );

  writeStorage(key, normalized);
  emitGlobalAddressChange();
  return normalized;
}

/** React hook that stays subscribed to updates of the project-wide global address book. */
export function useGlobalAddress() {
  const [snapshot, setSnapshot] = useState(() => ({
    campus: getGlobalCampusAddress(),
  }));

  useEffect(() => {
    const sync = () => {
      setSnapshot({
        campus: getGlobalCampusAddress(),
      });
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return snapshot;
}
