// Provider identifiers are only used while searching. Route records keep a label
// and this provider-independent point reference, including records from older releases.
export const addressPrefix = 'rges-address:';
export const pinPrefix = addressPrefix + 'pin:';

export function validLocation(location) {
  return Number.isFinite(location?.lng) && Math.abs(location.lng) <= 180 &&
    Number.isFinite(location?.lat) && Math.abs(location.lat) <= 90;
}

export function readAddressPin(placeId) {
  if (!placeId?.startsWith(pinPrefix)) return null;
  const parts = placeId.slice(pinPrefix.length).split(',');
  if (parts.length !== 2 || parts.some(part => !part.trim())) return null;
  const location = { lng: Number(parts[0]), lat: Number(parts[1]) };
  return validLocation(location) ? location : null;
}

export function addressReference(label, location) {
  if (!label) return '';
  return validLocation(location) ? pinPrefix + [location.lng, location.lat].join(',') : addressPrefix + label;
}

export function formatAddressLine(street, ...parts) {
  const line = typeof street === 'string' ? street.trim() : '';
  const tail = parts.map((part) => String(part ?? '').trim())
    .filter((part) => part && !line.toLowerCase().includes(part.toLowerCase()));
  return [line, ...tail].filter(Boolean).join(', ');
}

export function formatStoredAddress(address) {
  if (!address || typeof address === 'string') return address?.trim() || '';
  return address.label || formatAddressLine(address.street || address.streetAddress || address.addressLine1,
    address.addressLine2, address.city, address.state, address.postalCode || address.pincode, address.country);
}
