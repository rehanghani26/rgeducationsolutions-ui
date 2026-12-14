import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Clock3, Compass, Flag, Loader2, MapPin, Navigation, Route } from 'lucide-react';
import { raw } from '../../../theme/color.js';
import { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import { recordMapResource } from '../../../services/locationUsage.js';
import { mapboxToken } from '../../../utils/mapboxTransport.js';
import './transportTheme.css';

const geoapifyKey = import.meta.env.VITE_GEOAPIFY_API_KEY;

const DASH_SEQUENCE = [
  [0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5],
  [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0],
  [0, 0.5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5],
  [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, 0.5],
];

const osmRasterStyle = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
};

function fallbackStyleOptions() {
  if (mapboxToken) {
    return { accessToken: mapboxToken, style: 'mapbox://styles/mapbox/streets-v12' };
  }
  if (geoapifyKey) {
    return { style: 'https://maps.geoapify.com/v1/styles/osm-bright/style.json?apiKey=' + encodeURIComponent(geoapifyKey) };
  }
  return { style: osmRasterStyle };
}

async function loadRenderer(aws) {
  if (aws) {
    await import('maplibre-gl/dist/maplibre-gl.css');
    const mod = await import('maplibre-gl');
    return mod?.default?.Map ? mod.default : mod;
  }
  await import('mapbox-gl/dist/mapbox-gl.css');
  const mod = await import('mapbox-gl');
  return mod?.default?.Map ? mod.default : mod;
}

function markerPalette(index, total, isSelected) {
  const isStart = index === 0;
  const isEnd = total > 1 && index === total - 1;
  const base = isStart
    ? 'bg-emerald-600 border-white text-white'
    : isEnd
      ? 'bg-rose-600 border-white text-white'
      : 'bg-orange-500 border-white text-white';
  const active = isSelected ? ' rges-pin-pulse ring-4 ring-orange-400/60 scale-110 shadow-lg' : ' shadow-md hover:scale-110';
  return `flex size-7 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-transform cursor-pointer ${base}${active}`;
}

