import { validLocation } from '../../utils/addressReference.js';
import { normalizeAddressOption } from '../../utils/globalAddress.js';
import { fetchLocation } from '../locationUsage.js';

export function geoapifyProvider(apiKey) {
  return {
    configurationError: apiKey ? '' : 'Address suggestions need VITE_GEOAPIFY_API_KEY.',
    attribution: [
      { label: 'Powered by Geoapify', href: 'https://www.geoapify.com/' },
      { label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' },
    ],
    async search(text, { signal, bias } = {}) {
      const params = new URLSearchParams({ text, filter: 'countrycode:in', format: 'json', limit: '6', apiKey });
      if (validLocation(bias)) params.set('bias', 'proximity:' + [bias.lng, bias.lat].join(','));
      const response = await fetchLocation('Geoapify', 'Autocomplete', 'https://api.geoapify.com/v1/geocode/autocomplete?' + params, { signal });
      if (!response.ok) throw new Error('Geoapify address search failed (HTTP ' + response.status + ').');
      const { results = [] } = await response.json();
      return results
        .map((result) => {
          const location = { lng: result.lon, lat: result.lat };
          if (!result.place_id || !result.formatted || !validLocation(location)) return null;
          return normalizeAddressOption(
            {
              value: result.place_id,
              label: result.formatted,
              title: result.address_line1 || result.name,
              subtitle: result.address_line2,
              streetAddress: [result.housenumber, result.street].filter(Boolean).join(' ').trim() || result.address_line1,
              city: result.city || result.town || result.village || result.county || '',
              state: result.state || '',
              country: result.country || '',
              postalCode: result.postcode || '',
              location,
            },
            'geoapify'
          );
        })
        .filter(Boolean);
    },
    async reverseGeocode(location, { signal } = {}) {
      if (!validLocation(location)) throw new Error('Valid coordinates are required.');
      const params = new URLSearchParams({ lat: String(location.lat), lon: String(location.lng), format: 'json', apiKey });
      const response = await fetchLocation('Geoapify', 'ReverseGeocode', 'https://api.geoapify.com/v1/geocode/reverse?' + params, { signal });
      if (!response.ok) return null;
      const { results = [] } = await response.json();
      const first = results[0];
      if (!first?.formatted) return null;
      return normalizeAddressOption(
        {
          value: first.place_id || first.formatted,
          label: first.formatted,
          title: first.address_line1 || first.name,
          subtitle: first.address_line2,
          streetAddress: [first.housenumber, first.street].filter(Boolean).join(' ').trim(),
          city: first.city || first.town || first.village || '',
          state: first.state || '',
          country: first.country || '',
          postalCode: first.postcode || '',
          location,
        },
        'geoapify'
      );
    },
  };
}
