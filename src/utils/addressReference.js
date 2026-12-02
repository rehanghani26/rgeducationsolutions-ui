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
  const seen = new Set(line.split(',').map((part) => part.trim().toLowerCase()));
  const tail = parts.map((part) => String(part ?? '').trim()).filter((part) => {
    if (!part || seen.has(part.toLowerCase())) return false;
    seen.add(part.toLowerCase());
    return true;
  });
  return [line, ...tail].filter(Boolean).join(', ');
}

export function formatStoredAddress(address) {
  if (typeof address === 'string') return address.trim();
  if (!address || typeof address !== 'object') return '';
  return (typeof address.label === 'string' && address.label.trim()) ||
    formatAddressLine(address.addressLine1 || address.streetAddress || address.street,
    address.addressLine2, address.city, address.state, address.postalCode || address.pincode, address.country);
}

export function addressValue(record, key = 'address') {
  const value = record?.[key];
  const details = record?.[key + 'Details'];
  return details?.label && (value == null || details.label === formatStoredAddress(value)) ? details : value ?? '';
}

export function addressDetails(option) {
  if (!option) return null;
  return {
    label: formatStoredAddress(option),
    addressLine1: option.addressLine1 || option.streetAddress || '',
    addressLine2: option.addressLine2 || '',
    city: option.city || '',
    state: option.state || '',
    postalCode: option.postalCode || '',
    country: option.country || '',
    location: validLocation(option.location) ? option.location : null,
  };
}

export function postalSelection(option) {
  if (option?.source === 'manual') return { addressLine1: option.label, addressDetails: null };
  const details = addressDetails(option);
  const fields = {
    addressLine1: details?.addressLine1 || details?.label || '',
    addressLine2: details?.addressLine2 || '',
    city: details?.city || '',
    state: details?.state || '',
    postalCode: details?.postalCode || '',
    country: details?.country || '',
  };
  return { ...fields, addressDetails: details && { ...details, ...fields } };
}
