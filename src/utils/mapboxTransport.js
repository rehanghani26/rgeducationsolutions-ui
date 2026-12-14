import { addressPrefix, readAddressPin } from './addressReference.js';
import { fetchLocation } from '../services/locationUsage.js';
export const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

async function mapboxRequest(operation, path, params, signal) {
  const url = new URL(path, 'https://api.mapbox.com');
  url.search = new URLSearchParams({ ...params, access_token: mapboxToken });
  const response = await fetchLocation('Mapbox', operation, url, { signal });
  if (!response.ok) throw new Error('Mapbox request failed (' + response.status + '). Check token access and usage limits.');
  return response.json();
}

async function locateAddress(placeId, signal) {
  const location = readAddressPin(placeId);
  if (location) return location;
  const address = placeId.slice(addressPrefix.length);
  const data = await mapboxRequest('ForwardGeocode', '/search/geocode/v6/forward', { q: address, limit: '1', autocomplete: 'false' }, signal);
  const feature = data.features?.[0];
  if (!feature) throw new Error('Mapbox could not locate ' + address + '. Include the street, city and postal code.');
  const [lng, lat] = feature.geometry.coordinates;
  return { lng, lat, address: feature.properties.full_address };
}

export async function mapboxDirections(ids, signal) {
  if (!ids.every(id => id.startsWith(addressPrefix))) throw new Error('Choose an address for each stop before combining these stops into a Mapbox route.');
  const locations = await Promise.all(ids.map(id => locateAddress(id, signal)));
  const coordinates = [];
  const travelMinutes = [0];
  let distanceMeters = 0;
  // Directions accepts 25 coordinates. Share the boundary stop between requests.
  for (let start = 0; start < locations.length - 1; start += 24) {
    const stops = locations.slice(start, start + 25);
    const path = stops.map(({ lng, lat }) => [lng, lat].join(',')).join(';');
    const data = await mapboxRequest('Directions', '/directions/v5/mapbox/driving/' + path, { geometries: 'geojson', overview: 'full' }, signal);
    const route = data.routes?.[0];
    if (!route || route.legs.length !== stops.length - 1) throw new Error('Mapbox found no driving route through these stops.');
    coordinates.push(...route.geometry.coordinates.slice(start ? 1 : 0));
    travelMinutes.push(...route.legs.map(leg => Math.ceil(leg.duration / 60)));
    distanceMeters += route.distance;
  }
  return { locations, coordinates, distanceMeters, travelMinutes };
}
