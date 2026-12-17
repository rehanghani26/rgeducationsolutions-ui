import { uploadFiles } from '../../../services/fileService.js';
import FileImage from '../../../components/ui/FileImage.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, BusFront, Clock3, MapPin, Plus, Route, Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import FormInput from '../../../components/ui/FormInput.jsx';
import FormSelect from '../../../components/ui/FormSelect.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { addressSearch } from '../../../services/addressSearch/index.js';
import { idOf, newPoint, pointName, statusOptions, transportError, transportRequest } from '../../../services/transportService.js';
import { addressPrefix, addressReference, readAddressPin } from '../../../utils/addressReference.js';
import { bg, border, card, text } from '../../../theme/color.js';
import TransportMap, { useRouteDirections } from './TransportMap.jsx';
import TransportPlaceInput from './TransportPlaceInput.jsx';

export const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function field(values, setValues, key) {
  return {
    value: values[key] ?? '',
    onChange: (event) => setValues((current) => ({ ...current, [key]: event.target.value })),
  };
}

export function useTransportSave(onSaved, sessionId) {
  const [error, setError] = useState('');
  const [isSaving, setSaving] = useState(false);

  async function save(path, payload, method = 'post') {
    if (isSaving) return;
    setSaving(true);
    setError('');
    try {
      const result = await transportRequest(path, { method, payload, sessionId });
      onSaved(result);
    } catch (cause) {
      setError(transportError(cause));
    } finally {
      setSaving(false);
    }
  }

  return { error, saving: isSaving, setError, save };
}

