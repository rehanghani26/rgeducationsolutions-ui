import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Calculator,
  Calendar,
  Compass,
  MapPin,
  Navigation,
  Plus,
  Route,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import {
  ConfigStatusBadge,
  NotConfiguredCard,
  ViewEditSwitch,
  ViewInfoTile,
} from './ConfigPrimitives.jsx';
import {
  BILLING_CYCLE_OPTIONS,
  MONTH_PILLS,
  PRORATION_OPTIONS,
  VEHICLE_ADJUSTMENT_OPTIONS,
  VEHICLE_TYPE_OPTIONS,
  formatMoney,
  formatMonthsList,
  isTransportConfigured,
  optionLabel,
  ordinalDay,
} from './paymentConfigUtils.js';

const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none';

const uid = () => `tmp-${Math.random().toString(36).slice(2, 10)}`;

const buildTransportForm = (transportConfig, globalPolicies) => ({
  billingCycle: transportConfig?.billingCycle || 'Monthly',
  dueDayOfMonth: transportConfig?.dueDayOfMonth ?? 10,
  prorationPolicy:
    transportConfig?.prorationPolicy ||
    globalPolicies?.transportProrationPolicy ||
    'half_month_cutoff',
  oneWayPercent: transportConfig?.oneWayPercent ?? 60,
  exemptMonths: Array.isArray(transportConfig?.exemptMonths)
    ? [...transportConfig.exemptMonths]
    : [],
  cautionDeposit: transportConfig?.cautionDeposit ?? 0,
  defaultRouteFare: transportConfig?.defaultRouteFare ?? 0,
  zones: (transportConfig?.zones || []).map((z) => ({ ...z })),
  distanceSlabs: (transportConfig?.distanceSlabs || []).map((s) => ({ ...s })),
  vehicleTypeRules: (transportConfig?.vehicleTypeRules || []).map((v) => ({ ...v })),
  vehicleOverrides: (transportConfig?.vehicleOverrides || []).map((v) => ({ ...v })),
  routeConfigs: (transportConfig?.routeConfigs || []).map((rc) => ({
    ...rc,
    stopOverrides: (rc.stopOverrides || []).map((so) => ({ ...so })),
  })),
  notes: transportConfig?.notes || '',
});

const formatVehicleAdjustment = (rule, currency) => {
  if (!rule || rule.adjustmentMode === 'none') return 'Base Fare (No Adjustment)';
  if (rule.adjustmentMode === 'flat_override') {
    return `Flat Rate: ${formatMoney(rule.monthlyOverrideFare || 0, currency)} / mo`;
  }
  if (rule.adjustmentMode === 'percent_surcharge') {
    const sign = Number(rule.amount) >= 0 ? '+' : '';
    return `${sign}${rule.amount || 0}% on Base`;
  }
  const sign = Number(rule.amount) >= 0 ? '+' : '';
  return `${sign}${formatMoney(rule.amount || 0, currency)} / mo`;
};

const TransportFareSimulator = ({
  routes,
  vehicles,
  simState,
  setSimState,
  simRoute,
  simulation,
  isSimulating,
  oneWayPercent,
  currency,
  isEditing,
  onRunSimulation,
}) => (
  <section className="rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/5 to-amber-500/5 p-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
        <Calculator size={15} className="text-orange-500" />
        Live Transport Fare Simulator ({isEditing ? 'Testing Draft Rules' : 'Testing Saved Rules'})
      </h4>
      <Button
        type="button"
        size="xs"
        variant="primary"
        icon={<Navigation size={12} />}
        loading={isSimulating}
        onClick={onRunSimulation}
      >
        Calculate Fare
      </Button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      <SelectInput
        value={simState.routeId}
        onChange={(e) => {
          const r = routes.find((item) => item._id === e.target.value);
          setSimState((p) => ({ ...p, routeId: e.target.value, stopId: r?.points?.[0]?.id || '' }));
        }}
        className={inputCls}
      >
        <option value="">-- Any / No Route --</option>
        {routes.map((r) => (
          <option key={r._id} value={r._id}>
            {r.name}
          </option>
        ))}
      </SelectInput>
      <SelectInput
        value={simState.stopId}
        onChange={(e) => setSimState((p) => ({ ...p, stopId: e.target.value }))}
        className={inputCls}
      >
        <option value="">-- Select Stop --</option>
        {(simRoute?.points || []).map((p, idx) => (
          <option key={p.id} value={p.id}>
            {idx + 1}. {p.label}
          </option>
        ))}
      </SelectInput>
      <SelectInput
        value={simState.vehicleId}
        onChange={(e) => setSimState((p) => ({ ...p, vehicleId: e.target.value }))}
        className={inputCls}
      >
        <option value="">-- Any Vehicle --</option>
        {vehicles.map((v) => (
          <option key={v._id} value={v._id}>
            {v.name} ({v.plate}) · {v.vehicleType}
          </option>
        ))}
      </SelectInput>
      <SelectInput
        value={simState.direction}
        onChange={(e) => setSimState((p) => ({ ...p, direction: e.target.value }))}
        className={inputCls}
      >
        <option value="round_trip">Round-Trip (Pickup + Drop-off)</option>
        <option value="one_way">One-Way Only ({oneWayPercent}%)</option>
      </SelectInput>
    </div>

    {simulation && (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Matched Source</p>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">
            {simulation.baseSourceLabel}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Base + Vehicle</p>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">
            {formatMoney(simulation.baseFare, currency)}
            {simulation.vehicleAdjustment !== 0
              ? ` ${simulation.vehicleAdjustment > 0 ? '+' : ''}${formatMoney(simulation.vehicleAdjustment, currency)}`
              : ''}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Final Monthly Fee</p>
          <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
            {simulation.blocked ? 'Excluded' : formatMoney(simulation.finalMonthlyFare, currency)}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            Annual ({simulation.chargeableMonthsCount} billing mos)
          </p>
          <p className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-0.5 flex items-center gap-1">
            {formatMoney(simulation.estimatedAnnualFare, currency)}
            {simulation.cautionDeposit > 0 && (
              <span className="text-[10px] font-semibold text-slate-500">
                +{formatMoney(simulation.cautionDeposit, currency)} dep
              </span>
            )}
          </p>
        </div>
      </div>
    )}
  </section>
);

