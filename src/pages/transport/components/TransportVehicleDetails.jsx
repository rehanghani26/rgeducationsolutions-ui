import FileImage from '../../../components/ui/FileImage.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, Armchair, ArrowRight, ArrowUpRight, BusFront, CalendarClock, CalendarDays,
  CheckCircle2, ChevronRight, Clock3, Hash, MapPin, PauseCircle, Phone, Plus, Route, TicketCheck, UserRound, UsersRound,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import { ROUTES } from '../../../routes/routes.js';
import { idOf, runLabel } from '../../../services/transportService.js';
import { badge, bg, border, card, text } from '../../../theme/color.js';

const countLabel = (count, noun) => count + ' ' + noun + (count === 1 ? '' : 's');
const seatValue = (value) => value ?? '—';

function readCount(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value.trim()))) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

function seatRange(values) {
  if (!values.length || values.some((value) => value === null)) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? min : min + '–' + max;
}

export function TransportStatus({ active }) {
  const Icon = active ? CheckCircle2 : PauseCircle;
  return (
    <span className={'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ' + (active ? badge.success : badge.neutral)}>
      <Icon size={13} aria-hidden="true" />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function VehicleMark({ photo }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  if (photo && photo !== failedPhoto) {
    return <FileImage src={photo} alt="" onError={() => setFailedPhoto(photo)} className={'size-14 shrink-0 rounded-2xl border object-cover sm:size-16 ' + border.brand} />;
  }
  return (
    <span className={'grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg shadow-orange-500/20 sm:size-16 ' + bg.brandGradient}>
      <BusFront size={28} aria-hidden="true" />
    </span>
  );
}

function VehicleHeader({ vehicle, actions, sessionName, transportUrl }) {
  const driver = vehicle.driverName || (vehicle.driverPhone ? 'Driver' : 'Driver unassigned');
  return (
    <header className={'transport-vehicle-summary rounded-3xl border p-4 sm:p-6 ' + border.brand}>
      <nav aria-label="Breadcrumb" className={'mb-4 flex flex-wrap items-center gap-1.5 text-xs ' + text.secondary}>
        <Link to={transportUrl} className={'font-semibold ' + text.link}>Transport</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page" className="min-w-0 break-words">{vehicle.name}</span>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <VehicleMark photo={vehicle.photo} />
          <div className="min-w-0 space-y-1.5">
            <h1 className={'break-words text-xl leading-tight sm:text-2xl lg:text-3xl ' + text.heading}>{vehicle.name}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <TransportStatus active={vehicle.status === 'active'} />
              {vehicle.plate && vehicle.plate !== vehicle.name && (
                <span className={'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ' + border.default + ' ' + text.primary}>
                  <Hash size={12} className={text.brand} aria-hidden="true" />
                  <span className="break-all">{vehicle.plate}</span>
                </span>
              )}
            </div>
          </div>
        </div>
        {actions && <div className="flex min-w-0 flex-wrap gap-2">{actions}</div>}
      </div>
      <div className={'mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-3.5 text-sm ' + border.default + ' ' + text.secondary}>
        <span className="inline-flex min-w-0 items-center gap-2">
          <UserRound size={15} className={'shrink-0 ' + text.brand} aria-hidden="true" />
          <span className="break-words">{driver}</span>
        </span>
        {vehicle.driverPhone && (
          <a href={'tel:' + vehicle.driverPhone} aria-label={'Call driver at ' + vehicle.driverPhone}
            className={'inline-flex min-w-0 items-center gap-2 font-semibold ' + text.link}>
            <Phone size={14} className="shrink-0" aria-hidden="true" />
            <span className="break-all">{vehicle.driverPhone}</span>
          </a>
        )}
        {sessionName && (
          <span className="inline-flex min-w-0 items-center gap-2">
            <CalendarDays size={15} className={'shrink-0 ' + text.brand} aria-hidden="true" />
            <span className="break-words">{sessionName}</span>
          </span>
        )}
      </div>
    </header>
  );
}

function SeatMetric({ label, value, note, icon: Icon, featured = false }) {
  return (
    <div className={card.base + ' min-w-0 p-3 sm:p-4 ' + (featured ? 'transport-vehicle-summary' : '')}>
      <dt className={'flex flex-col items-start gap-1.5 text-xs font-semibold sm:flex-row sm:items-center sm:gap-2.5 sm:text-sm ' + text.secondary}>
        <span className={'grid size-8 shrink-0 place-items-center rounded-lg ' + bg.brandSubtle}>
          <Icon size={17} aria-hidden="true" />
        </span>
        {label}
      </dt>
      <dd className="mt-2">
        <span className={'block break-words text-xl font-extrabold tabular-nums sm:text-3xl ' + (featured && value !== null ? text.brand : text.primary)}>
          {seatValue(value)}
        </span>
        <span className={'mt-0.5 block text-xs ' + text.secondary}>{note}</span>
      </dd>
    </div>
  );
}

function CapacitySummary({ vehicle, total, rows }) {
  const activeRows = rows.filter((row) => row.active);
  const activeRunLabel = countLabel(activeRows.length, 'active run');
  const assignedSeats = rows.length ? seatRange((activeRows.length ? activeRows : rows).map((row) => row.assigned)) : 0;
  const availableSeats = seatRange(activeRows.map((row) => row.remaining));
  const assignmentNote = activeRows.length ? activeRunLabel : rows.length ? 'Saved run rosters' : 'No runs scheduled';
  let availabilityNote = activeRunLabel;
  if (!activeRows.length) availabilityNote = vehicle.status === 'active' ? 'No active runs' : 'Vehicle inactive';
  else if (total === null) availabilityNote = 'Capacity unavailable';
  else if (availableSeats === null) availabilityNote = 'Assignments unavailable';
  else if (availableSeats === 0 && total > 0) availabilityNote = activeRows.length === 1 ? 'Run full' : 'All active runs full';

  return (
    <dl className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3" aria-label="Vehicle seat summary">
      <SeatMetric label="Total seats" value={total} note={total === null ? 'Capacity unavailable' : 'Vehicle capacity'} icon={Armchair} />
      <SeatMetric label="Assigned seats" value={assignedSeats} note={assignmentNote} icon={UsersRound} />
      <SeatMetric label="Available seats" value={availableSeats} note={availabilityNote} icon={TicketCheck} featured />
    </dl>
  );
}

function SectionHeading({ icon: Icon, title, total, active }) {
  return (
    <div className={'flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-5 ' + border.default}>
      <div className="flex items-center gap-2.5">
        <span className={'grid size-9 shrink-0 place-items-center rounded-lg ' + bg.brandSubtle}>
          <Icon size={18} aria-hidden="true" />
        </span>
        <h2 className={'text-base ' + text.heading}>{title}</h2>
      </div>
      <p className={'text-xs font-semibold ' + text.secondary}>
        {total} total <span aria-hidden="true">·</span> {active} active
      </p>
    </div>
  );
}

function VehicleEmpty({ icon: Icon, title, children }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-4 text-center">
      <span className={'grid size-10 place-items-center rounded-xl ' + bg.brandSubtle}>
        <Icon size={21} aria-hidden="true" />
      </span>
      <p className={'text-sm font-semibold ' + text.primary}>{title}</p>
      {children && <p className={'max-w-xs text-xs ' + text.secondary}>{children}</p>}
    </div>
  );
}

function VehicleRoute({ route, url, runCount, canSchedule, onAdd }) {
  const points = route.points || [];
  const start = points[0]?.label;
  const end = points.length > 1 ? points.at(-1)?.label : '';
  return (
    <li className={'min-w-0 rounded-xl border p-3 transition-colors sm:p-3.5 ' + border.default + ' ' + bg.surfaceSubtle}>
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2.5">
        <Link to={url} className={'group inline-flex min-w-0 flex-1 items-start gap-1.5 text-sm font-bold ' + text.link}>
          <span className="min-w-0 break-words">{route.name}</span>
          <ArrowUpRight size={15} className="mt-0.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        <TransportStatus active={route.status === 'active'} />
      </div>
      {(start || end) && (
        <div className={'my-2.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs ' + text.secondary}>
          <MapPin size={13} className={'shrink-0 ' + text.brand} aria-hidden="true" />
          {start && <span className="min-w-0 break-words">{start}</span>}
          {start && end && <ArrowRight size={12} className="shrink-0" aria-hidden="true" />}
          {end && <span className="min-w-0 break-words">{end}</span>}
        </div>
      )}
      <div className={'mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 ' + border.default}>
        <p className={'flex flex-wrap items-center gap-2 text-xs ' + text.secondary}>
          {points.length ? countLabel(Math.max(points.length - 2, 0), 'stop') : 'Stops unavailable'}
          <span aria-hidden="true">·</span> {countLabel(runCount, 'run')}
        </p>
        {canSchedule && <Button size="sm" variant="outline" icon={Plus} onClick={onAdd} aria-label={'Add run for ' + route.name}>Add run</Button>}
      </div>
    </li>
  );
}

function VehicleRun({ row, total, url }) {
  const { run, route, active, assigned, remaining, overCapacity, inactiveReason } = row;
  const timing = runLabel(run);
  const percent = total > 0 && assigned !== null ? Math.min((assigned / total) * 100, 100) : null;
  const metrics = [
    { label: 'Total seats', value: total },
    { label: 'Assigned', value: assigned },
    { label: 'Available', value: active ? remaining : null },
  ];

  return (
    <li className={'min-w-0 rounded-xl border p-3 sm:p-4 ' + border.default + ' ' + bg.surfaceSubtle}>
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className={'mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg ' + bg.brandSubtle}>
            <Clock3 size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className={'break-words text-sm font-bold ' + text.primary}>{run.routeName || route?.name || 'Route unavailable'}</h3>
            <p className={'mt-0.5 break-words text-xs ' + text.secondary}>{timing}</p>
          </div>
        </div>
        <TransportStatus active={active} />
      </div>

      <dl className={'mt-3 grid grid-cols-3 gap-2 rounded-lg border px-2.5 py-2.5 sm:px-3 ' + border.default + ' ' + bg.card}>
        {metrics.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className={'text-xs font-medium ' + text.secondary}>{label}</dt>
            <dd className={'mt-0.5 text-base font-bold tabular-nums ' + (label === 'Available' && value > 0 ? text.brand : text.primary)}>
              {seatValue(value)}
            </dd>
          </div>
        ))}
      </dl>
      {percent !== null && (
        <div
          role="meter" aria-label={'Seats assigned on ' + (run.routeName || route?.name || 'this run') + ', ' + timing}
          aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(assigned, total)}
          aria-valuetext={assigned + ' assigned out of ' + total + ' seats'}
          className={'mt-2.5 h-1.5 overflow-hidden rounded-full ' + bg.surface}
        >
          <div className={'h-full rounded-full ' + (overCapacity || remaining === 0 ? 'bg-amber-500' : bg.brandGradient)} style={{ width: percent + '%' }} />
        </div>
      )}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {overCapacity > 0 && (
            <span className={'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ' + badge.warning}>
              <AlertTriangle size={12} aria-hidden="true" /> Over capacity by {overCapacity}
            </span>
          )}
          {active && total > 0 && remaining === 0 && !overCapacity && (
            <span className={'rounded-full px-2 py-1 text-xs ' + badge.warning}>Full</span>
          )}
          {active && total === 0 && <span className={'text-xs ' + text.secondary}>No seats configured</span>}
          {inactiveReason && <span className={'text-xs ' + text.secondary}>{inactiveReason}</span>}
        </div>
        {url && (
          <Link to={url} className={'ml-auto inline-flex items-center gap-1.5 text-xs font-semibold ' + text.link} aria-label={'View run for ' + (run.routeName || route.name) + ', ' + timing}>
            View run <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  );
}

