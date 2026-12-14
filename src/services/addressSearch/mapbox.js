import { validLocation } from '../../utils/addressReference.js';
import { normalizeAddressOption } from '../../utils/globalAddress.js';
import { fetchLocation } from '../locationUsage.js';

function mapboxFeatureToOption({ properties = {}, geometry = {} }) {
  const coords = geometry.coordinates || [];
  const location = { lng: coords[0], lat: coords[1] };
  const label = properties.full_address || properties.name;
  if (!properties.mapbox_id || !label || !validLocation(location)) return null;

  const ctx = properties.context || {};
  return normalizeAddressOption(
    {
      value: properties.mapbox_id,
      label,
      title: properties.name,
      subtitle: properties.place_formatted,
      streetAddress: ctx.address?.name || ctx.street?.name || '',
      city: ctx.place?.name || ctx.locality?.name || ctx.district?.name || '',
      state: ctx.region?.name || '',
      country: ctx.country?.name || '',
      postalCode: ctx.postcode?.name || '',
      location,
    },
    'mapbox'
  );
}

export function mapboxProvider(accessToken) {
  async function find(q, { signal, bias } = {}, permanent = false) {
    const params = new URLSearchParams({
      q,
      access_token: accessToken,
      limit: permanent ? '1' : '6',
      autocomplete: String(!permanent),
      permanent: String(permanent),
    });
    if (validLocation(bias)) params.set('proximity', [bias.lng, bias.lat].join(','));
    const response = await fetchLocation('Mapbox', permanent ? 'PermanentGeocode' : 'ForwardGeocode',
      'https://api.mapbox.com/search/geocode/v6/forward?' + params, { signal });
    if (!response.ok) {
      throw new Error(
        permanent
          ? 'Saving a Mapbox result requires Permanent Geocoding access.'
          : 'Mapbox address search failed (HTTP ' + response.status + ').'
      );
    }
    const { features = [] } = await response.json();
    return features.map(mapFeatureSafe).filter(Boolean);
  }

  function mapFeatureSafe(feature) {
    return mapboxFeatureToOption(feature);
  }

  return {
    configurationError: accessToken ? '' : 'Address suggestions need VITE_MAPBOX_ACCESS_TOKEN.',
    attribution: [{ label: 'Powered by Mapbox', href: 'https://www.mapbox.com/' }],
    search: find,
    async resolve(option, { signal } = {}) {
      const matches = await find(option.value, { signal }, true);
      const selected = matches.find((match) => match.value === option.value) || matches[0];
      if (!selected) throw new Error('The selected address is no longer available. Search again.');
      return selected;
    },
    async reverseGeocode(location, { signal } = {}) {
      if (!validLocation(location)) throw new Error('Valid coordinates are required.');
      const params = new URLSearchParams({
        longitude: String(location.lng),
        latitude: String(location.lat),
        access_token: accessToken,
        limit: '1',
      });
      const response = await fetchLocation('Mapbox', 'ReverseGeocode', 'https://api.mapbox.com/search/geocode/v6/reverse?' + params, { signal });
      if (!response.ok) return null;
      const { features = [] } = await response.json();
      return features[0] ? mapboxFeatureToOption(features[0]) : null;
    },
  };
}
