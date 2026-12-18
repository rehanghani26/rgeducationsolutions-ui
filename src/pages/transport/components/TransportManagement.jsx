import FileImage from '../../../components/ui/FileImage.jsx';
import { CanButton } from '../../../config/access.jsx';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bus, Clock3, FolderOpen, MapPin, Pencil, Plus, Power, PowerOff, Route, Users } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import ConfirmationBox from '../../../components/ui/ConfirmationBox.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import FormInput from '../../../components/ui/FormInput.jsx';
import FormSelect from '../../../components/ui/FormSelect.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import { CardGridSkeleton, DetailSplitSkeleton } from '../../../components/ui/Loader.jsx';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import useTransportData from '../../../hooks/useTransportData.js';
import { ROUTES } from '../../../routes/routes.js';
import { idOf, pointName, runLabel, transportError, transportRequest } from '../../../services/transportService.js';
import { bg, border, card, text } from '../../../theme/color.js';
import { daysOfWeek, RouteEditor, RouteMapPreview, RunEditor, TransportActions, useTransportSave, VehicleEditor } from './TransportEditors.jsx';
import AssignmentEditor from './RouteStudents.jsx';
import StudentTransport from './StudentTransport.jsx';
import TransportVehicleDetails, { TransportStatus as Status } from './TransportVehicleDetails.jsx';
import './transportTheme.css';

const base = ROUTES.TRANSPORT;
const routeUrl = (id) => base + '/routes/' + id;
const vehicleUrl = (id) => base + '/vehicles/' + id;

function StatusAction({ kind, label, record, changeStatus, busy }) {
  const next = record.status === 'active' ? 'inactive' : 'active';
  return (
    <Button size="sm" variant="outline" icon={next === 'active' ? Power : PowerOff} loading={busy} onClick={() => changeStatus(kind, record, next)}>
      {(next === 'active' ? 'Activate ' : 'Inactivate ') + label}
    </Button>
  );
}

function VehicleCard({ vehicle, runs, href }) {
  const title = vehicle.name === vehicle.plate ? vehicle.plate : vehicle.name + ' · ' + vehicle.plate;
  return (
    <Link to={href(vehicleUrl(idOf(vehicle)))} className={card.base + ' group block overflow-hidden transition-shadow hover:shadow-lg'}>
      <div aria-hidden="true" className={'h-1 ' + bg.brandGradient} />
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          {vehicle.photo
            ? <FileImage src={vehicle.photo} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
            : <span className={'grid size-11 shrink-0 place-items-center rounded-lg text-white ' + bg.brandGradient}><Bus size={20} aria-hidden="true" /></span>}
          <h2 className={'min-w-0 break-words text-sm font-semibold ' + text.heading}>{title}</h2>
        </div>
        <Status active={vehicle.status === 'active'} />
      </div>
      <div className={'flex items-center justify-between gap-2 border-t px-4 py-3 ' + border.default + ' ' + bg.surfaceSubtle}>
        <p className={'text-sm ' + text.secondary}>
          {vehicle.capacity ?? '—'} seats · {runs.length} {runs.length === 1 ? 'run' : 'runs'}
          {vehicle.driverName && ' · ' + vehicle.driverName}
        </p>
        <ArrowRight size={15} className={'shrink-0 transition-transform group-hover:translate-x-0.5 ' + text.brand} aria-hidden="true" />
      </div>
    </Link>
  );
}