export default function TransportVehicleDetails({ vehicle, workspace, href, open, actions, sessionName }) {
  const vehicleId = idOf(vehicle);
  const total = readCount(vehicle.capacity);
  const routes = workspace.routes.filter((route) => (vehicle.routeIds || []).includes(idOf(route)));
  const routeById = new Map(routes.map((route) => [idOf(route), route]));
  const runs = workspace.runs.filter((run) => run.vehicleId === vehicleId).map((run) => {
    const route = routeById.get(run.routeId);
    const active = run.available === true && vehicle.status === 'active' && route?.status === 'active';
    const assigned = readCount(run.studentCount);
    const difference = total === null || assigned === null ? null : total - assigned;
    let inactiveReason = '';
    if (!route) inactiveReason = 'Route unavailable';
    else if (!active && vehicle.status !== 'active') inactiveReason = 'Vehicle inactive';
    else if (!active && route.status !== 'active') inactiveReason = 'Route inactive';
    return {
      run, route, active, assigned, inactiveReason,
      remaining: difference === null ? null : Math.max(difference, 0),
      overCapacity: difference === null ? 0 : Math.max(-difference, 0),
    };
  });

  const activeRoutes = routes.filter((route) => route.status === 'active').length;
  const activeRuns = runs.filter((row) => row.active).length;
  const routeUrl = (routeId, runId) => href(ROUTES.TRANSPORT + '/routes/' + routeId, { vehicle: vehicleId, run: runId });

  return (
    <>
      <VehicleHeader {...{ vehicle, actions, sessionName }} transportUrl={href(ROUTES.TRANSPORT)} />
      <CapacitySummary {...{ vehicle, total }} rows={runs} />
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className={card.base + ' min-w-0'} aria-label="Vehicle routes">
          <SectionHeading icon={Route} title="Routes" total={routes.length} active={activeRoutes} />
          {routes.length ? (
            <ul className="space-y-2.5 p-3 sm:p-4">
              {routes.map((route) => (
                <VehicleRoute key={idOf(route)} route={route} url={routeUrl(idOf(route))}
                  runCount={runs.filter(({ run }) => run.routeId === idOf(route)).length}
                  canSchedule={workspace.canSchedule} onAdd={() => open({ type: 'run', route, vehicle })} />
              ))}
            </ul>
          ) : (
            <VehicleEmpty icon={Route} title="No routes added">
              {workspace.canConfigure && 'Create a route or use a saved route to schedule a run.'}
            </VehicleEmpty>
          )}
        </section>

        <section className={card.base + ' min-w-0'} aria-label="Vehicle runs">
          <SectionHeading icon={CalendarClock} title="Runs" total={runs.length} active={activeRuns} />
          {runs.length ? (
            <ul className="space-y-2.5 p-3 sm:p-4">
              {runs.map((row) => (
                <VehicleRun key={idOf(row.run)} row={row} total={total} url={row.route ? routeUrl(row.run.routeId, idOf(row.run)) : ''} />
              ))}
            </ul>
          ) : (
            <VehicleEmpty icon={CalendarClock} title="No runs scheduled">
              {workspace.canSchedule && routes.length > 0 && 'Add a run from a route to start assigning seats.'}
            </VehicleEmpty>
          )}
        </section>
      </div>
    </>
  );
}
