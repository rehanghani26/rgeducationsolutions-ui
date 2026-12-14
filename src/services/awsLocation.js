import { addressPrefix, readAddressPin, validLocation } from '../utils/addressReference.js';
import { normalizeAddressOption } from '../utils/globalAddress.js';
import { fetchLocation, recordMapResource } from './locationUsage.js';

function mapAwsPlaceFields(item) {
  const address = item.Place?.Address || item.Address || {};
  const position = item.Place?.Position || item.Position;
  const location = validLocation({ lng: position?.[0], lat: position?.[1] })
    ? { lng: position[0], lat: position[1] }
    : null;
  const streetAddress = [address.AddressNumber, address.Street].filter(Boolean).join(' ').trim();
  const city = address.Locality || address.District || address.SubRegion?.Name || '';
  const state = address.Region?.Name || '';
  const country = address.Country?.Name || '';
  const postalCode = address.PostalCode || '';
  const label = address.Label || item.Title || '';

  return normalizeAddressOption(
    {
      value: item.Place?.PlaceId || item.PlaceId || label,
      label,
      title: item.Title || streetAddress || city || label,
      streetAddress,
      city,
      state,
      country,
      postalCode,
      location,
    },
    'aws'
  );
}

export function awsLocation(env) {
  const region = env.VITE_AWS_LOCATION_REGION || 'ap-south-1';
  const apiKey = env.VITE_AWS_LOCATION_API_KEY;
  const mapsOrigin = 'https://maps.geo.' + region + '.amazonaws.com';
  const configurationError = apiKey ? '' : 'Amazon Location needs VITE_AWS_LOCATION_API_KEY.';

  async function request(operation, service, path, signal, body) {
    if (configurationError) throw new Error(configurationError);
    const url = new URL(path, 'https://' + service + '.geo.' + region + '.amazonaws.com');
    url.searchParams.set('key', apiKey);
    const response = await fetchLocation('Amazon Location', operation, url, {
      signal,
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error('Amazon Location ' + service + ' request failed (HTTP ' + response.status + ').');
    return response.json();
  }

  async function search(text, { signal, bias } = {}) {
    const query = { QueryText: text, Filter: { IncludeCountries: ['IND'] }, MaxResults: 6 };
    query.BiasPosition = validLocation(bias) ? [bias.lng, bias.lat] : [78.96, 20.59];
    const data = await request('Suggest', 'places', '/v2/suggest', signal, query);
    return (data.ResultItems || [])
      .filter((item) => item.Place?.PlaceId)
      .map(mapAwsPlaceFields)
      .filter(Boolean);
  }

  async function place(option, signal, intendedUse) {
    const path = '/v2/place/' + encodeURIComponent(option.value) + '?intended-use=' + intendedUse;
    const result = await request('GetPlace', 'places', path, signal);
    const normalized = mapAwsPlaceFields({ ...result, PlaceId: option.value });
    if (!validLocation(normalized?.location)) throw new Error('Choose an address with a map location.');
    return normalized;
  }

  async function reverseGeocode(location, { signal } = {}) {
    if (!validLocation(location)) throw new Error('Valid coordinates are required.');
    const data = await request('ReverseGeocode', 'places', '/v2/reverse-geocode', signal, {
      QueryPosition: [location.lng, location.lat],
      MaxResults: 1,
    });
    const first = data.ResultItems?.[0];
    if (!first) return null;
    return mapAwsPlaceFields(first);
  }

  async function locate(text, signal) {
    const [option] = await search(text, { signal });
    if (!option) throw new Error('Choose a suggested address for ' + text + ' to preview the route.');
    return (await place(option, signal, 'SingleUse')).location;
  }

  async function directions(ids, signal) {
    const locations = await Promise.all(ids.map((id) => {
      const pin = readAddressPin(id);
      if (pin) return pin;
      if (!id.startsWith(addressPrefix)) throw new Error('Select an address for each stop.');
      return locate(id.slice(addressPrefix.length), signal);
    }));
    const positions = locations.map(({ lng, lat }) => [lng, lat]);
    const coordinates = [];
    const travelMinutes = [0];
    let distanceMeters = 0;
    // Share the boundary stop when a route exceeds 25 positions.
    for (let start = 0; start < positions.length - 1; start += 24) {
      const batch = positions.slice(start, start + 25);
      const data = await request('CalculateRoutes', 'routes', '/v2/routes', signal, {
        Origin: batch[0],
        Destination: batch.at(-1),
        Waypoints: batch.slice(1, -1).map((Position) => ({ Position })),
        TravelMode: 'Car',
        LegGeometryFormat: 'Simple',
        LegAdditionalFeatures: ['Summary'],
      });
      const legs = data.Routes?.[0]?.Legs;
      if (legs?.length !== batch.length - 1) throw new Error('No driving route was found through these stops.');
      for (const leg of legs) {
        const summary = (leg.VehicleLegDetails || leg.FerryLegDetails)?.Summary?.Overview;
        if (!leg.Geometry?.LineString?.length || !Number.isFinite(summary?.Duration) || !Number.isFinite(summary.Distance)) {
          throw new Error('Amazon Location returned an incomplete route.');
        }
        coordinates.push(...leg.Geometry.LineString.slice(coordinates.length ? 1 : 0));
        travelMinutes.push(Math.ceil(summary.Duration / 60));
        distanceMeters += summary.Distance;
      }
    }
    return { locations, coordinates, travelMinutes, distanceMeters };
  }

  return {
    configurationError,
    search,
    locate,
    directions,
    reverseGeocode,
    resolve: (option, { signal } = {}) => place(option, signal, 'Storage'),
    attribution: [{ label: 'Amazon Location Service', href: 'https://aws.amazon.com/location/' }],
    mapOptions: {
      style: mapsOrigin + '/v2/styles/Standard/descriptor',
      transformRequest(resource) {
        const url = new URL(resource, mapsOrigin);
        recordMapResource(url.href);
        if (url.origin === mapsOrigin) url.searchParams.set('key', apiKey);
        return { url: url.href };
      },
    },
  };
}
