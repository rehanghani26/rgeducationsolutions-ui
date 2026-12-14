import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, MapPin, Minus, Plus, Route } from 'lucide-react';
import { raw } from '../../../theme/color.js';
import { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import VectorTransportMap from './VectorTransportMap.jsx';
import './transportTheme.css';
import { awsLocation } from '../../../services/awsLocation.js';
import { fetchLocation, recordLocationUsage } from '../../../services/locationUsage.js';
import { addressPrefix, readAddressPin } from '../../../utils/addressReference.js';
import { mapboxDirections, mapboxToken } from '../../../utils/mapboxTransport.js';
import { transportError, transportRequest } from '../../../services/transportService.js';
import { loadGoogleMaps, mapId, mapsKey } from '../../../utils/transportMaps.js';

const useAws = import.meta.env.VITE_TRANSPORT_MAP_PROVIDER === 'aws';
const aws = awsLocation(import.meta.env);
const vectorEnabled = useAws || Boolean(mapboxToken);

async function osrmDirections(locations, signal) {
  if (locations.length < 2) return null;
  const coords = locations.map(({ lng, lat }) => `${lng},${lat}`).join(';');
  const response = await fetchLocation('OSRM', 'Directions',
    `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
    { signal }
  );
  if (!response.ok) throw new Error('OSRM driving route request failed.');
  const data = await response.json();
  const route = data.routes?.[0];
  const legs = route?.legs || [];
  if (!route?.geometry?.coordinates?.length || legs.length !== locations.length - 1) {
    throw new Error('No road route found through these stops.');
  }
  return {
    locations,
    coordinates: route.geometry.coordinates,
    distanceMeters: route.distance || 0,
    travelMinutes: [0, ...legs.map((leg) => Math.max(1, Math.ceil((leg.duration || 0) / 60)))],
  };
}

async function resolveConnectedDirections(placeIds, sessionId, signal) {
  const pins = placeIds.map((id) => readAddressPin(id));
  if (pins.every(Boolean)) {
    const distinct = new Set(pins.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`));
    if (distinct.size <= 1) {
      return { locations: pins, coordinates: [], travelMinutes: pins.map(() => 0), distanceMeters: 0 };
    }
  }

  if (useAws) {
    try {
      return await aws.directions(placeIds, signal);
    } catch (awsError) {
      if (signal.aborted) throw awsError;
      if (mapboxToken) {
        try {
          return await mapboxDirections(placeIds, signal);
        } catch {
          // Continue to OSRM / direct coordinate fallback
        }
      }
    }
  } else if (mapboxToken) {
    try {
      return await mapboxDirections(placeIds, signal);
    } catch (mbError) {
      if (signal.aborted) throw mbError;
    }
  }

  const pinsAfter = placeIds.map((id) => readAddressPin(id));
  if (pinsAfter.every(Boolean)) {
    try {
      return await osrmDirections(pinsAfter, signal);
    } catch (osrmError) {
      if (signal.aborted) throw osrmError;
    }
  }

  if (mapsKey) {
    return transportRequest('/directions', {
      method: 'post',
      payload: { placeIds },
      sessionId,
      signal,
    });
  }

  throw new Error('Could not find a connected driving route for these addresses.');
}

export function useRouteDirections(points = [], sessionId, enabled = true) {
  const filledPoints = points.filter((point) => Boolean(point?.placeId));
  const placeIds = filledPoints.map((point) => point.placeId);
  const key = JSON.stringify(placeIds);
  const [state, setState] = useState(null);
  const useVector = vectorEnabled && placeIds.every((id) => id?.startsWith(addressPrefix));
  const allPins = placeIds.every((id) => Boolean(readAddressPin(id)));
  const ready = enabled && placeIds.length >= 2 && (useVector || allPins || Boolean(mapsKey));

  useEffect(() => {
    if (!ready) return undefined;
    const controller = new AbortController();
    const request = window.setTimeout(() => {
      resolveConnectedDirections(JSON.parse(key), sessionId, controller.signal).then(
        (data) => {
          if (!controller.signal.aborted) setState({ key, data });
        },
        (error) => {
          if (!controller.signal.aborted) setState({ key, error });
        }
      );
    }, 300);
    return () => {
      window.clearTimeout(request);
      controller.abort();
    };
  }, [key, ready, sessionId]);

  const current = ready && state?.key === key ? state : null;
  return {
    directions: current?.data,
    error: current?.error,
    loading: ready && !current,
    connectedCount: placeIds.length,
  };
}