TransportFareSimulator.propTypes = {
  routes: PropTypes.array.isRequired,
  vehicles: PropTypes.array.isRequired,
  simState: PropTypes.object.isRequired,
  setSimState: PropTypes.func.isRequired,
  simRoute: PropTypes.object,
  simulation: PropTypes.object,
  isSimulating: PropTypes.bool,
  oneWayPercent: PropTypes.number,
  currency: PropTypes.string.isRequired,
  isEditing: PropTypes.bool,
  onRunSimulation: PropTypes.func.isRequired,
};

const TransportFeesViewPane = ({
  form,
  routes,
  vehicles,
  selectedRouteId,
  setSelectedRouteId,
  activeRoute,
  activeRouteConfig,
  currency,
  isReadOnly,
  onEdit,
}) => {
  const activeTypeRules = form.vehicleTypeRules.filter(
    (r) => r.adjustmentMode && r.adjustmentMode !== 'none'
  );
  const zonesById = useMemo(
    () => new Map((form.zones || []).map((z) => [z.id, z])),
    [form.zones]
  );

  return (
    <div className="space-y-4">
      {/* Overview Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
                <Bus size={17} />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Transport Pricing & Routing Rules
              </h3>
              <ConfigStatusBadge isConfigured isEditing={false} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fare precedence: <strong>Stop Override → Area/Zone → Distance Slab → Route Default</strong>, then Vehicle Rule &amp; Trip Direction.
            </p>
          </div>
          <ViewEditSwitch
            isEditing={false}
            isReadOnly={isReadOnly}
            onView={() => {}}
            onEdit={onEdit}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          <ViewInfoTile
            icon={Calendar}
            label="Billing Cycle & Due"
            value={optionLabel(BILLING_CYCLE_OPTIONS, form.billingCycle)}
            hint={`Due ${ordinalDay(form.dueDayOfMonth)} of cycle`}
          />
          <ViewInfoTile
            icon={Sparkles}
            label="Proration Policy"
            value={optionLabel(PRORATION_OPTIONS, form.prorationPolicy)}
          />
          <ViewInfoTile
            icon={Navigation}
            label="One-Way Ratio"
            value={`${form.oneWayPercent}% of Round-Trip`}
            tone="sky"
          />
          <ViewInfoTile
            icon={ShieldCheck}
            label="Fallback & Deposit"
            value={`${formatMoney(form.defaultRouteFare, currency)} / mo`}
            hint={`Deposit: ${formatMoney(form.cautionDeposit, currency)}`}
            tone="emerald"
          />
          <ViewInfoTile
            icon={Calendar}
            label="Exempt Vacation Mos"
            value={form.exemptMonths?.length ? `${form.exemptMonths.length} month(s)` : 'None'}
            hint={formatMonthsList(form.exemptMonths, 'Billed all 12 months')}
            tone={form.exemptMonths?.length ? 'amber' : 'slate'}
          />
        </div>
      </div>

      {/* Zones & Distance Slabs */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <MapPin size={15} className="text-emerald-500" />
            Area / Zone-Wise Pricing ({form.zones.length})
          </h4>
          {!form.zones.length ? (
            <p className="text-xs text-slate-500 py-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No area/zone fares configured.
            </p>
          ) : (
            <div className="space-y-2">
              {form.zones.map((zone, idx) => (
                <div
                  key={zone.id || idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                        {zone.name}
                      </span>
                      {zone.code && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[10px] font-bold">
                          {zone.code}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {[
                        zone.postalCodes?.length ? `PIN: ${zone.postalCodes.join(', ')}` : '',
                        zone.localities?.length ? `Areas: ${zone.localities.join(', ')}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'No PIN/locality keywords'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {formatMoney(zone.monthlyFare, currency)} / mo
                    </p>
                    {zone.oneWayFare != null && (
                      <p className="text-[10px] text-slate-500">
                        1-Way: {formatMoney(zone.oneWayFare, currency)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <Compass size={15} className="text-sky-500" />
            Distance Slab-Wise Pricing ({form.distanceSlabs.length})
          </h4>
          {!form.distanceSlabs.length ? (
            <p className="text-xs text-slate-500 py-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No distance slabs configured.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 px-3">Slab</th>
                    <th className="py-2 px-3">Range</th>
                    <th className="py-2 px-3 text-right">Monthly</th>
                    <th className="py-2 px-3 text-right">1-Way</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {form.distanceSlabs.map((slab, idx) => (
                    <tr key={slab.id || idx}>
                      <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">{slab.label}</td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {slab.minKm} – {slab.maxKm != null ? `${slab.maxKm} km` : 'Above'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                        {formatMoney(slab.monthlyFare, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        {slab.oneWayFare != null ? formatMoney(slab.oneWayFare, currency) : `${form.oneWayPercent}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Vehicle Rules */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <Sparkles size={15} className="text-violet-500" />
            Vehicle-Type &amp; Vehicle-Specific Pricing ({activeTypeRules.length} type rules · {form.vehicleOverrides.length} vehicle overrides)
          </h4>
        </div>

        {!activeTypeRules.length && !form.vehicleOverrides.length ? (
          <p className="text-xs text-slate-500">
            All vehicle types use Base Fare with no surcharges or flat overrides.
          </p>
        ) : (
          <div className="space-y-3">
            {activeTypeRules.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {activeTypeRules.map((rule) => (
                  <div
                    key={rule.vehicleType}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{rule.vehicleType}</p>
                      <p className="text-[10px] text-slate-400">
                        {vehicles.filter((v) => v.vehicleType === rule.vehicleType).length} fleet vehicle(s)
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 text-[11px] font-bold">
                      {formatVehicleAdjustment(rule, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {form.vehicleOverrides.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500">Individual Vehicle Overrides</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {form.vehicleOverrides.map((vo, idx) => (
                    <div
                      key={`${vo.vehicleId}-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {vo.vehicleName || 'Vehicle'} {vo.plate ? `(${vo.plate})` : ''}
                        </p>
                        {vo.notes && <p className="text-[10px] text-slate-500 truncate">{vo.notes}</p>}
                      </div>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                        {formatVehicleAdjustment(vo, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Route & Stop Inspector */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <Route size={15} className="text-orange-500" />
            Route &amp; Stop Fare Rules ({routes.length} routes)
          </h4>
          {routes.length > 0 && (
            <SelectInput
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full sm:w-72 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
            >
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.points?.length || 0} stops)
                </option>
              ))}
            </SelectInput>
          )}
        </div>

        {!activeRoute ? (
          <p className="text-xs text-slate-500 py-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
            No routes created in Transport module yet.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-100">{activeRoute.name}</span>
              <span className="text-slate-600 dark:text-slate-300">
                Route Default:{' '}
                <strong>
                  {activeRouteConfig?.defaultFare != null
                    ? `${formatMoney(activeRouteConfig.defaultFare, currency)} / mo`
                    : 'Uses Zone / Distance / Global Fallback'}
                </strong>
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 px-3">Stop</th>
                    <th className="py-2 px-3">Assigned Zone</th>
                    <th className="py-2 px-3">Distance</th>
                    <th className="py-2 px-3 text-right">Stop Override</th>
                    <th className="py-2 px-3 text-right">Billing Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(activeRoute.points || []).map((stop, idx) => {
                    const so =
                      activeRouteConfig?.stopOverrides?.find((item) => item.stopId === stop.id) || {};
                    const mappedZone = so.zoneId ? zonesById.get(so.zoneId) : null;
                    const dist = so.distanceKm ?? stop.distanceKm;
                    return (
                      <tr key={stop.id}>
                        <td className="py-2 px-3">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {idx + 1}. {stop.label || `Stop ${idx + 1}`}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {[stop.postalCode, stop.city, stop.zoneName].filter(Boolean).join(' · ') || 'No PIN/area tag'}
                          </p>
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                          {mappedZone ? `${mappedZone.name} (${formatMoney(mappedZone.monthlyFare, currency)})` : 'Auto Match'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                          {dist != null ? `${dist} km` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">
                          {so.monthlyFare != null ? `${formatMoney(so.monthlyFare, currency)} / mo` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              so.isBlocked
                                ? 'bg-rose-500/10 text-rose-500'
                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {so.isBlocked ? 'Excluded' : 'Billable'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

TransportFeesViewPane.propTypes = {
  form: PropTypes.object.isRequired,
  routes: PropTypes.array.isRequired,
  vehicles: PropTypes.array.isRequired,
  selectedRouteId: PropTypes.string,
  setSelectedRouteId: PropTypes.func.isRequired,
  activeRoute: PropTypes.object,
  activeRouteConfig: PropTypes.object,
  currency: PropTypes.string.isRequired,
  isReadOnly: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};

const TransportFeesTab = ({
  transportConfig,
  transportReference,
  globalPolicies,
  isReadOnly,
  isSaving,
  onSaveTransport,
  onSimulateFare,
}) => {
  const currency = globalPolicies?.currencySymbol || '₹';
  const routes = transportReference?.routes || [];
  const vehicles = transportReference?.vehicles || [];
  const isConfigured = isTransportConfigured(transportConfig);

  const [isEditing, setEditing] = useState(false);
  const [form, setForm] = useState(() => buildTransportForm(transportConfig, globalPolicies));
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [simState, setSimState] = useState({
    routeId: '',
    stopId: '',
    vehicleId: '',
    direction: 'round_trip',
  });
  const [simulation, setSimulation] = useState(null);
  const [isSimulating, setSimulating] = useState(false);

  useEffect(() => {
    if (!transportConfig) return;
    setForm(buildTransportForm(transportConfig, globalPolicies));
  }, [transportConfig, globalPolicies]);

  useEffect(() => {
    if (routes.length && !selectedRouteId) {
      setSelectedRouteId(routes[0]._id);
    }
    if (routes.length && !simState.routeId) {
      const firstRoute = routes[0];
      setSimState((prev) => ({
        ...prev,
        routeId: firstRoute._id,
        stopId: firstRoute.points?.[0]?.id || '',
        vehicleId: vehicles[0]?._id || '',
      }));
    }
  }, [routes, vehicles, selectedRouteId, simState.routeId]);

  const activeRoute = useMemo(
    () => routes.find((r) => r._id === selectedRouteId) || null,
    [routes, selectedRouteId]
  );

  const activeRouteConfig = useMemo(
    () => form.routeConfigs.find((rc) => rc.routeId === selectedRouteId) || null,
    [form.routeConfigs, selectedRouteId]
  );

  const simRoute = useMemo(
    () => routes.find((r) => r._id === simState.routeId) || null,
    [routes, simState.routeId]
  );

  const handleCancelEdit = () => {
    setForm(buildTransportForm(transportConfig, globalPolicies));
    setEditing(false);
  };

  const toggleExemptMonth = (m) => {
    setForm((prev) => {
      const exists = prev.exemptMonths.includes(m);
      return {
        ...prev,
        exemptMonths: exists
          ? prev.exemptMonths.filter((item) => item !== m)
          : [...prev.exemptMonths, m].sort((a, b) => a - b),
      };
    });
  };

  const handleAddZone = () => {
    setForm((prev) => ({
      ...prev,
      zones: [
        ...prev.zones,
        {
          id: uid(),
          name: `Zone ${prev.zones.length + 1}`,
          code: `Z${prev.zones.length + 1}`,
          monthlyFare: 1500,
          oneWayFare: null,
          postalCodes: [],
          localities: [],
          description: '',
          isActive: true,
        },
      ],
    }));
  };

  const handleUpdateZone = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      zones: prev.zones.map((z, i) => (i === idx ? { ...z, [key]: val } : z)),
    }));
  };

  const handleRemoveZone = (idx) => {
    setForm((prev) => ({ ...prev, zones: prev.zones.filter((_, i) => i !== idx) }));
  };

  const handleAddSlab = () => {
    setForm((prev) => {
      const last = prev.distanceSlabs[prev.distanceSlabs.length - 1];
      const minKm = last?.maxKm != null ? Number(last.maxKm) : 0;
      const maxKm = minKm + 5;
      return {
        ...prev,
        distanceSlabs: [
          ...prev.distanceSlabs,
          {
            id: uid(),
            label: `${minKm}–${maxKm} km`,
            minKm,
            maxKm,
            monthlyFare: 1200 + prev.distanceSlabs.length * 400,
            oneWayFare: null,
            isActive: true,
          },
        ],
      };
    });
  };

  const handleUpdateSlab = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      distanceSlabs: prev.distanceSlabs.map((s, i) => (i === idx ? { ...s, [key]: val } : s)),
    }));
  };

  const handleRemoveSlab = (idx) => {
    setForm((prev) => ({ ...prev, distanceSlabs: prev.distanceSlabs.filter((_, i) => i !== idx) }));
  };

  const handleVehicleTypeRule = (vehicleType, patch) => {
    setForm((prev) => {
      const exists = prev.vehicleTypeRules.some((r) => r.vehicleType === vehicleType);
      const next = exists
        ? prev.vehicleTypeRules.map((r) => (r.vehicleType === vehicleType ? { ...r, ...patch } : r))
        : [
            ...prev.vehicleTypeRules,
            { vehicleType, adjustmentMode: 'none', amount: 0, monthlyOverrideFare: null, notes: '', ...patch },
          ];
      return { ...prev, vehicleTypeRules: next };
    });
  };

  const handleAddVehicleOverride = () => {
    const unused = vehicles.find((v) => !form.vehicleOverrides.some((vo) => vo.vehicleId === v._id));
    if (!unused) return;
    setForm((prev) => ({
      ...prev,
      vehicleOverrides: [
        ...prev.vehicleOverrides,
        {
          vehicleId: unused._id,
          vehicleName: unused.name,
          plate: unused.plate,
          adjustmentMode: 'fixed_addon',
          amount: 0,
          monthlyOverrideFare: null,
          notes: '',
        },
      ],
    }));
  };

  const handleUpdateVehicleOverride = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      vehicleOverrides: prev.vehicleOverrides.map((vo, i) => (i === idx ? { ...vo, ...patch } : vo)),
    }));
  };

  const handleRemoveVehicleOverride = (idx) => {
    setForm((prev) => ({
      ...prev,
      vehicleOverrides: prev.vehicleOverrides.filter((_, i) => i !== idx),
    }));
  };

  const upsertRouteConfig = (route, updater) => {
    setForm((prev) => {
      const existing = prev.routeConfigs.find((rc) => rc.routeId === route._id) || {
        routeId: route._id,
        routeName: route.name,
        defaultFare: null,
        stopOverrides: [],
      };
      const updated = updater(existing);
      const hasEntry = prev.routeConfigs.some((rc) => rc.routeId === route._id);
      return {
        ...prev,
        routeConfigs: hasEntry
          ? prev.routeConfigs.map((rc) => (rc.routeId === route._id ? updated : rc))
          : [...prev.routeConfigs, updated],
      };
    });
  };

  const updateStopOverride = (route, stop, patch) => {
    upsertRouteConfig(route, (rc) => {
      const existing = rc.stopOverrides.find((so) => so.stopId === stop.id) || {
        stopId: stop.id,
        stopLabel: stop.label,
        zoneId: '',
        distanceKm: stop.distanceKm ?? null,
        monthlyFare: null,
        oneWayFare: null,
        isBlocked: false,
      };
      const nextStop = { ...existing, ...patch };
      const hasStop = rc.stopOverrides.some((so) => so.stopId === stop.id);
      return {
        ...rc,
        stopOverrides: hasStop
          ? rc.stopOverrides.map((so) => (so.stopId === stop.id ? nextStop : so))
          : [...rc.stopOverrides, nextStop],
      };
    });
  };

  const handleRunSimulation = async () => {
    setSimulating(true);
    try {
      const result = await onSimulateFare({
        ...simState,
        draftConfig: form,
      });
      setSimulation(result);
    } finally {
      setSimulating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveTransport(form);
    if (ok !== false) {
      setEditing(false);
    }
  };

  if (!isEditing && !isConfigured) {
    return (
      <NotConfiguredCard
        icon={Bus}
        title="Transport Pricing Not Configured Yet"
        description="Set up area/zone fares, distance-km slabs, vehicle-type rules (AC vs. Non-AC Bus/Van), and stop-level overrides for your transport fleet."
        highlights={[
          { icon: Route, label: `${routes.length} Route(s) Loaded` },
          { icon: Bus, label: `${vehicles.length} Fleet Vehicle(s)` },
          { icon: Compass, label: '4-Layer Fare Resolution' },
        ]}
        actionLabel="Configure Transport Pricing"
        isReadOnly={isReadOnly}
        onConfigure={() => setEditing(true)}
      />
    );
  }

  if (!isEditing && isConfigured) {
    return (
      <div className="space-y-4">
        <TransportFeesViewPane
          form={form}
          routes={routes}
          vehicles={vehicles}
          selectedRouteId={selectedRouteId}
          setSelectedRouteId={setSelectedRouteId}
          activeRoute={activeRoute}
          activeRouteConfig={activeRouteConfig}
          currency={currency}
          isReadOnly={isReadOnly}
          onEdit={() => setEditing(true)}
        />
        <TransportFareSimulator
          routes={routes}
          vehicles={vehicles}
          simState={simState}
          setSimState={setSimState}
          simRoute={simRoute}
          simulation={simulation}
          isSimulating={isSimulating}
          oneWayPercent={form.oneWayPercent}
          currency={currency}
          isEditing={false}
          onRunSimulation={handleRunSimulation}
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Header & Save */}
      <div className="rounded-2xl border border-orange-500/30 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Bus size={17} className="text-orange-500" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Transport Billing, Zones, Distance Slabs &amp; Vehicle Rules
              </h3>
              <ConfigStatusBadge isConfigured={isConfigured} isEditing />
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pricing resolves cleanly in order: <strong>Stop Override → Area/Zone → Distance Slab → Route Default</strong>, then applies <strong>Vehicle Rule</strong> and <strong>One-Way / Round-Trip</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isConfigured && (
              <ViewEditSwitch
                isEditing
                isReadOnly={isReadOnly}
                onView={handleCancelEdit}
                onEdit={() => setEditing(true)}
              />
            )}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<X size={13} />}
              disabled={isSaving}
              onClick={handleCancelEdit}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" icon={<Save size={13} />} loading={isSaving}>
              Save Transport Config
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Billing Cycle
            </label>
            <SelectInput
              value={form.billingCycle}
              onChange={(e) => setForm((p) => ({ ...p, billingCycle: e.target.value }))}
              className={inputCls}
            >
              {BILLING_CYCLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Proration Policy
            </label>
            <SelectInput
              value={form.prorationPolicy}
              onChange={(e) => setForm((p) => ({ ...p, prorationPolicy: e.target.value }))}
              className={inputCls}
            >
              {PRORATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </SelectInput>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              One-Way Fare (% of Round-Trip)
            </label>
            <Input
              type="number"
              min="0"
              max="100"
              value={form.oneWayPercent}
              onChange={(e) => setForm((p) => ({ ...p, oneWayPercent: Number(e.target.value) }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Default Fallback Monthly ({currency})
            </label>
            <Input
              type="number"
              min="0"
              value={form.defaultRouteFare}
              onChange={(e) => setForm((p) => ({ ...p, defaultRouteFare: Number(e.target.value) }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Transport Deposit ({currency})
            </label>
            <Input
              type="number"
              min="0"
              value={form.cautionDeposit}
              onChange={(e) => setForm((p) => ({ ...p, cautionDeposit: Number(e.target.value) }))}
              className={inputCls}
            />
          </div>
        </div>

        {/* Vacation / Exempt Months */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mr-1">
            Vacation / Exempt Months (Not Billed):
          </span>
          {MONTH_PILLS.map((m) => {
            const active = form.exemptMonths.includes(m.value);
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => toggleExemptMonth(m.value)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Area / Zone-Wise & 2. Distance Slab-Wise */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
              <MapPin size={15} className="text-emerald-500" />
              1. Area / Zone-Wise Pricing ({form.zones.length})
            </h4>
            <Button type="button" size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddZone}>
              Add Zone
            </Button>
          </div>
          {!form.zones.length ? (
            <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No areas/zones added yet. Add zones like City Center, Outer Ring, or Highway with PIN codes or locality names.
            </p>
          ) : (
            <div className="space-y-2.5">
              {form.zones.map((zone, idx) => (
                <div
                  key={zone.id || idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Input
                      placeholder="Zone Name"
                      value={zone.name}
                      onChange={(e) => handleUpdateZone(idx, 'name', e.target.value)}
                      className={inputCls}
                    />
                    <Input
                      placeholder="Code (Z1)"
                      value={zone.code || ''}
                      onChange={(e) => handleUpdateZone(idx, 'code', e.target.value.toUpperCase())}
                      className={inputCls}
                    />
                    <Input
                      type="number"
                      min="0"
                      placeholder={`Monthly (${currency})`}
                      value={zone.monthlyFare}
                      onChange={(e) => handleUpdateZone(idx, 'monthlyFare', Number(e.target.value))}
                      className={inputCls}
                    />
                    <div className="flex items-center gap-1.5">
                      <Input
                        type="number"
                        min="0"
                        placeholder="1-Way (opt)"
                        value={zone.oneWayFare ?? ''}
                        onChange={(e) =>
                          handleUpdateZone(idx, 'oneWayFare', e.target.value === '' ? null : Number(e.target.value))
                        }
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveZone(idx)}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Delete zone"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="PIN / Postal codes (comma-separated)"
                      value={Array.isArray(zone.postalCodes) ? zone.postalCodes.join(', ') : zone.postalCodes || ''}
                      onChange={(e) =>
                        handleUpdateZone(
                          idx,
                          'postalCodes',
                          e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                        )
                      }
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="Locality keywords (e.g. Civil Lines, Sector 14)"
                      value={Array.isArray(zone.localities) ? zone.localities.join(', ') : zone.localities || ''}
                      onChange={(e) =>
                        handleUpdateZone(
                          idx,
                          'localities',
                          e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                        )
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
              <Compass size={15} className="text-sky-500" />
              2. Distance Slab-Wise Pricing ({form.distanceSlabs.length})
            </h4>
            <Button type="button" size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddSlab}>
              Add Distance Slab
            </Button>
          </div>
          {!form.distanceSlabs.length ? (
            <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No distance slabs defined. Add non-overlapping km brackets such as 0–4 km, 4–10 km, and 10+ km.
            </p>
          ) : (
            <div className="space-y-2">
              {form.distanceSlabs.map((slab, idx) => (
                <div
                  key={slab.id || idx}
                  className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5"
                >
                  <Input
                    placeholder="Label"
                    value={slab.label}
                    onChange={(e) => handleUpdateSlab(idx, 'label', e.target.value)}
                    className={inputCls}
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="Min km"
                    value={slab.minKm}
                    onChange={(e) => handleUpdateSlab(idx, 'minKm', Number(e.target.value))}
                    className={inputCls}
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.5"
                    placeholder="Max km (open)"
                    value={slab.maxKm ?? ''}
                    onChange={(e) =>
                      handleUpdateSlab(idx, 'maxKm', e.target.value === '' ? null : Number(e.target.value))
                    }
                    className={inputCls}
                  />
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Monthly (${currency})`}
                    value={slab.monthlyFare}
                    onChange={(e) => handleUpdateSlab(idx, 'monthlyFare', Number(e.target.value))}
                    className={inputCls}
                  />
                  <Input
                    type="number"
                    min="0"
                    placeholder="1-Way (opt)"
                    value={slab.oneWayFare ?? ''}
                    onChange={(e) =>
                      handleUpdateSlab(idx, 'oneWayFare', e.target.value === '' ? null : Number(e.target.value))
                    }
                    className={inputCls}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveSlab(idx)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete slab"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 3. Vehicle-Type & Specific Vehicle Rules */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <Sparkles size={15} className="text-violet-500" />
            3. Vehicle-Type &amp; Vehicle-Specific Pricing Rules
          </h4>
          {vehicles.length > form.vehicleOverrides.length && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              icon={<Plus size={12} />}
              onClick={handleAddVehicleOverride}
            >
              Add Specific Vehicle Override
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {VEHICLE_TYPE_OPTIONS.map((vType) => {
            const rule = form.vehicleTypeRules.find((r) => r.vehicleType === vType) || {
              vehicleType: vType,
              adjustmentMode: 'none',
              amount: 0,
              monthlyOverrideFare: null,
            };
            return (
              <div
                key={vType}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-100">{vType}</span>
                  <span className="text-[10px] text-slate-400">
                    {vehicles.filter((v) => v.vehicleType === vType).length} fleet
                  </span>
                </div>
                <SelectInput
                  value={rule.adjustmentMode}
                  onChange={(e) => handleVehicleTypeRule(vType, { adjustmentMode: e.target.value })}
                  className={inputCls}
                >
                  {VEHICLE_ADJUSTMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
                {rule.adjustmentMode === 'flat_override' && (
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Flat Monthly Fare (${currency})`}
                    value={rule.monthlyOverrideFare ?? ''}
                    onChange={(e) =>
                      handleVehicleTypeRule(vType, {
                        monthlyOverrideFare: e.target.value === '' ? 0 : Number(e.target.value),
                      })
                    }
                    className={inputCls}
                  />
                )}
                {['fixed_addon', 'percent_surcharge'].includes(rule.adjustmentMode) && (
                  <Input
                    type="number"
                    placeholder={rule.adjustmentMode === 'percent_surcharge' ? '+/- %' : `+/- Amount (${currency})`}
                    value={rule.amount}
                    onChange={(e) => handleVehicleTypeRule(vType, { amount: Number(e.target.value) })}
                    className={inputCls}
                  />
                )}
              </div>
            );
          })}
        </div>

        {form.vehicleOverrides.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Individual Vehicle Overrides ({form.vehicleOverrides.length})
            </p>
            {form.vehicleOverrides.map((vo, idx) => (
              <div
                key={`${vo.vehicleId}-${idx}`}
                className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5"
              >
                <SelectInput
                  value={vo.vehicleId}
                  onChange={(e) => {
                    const picked = vehicles.find((v) => v._id === e.target.value);
                    handleUpdateVehicleOverride(idx, {
                      vehicleId: e.target.value,
                      vehicleName: picked?.name || '',
                      plate: picked?.plate || '',
                    });
                  }}
                  className={inputCls}
                >
                  {vehicles.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name} ({v.plate}) · {v.vehicleType}
                    </option>
                  ))}
                </SelectInput>
                <SelectInput
                  value={vo.adjustmentMode}
                  onChange={(e) => handleUpdateVehicleOverride(idx, { adjustmentMode: e.target.value })}
                  className={inputCls}
                >
                  {VEHICLE_ADJUSTMENT_OPTIONS.filter((o) => o.value !== 'none').map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
                {vo.adjustmentMode === 'flat_override' ? (
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Flat Monthly (${currency})`}
                    value={vo.monthlyOverrideFare ?? ''}
                    onChange={(e) =>
                      handleUpdateVehicleOverride(idx, { monthlyOverrideFare: Number(e.target.value) })
                    }
                    className={inputCls}
                  />
                ) : (
                  <Input
                    type="number"
                    placeholder={vo.adjustmentMode === 'percent_surcharge' ? '+/- %' : `+/- (${currency})`}
                    value={vo.amount}
                    onChange={(e) => handleUpdateVehicleOverride(idx, { amount: Number(e.target.value) })}
                    className={inputCls}
                  />
                )}
                <Input
                  placeholder="Reason / Note"
                  value={vo.notes || ''}
                  onChange={(e) => handleUpdateVehicleOverride(idx, { notes: e.target.value })}
                  className={inputCls}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveVehicleOverride(idx)}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Route & Stop-Wise Configuration */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
            <Route size={15} className="text-orange-500" />
            4. Route &amp; Stop-Wise Overrides ({routes.length} routes loaded)
          </h4>
          {routes.length > 0 && (
            <SelectInput
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full sm:w-72 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold"
            >
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.points?.length || 0} stops)
                </option>
              ))}
            </SelectInput>
          )}
        </div>

        {!activeRoute ? (
          <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No routes found in Transport yet. Create routes in Transport to configure stop-level zones, distances, and exact fare overrides.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3">
              <div className="flex-1 min-w-[200px]">
                <p className="font-bold text-xs text-slate-800 dark:text-slate-100">{activeRoute.name}</p>
                <p className="text-[11px] text-slate-500">
                  Route default monthly fare (used only if no stop/zone/distance rule applies):
                </p>
              </div>
              <div className="w-44">
                <Input
                  type="number"
                  min="0"
                  placeholder="Route default (opt)"
                  value={activeRouteConfig?.defaultFare ?? ''}
                  onChange={(e) =>
                    upsertRouteConfig(activeRoute, (rc) => ({
                      ...rc,
                      defaultFare: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
              {(activeRoute.points || []).map((stop, idx) => {
                const so =
                  activeRouteConfig?.stopOverrides?.find((item) => item.stopId === stop.id) || {};
                return (
                  <div
                    key={stop.id}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-2.5 text-xs"
                  >
                    <div className="lg:col-span-2 min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                        {idx + 1}. {stop.label || `Stop ${idx + 1}`}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {[stop.postalCode, stop.city, stop.zoneName].filter(Boolean).join(' · ') || 'No PIN/zone tag'}
                      </p>
                    </div>
                    <SelectInput
                      value={so.zoneId || ''}
                      onChange={(e) => updateStopOverride(activeRoute, stop, { zoneId: e.target.value })}
                      className={inputCls}
                    >
                      <option value="">Auto Zone Match</option>
                      {form.zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} ({formatMoney(z.monthlyFare, currency)})
                        </option>
                      ))}
                    </SelectInput>
                    <Input
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder="Distance (km)"
                      value={so.distanceKm ?? stop.distanceKm ?? ''}
                      onChange={(e) =>
                        updateStopOverride(activeRoute, stop, {
                          distanceKm: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className={inputCls}
                    />
                    <Input
                      type="number"
                      min="0"
                      placeholder={`Override (${currency})`}
                      value={so.monthlyFare ?? ''}
                      onChange={(e) =>
                        updateStopOverride(activeRoute, stop, {
                          monthlyFare: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className={inputCls}
                    />
                    <label className="flex items-center justify-end gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(so.isBlocked)}
                        onChange={(e) => updateStopOverride(activeRoute, stop, { isBlocked: e.target.checked })}
                      />
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        No Billing
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <TransportFareSimulator
        routes={routes}
        vehicles={vehicles}
        simState={simState}
        setSimState={setSimState}
        simRoute={simRoute}
        simulation={simulation}
        isSimulating={isSimulating}
        oneWayPercent={form.oneWayPercent}
        currency={currency}
        isEditing
        onRunSimulation={handleRunSimulation}
      />
    </form>
  );
};

TransportFeesTab.propTypes = {
  transportConfig: PropTypes.object,
  transportReference: PropTypes.object,
  globalPolicies: PropTypes.object,
  isReadOnly: PropTypes.bool,
  isSaving: PropTypes.bool,
  onSaveTransport: PropTypes.func.isRequired,
  onSimulateFare: PropTypes.func.isRequired,
};

export default TransportFeesTab;