export function TransportActions({ error, saving, onClose, label, disabled }) {
  return (
    <div className="space-y-3">
      {error && <p role="alert" className={'text-sm ' + text.danger}>{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={saving} disabled={disabled}>{label}</Button>
      </div>
    </div>
  );
}

const VEHICLE_TYPE_OPTIONS = ['AC Bus', 'Non-AC Bus', 'Mini-Bus', 'AC Van', 'Non-AC Van', 'Cab / Auto', 'Other'].map(
  (value) => ({ value, label: value })
);

export function VehicleEditor({ vehicle, onClose, onSaved, sessionId }) {
  const [values, setValues] = useState(() => ({
    name: vehicle?.name || '',
    photo: vehicle?.photo || '',
    photoName: vehicle?.photoName || '',
    plate: vehicle?.plate || '',
    vehicleType: vehicle?.vehicleType || 'Non-AC Bus',
    capacity: vehicle?.capacity ?? '',
    driverName: vehicle?.driverName || '',
    driverPhone: vehicle?.driverPhone || '',
    status: vehicle?.status || 'active',
  }));
  const actions = useTransportSave(onSaved, sessionId);
  const [isUploading, setUploading] = useState(false);
  const id = idOf(vehicle);

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    actions.setError('');
    try {
      const data = await uploadFiles('/erp/transport/upload-photo', file, { field: 'image' });
      setValues((current) => ({ ...current, photo: data.id, photoName: data.originalName }));
    } catch (error) {
      actions.setError(transportError(error));
    } finally {
      setUploading(false);
    }
  }

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (isUploading) return;
    actions.save('/vehicles' + (id ? '/' + id : ''), values, id ? 'put' : 'post');
  };

  return (
    <Modal open title={id ? 'Edit vehicle' : 'Add vehicle'} onClose={actions.saving ? undefined : onClose} size="md">
      <form className="space-y-4" onSubmit={handleFormSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput label="Vehicle name" {...field(values, setValues, 'name')} required />
          <FormInput label="Registration number" {...field(values, setValues, 'plate')} required />
          <FormSelect label="Vehicle type" options={VEHICLE_TYPE_OPTIONS} {...field(values, setValues, 'vehicleType')} />
          <FormInput label="Student seating capacity" type="number" min="1" max="250" {...field(values, setValues, 'capacity')} required />
          <FormInput label="Driver name" {...field(values, setValues, 'driverName')} required />
          <FormInput label="Driver phone" type="tel" {...field(values, setValues, 'driverPhone')} required />
          <FormSelect label="Status" options={statusOptions} {...field(values, setValues, 'status')} />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium">Vehicle photo
            <input className="block w-full text-sm" type="file" accept="image/jpeg,image/png,image/webp" disabled={isUploading || actions.saving} onChange={uploadPhoto} />
          </label>
          {values.photo && <div className="flex items-center gap-3"><FileImage src={values.photo} alt="Vehicle" className="size-12 rounded-lg object-cover" /><span className="text-xs">{values.photoName}</span><button type="button" onClick={() => setValues((current) => ({ ...current, photo: '', photoName: '' }))}>Remove</button></div>}
        </div>
        <TransportActions {...actions} disabled={isUploading} {...{ onClose }} label={id ? 'Save vehicle' : 'Save and open vehicle'} />
      </form>
    </Modal>
  );
}

export function RouteMapPreview({ points, sessionId, selectedId, onSelect, onPickLocation, initialCenter }) {
  const complete = points.length >= 2 && points.every((point) => point.placeId);
  const preview = useRouteDirections(points, sessionId, complete);
  const pinnedPoints = points.filter((point) => readAddressPin(point.placeId));
  const pinKey = JSON.stringify(pinnedPoints.map((point) => point.placeId));
  const pins = useMemo(() => JSON.parse(pinKey).map(readAddressPin), [pinKey]);
  const pinnedDirections = useMemo(() => pins.length ? { locations: pins } : null, [pins]);

  return (
    <TransportMap
      points={preview.directions ? points : pinnedPoints}
      directions={preview.directions || pinnedDirections}
      loading={preview.loading}
      error={preview.error}
      {...{ selectedId, onSelect, onPickLocation, initialCenter }}
      compact
    />
  );
}

function initialRoutePoints(route, oldRoute) {
  if (route?.points?.length >= 3) return route.points;
  if (route?.points?.length === 2) return [route.points[0], newPoint(), route.points[1]];
  const legacyStops = (oldRoute?.stops || []).slice(0, 25).map((stop) => ({
    ...newPoint(typeof stop === 'string' ? stop : stop.label || stop.address || ''),
    placeId: stop?.placeId || '',
    address: stop?.address || '',
  }));
  return [route?.points?.[0] || newPoint(), ...(legacyStops.length ? legacyStops : [newPoint()]), newPoint()];
}

export function RouteEditor({ route, oldRoute, vehicle, sessionId, searchArea, onSaved, onClose }) {
  const [values, setValues] = useState(() => ({ name: route?.name || oldRoute?.routeName || '', status: route?.status || 'active' }));
  const [draftPoints, setPoints] = useState(() => initialRoutePoints(route, oldRoute));
  const [sameEndpoint, setSameEndpoint] = useState(Boolean(route?.sameEndpoint));
  const [selectedId, setSelectedId] = useState('');
  const [pinId, setPinId] = useState('');
  const [schoolCenter, setSchoolCenter] = useState(null);
  const mapSection = useRef(null);
  const actions = useTransportSave(onSaved, sessionId);

  const points = useMemo(() => {
    if (!sameEndpoint) return draftPoints;
    const { label, address, streetAddress, placeId, addressDetails } = draftPoints[0];
    return [...draftPoints.slice(0, -1), { ...draftPoints.at(-1), label, address, streetAddress, placeId, addressDetails }];
  }, [draftPoints, sameEndpoint]);

  useEffect(() => {
    if (!pinId || !searchArea || !addressSearch.locate || addressSearch.configurationError) return undefined;
    const controller = new AbortController();
    addressSearch.locate(searchArea, controller.signal).then(
      (center) => { if (!controller.signal.aborted && center) setSchoolCenter(center); },
      () => {},
    );
    return () => controller.abort();
  }, [pinId, searchArea]);

  useEffect(() => {
    if (pinId) mapSection.current?.scrollIntoView({ block: 'nearest' });
  }, [pinId]);

  const pinPoint = points.find((point) => point.id === pinId);
  const bias = readAddressPin(points[0].placeId) || schoolCenter;
  const unlocated = points.findIndex((point) => !point.placeId || (point.placeId.startsWith(addressPrefix) && !readAddressPin(point.placeId)));

  function update(id, changes) {
    setPoints((current) => current.map((point) => point.id === id ? { ...point, ...changes } : point));
  }

  function move(index, by) {
    setPoints((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  }

  function dropPin(location) {
    const label = pinPoint.address || pinPoint.streetAddress?.trim() || pinPoint.label;
    const addressDetails = { ...pinPoint.addressDetails, label, addressLine1: pinPoint.streetAddress || pinPoint.addressDetails?.addressLine1 || '', location };
    update(pinId, { address: label, label, placeId: addressReference(label, location), addressDetails });
    setSelectedId(pinId);
    setPinId('');
  }

  const handleErrorChange = (event) => {
    event.preventDefault();
    if (unlocated >= 0) {
      actions.setError('Choose an address or place a map pin for ' + pointName(unlocated, points.length) + '.');
      return;
    }
    const id = idOf(route);
    actions.save('/routes' + (id ? '/' + id : ''), {
      ...values, points, sameEndpoint, vehicleId: idOf(vehicle), legacyRouteId: idOf(oldRoute),
    }, id ? 'put' : 'post');
  };

  return (
    <form className="space-y-4" onSubmit={handleErrorChange}>
      <div className={card.base + ' grid gap-4 p-4 sm:grid-cols-2'}>
        <FormInput label="Route name" {...field(values, setValues, 'name')} required />
        <FormSelect label="Status" options={statusOptions} {...field(values, setValues, 'status')} />
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {points.map((point, index) => {
            const last = index === points.length - 1;
            const heading = pointName(index, points.length);
            const mirrored = last && sameEndpoint;
            const canPin = Boolean(point.address || point.streetAddress?.trim() || point.label);
            const handlePointsChange = () => {
              setPoints((current) => current.filter((item) => item.id !== point.id));
              if (pinId === point.id) setPinId('');
            };

            const handleSameEndpointChange = (event) => {
              setSameEndpoint(event.target.checked);
              if (pinId === point.id) setPinId('');
            };

            const handleUpdate = (changes) => {
              update(point.id, changes);
              setSelectedId(point.id);
              setPinId('');
            };

            const handleSelectedIdChange = () => { setSelectedId(point.id); setPinId(point.id); };

            return (
              <section key={point.id} className={card.base + ' space-y-3 p-4'} aria-label={heading}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className={'text-sm font-semibold ' + text.heading}>{heading}</h2>
                  {index > 0 && !last && (
                    <div className="flex gap-1">
                      <Button size="xs" variant="ghost" icon={ArrowUp} aria-label={'Move ' + heading + ' up'} disabled={index === 1} onClick={() => move(index, -1)} />
                      <Button size="xs" variant="ghost" icon={ArrowDown} aria-label={'Move ' + heading + ' down'} disabled={index === points.length - 2} onClick={() => move(index, 1)} />
                      <Button size="xs" variant="outline-danger" icon={Trash2} aria-label={'Remove ' + heading} disabled={points.length <= 3}
                        onClick={handlePointsChange} />
                    </div>
                  )}
                </div>
                {last && (
                  <label className={'flex items-center gap-2 text-sm ' + text.primary}>
                    <input type="checkbox" checked={sameEndpoint} onChange={handleSameEndpointChange} />
                    Same address as start place
                  </label>
                )}
                {mirrored ? (
                  <p className={'text-sm ' + text.secondary}>{points[0].address || points[0].label || 'Choose a start place'}</p>
                ) : (
                  <>
                    <TransportPlaceInput point={point} label={heading} bias={bias} onSelect={handleUpdate} />
                    <FormInput label="Street address (manual)" value={point.streetAddress || ''} maxLength={500}
                      onChange={(event) => update(point.id, { streetAddress: event.target.value })} />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <FormInput label="Area / Zone tag (optional)" value={point.zoneName || ''} maxLength={80}
                        placeholder="e.g. Zone 1 / Civil Lines"
                        onChange={(event) => update(point.id, { zoneName: event.target.value })} />
                      <FormInput label="Distance from campus (km)" type="number" min="0" step="0.1"
                        value={point.distanceKm ?? ''} placeholder="e.g. 6.5"
                        onChange={(event) => update(point.id, { distanceKm: event.target.value === '' ? null : Number(event.target.value) })} />
                    </div>
                    <Button size="xs" variant="outline" icon={MapPin} disabled={!canPin}
                      onClick={handleSelectedIdChange}>
                      Place pin on map
                    </Button>
                  </>
                )}
              </section>
            );
          })}
          <Button variant="outline" icon={Plus} disabled={points.length >= 27}
            onClick={() => setPoints((current) => [...current.slice(0, -1), newPoint(), current.at(-1)])}>Add stop</Button>
        </div>
        <section ref={mapSection} className={card.base + ' min-w-0 space-y-3 p-4 lg:sticky lg:top-3'}>
          <h2 className={'text-sm font-semibold ' + text.heading}>Route map</h2>
          {pinPoint && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className={'text-sm ' + text.primary}>Click the map to place the pin for {pointName(points.indexOf(pinPoint), points.length)}.</p>
              <Button size="xs" variant="secondary" onClick={() => setPinId('')}>Cancel pin placement</Button>
            </div>
          )}
          <RouteMapPreview {...{ points, sessionId, selectedId }} onSelect={setSelectedId} onPickLocation={pinPoint ? dropPin : undefined} initialCenter={bias} />
        </section>
      </div>
      <TransportActions {...actions} {...{ onClose }} label="Save route" />
    </form>
  );
}

function pointsForRun(route, run) {
  if (!run || run.sharedStops) return run?.points || route.points;
  return run.points.map((point) => {
    const estimatedTime = run.direction === 'dropoff' ? point.arrival : point.departure;
    const savedTime = point.plannedTime || (!run.explicitStopTimes ? estimatedTime : '');
    return {
      ...point,
      expectedPickupTime: run.direction === 'pickup' ? savedTime : '',
      expectedDropoffTime: run.direction === 'dropoff' ? savedTime : '',
    };
  });
}

export function RunEditor({ route, vehicle, run, sessionId, onSaved, onClose }) {
  const [points, setPoints] = useState(() => pointsForRun(route, run));
  const [selectedId, setSelectedId] = useState(points[0]?.id || '');
  const actions = useTransportSave(onSaved, sessionId);
  const id = idOf(run);

  function changeTime(id, name, value) {
    setPoints((current) => current.map((point) => point.id === id ? { ...point, [name]: value } : point));
  }

  const handleFormSubmit2 = (event) => {
    event.preventDefault();
    actions.save('/runs' + (id ? '/' + id : ''), {
      points, vehicleId: idOf(vehicle), routeId: idOf(route), sharedStops: true,
      ...(!id && (route.status === 'inactive' || vehicle.status === 'inactive') && { status: 'inactive' }),
    }, id ? 'put' : 'post');
  };

  return (
    <form className="space-y-4" onSubmit={handleFormSubmit2}>
      <div className="rges-animated-border-subtle">
        <section className="rges-animated-border-inner flex min-w-0 items-center gap-3 p-4 sm:p-5">
          <span className={'grid size-11 shrink-0 place-items-center rounded-xl text-white ' + bg.brandGradient}>
            <BusFront size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className={'break-words text-lg ' + text.heading}>{route.name}</h2>
            <p className={'break-words text-sm ' + text.secondary}>
              {vehicle.name === vehicle.plate ? vehicle.name : [vehicle.name, vehicle.plate].filter(Boolean).join(' · ')}
            </p>
          </div>
        </section>
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={card.base + ' min-w-0 space-y-4 p-3 sm:p-5'}>
          <div className="flex items-center gap-3">
            <span className={'grid size-9 shrink-0 place-items-center rounded-lg ' + bg.brandSubtle}>
              <Clock3 size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className={'text-base ' + text.heading}>Stop times</h2>
              <p className={'text-xs ' + text.secondary}>Pickup and drop-off times are optional.</p>
            </div>
          </div>
          <ol className="space-y-2.5">
            {points.map((point, index) => {
              const heading = pointName(index, points.length);
              const selected = selectedId === point.id;
              return (
                <li key={point.id} className={'min-w-0 rounded-xl border p-3 ' + (selected ? border.brand : border.default) + ' ' + bg.surfaceSubtle}>
                  <button type="button" onClick={() => setSelectedId(point.id)} aria-pressed={selected}
                    className="flex w-full min-w-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-500">
                    <span className={'grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold ' + (selected ? bg.brandGradient + ' text-white' : bg.brandSubtle)}>
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={'block text-xs font-semibold ' + text.brand}>{heading}</span>
                      <span className={'block break-words text-sm font-semibold ' + text.primary}>{point.label}</span>
                    </span>
                  </button>
                  <div className="mt-3 grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3">
                    <FormInput label="Pickup time" aria-label={'Pickup time at ' + heading} type="time" value={point.expectedPickupTime || ''}
                      onChange={(event) => changeTime(point.id, 'expectedPickupTime', event.target.value)} />
                    <FormInput label="Drop-off time" aria-label={'Drop-off time at ' + heading} type="time" value={point.expectedDropoffTime || ''}
                      onChange={(event) => changeTime(point.id, 'expectedDropoffTime', event.target.value)} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        <section className={card.base + ' min-w-0 space-y-3 p-3 sm:p-5 lg:sticky lg:top-3'}>
          <h2 className={'flex items-center gap-2 text-base ' + text.heading}>
            <Route size={17} className={text.brand} aria-hidden="true" />
            Route map
          </h2>
          <RouteMapPreview {...{ points, sessionId, selectedId }} onSelect={setSelectedId} />
        </section>
      </div>
      <TransportActions {...actions} {...{ onClose }} label="Save run" disabled={points.length < 2} />
    </form>
  );
}
