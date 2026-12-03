import { Bus, BusFront, Calendar, Clock3, MapPin, Phone, Route, User } from 'lucide-react';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import useTransportData from '../../../hooks/useTransportData.js';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import { CardGridSkeleton } from '../../../components/ui/Loader.jsx';
import { journeyName, transportError } from '../../../services/transportService.js';
import { badge, bg, border, card, text } from '../../../theme/color.js';
import './transportTheme.css';

const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StudentTransport({ studentId, sessionId: requestedSession }) {
  const { sessionId, sessionsLoading } = useAcademicSession();
  const { data, error, loading, reload } = useTransportData(
    '/students/' + studentId,
    requestedSession || sessionId,
    Boolean(studentId) && !sessionsLoading
  );

  if (loading || sessionsLoading) {
    return (
      <CardGridSkeleton
        cards={2}
        cols={2}
        metricsPerCard={0}
        label="Loading transport assignments…"
      />
    );
  }

  if (error) {
    return (
      <div className={`${card.base} flex flex-wrap items-center gap-3 p-4`}>
        <p role="alert" className={`text-sm ${text.danger}`}>
          {transportError(error)}
        </p>
        <Button size="sm" variant="outline" onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }

  return <StudentTransportAssignments data={data} />;
}

export function StudentTransportAssignments({ data }) {
  if (!data?.assignments?.length && !data?.legacy?.length) {
    return (
      <div className={card.base}>
        <EmptyState icon={Bus} title="No transport assigned" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(data.assignments || []).map(({ id, direction, sharedStops, routeName, stop, time, status, vehicle, days, startDate, endDate }) => (
        <div key={id} className="rges-animated-border-subtle">
          <article className="rges-animated-border-inner overflow-hidden">
            <div className={`h-1.5 ${bg.brandGradient}`} aria-hidden="true" />
            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${badge.primary}`}>
                  <Route size={12} aria-hidden="true" />
                  <span>{sharedStops ? 'Pickup & drop-off' : journeyName(direction)}</span>
                  {status === 'inactive' && <span> · Inactive</span>}
                </span>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${text.secondary}`}>
                  <BusFront size={14} className={text.brand} aria-hidden="true" />
                  <span>{vehicle.plate}</span>
                </span>
              </div>

              <h3 className={`text-base font-bold ${text.heading}`}>{routeName}</h3>
              <p className={`text-sm font-medium ${text.primary}`}>{vehicle.name}</p>

              {stop ? (
                <p className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${border.default} ${bg.surfaceSubtle} ${text.primary}`}>
                  <MapPin size={14} className={`mt-0.5 shrink-0 ${text.brand}`} aria-hidden="true" />
                  <span>
                    <span className="font-semibold">{stop.label}</span>
                    {stop.streetAddress && stop.streetAddress !== stop.label && (
                      <span className={`mt-0.5 block ${text.secondary}`}>{stop.streetAddress}</span>
                    )}
                    {sharedStops && (stop.expectedPickupTime || stop.expectedDropoffTime) && (
                      <span className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold ${text.brand}`}>
                        {stop.expectedPickupTime && <span>Pickup {stop.expectedPickupTime}</span>}
                        {stop.expectedDropoffTime && <span>Drop-off {stop.expectedDropoffTime}</span>}
                      </span>
                    )}
                    {!sharedStops && time && (
                      <span className={`mt-0.5 flex items-center gap-1 font-semibold ${text.brand}`}>
                        <Clock3 size={11} aria-hidden="true" />
                        <span>{time}</span>
                      </span>
                    )}
                  </span>
                </p>
              ) : <p className={`text-xs ${text.secondary}`}>Stop pending</p>}

              {!sharedStops && (
                <p className={`flex items-center gap-1.5 text-xs ${text.secondary}`}>
                  <Calendar size={12} className={text.brand} aria-hidden="true" />
                  <span>
                    {(days || []).slice().sort().map((day) => week[day]).join(', ')} · {startDate} to {endDate}
                  </span>
                </p>
              )}

              {(vehicle.driverName || vehicle.driverPhone) && (
                <p className={`flex flex-wrap items-center gap-3 border-t pt-2 text-xs ${border.default} ${text.secondary}`}>
                  <span className="inline-flex items-center gap-1">
                    <User size={12} className={text.brand} aria-hidden="true" />
                    <span>{vehicle.driverName || 'Driver'}</span>
                  </span>
                  {vehicle.driverPhone && (
                    <a className={`inline-flex items-center gap-1 font-semibold ${text.link}`} href={'tel:' + vehicle.driverPhone}>
                      <Phone size={12} aria-hidden="true" />
                      <span>{vehicle.driverPhone}</span>
                    </a>
                  )}
                </p>
              )}
            </div>
          </article>
        </div>
      ))}

      {(data.legacy || []).map((row, index) => (
        <article key={index} className={`${card.base} space-y-1.5 p-4`}>
          <h3 className={`text-base font-bold ${text.heading}`}>{row.routeName}</h3>
          {row.pickupStop && <p className={`text-sm ${text.primary}`}>{row.pickupStop}</p>}
          <p className={`text-xs ${text.secondary}`}>Awaiting confirmation of vehicle and run time</p>
        </article>
      ))}
    </div>
  );
}