export default function VectorTransportMap({
  aws,
  directions,
  points = [],
  selectedId = '',
  onSelect,
  compact = false,
  loading = false,
  error = null,
  onRenderError,
  onPickLocation,
  initialCenter,
}) {
  const host = useRef(null);
  const mapRef = useRef(null);
  const glRef = useRef(null);
  const latest = useRef({ points, selectedId, onSelect, onRenderError, onPickLocation });
  latest.current = { points, selectedId, onSelect, onRenderError, onPickLocation };
  const selectingPin = Boolean(onPickLocation);
  const pins = useRef([]);
  const [issue, setIssue] = useState(null);

  useEffect(() => {
    if (!directions?.locations?.length && !selectingPin) return undefined;
    let active = true;
    let map;
    let fallbackApplied = false;
    let styleReady = false;
    let rafId = null;
    const container = host.current;
    if (!container) return undefined;
    container.innerHTML = '';

    const startDashFlow = () => {
      if (rafId || directions?.approximate) return;
      let step = 0;
      let lastTick = 0;
      const animate = (ts) => {
        if (!active || !map) return;
        if (ts - lastTick >= 75) {
          lastTick = ts;
          step = (step + 1) % DASH_SEQUENCE.length;
          try {
            if (map.getLayer('route-flow')) {
              map.setPaintProperty('route-flow', 'line-dasharray', DASH_SEQUENCE[step]);
            }
          } catch {
            // Stop gracefully if style is tearing down
          }
        }
        rafId = window.requestAnimationFrame(animate);
      };
      rafId = window.requestAnimationFrame(animate);
    };

    const drawRouteLayer = () => {
      if (!active || !map) return;
      const coords = directions?.coordinates;
      if (!coords?.length) return;
      const geojson = { type: 'Feature', geometry: { type: 'LineString', coordinates: coords } };
      if (map.getSource('route')) {
        map.getSource('route').setData(geojson);
        return;
      }
      map.addSource('route', { type: 'geojson', data: geojson });
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': raw.accent || '#f59e0b', 'line-width': 11, 'line-opacity': 0.25 },
      });
      map.addLayer({
        id: 'route-casing',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#7c2d12', 'line-width': 7.5, 'line-opacity': 0.88 },
      });
      map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': directions.approximate ? raw.accent || '#f59e0b' : raw.primary || '#f97316',
          'line-width': 4.5,
          'line-opacity': 0.98,
          ...(directions.approximate ? { 'line-dasharray': [2, 2] } : {}),
        },
      });
      if (!directions.approximate) {
        map.addLayer({
          id: 'route-flow',
          type: 'line',
          source: 'route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#fff7ed',
            'line-width': 2.5,
            'line-opacity': 0.9,
            'line-dasharray': DASH_SEQUENCE[0],
          },
        });
        startDashFlow();
      }
    };

    loadRenderer(aws)
      .then((gl) => {
        if (!active || !host.current) return;
        glRef.current = gl;
        const positions = (directions?.locations || []).map(({ lng, lat }) => [lng, lat]);
        const center = positions[0] || (initialCenter ? [initialCenter.lng, initialCenter.lat] : [78.96, 20.59]);
        const primaryOptions = aws?.mapOptions || {
          accessToken: mapboxToken,
          style: 'mapbox://styles/mapbox/streets-v12',
          transformRequest(url) {
            recordMapResource(url);
            return { url };
          },
        };
        map = new gl.Map({
          ...primaryOptions,
          container: host.current,
          center,
          zoom: positions.length || initialCenter ? 14.5 : 5,
        });
        mapRef.current = map;
        map.addControl(new gl.NavigationControl({ showCompass: false }), 'top-right');
        if (selectingPin) {
          map.getCanvas().style.cursor = 'crosshair';
          map.on('click', (event) => {
            if (event.originalEvent.target.closest('button')) return;
            const { lng, lat } = event.lngLat.wrap();
            latest.current.onPickLocation?.({ lng, lat });
          });
        }

        map.on('error', () => {
          if (!active) return;
          if (!styleReady && !fallbackApplied && aws) {
            fallbackApplied = true;
            try {
              const fallback = fallbackStyleOptions();
              map.setStyle(fallback.style || osmRasterStyle);
              return;
            } catch {
              // Fall through to issue notice / fallback map
            }
          }
          if (!styleReady) {
            setIssue({ directions, message: 'Map tiles could not load from provider.' });
            latest.current.onRenderError?.('style');
          }
        });

        map.on('style.load', () => {
          styleReady = true;
          setIssue(null);
          drawRouteLayer();
        });

        map.on('load', () => {
          styleReady = true;
          drawRouteLayer();
        });

        const bounds = new gl.LngLatBounds();
        (directions?.coordinates?.length ? directions.coordinates : positions).forEach((pos) => bounds.extend(pos));

        pins.current = positions.map((position, index) => {
          const pointItem = latest.current.points[index];
          const button = document.createElement('button');
          button.type = 'button';
          button.className = markerPalette(index, positions.length, pointItem?.id === latest.current.selectedId);
          button.textContent = String(index + 1);
          button.title = pointItem?.label || `Stop ${index + 1}`;
          button.onclick = () => latest.current.onSelect?.(pointItem?.id || '');
          new gl.Marker({ element: button }).setLngLat(position).addTo(map);
          bounds.extend(position);
          return button;
        });

        if (positions.length > 1) {
          map.fitBounds(bounds, { padding: 52, maxZoom: 15, duration: 350 });
        }
      })
      .catch(() => {
        if (!active) return;
        setIssue({ directions, message: 'Could not initialize the vector map.' });
        latest.current.onRenderError?.('webgl');
      });

    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      pins.current = [];
      mapRef.current = null;
      map?.remove();
    };
  }, [aws, directions, selectingPin, initialCenter]);

  useEffect(() => {
    const total = pins.current.length;
    pins.current.forEach((button, index) => {
      const pointItem = points[index];
      button.className = markerPalette(index, total, Boolean(selectedId && pointItem?.id === selectedId));
      button.title = pointItem?.label || `Stop ${index + 1}`;
    });
  }, [points, selectedId]);

  const index = points.findIndex((point) => point.id === selectedId);
  const point = index >= 0 ? points[index] : null;
  const activeIssue = error?.message || (issue?.directions === directions && issue?.message);
  const secondaryAddress =
    point?.streetAddress ||
    (point?.address && point.address !== point.label ? point.address : '') ||
    (directions?.locations?.[index]?.address && directions.locations[index].address !== point?.label
      ? directions.locations[index].address
      : '');
  const roleLabel = index === 0 ? 'Start' : index === points.length - 1 ? 'End' : `Stop ${index}`;
  const RoleIcon = index === 0 ? Compass : index === points.length - 1 ? Flag : Navigation;

  return (
    <div className="rges-animated-border min-w-0">
      <div
        className={[
          'rges-animated-border-inner relative min-w-0 overflow-hidden bg-stone-100 dark:bg-stone-900',
          compact ? 'h-72 sm:h-80' : 'h-[340px] lg:h-[520px]',
        ].join(' ')}
      >
        <div ref={host} aria-label="Transport route map" className="absolute inset-0 h-full w-full" />

        {!directions && !selectingPin && !loading && !activeIssue && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center text-stone-500 dark:text-stone-400">
            <div className="grid size-12 place-items-center rounded-2xl bg-white text-orange-500 shadow-md dark:bg-stone-800">
              <MapPin size={22} aria-hidden="true" />
            </div>
            <p className="max-w-xs text-xs font-semibold">
              Select addresses from the dropdown on the left to pin stops and automatically connect driving routes.
            </p>
          </div>
        )}

        {point && directions && (
          <div className="pointer-events-auto absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-3.75rem)] rounded-xl border border-orange-200/80 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-sm dark:border-orange-900/50 dark:bg-stone-900/95">
            <div className="flex items-start gap-2.5">
              <span
                className={[
                  'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white shadow-xs',
                  index === 0 ? 'bg-emerald-600' : index === points.length - 1 && points.length > 1 ? 'bg-rose-600' : 'bg-orange-500',
                ].join(' ')}
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                    <RoleIcon size={10} aria-hidden="true" />
                    <span>{roleLabel}</span>
                  </span>
                  {point.arrival && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                      <Clock3 size={10} className="text-orange-500" aria-hidden="true" />
                      <span>{point.arrival} – {point.departure}</span>
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs font-bold text-stone-900 dark:text-white">{point.label}</p>
                {secondaryAddress && (
                  <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">{secondaryAddress}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {(loading || activeIssue || directions?.approximate) && (
          <div
            role={activeIssue ? 'alert' : 'status'}
            className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center gap-2 rounded-xl border border-orange-200/80 bg-white/95 px-3 py-1.5 text-xs font-medium text-stone-700 shadow-sm backdrop-blur-sm dark:border-orange-900/50 dark:bg-stone-900/95 dark:text-stone-200"
          >
            {loading ? (
              <>
                <SpinnerLoader size="xs" />
                <span>Calculating connected route…</span>
              </>
            ) : activeIssue ? (
              <>
                <AlertTriangle size={13} className="shrink-0 text-amber-500" aria-hidden="true" />
                <span className="truncate">{activeIssue}</span>
              </>
            ) : (
              <>
                <Route size={13} className="shrink-0 text-orange-500" aria-hidden="true" />
                <span>Previewing straight stop connections (live road routing unavailable offline).</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