function ReuseRoute({ vehicle, workspace, sessionId, onSaved, onClose }) {
  const [routeId, setRouteId] = useState('');
  const actions = useTransportSave(onSaved, sessionId);
  const otherVehicles = workspace.vehicles.filter((item) => idOf(item) !== idOf(vehicle));
  const options = workspace.routes.filter((route) => route.status === 'active' && !vehicle.routeIds.includes(idOf(route)))
    .map((route) => {
      const recent = workspace.routeUsage.filter((entry) => entry.routeId === idOf(route))
        .sort((a, b) => String(b.usedAt || '').localeCompare(String(a.usedAt || '')))[0];
      const previousVehicle = otherVehicles.find((item) => idOf(item) === recent?.vehicleId) ||
        otherVehicles.find((item) => item.routeIds.includes(idOf(route)));
      return {
        value: idOf(route), label: [route.name, previousVehicle?.plate].filter(Boolean).join(' · '),
        usedAt: recent?.usedAt,
      };
    }).sort((a, b) => String(b.usedAt || '').localeCompare(String(a.usedAt || '')) || a.label.localeCompare(b.label));

  const handleFormSubmit = (event) => {
    event.preventDefault();
    actions.save('/vehicles/' + idOf(vehicle) + '/routes', { routeId });
  };

  return (
    <Modal open title="Use saved route" onClose={actions.saving ? undefined : onClose} size="md">
      <form className="space-y-4" onSubmit={handleFormSubmit}>
        {options.length > 0
          ? <FormSelect label="Saved route" placeholder="Search routes" options={options} value={routeId} onChange={(event) => setRouteId(event.target.value)} />
          : <p className={'text-sm ' + text.secondary}>No additional active routes are available.</p>}
        <TransportActions {...actions} {...{ onClose }} label="Add route to vehicle" disabled={!routeId} />
      </form>
    </Modal>
  );
}

function StudentRows({ title, rows, points, canEdit, run, open }) {
  if (!rows.length) return null;
  return (
    <tbody>
      {title && <tr><th colSpan={canEdit ? 5 : 4} className={'px-2 pt-4 text-sm ' + text.secondary}>{title}</th></tr>}
      {rows.map((row) => (
        <tr key={idOf(row)} className={'border-b ' + border.divider}>
          <td className="p-2 font-medium">{row.studentName}</td>
          <td className="p-2">{row.className || '—'}</td>
          <td className="p-2">{row.admissionNumber || '—'}</td>
          <td className="p-2">{points.find((item) => item.id === row.stopId)?.label || 'Stop pending'}</td>
          {canEdit && <td className="p-2">
            <div className="flex flex-wrap gap-2">
              <CanButton id="ASSIGN_TRANSPORT_STUDENT"><Button size="xs" variant="outline" onClick={() => open({ type: 'assign', run, assignment: row })}>Change stop</Button></CanButton>
              <CanButton id="REMOVE_TRANSPORT_ASSIGNMENT"><Button size="xs" variant="outline-danger" onClick={() => open({ type: 'remove', assignment: row })}>Remove</Button></CanButton>
            </div>
          </td>}
        </tr>
      ))}
    </tbody>
  );
}

