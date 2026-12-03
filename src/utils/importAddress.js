import { addressDetails, formatAddressLine } from './addressReference.js';
import { asText, spreadsheetIdentifier } from './spreadsheet.js';

const postalColumns = {
  addressLine1: ['street', 'streetAddress'],
  addressLine2: [],
  city: [],
  state: [],
  postalCode: ['pincode', 'zipCode', 'postcode'],
  country: [],
};

function getColumnName(field, prefix) {
  return prefix ? prefix + field[0].toUpperCase() + field.slice(1) : field;
}

export function getImportPostalColumns(prefix = '') {
  return Object.fromEntries(Object.entries(postalColumns).map(([field, aliases]) => [
    getColumnName(field, prefix),
    aliases.map((alias) => getColumnName(alias, prefix)),
  ]));
}

export function readImportAddress(row, { prefix = '', name = 'Address' } = {}) {
  const field = getColumnName('address', prefix);
  const address = asText(row[field]);
  const postal = Object.fromEntries(Object.keys(postalColumns).map((key) => {
    const value = row[getColumnName(key, prefix)];
    return [key, key === 'postalCode' ? spreadsheetIdentifier(value) : asText(value)];
  }));
  const hasPostalParts = Object.values(postal).some(Boolean);
  if (!address && !hasPostalParts) return {};

  const label = address || formatAddressLine(
    postal.addressLine1, postal.addressLine2, postal.city, postal.state, postal.postalCode, postal.country
  );
  if ([label, ...Object.values(postal)].some((value) => value.length > 500)) {
    throw new Error(name + ' and its postal fields must each be 500 characters or fewer.');
  }
  return { [field]: hasPostalParts ? addressDetails({ ...postal, label }) : address };
}