export default function TransportMap(props) {
  const [hasVectorFailed, setVectorFailed] = useState(false);
  const legacy = props.points.some((point) => point.placeId && !point.placeId.startsWith(addressPrefix));

  if (vectorEnabled && !legacy && !hasVectorFailed) {
    return (
      <VectorTransportMap
        {...props}
        aws={useAws ? aws : null}
        onRenderError={() => setVectorFailed(true)}
      />
    );
  }
  if (mapsKey && !props.onPickLocation) {
    return <GoogleTransportMap {...props} />;
  }
  return <OsmTileFallbackMap {...props} />;
}

/** Zero-WebGL OpenStreetMap slippy-tile + SVG polyline map fallback when WebGL or external SDK keys are unavailable. */
function OsmTileFallbackMap({ points = [], selectedId = '', onSelect, directions, loading = false, error = null, compact = false, onPickLocation, initialCenter }) {
  const boxRef = useRef(null);
  const [size, setSize] = useState({ width: 640, height: compact ? 300 : 500 });
  const [zoom, setZoom] = useState(13);
  const locations = directions?.locations || [];
  const coordinates = directions?.coordinates || [];

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect?.width > 0 && rect?.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const allPts = coordinates.length ? coordinates.map(([lng, lat]) => ({ lng, lat })) : locations;
  const center = allPts.length
    ? {
        lng: allPts.reduce((sum, p) => sum + p.lng, 0) / allPts.length,
        lat: allPts.reduce((sum, p) => sum + p.lat, 0) / allPts.length,
      }
    : initialCenter || { lng: 78.96, lat: 20.59 };
  const mapVisible = locations.length > 0 || Boolean(onPickLocation);

  useEffect(() => {
    if (allPts.length <= 1) {
      setZoom(allPts.length || initialCenter ? 14 : 5);
      return;
    }
    const lngs = allPts.map((p) => p.lng);
    const lats = allPts.map((p) => p.lat);
    const span = Math.max(Math.max(...lngs) - Math.min(...lngs), Math.max(...lats) - Math.min(...lats));
    if (span > 0.6) setZoom(10);
    else if (span > 0.25) setZoom(11);
    else if (span > 0.1) setZoom(12);
    else if (span > 0.03) setZoom(13);
    else setZoom(14);
  }, [directions, initialCenter]);

  const { width, height } = size;
  const tileSize = 256;
  const project = (lng, lat, z) => {
    const scale = tileSize * 2 ** z;
    const x = ((lng + 180) / 360) * scale;
    const sin = Math.sin((lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
    return { x, y };
  };

  const centerPx = project(center.lng, center.lat, zoom);
  const topLeftX = centerPx.x - width / 2;
  const topLeftY = centerPx.y - height / 2;
  const startTileX = Math.floor(topLeftX / tileSize);
  const endTileX = Math.floor((topLeftX + width) / tileSize);
  const startTileY = Math.floor(topLeftY / tileSize);
  const endTileY = Math.floor((topLeftY + height) / tileSize);
  const maxTile = 2 ** zoom;

  const tiles = [];
  if (mapVisible) {
    for (let tx = startTileX; tx <= endTileX; tx += 1) {
      for (let ty = startTileY; ty <= endTileY; ty += 1) {
        if (ty < 0 || ty >= maxTile) continue;
        const wrappedX = ((tx % maxTile) + maxTile) % maxTile;
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          left: tx * tileSize - topLeftX,
          top: ty * tileSize - topLeftY,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
        });
      }
    }
  }

  const toPixel = (lng, lat) => {
    const px = project(lng, lat, zoom);
    return { x: px.x - topLeftX, y: px.y - topLeftY };
  };

  const linePoints = coordinates
    .map(([lng, lat]) => {
      const p = toPixel(lng, lat);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="rges-animated-border min-w-0">
      <div
        ref={boxRef}
        onClick={onPickLocation ? (event) => {
          if (event.target.closest('button')) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const scale = tileSize * 2 ** zoom;
          const x = topLeftX + event.clientX - rect.left;
          const y = topLeftY + event.clientY - rect.top;
          const lng = ((x / scale * 360 + 540) % 360) - 180;
          const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / scale))) * 180 / Math.PI;
          if (y >= 0 && y <= scale) onPickLocation({ lng, lat });
        } : undefined}
        className={[
          'rges-animated-border-inner relative min-w-0 overflow-hidden bg-stone-100 dark:bg-stone-900',
          compact ? 'h-72 sm:h-80' : 'h-[340px] lg:h-[520px]',
          onPickLocation ? 'cursor-crosshair' : '',
        ].join(' ')}
      >
        {mapVisible ? (
          <>
            <div className="absolute inset-0 overflow-hidden select-none">
              {tiles.map((tile) => (
                <img
                  key={tile.key}
                  src={tile.src}
                  alt=""
                  onLoad={() => recordLocationUsage('OpenStreetMap', 'Tile image', 200)}
                  onError={() => recordLocationUsage('OpenStreetMap', 'Tile image', 502)}
                  draggable={false}
                  style={{ left: `${tile.left}px`, top: `${tile.top}px`, width: `${tileSize}px`, height: `${tileSize}px` }}
                  className="pointer-events-none absolute max-w-none object-cover"
                />
              ))}
            </div>

            {locations.length >= 2 && linePoints && (
              <svg viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 h-full w-full">
                <polyline
                  fill="none"
                  stroke="#7c2d12"
                  strokeOpacity="0.35"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={linePoints}
                />
                <polyline
                  fill="none"
                  stroke={directions?.approximate ? raw.accent || '#f59e0b' : raw.primary || '#f97316'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={directions?.approximate ? '6 6' : undefined}
                  points={linePoints}
                />
                {!directions?.approximate && (
                  <polyline
                    fill="none"
                    stroke="#fff7ed"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="rges-svg-route-flow"
                    points={linePoints}
                  />
                )}
              </svg>
            )}

            {locations.map((loc, idx) => {
              const p = toPixel(loc.lng, loc.lat);
              const pt = points[idx];
              const isSelected = Boolean(selectedId && pt?.id === selectedId);
              const badgeTone = idx === 0 ? 'bg-emerald-600' : idx === locations.length - 1 && locations.length > 1 ? 'bg-rose-600' : 'bg-orange-500';
              return (
                <button
                  key={pt?.id || idx}
                  type="button"
                  onClick={() => onSelect?.(pt?.id || '')}
                  style={{ left: `${p.x}px`, top: `${p.y}px` }}
                  title={pt?.label || `Stop ${idx + 1}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md transition-transform ${badgeTone} ${isSelected ? 'rges-pin-pulse ring-4 ring-orange-400/60 scale-110 z-10' : 'hover:scale-110'}`}
                >
                  {idx + 1}
                </button>
              );
            })}

            <div className="absolute right-2.5 top-2.5 z-10 flex flex-col overflow-hidden rounded-lg border border-orange-200/80 bg-white/95 shadow-sm dark:border-stone-700 dark:bg-stone-900/95">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(18, z + 1))}
                className="p-1.5 text-stone-700 hover:bg-orange-50 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(4, z - 1))}
                className="border-t border-orange-200/70 p-1.5 text-stone-700 hover:bg-orange-50 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <Minus size={14} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 p-6 text-center text-stone-500 dark:text-stone-400">
            <div className="grid size-12 place-items-center rounded-2xl bg-white text-orange-500 shadow-md dark:bg-stone-800">
              <MapPin size={22} aria-hidden="true" />
            </div>
            <p className="max-w-xs text-xs font-semibold">
              {loading ? 'Loading route map…' : 'Select addresses from the dropdown to view locations and connected routes.'}
            </p>
          </div>
        )}

        {(loading || error) && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center gap-2 rounded-xl border border-orange-200/80 bg-white/95 px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm dark:border-stone-700 dark:bg-stone-900/95 dark:text-stone-200">
            {loading ? <SpinnerLoader size="xs" /> : <AlertTriangle size={13} className="text-amber-500" />}
            <span className="truncate">{loading ? 'Calculating connected route…' : transportError(error)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function GoogleTransportMap({ points, selectedId, onSelect, directions, loading, error, compact = false }) {
  const host = useRef(null);
  const objects = useRef(null);
  const latest = useRef({ points, selectedId, onSelect });
  latest.current = { points, selectedId, onSelect };
  const [mapError, setMapError] = useState(null);
  const [ready, setReady] = useState(null);

  useEffect(() => {
    if (!directions) return undefined;
    let active = true;
    let dispose = () => {};
    const container = host.current;
    const canvas = document.createElement('div');
    canvas.className = 'h-full w-full';
    container.append(canvas);

    loadGoogleMaps()
      .then(async (maps) => {
        const [{ Map, Polyline, InfoWindow }, { AdvancedMarkerElement, PinElement }, { encoding }] = await Promise.all([
          maps.importLibrary('maps'),
          maps.importLibrary('marker'),
          maps.importLibrary('geometry'),
        ]);
        if (!active) return;
        const map = new Map(canvas, {
          mapId,
          center: directions.locations[0],
          zoom: 13,
          streetViewControl: false,
          mapTypeControl: false,
          gestureHandling: 'cooperative',
        });
        recordLocationUsage('Google', 'Map view');

        const path = directions.coordinates?.length
          ? directions.coordinates.map(([lng, lat]) => ({ lat, lng }))
          : directions.encodedPolyline
            ? encoding.decodePath(directions.encodedPolyline)
            : [];

        const line = path.length
          ? new Polyline({
              map,
              path,
              strokeColor: directions.approximate ? raw.accent || '#f59e0b' : raw.primary || '#f97316',
              strokeWeight: 5,
              strokeOpacity: 0.95,
            })
          : null;

        const bounds = new maps.LatLngBounds();
        path.forEach((location) => bounds.extend(location));

        const pins = directions.locations.map((position, index) => {
          const isStart = index === 0;
          const isEnd = directions.locations.length > 1 && index === directions.locations.length - 1;
          const pin = new PinElement({
            glyphText: String(index + 1),
            background: isStart ? '#059669' : isEnd ? '#e11d48' : raw.primary || '#f97316',
            borderColor: isStart ? '#065f46' : isEnd ? '#9f1239' : '#9a3412',
            glyphColor: '#fff',
          });
          const marker = new AdvancedMarkerElement({
            map,
            position,
            title: latest.current.points[index]?.label,
            gmpClickable: true,
          });
          marker.append(pin);
          marker.addEventListener('gmp-click', () => latest.current.onSelect?.(latest.current.points[index]?.id));
          bounds.extend(position);
          return { marker, pin };
        });

        const info = new InfoWindow();
        const closeListener = info.addListener('closeclick', () => latest.current.onSelect?.(''));
        if (directions.locations.length === 1) map.setZoom(15);
        else map.fitBounds(bounds, 52);

        objects.current = { directions, info, map, pins, maps };
        setReady(directions);

        dispose = () => {
          closeListener.remove();
          info.close();
          line?.setMap(null);
          pins.forEach(({ marker }) => { marker.map = null; });
          maps.event.clearInstanceListeners(map);
          objects.current = null;
        };
      })
      .catch((cause) => {
        if (active) setMapError({ directions, cause });
      });

    return () => {
      active = false;
      dispose();
      canvas.remove();
    };
  }, [directions]);

  const pointIndex = points.findIndex((point) => point.id === selectedId);
  const point = points[pointIndex];
  const pointLabel = point?.label;
  const pointPlaceId = point?.placeId;
  const pointAddress = point?.address;
  const pointArrival = point?.arrival;
  const pointDeparture = point?.departure;

  useEffect(() => {
    const current = objects.current;
    if (!current || current.directions !== directions || ready !== directions) return undefined;
    const { info, map, pins, maps } = current;
    pins.forEach(({ marker, pin }, index) => {
      const isStart = index === 0;
      const isEnd = pins.length > 1 && index === pins.length - 1;
      pin.background = index === pointIndex ? raw.primaryHover || '#ea580c' : isStart ? '#059669' : isEnd ? '#e11d48' : raw.primary || '#f97316';
      pin.borderColor = index === pointIndex ? '#7c2d12' : isStart ? '#065f46' : isEnd ? '#9f1239' : '#9a3412';
      marker.zIndex = index === pointIndex ? 10 : null;
    });
    const marker = pins[pointIndex]?.marker;
    if (!marker) {
      info.close();
      return undefined;
    }
    const content = document.createElement('div');
    content.className = 'space-y-1 text-slate-900';
    const title = document.createElement('strong');
    title.textContent = pointLabel;
    content.append(title);
    const address = document.createElement('div');
    content.append(address);
    if (pointArrival) {
      const timing = document.createElement('div');
      timing.textContent = 'Arrives ' + pointArrival + ' · Leaves ' + pointDeparture;
      content.append(timing);
    }
    info.setContent(content);
    info.open({ map, anchor: marker, shouldFocus: false });
    if (pointPlaceId?.startsWith(addressPrefix)) {
      address.textContent = pointAddress || '';
      return undefined;
    }
    let active = true;
    maps.importLibrary('places').then(async ({ Place }) => {
      const place = new Place({ id: pointPlaceId });
      try {
        await place.fetchFields({ fields: ['formattedAddress'] });
        recordLocationUsage('Google', 'Place details', 200);
      } catch {
        recordLocationUsage('Google', 'Place details', 502);
        return;
      }
      if (active && place.formattedAddress) address.textContent = place.formattedAddress;
    }).catch(() => {});
    return () => { active = false; };
  }, [directions, ready, pointIndex, pointLabel, pointPlaceId, pointAddress, pointArrival, pointDeparture]);

  const issue = error || (mapError?.directions === directions && mapError?.cause);
  if (mapError?.directions === directions && mapError?.cause) {
    return <OsmTileFallbackMap points={points} selectedId={selectedId} onSelect={onSelect} directions={directions} loading={loading} error={error} compact={compact} />;
  }

  const status = !mapsKey
    ? 'Google Maps needs a browser key.'
    : issue
      ? transportError(issue)
      : loading || (directions && ready !== directions)
        ? 'Loading connected route…'
        : !directions
          ? 'Select an address for your stops to see them on the map.'
          : '';

  return (
    <div className="rges-animated-border min-w-0">
      <div
        className={[
          'rges-animated-border-inner relative min-w-0 overflow-hidden bg-stone-100 dark:bg-stone-900',
          compact ? 'h-72 sm:h-80' : 'h-[340px] lg:h-[520px]',
        ].join(' ')}
      >
        <div ref={host} className="absolute inset-0" aria-label="Google route map" />
        {status && (
          <div
            role={issue ? 'alert' : 'status'}
            className="absolute inset-0 grid content-center justify-items-center gap-2 bg-white/80 p-5 text-center text-sm text-stone-600 backdrop-blur-xs dark:bg-stone-900/80 dark:text-stone-300"
          >
            <Route size={24} className="text-orange-500" aria-hidden="true" />
            <p>{status}</p>
          </div>
        )}
      </div>
    </div>
  );
}
