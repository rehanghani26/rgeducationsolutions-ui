import assert from 'node:assert/strict';
import { test } from 'node:test';
import { configureAddressSearch } from '../src/services/addressSearch/index.js';
import { addressReference, readAddressPin } from '../src/utils/addressReference.js';

test('Geoapify suggestions become portable pins without a second place lookup', async t => {
  const service = configureAddressSearch({ VITE_GEOAPIFY_API_KEY: 'fixture' });
  const bias = { lng: 77.6, lat: 12.9 };
  const signal = new AbortController().signal;
  const fetch = t.mock.method(globalThis, 'fetch', (url, options) => {
    const request = new URL(url);
    assert.equal(request.hostname, 'api.geoapify.com');
    assert.equal(request.searchParams.get('text'), 'School & Gate');
    assert.equal(request.searchParams.get('filter'), 'countrycode:in');
    assert.equal(request.searchParams.get('bias'), 'proximity:77.6,12.9');
    assert.equal(options.signal, signal);
    return Response.json({ results: [
      { place_id: 'external-id', formatted: 'School Gate', lon: 77.61, lat: 12.91 },
      { place_id: 'bad-id', formatted: 'Invalid pin', lon: null, lat: 12 },
    ] });
  });
  const results = await service.search('School & Gate', { bias, signal });
  assert.equal(results.length, 1);
  assert.equal(service.resolve, undefined);
  const pin = addressReference(results[0].label, results[0].location);
  assert.equal(pin, 'rges-address:pin:77.61,12.91');
  assert.deepEqual(readAddressPin(pin), { lng: 77.61, lat: 12.91 });
  assert.equal(fetch.mock.callCount(), 1);
});

test('missing credentials and unknown providers have explicit configuration errors', () => {
  assert.match(configureAddressSearch({}).configurationError, /GEOAPIFY_API_KEY/);
  assert.match(configureAddressSearch({ VITE_ADDRESS_PROVIDER: 'unknown' }).configurationError, /Unknown/);
  assert.equal(addressReference('Existing street', null), 'rges-address:Existing street');
  assert.equal(readAddressPin('google-place-id'), null);
  assert.equal(readAddressPin('rges-address:pin:,18'), null);
  assert.deepEqual(readAddressPin('rges-address:pin:0,0'), { lng: 0, lat: 0 });
});

test('Mapbox selection resolves the selected ID with permanent storage enabled', async t => {
  const service = configureAddressSearch({ VITE_ADDRESS_PROVIDER: 'mapbox', VITE_MAPBOX_ACCESS_TOKEN: 'fixture' });
  const requests = [];
  t.mock.method(globalThis, 'fetch', url => {
    requests.push(new URL(url));
    return Response.json({ features: [{ properties: { mapbox_id: 'result-id', full_address: 'School Gate' },
      geometry: { coordinates: [77.61, 12.91] } }] });
  });
  const [option] = await service.search('Gate', {});
  const saved = await service.resolve(option, {});
  assert.equal(requests[0].searchParams.get('permanent'), 'false');
  assert.equal(requests[1].searchParams.get('permanent'), 'true');
  assert.equal(requests[1].searchParams.get('q'), 'result-id');
  assert.equal(addressReference(saved.label, saved.location), 'rges-address:pin:77.61,12.91');
});

test('AWS keeps the complete stop order across the 25-position request boundary', async t => {
  const aws = configureAddressSearch({ VITE_ADDRESS_PROVIDER: 'aws', VITE_AWS_LOCATION_API_KEY: 'fixture' });
  const counts = [];
  t.mock.method(globalThis, 'fetch', (url, options) => {
    const body = JSON.parse(options.body);
    const stops = [body.Origin, ...body.Waypoints.map(w => w.Position), body.Destination];
    counts.push(stops.length);
    return Response.json({ Routes: [{ Legs: stops.slice(1).map((stop, i) => ({
      Geometry: { LineString: [stops[i], stop] },
      VehicleLegDetails: { Summary: { Overview: { Distance: 100, Duration: 60 } } },
    })) }] });
  });
  const stops = Array.from({ length: 27 }, (_, i) => ({ lng: 70 + i / 100, lat: 18 }));
  const route = await aws.directions(stops.map(p => addressReference('Stop', p)));
  assert.deepEqual(counts, [25, 3]);
  assert.deepEqual(route.coordinates, stops.map(p => [p.lng, p.lat]));
  assert.equal(route.distanceMeters, 2600);
  assert.equal(route.travelMinutes.length, 27);
});