function Roster({ run, allocations, canEdit, open }) {
  const assigned = allocations.filter((row) => run.points.some((item) => item.id === row.stopId));
  const pending = allocations.filter((row) => !run.points.some((item) => item.id === row.stopId));
  return (
    <section className={card.base + ' space-y-3 p-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={'text-sm font-semibold ' + text.heading}>Students</h2>
        <span className={'text-sm ' + text.secondary}>{run.studentCount} assigned · {run.seatsLeft} seats left</span>
      </div>
      {allocations.length > 0 ? (
        <div className="overflow-x-auto">
          <table className={'w-full min-w-[30rem] text-left text-sm ' + text.primary}>
            <thead><tr className={'border-b ' + border.divider}>
              <th scope="col" className="p-2">Student</th><th scope="col" className="p-2">Class</th>
              <th scope="col" className="p-2">Admission no.</th><th scope="col" className="p-2">Stop</th>
              {canEdit && <th scope="col" className="sr-only">Actions</th>}
            </tr></thead>
            <StudentRows rows={assigned} points={run.points} {...{ canEdit, run, open }} />
            <StudentRows title="Students without a stop" rows={pending} points={run.points} {...{ canEdit, run, open }} />
          </table>
        </div>
      ) : <p className={'text-sm ' + text.secondary}>No students assigned to this run.</p>}
      {canEdit && (
        <CanButton id="ASSIGN_TRANSPORT_STUDENT"><Button size="sm" variant="outline" icon={Users} onClick={() => open({ type: 'assign', run })}>Add students without a stop</Button></CanButton>
      )}
    </section>
  );
}

function RouteDetails({ route, vehicle, runId, workspace, open, sessionId, changeStatus, busy, selectRun }) {
  const [selectedId, setSelectedId] = useState('');
  const routeRuns = workspace.runs.filter((run) => run.routeId === idOf(route));
  const runs = vehicle ? routeRuns.filter((run) => run.vehicleId === idOf(vehicle)) : routeRuns;
  const run = runs.find((item) => idOf(item) === runId);
  const runVehicle = workspace.vehicles.find((item) => idOf(item) === run?.vehicleId);
  const allocations = workspace.allocations.filter((row) => row.runId === idOf(run));
  const points = run?.points || route.points;
  const canAssign = Boolean(run?.available && workspace.canSchedule);
  const routeRunIds = new Set(routeRuns.map(idOf));
  const rosterStudentIds = new Set(workspace.allocations.filter((row) => routeRunIds.has(row.runId)).map((row) => row.studentId));
  const legacyStudents = (route.studentRefs || []).filter((row) => !rosterStudentIds.has(row.studentId));

  const handleSelectRun = (event) => { setSelectedId(''); selectRun(event.target.value === 'route' ? '' : event.target.value); };

  return (
    <>
      <section className={card.base + ' space-y-3 p-4'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={'grid size-9 place-items-center rounded-lg ' + bg.brandSubtle}><Route size={17} aria-hidden="true" /></span>
            <Status active={route.status === 'active'} />
          </div>
          <div className="flex flex-wrap gap-2">
            {workspace.canConfigure && <CanButton id="CHANGE_TRANSPORT_STATUS"><StatusAction kind="routes" label="route" record={route} {...{ changeStatus, busy }} /></CanButton>}
            {workspace.canSchedule && vehicle && (
              <CanButton id="ADD_TRANSPORT_RUN"><Button size="sm" icon={Plus} onClick={() => open({ type: 'run', route, vehicle })}>Add run</Button></CanButton>
            )}
          </div>
        </div>
        {runs.length > 0 && (
          <FormSelect label="View route or run" value={idOf(run) || 'route'}
            options={[{ value: 'route', label: 'Saved route' }, ...runs.map((item) => ({
              value: idOf(item), label: [vehicle ? '' : workspace.vehicles.find((row) => idOf(row) === item.vehicleId)?.plate, runLabel(item)].filter(Boolean).join(' · '),
            }))]}
            onChange={handleSelectRun} />
        )}
        {run && (
          <div className={'flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-sm ' + border.divider}>
            <div className={'flex flex-wrap items-center gap-3 ' + text.secondary}>
              <Status active={run.available} />
              <span>{runLabel(run)}</span>
              {!run.sharedStops && (
                <>
                  <span>{[...run.days].sort().map((day) => daysOfWeek[day]).join(', ')}</span>
                  <span>{run.startDate} to {run.endDate}</span>
                </>
              )}
            </div>
            {workspace.canSchedule && runVehicle && (
              <div className="flex flex-wrap gap-2">
                <CanButton id="EDIT_TRANSPORT_RUN"><Button size="sm" variant="outline" onClick={() => open({ type: 'run', route, vehicle: runVehicle, run })}>Edit run</Button></CanButton>
                <CanButton id="CHANGE_TRANSPORT_STATUS"><StatusAction kind="runs" label="run" record={run} {...{ changeStatus, busy }} /></CanButton>
              </div>
            )}
          </div>
        )}
      </section>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <section className={card.base + ' min-w-0 space-y-2 p-4'}>
          <h2 className={'text-sm font-semibold ' + text.heading}>Stops</h2>
          <ol className={'divide-y ' + border.divider}>
            {points.map((point, index) => {
              const stopTime = point.expectedTime || (!run?.explicitStopTimes && run && (run.direction === 'pickup' ? point.departure : point.arrival));
              const pickupTime = run?.sharedStops ? point.expectedPickupTime : run?.direction === 'pickup' && stopTime;
              const dropoffTime = run?.sharedStops ? point.expectedDropoffTime : run?.direction === 'dropoff' && stopTime;
              const count = allocations.filter((row) => row.stopId === point.id).length;
              return (
                <li key={point.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <Button variant={selectedId === point.id ? 'outline' : 'ghost'} size="sm" icon={MapPin}
                      className="max-w-full justify-start text-left" onClick={() => setSelectedId(point.id)}>
                      <span className="truncate">{pointName(index, points.length)} · {point.label}</span>
                    </Button>
                    {point.streetAddress && point.streetAddress !== point.label && <p className={'pl-3 text-xs ' + text.secondary}>{point.streetAddress}</p>}
                    <div className={'flex flex-wrap gap-3 pl-3 text-xs ' + text.secondary}>
                      {pickupTime && <span className={'inline-flex items-center gap-1 rounded-md px-2 py-1 ' + bg.brandSubtle}>
                        <Clock3 size={12} aria-hidden="true" /> Pickup {pickupTime}
                      </span>}
                      {dropoffTime && <span className={'inline-flex items-center gap-1 rounded-md px-2 py-1 ' + bg.brandSubtle}>
                        <Clock3 size={12} aria-hidden="true" /> Drop-off {dropoffTime}
                      </span>}
                      {run && count > 0 && <span>{count} {count === 1 ? 'student' : 'students'}</span>}
                    </div>
                  </div>
                  {canAssign && (
                    <CanButton id="ASSIGN_TRANSPORT_STUDENT"><Button size="xs" variant="outline" aria-label={'Add students at ' + pointName(index, points.length)}
                      onClick={() => open({ type: 'assign', run, initialStopId: point.id })}>Add students</Button></CanButton>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
        <section className={card.base + ' min-w-0 space-y-3 p-4'}>
          <h2 className={'text-sm font-semibold ' + text.heading}>Route map</h2>
          <RouteMapPreview {...{ points, sessionId, selectedId }} onSelect={setSelectedId} />
        </section>
      </div>
      {run && <Roster {...{ run, allocations, open }} canEdit={canAssign} />}
      {legacyStudents.length > 0 && (
        <details className={card.base + ' space-y-3 p-4'}>
          <summary className={'cursor-pointer text-sm font-semibold ' + text.heading}>Review legacy route students</summary>
          <ul className={'divide-y ' + border.divider}>
            {legacyStudents.map((row) => (
              <li key={row.studentId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{row.studentName}</span>
                {workspace.canSchedule && routeRuns.some((item) => item.available) && (
                  <CanButton id="ASSIGN_TRANSPORT_STUDENT"><Button size="xs" variant="outline" onClick={() => open({ type: 'assign', legacyRef: { ...row, routeId: idOf(route) } })}>
                    Assign to run
                  </Button></CanButton>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function LegacyReview({ workspace, vehicle, open }) {
  const routes = vehicle ? workspace.legacyRoutes : [];
  if (!routes.length && !workspace.legacyAssignments.length) return null;
  return (
    <details className={card.base + ' space-y-3 p-4'}>
      <summary className={'cursor-pointer text-sm font-semibold ' + text.heading}>Review existing transport records</summary>
      <ul className={'divide-y ' + border.divider}>
        {routes.map((row) => (
          <li key={idOf(row)} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span>{row.routeName} · {row.busNumber}</span>
            {workspace.canConfigure && (
              <CanButton id="ADD_ROUTE"><Button size="xs" variant="outline" onClick={() => open({ type: 'route', vehicle, oldRoute: row })}>Map route</Button></CanButton>
            )}
          </li>
        ))}
        {workspace.legacyAssignments.map((row) => (
          <li key={idOf(row)} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span>{[row.studentName, row.routeName, row.pickupStop].filter(Boolean).join(' · ')}</span>
            {workspace.canSchedule && workspace.runs.some((run) => run.available) && (
              <CanButton id="ASSIGN_TRANSPORT_STUDENT"><Button size="xs" variant="outline" onClick={() => open({ type: 'assign', legacy: row })}>Map assignment</Button></CanButton>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function History({ rows }) {
  return (
    <details className={card.base + ' space-y-3 p-4'}>
      <summary className={'cursor-pointer text-sm font-semibold ' + text.heading}>Transport history</summary>
      {rows.length ? (
        <ul className={'max-h-60 divide-y overflow-y-auto ' + border.divider}>
          {rows.map((event) => (
            <li key={idOf(event)} className={'flex flex-wrap justify-between gap-2 py-2 text-xs ' + text.secondary}>
              <span>{event.action} · {event.summary}</span>
              <span>{[event.actorName, new Date(event.createdAt).toLocaleString()].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      ) : <p className={'text-sm ' + text.secondary}>No recorded changes.</p>}
    </details>
  );
}

export default function TransportManagement() {
  const account = useSelector((state) => state.auth.user);
  if (String(account?.role || '').trim().toLowerCase() === 'student') {
    return (
      <div className="space-y-4 p-4">
        <PageHeader title="School Transport" />
        <StudentTransport studentId={String(account.profileId || account._id || account.id || '')} />
      </div>
    );
  }
  return <TransportWorkspace />;
}

function TransportWorkspace() {
  const { vehicleId, routeId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { sessionId: activeId, sessions, sessionsLoading } = useAcademicSession();
  const sessionId = params.get('session') || activeId;
  const runId = params.get('run') || '';
  const { data: workspace, loading, error, reload } = useTransportData('/workspace', sessionId, !sessionsLoading);
  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState('');
  const [action, setAction] = useState({ busy: false, error: '' });
  const [query, setQuery] = useState('');

  const route = workspace?.routes.find((item) => idOf(item) === routeId);
  const vehicle = workspace?.vehicles.find((item) => idOf(item) === (vehicleId || params.get('vehicle')));
  const contextVehicle = vehicle && (!route || vehicle.routeIds.includes(idOf(route))) ? vehicle : null;
  const filteredVehicles = (workspace?.vehicles || []).filter((item) =>
    [item.name, item.plate, item.driverName].some((field) => field?.toLowerCase().includes(query.trim().toLowerCase())));
  const inline = editor?.type === 'route' || editor?.type === 'run';
  const detail = Boolean(vehicleId || routeId);
  const vehicleOverview = Boolean(vehicleId && contextVehicle && !inline);
  const sessionName = sessionId === 'legacy' ? 'Unassigned records' : sessions.find((item) => idOf(item) === String(sessionId))?.sessionName;
  const title = inline ? (editor.type === 'route' ? (editor.route ? 'Edit route' : 'Create route') : (editor.run ? 'Edit run' : 'Add run'))
    : route?.name || contextVehicle?.name || 'Transport';

  useEffect(() => { setEditor(null); setAction({ busy: false, error: '' }); }, [vehicleId, routeId, sessionId]);

  function href(path, additions = {}) {
    const next = new URLSearchParams();
    if (sessionId && sessionId !== activeId) next.set('session', sessionId);
    Object.entries(additions).forEach(([key, value]) => { if (value) next.set(key, value); });
    return path + (next.size ? '?' + next : '');
  }

  const breadcrumbs = detail || inline ? [
    { label: 'Transport', to: href(base) },
    ...(contextVehicle ? [{ label: contextVehicle.name, to: routeId || inline ? href(vehicleUrl(idOf(contextVehicle))) : undefined }] : []),
    ...(route ? [{ label: route.name, to: inline ? href(routeUrl(idOf(route)), { vehicle: idOf(contextVehicle), run: runId }) : undefined }] : []),
    ...(inline ? [{ label: title }] : []),
  ] : [];

  function open(next) {
    setNotice('');
    setAction({ busy: false, error: '' });
    setEditor(next);
  }

  function finish(message, next = null) {
    setEditor(next);
    setNotice(message);
    setAction({ busy: false, error: '' });
    reload();
  }

  async function changeStatus(kind, record, status) {
    setAction({ busy: true, error: '' });
    try {
      await transportRequest('/' + kind + '/' + idOf(record) + '/status', { method: 'patch', sessionId, payload: { status } });
      finish(status === 'active' ? 'Record activated.' : 'Record inactivated.');
    } catch (cause) {
      setAction({ busy: false, error: transportError(cause) });
    }
  }

  function selectRun(value) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set('run', value);
      else next.delete('run');
      return next;
    }, { replace: true });
  }

  const onClose = () => { setEditor(null); setAction({ busy: false, error: '' }); };
  const headerActions = workspace && !inline && (
    <>
      {!detail && (
        <FormSelect aria-label="Academic session" value={sessionId || ''} placeholder="Academic session"
          options={[...sessions.filter((item) => item.isCurrent || item.status === 'completed')
            .map((item) => ({ value: idOf(item), label: item.sessionName })), { value: 'legacy', label: 'Unassigned records' }]}
          onChange={(event) => setParams(event.target.value === activeId ? {} : { session: event.target.value })} />
      )}
      {workspace.canConfigure && !detail && <CanButton id="ADD_VEHICLE"><Button icon={Plus} size="sm" onClick={() => open({ type: 'vehicle' })}>Add vehicle</Button></CanButton>}
      {workspace.canConfigure && route && <CanButton id="EDIT_ROUTE"><Button size="sm" variant="outline" onClick={() => open({ type: 'route', route })}>Edit route</Button></CanButton>}
      {workspace.canConfigure && vehicleId && contextVehicle && (
        <>
          <CanButton id="CHANGE_TRANSPORT_STATUS"><StatusAction kind="vehicles" label="vehicle" record={contextVehicle} {...{ changeStatus }} busy={action.busy} /></CanButton>
          <CanButton id="EDIT_VEHICLE"><Button size="sm" variant="outline" icon={Pencil} onClick={() => open({ type: 'vehicle', vehicle: contextVehicle })}>Edit vehicle</Button></CanButton>
          <CanButton id="REUSE_TRANSPORT_ROUTE"><Button size="sm" variant="outline" icon={FolderOpen} onClick={() => open({ type: 'reuse', vehicle: contextVehicle })}>Use saved route</Button></CanButton>
          <CanButton id="ADD_ROUTE"><Button size="sm" icon={Plus} onClick={() => open({ type: 'route', vehicle: contextVehicle })}>Create route</Button></CanButton>
        </>
      )}
    </>
  );

  const handleRouteEditorSaved = (saved) => {
    const canAddRun = !editor.route && editor.vehicle?.status === 'active' && saved.status === 'active' && workspace.canSchedule;
    finish('Route saved.', canAddRun ? { type: 'run', route: saved, vehicle: editor.vehicle } : null);
  };

  const handleNavigate = (result) => {
    finish(['Run saved.', ...(result.warnings || [])].join(' '));
    const saved = result.runs[0];
    navigate(href(routeUrl(idOf(editor.route)), { vehicle: idOf(editor.vehicle), run: idOf(saved) }));
  };

  const handleNavigate2 = (saved) => {
    finish('Vehicle saved.');
    if (!editor.vehicle) navigate(href(vehicleUrl(idOf(saved))));
  };

  const handleActionChange = async () => {
    setAction({ busy: true, error: '' });
    try {
      await transportRequest('/allocations/' + idOf(editor.assignment), { method: 'delete', sessionId });
      finish('Student removed from the run.');
    } catch (cause) {
      setAction({ busy: false, error: transportError(cause) });
    }
  };

  function renderVehicleCard(vehicle) {
    const id = idOf(vehicle);
    const runs = workspace.runs.filter((run) => run.vehicleId === id);
    return <VehicleCard key={id} vehicle={vehicle} href={href} runs={runs} />;
  }

  return (
    <section className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto p-4">
        {!vehicleOverview && <PageHeader {...{ title, breadcrumbs }} actions={headerActions} />}
        {notice && <p role="status" className={'text-sm ' + text.primary}>{notice}</p>}
        {(loading || sessionsLoading) && (
          routeId || vehicleId ? (
            <DetailSplitSkeleton
              items={4}
              label={routeId ? 'Loading route details…' : 'Loading vehicle schedule…'}
            />
          ) : (
            <CardGridSkeleton
              cards={6}
              cols={3}
              metricsPerCard={2}
              label="Loading transport records…"
            />
          )
        )}
        {error && <div className={card.base + ' flex flex-wrap items-center gap-3 p-4'}>
          <p role="alert" className={'text-sm ' + text.danger}>{transportError(error)}</p><Button size="sm" onClick={reload}>Retry</Button>
        </div>}
        {action.error && editor?.type !== 'remove' && <p role="alert" className={'text-sm ' + text.danger}>{action.error}</p>}

        {workspace && (
          <>
            {editor?.type === 'route' ? (
              <RouteEditor {...editor} searchArea={workspace.searchArea} {...{ sessionId, onClose }} onSaved={handleRouteEditorSaved} />
            ) : editor?.type === 'run' ? (
              <RunEditor {...editor} {...{ sessionId, onClose }} onSaved={handleNavigate} />
            ) : route ? (
              <RouteDetails key={routeId + ':' + sessionId} {...{ route, runId, workspace, open, sessionId, changeStatus, selectRun }}
                vehicle={contextVehicle} busy={action.busy} />
            ) : vehicleId && contextVehicle ? (
              <>
                <TransportVehicleDetails vehicle={contextVehicle} {...{ workspace, href, open, sessionName }}
                  actions={workspace.canConfigure ? headerActions : null} />
                <LegacyReview {...{ workspace, open }} vehicle={contextVehicle} />
              </>
            ) : detail ? (
              <EmptyState icon={MapPin} title="Transport record unavailable" />
            ) : (
              <>
                <div className="max-w-sm">
                  <FormInput aria-label="Search vehicles" value={query} placeholder="Search vehicles"
                    onChange={(event) => setQuery(event.target.value)} />
                </div>
                {filteredVehicles.length ? (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {filteredVehicles.map(renderVehicleCard)}
                  </div>
                ) : <EmptyState icon={Bus} title={query ? 'No vehicles match your search' : 'No vehicles added'} />}
                <LegacyReview {...{ workspace, open }} />
                <History rows={workspace.history || []} />
              </>
            )}
            {editor?.type === 'vehicle' && (
              <VehicleEditor {...editor} {...{ sessionId, onClose }} onSaved={handleNavigate2} />
            )}
            {editor?.type === 'reuse' && (
              <ReuseRoute {...editor} {...{ workspace, sessionId, onClose }} onSaved={() => finish('Route added to vehicle.')} />
            )}
            {editor?.type === 'assign' && (
              <AssignmentEditor {...editor} {...{ workspace, sessionId, onClose }} onSaved={() => finish('Student assignments saved.')} />
            )}
            {editor?.type === 'remove' && (
              <ConfirmationBox heading="Remove student from run" confirmationMessage={editor.assignment.studentName + ' will be removed from this run.'}
                leftButtonName="Cancel" rightButtonName="Remove student" onLeftButtonClick={onClose} loading={action.busy} rightButtonDisabled={action.busy}
                onRightButtonClick={handleActionChange}>
                {action.error && <p role="alert" className={'text-sm ' + text.danger}>{action.error}</p>}
              </ConfirmationBox>
            )}
          </>
        )}
      </div>
    </section>
  );
}
