import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import { Input, SelectInput, SwitchInput } from '../../../components/ui/FormControls.jsx';
import {
  ConfigStatusBadge,
  NotConfiguredCard,
  ViewEditSwitch,
  ViewInfoTile,
} from './ConfigPrimitives.jsx';
import {
  BILLING_CYCLE_OPTIONS,
  PRORATION_OPTIONS,
  TRANSFER_POLICY_OPTIONS,
  formatMoney,
  optionLabel,
  ordinalDay,
} from './paymentConfigUtils.js';

const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none';

const uid = () => `addon-${Math.random().toString(36).slice(2, 10)}`;

const buildHostelForm = (selectedHostel, existing, globalPolicies) => {
  const baseRoomTypes = selectedHostel?.roomTypes?.length
    ? selectedHostel.roomTypes
    : ['Normal', 'Premium'];

  if (existing) {
    const existingTypes = new Map(
      (existing.roomTypeTariffs || []).map((rt) => [rt.roomType, { ...rt }])
    );
    baseRoomTypes.forEach((rt) => {
      if (!existingTypes.has(rt)) {
        existingTypes.set(rt, {
          roomType: rt,
          monthlyRoomRent: 0,
          monthlyMessFee: 0,
          monthlyLaundryFee: 0,
          monthlyUtilityFee: 0,
          cautionDepositOverride: null,
          isActive: true,
        });
      }
    });
    return {
      billingCycle: existing.billingCycle || 'Monthly',
      dueDayOfMonth: existing.dueDayOfMonth ?? 10,
      prorationPolicy:
        existing.prorationPolicy || globalPolicies?.hostelProrationPolicy || 'half_month_cutoff',
      transferAdjustmentPolicy: existing.transferAdjustmentPolicy || 'immediate_prorate',
      cautionDeposit: existing.cautionDeposit ?? 0,
      admissionKitFee: existing.admissionKitFee ?? 0,
      messRebateEnabled: existing.messRebateEnabled ?? true,
      messRebateMinDays: existing.messRebateMinDays ?? 7,
      messRebatePerDay: existing.messRebatePerDay ?? 0,
      roomTypeTariffs: Array.from(existingTypes.values()),
      roomOverrides: (existing.roomOverrides || []).map((ro) => ({ ...ro })),
      customAddons: (existing.customAddons || []).map((a) => ({ ...a })),
      notes: existing.notes || '',
    };
  }

  return {
    billingCycle: 'Monthly',
    dueDayOfMonth: 10,
    prorationPolicy: globalPolicies?.hostelProrationPolicy || 'half_month_cutoff',
    transferAdjustmentPolicy: 'immediate_prorate',
    cautionDeposit: 0,
    admissionKitFee: 0,
    messRebateEnabled: true,
    messRebateMinDays: 7,
    messRebatePerDay: 0,
    roomTypeTariffs: baseRoomTypes.map((rt) => ({
      roomType: rt,
      monthlyRoomRent: 0,
      monthlyMessFee: 0,
      monthlyLaundryFee: 0,
      monthlyUtilityFee: 0,
      cautionDepositOverride: null,
      isActive: true,
    })),
    roomOverrides: [],
    customAddons: [],
    notes: '',
  };
};

const HostelFeesViewPane = ({ hostel, form, currency, isReadOnly, onEdit }) => (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
    {/* Header */}
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="p-2 rounded-xl bg-violet-500/10 text-violet-500">
            <BedDouble size={17} />
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            {hostel?.name} — Hostel &amp; Room-Type Fees
          </h3>
          <ConfigStatusBadge isConfigured isEditing={false} />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {hostel?.category?.toUpperCase() || 'HOSTEL'} · {hostel?.roomCount || 0} rooms · {hostel?.bedCount || 0} beds
        </p>
      </div>
      <ViewEditSwitch isEditing={false} isReadOnly={isReadOnly} onView={() => {}} onEdit={onEdit} />
    </div>

    {/* Policy Strip */}
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      <ViewInfoTile
        icon={Calendar}
        label="Billing Cycle"
        value={optionLabel(BILLING_CYCLE_OPTIONS, form.billingCycle)}
        hint={`Due ${ordinalDay(form.dueDayOfMonth)} of period`}
      />
      <ViewInfoTile
        icon={Sparkles}
        label="Join / Leave Proration"
        value={optionLabel(PRORATION_OPTIONS, form.prorationPolicy)}
      />
      <ViewInfoTile
        icon={BedDouble}
        label="Room Transfer Policy"
        value={optionLabel(TRANSFER_POLICY_OPTIONS, form.transferAdjustmentPolicy)}
      />
      <ViewInfoTile
        icon={ShieldCheck}
        label="Security Deposit & Kit"
        value={formatMoney(form.cautionDeposit, currency)}
        hint={`Admission Kit: ${formatMoney(form.admissionKitFee, currency)}`}
        tone="indigo"
      />
      <ViewInfoTile
        icon={Utensils}
        label="Leave Mess Rebate"
        value={form.messRebateEnabled ? `${formatMoney(form.messRebatePerDay, currency)} / day` : 'Disabled'}
        hint={form.messRebateEnabled ? `Min ${form.messRebateMinDays} absent days` : 'Full mess charged'}
        tone={form.messRebateEnabled ? 'emerald' : 'slate'}
      />
    </div>

    {/* Room-Type Tariffs Table */}
    <div className="space-y-2.5">
      <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
        <Sparkles size={14} className="text-orange-500" />
        Room-Type Monthly Tariffs ({form.roomTypeTariffs.length})
      </h4>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <th className="py-2.5 px-3.5">Room Type</th>
              <th className="py-2.5 px-3.5 text-right">Room Rent</th>
              <th className="py-2.5 px-3.5 text-right">Mess / Dining</th>
              <th className="py-2.5 px-3.5 text-right">Laundry</th>
              <th className="py-2.5 px-3.5 text-right">Utility / AC</th>
              <th className="py-2.5 px-3.5 text-right">Deposit</th>
              <th className="py-2.5 px-3.5 text-right">Monthly Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {form.roomTypeTariffs.map((rt) => {
              const monthlyTotal =
                Number(rt.monthlyRoomRent || 0) +
                Number(rt.monthlyMessFee || 0) +
                Number(rt.monthlyLaundryFee || 0) +
                Number(rt.monthlyUtilityFee || 0);
              return (
                <tr key={rt.roomType} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-3.5">
                    <span className="px-2.5 py-0.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-extrabold text-xs">
                      {rt.roomType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-semibold">{formatMoney(rt.monthlyRoomRent, currency)}</td>
                  <td className="py-2.5 px-3.5 text-right font-semibold">{formatMoney(rt.monthlyMessFee, currency)}</td>
                  <td className="py-2.5 px-3.5 text-right text-slate-500">{formatMoney(rt.monthlyLaundryFee, currency)}</td>
                  <td className="py-2.5 px-3.5 text-right text-slate-500">{formatMoney(rt.monthlyUtilityFee, currency)}</td>
                  <td className="py-2.5 px-3.5 text-right text-indigo-600 dark:text-indigo-400 font-semibold">
                    {formatMoney(rt.cautionDepositOverride ?? form.cautionDeposit, currency)}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-black text-emerald-600 dark:text-emerald-400">
                    {formatMoney(monthlyTotal, currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

    {/* Room Overrides & Optional Add-ons */}
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
        <h5 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
          Specific Room Overrides ({form.roomOverrides.length})
        </h5>
        {!form.roomOverrides.length ? (
          <p className="text-xs text-slate-500">All rooms inherit their Room Type tariff.</p>
        ) : (
          <div className="space-y-1.5">
            {form.roomOverrides.map((ro, idx) => (
              <div
                key={`${ro.roomId}-${idx}`}
                className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs"
              >
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {[ro.block, `Room ${ro.roomNumber}`].filter(Boolean).join(' · ')} ({ro.roomType})
                </span>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Rent {formatMoney(ro.monthlyRoomRent, currency)} · Mess {formatMoney(ro.monthlyMessFee, currency)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
        <h5 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
          Optional Hostel Add-Ons ({form.customAddons.length})
        </h5>
        {!form.customAddons.length ? (
          <p className="text-xs text-slate-500">No optional hostel add-ons configured.</p>
        ) : (
          <div className="space-y-1.5">
            {form.customAddons.map((addon, idx) => (
              <div
                key={addon.id || idx}
                className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs"
              >
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  {addon.name || 'Unnamed Add-On'}
                </span>
                <span className="font-bold text-violet-600 dark:text-violet-400">
                  {formatMoney(addon.amount, currency)} · {addon.frequency}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

HostelFeesViewPane.propTypes = {
  hostel: PropTypes.object,
  form: PropTypes.object.isRequired,
  currency: PropTypes.string.isRequired,
  isReadOnly: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};

const HostelFeesTab = ({
  hostels,
  hostelConfigs,
  globalPolicies,
  isReadOnly,
  isSaving,
  onSaveHostel,
}) => {
  const currency = globalPolicies?.currencySymbol || '₹';
  const configsByHostel = useMemo(
    () => new Map((hostelConfigs || []).map((hc) => [String(hc.hostelId), hc])),
    [hostelConfigs]
  );

  const [selectedHostelId, setSelectedHostelId] = useState(
    hostels?.[0]?._id || hostels?.[0]?.id || ''
  );
  const [isEditing, setEditing] = useState(false);

  useEffect(() => {
    if (!selectedHostelId && hostels?.length) {
      setSelectedHostelId(hostels[0]._id || hostels[0].id);
    }
  }, [hostels, selectedHostelId]);

  const selectedHostel = useMemo(
    () => (hostels || []).find((h) => String(h._id || h.id) === String(selectedHostelId)) || null,
    [hostels, selectedHostelId]
  );

  const savedConfig = useMemo(() => {
    if (!selectedHostel) return null;
    return configsByHostel.get(String(selectedHostel._id || selectedHostel.id)) || null;
  }, [selectedHostel, configsByHostel]);

  const isConfigured = Boolean(savedConfig);

  const [form, setForm] = useState(() =>
    buildHostelForm(selectedHostel, savedConfig, globalPolicies)
  );

  useEffect(() => {
    if (!selectedHostel) return;
    setForm(buildHostelForm(selectedHostel, savedConfig, globalPolicies));
  }, [selectedHostel, savedConfig, globalPolicies]);

  const handleSelectHostel = (hId) => {
    setSelectedHostelId(hId);
    setEditing(false);
  };

  const handleCancelEdit = () => {
    setForm(buildHostelForm(selectedHostel, savedConfig, globalPolicies));
    setEditing(false);
  };

  const handleUpdateTariff = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      roomTypeTariffs: prev.roomTypeTariffs.map((t, i) => (i === idx ? { ...t, [key]: value } : t)),
    }));
  };

  const handleAddRoomOverride = () => {
    const rooms = selectedHostel?.rooms || [];
    const unused = rooms.find((r) => !form.roomOverrides.some((ro) => ro.roomId === String(r._id)));
    if (!unused) return;
    setForm((prev) => ({
      ...prev,
      roomOverrides: [
        ...prev.roomOverrides,
        {
          roomId: String(unused._id),
          block: unused.block || '',
          roomNumber: unused.number || '',
          roomType: unused.roomType || 'Normal',
          monthlyRoomRent: 0,
          monthlyMessFee: 0,
          notes: '',
        },
      ],
    }));
  };

  const handleAddAddon = () => {
    setForm((prev) => ({
      ...prev,
      customAddons: [
        ...prev.customAddons,
        { id: uid(), name: '', amount: 0, frequency: 'monthly', isOptional: true },
      ],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHostel) return;
    const ok = await onSaveHostel({
      hostelId: selectedHostel._id || selectedHostel.id,
      ...form,
    });
    if (ok !== false) {
      setEditing(false);
    }
  };

  if (!hostels?.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
        <Building2 size={32} className="mx-auto text-slate-400" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          No Hostels Created Yet
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Create your Boys, Girls, or Co-ed Hostels and rooms in the Hostel module first so you can configure hostel-wise and room-type fee plans here.
        </p>
      </div>
    );
  }

  const roomsList = selectedHostel?.rooms || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Hostel List */}
      <aside className="lg:col-span-3 space-y-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[var(--surface-2)]/50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Building2 size={14} className="text-orange-500" />
              Hostels ({hostels.length})
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              {hostelConfigs?.length || 0} configured
            </span>
          </div>
          <div className="space-y-1.5">
            {hostels.map((hostel) => {
              const hId = String(hostel._id || hostel.id);
              const saved = configsByHostel.get(hId);
              const isSelected = String(selectedHostelId) === hId;
              return (
                <button
                  key={hId}
                  type="button"
                  onClick={() => handleSelectHostel(hId)}
                  className={`w-full text-left rounded-xl px-3 py-2.5 border transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-orange-500/15 to-amber-500/10 border-orange-500/50 text-slate-900 dark:text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-orange-400/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{hostel.name}</span>
                    {saved ? (
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle size={13} className="text-amber-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {hostel.category?.toUpperCase() || 'HOSTEL'} · {hostel.roomCount || 0} rooms · {hostel.bedCount || 0} beds
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Hostel Pane: Not Configured / View Mode / Edit Mode */}
      <div className="lg:col-span-9">
        {!isEditing && !isConfigured && (
          <NotConfiguredCard
            icon={Building2}
            title={`${selectedHostel?.name || 'Hostel'} — Tariffs Not Configured`}
            description={`Set up room-type monthly tariffs, mess charges, caution deposits, transfer proration, and leave mess rebates for ${selectedHostel?.name}.`}
            highlights={[
              {
                icon: BedDouble,
                label: `${selectedHostel?.roomCount || 0} Rooms · ${selectedHostel?.bedCount || 0} Beds`,
              },
              {
                icon: Sparkles,
                label: `Room Types: ${(selectedHostel?.roomTypes || ['Normal', 'Premium']).join(', ')}`,
              },
            ]}
            actionLabel={`Configure ${selectedHostel?.name || 'Hostel'}`}
            isReadOnly={isReadOnly}
            onConfigure={() => setEditing(true)}
          />
        )}

        {!isEditing && isConfigured && (
          <HostelFeesViewPane
            hostel={selectedHostel}
            form={form}
            currency={currency}
            isReadOnly={isReadOnly}
            onEdit={() => setEditing(true)}
          />
        )}

        {isEditing && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-2xl border border-orange-500/30 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BedDouble size={17} className="text-orange-500" />
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {selectedHostel?.name} — Hostel &amp; Room-Type Fees
                    </h3>
                    <ConfigStatusBadge isConfigured={isConfigured} isEditing />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Configure room rent, mess charges, caution deposits (never re-charged on rollover), transfer proration, and leave mess rebates.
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
                    Save Hostel Config
                  </Button>
                </div>
              </div>

              {/* Hostel Global Lifecycle Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                    Mid-Month Join / Leave Proration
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
                    Room Upgrade / Transfer Policy
                  </label>
                  <SelectInput
                    value={form.transferAdjustmentPolicy}
                    onChange={(e) => setForm((p) => ({ ...p, transferAdjustmentPolicy: e.target.value }))}
                    className={inputCls}
                  >
                    {TRANSFER_POLICY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SelectInput>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    One-Time Security Deposit ({currency})
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={form.cautionDeposit}
                    onChange={(e) => setForm((p) => ({ ...p, cautionDeposit: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    One-Time Bedding / Admission Kit ({currency})
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={form.admissionKitFee}
                    onChange={(e) => setForm((p) => ({ ...p, admissionKitFee: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Due Day of Month (1–28)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    max="28"
                    value={form.dueDayOfMonth}
                    onChange={(e) => setForm((p) => ({ ...p, dueDayOfMonth: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Mess Rebate Rules */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Utensils size={14} className="text-emerald-500" />
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Mess Rebate for Approved Long Leaves
                    </span>
                  </div>
                  <SwitchInput
                    size="sm"
                    checked={Boolean(form.messRebateEnabled)}
                    onChange={(e) => setForm((p) => ({ ...p, messRebateEnabled: e.target.checked }))}
                  />
                </div>
                {form.messRebateEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Minimum Consecutive Approved Leave Days
                      </label>
                      <Input
                        type="number"
                        min="1"
                        max="60"
                        value={form.messRebateMinDays}
                        onChange={(e) => setForm((p) => ({ ...p, messRebateMinDays: Number(e.target.value) }))}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                        Rebate Credit Per Absent Day ({currency})
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={form.messRebatePerDay}
                        onChange={(e) => setForm((p) => ({ ...p, messRebatePerDay: Number(e.target.value) }))}
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Room-Type Tariffs */}
              <div className="space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  <Sparkles size={14} className="text-orange-500" />
                  Room-Type Monthly Tariffs ({form.roomTypeTariffs.length})
                </h4>
                <div className="space-y-2">
                  {form.roomTypeTariffs.map((rt, idx) => {
                    const monthlyTotal =
                      Number(rt.monthlyRoomRent || 0) +
                      Number(rt.monthlyMessFee || 0) +
                      Number(rt.monthlyLaundryFee || 0) +
                      Number(rt.monthlyUtilityFee || 0);

                    return (
                      <div
                        key={rt.roomType}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-extrabold text-xs">
                              {rt.roomType}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">
                              Monthly Total: <strong className="text-slate-900 dark:text-white">{formatMoney(monthlyTotal, currency)}</strong>
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                            <ShieldCheck size={11} />
                            Deposit: {formatMoney(rt.cautionDepositOverride ?? form.cautionDeposit, currency)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Room Rent ({currency})</label>
                            <Input
                              type="number"
                              min="0"
                              value={rt.monthlyRoomRent}
                              onChange={(e) => handleUpdateTariff(idx, 'monthlyRoomRent', Number(e.target.value))}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Mess / Dining ({currency})</label>
                            <Input
                              type="number"
                              min="0"
                              value={rt.monthlyMessFee}
                              onChange={(e) => handleUpdateTariff(idx, 'monthlyMessFee', Number(e.target.value))}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Laundry ({currency})</label>
                            <Input
                              type="number"
                              min="0"
                              value={rt.monthlyLaundryFee}
                              onChange={(e) => handleUpdateTariff(idx, 'monthlyLaundryFee', Number(e.target.value))}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Utility / AC ({currency})</label>
                            <Input
                              type="number"
                              min="0"
                              value={rt.monthlyUtilityFee}
                              onChange={(e) => handleUpdateTariff(idx, 'monthlyUtilityFee', Number(e.target.value))}
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">Deposit Override</label>
                            <Input
                              type="number"
                              min="0"
                              placeholder="Hostel default"
                              value={rt.cautionDepositOverride ?? ''}
                              onChange={(e) =>
                                handleUpdateTariff(
                                  idx,
                                  'cautionDepositOverride',
                                  e.target.value === '' ? null : Number(e.target.value)
                                )
                              }
                              className={inputCls}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Room Overrides & Hostel Optional Add-ons */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Specific Room Overrides ({form.roomOverrides.length})
                    </span>
                    {roomsList.length > form.roomOverrides.length && (
                      <Button type="button" size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddRoomOverride}>
                        Override Room
                      </Button>
                    )}
                  </div>
                  {!form.roomOverrides.length ? (
                    <p className="text-[11px] text-slate-500">All rooms inherit their Room Type tariff unless overridden here.</p>
                  ) : (
                    <div className="space-y-2">
                      {form.roomOverrides.map((ro, idx) => (
                        <div key={`${ro.roomId}-${idx}`} className="grid grid-cols-4 gap-2 items-center">
                          <SelectInput
                            value={ro.roomId}
                            onChange={(e) => {
                              const rm = roomsList.find((r) => String(r._id) === e.target.value);
                              setForm((p) => ({
                                ...p,
                                roomOverrides: p.roomOverrides.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        roomId: e.target.value,
                                        block: rm?.block || '',
                                        roomNumber: rm?.number || '',
                                        roomType: rm?.roomType || 'Normal',
                                      }
                                    : row
                                ),
                              }));
                            }}
                            className={inputCls}
                          >
                            {roomsList.map((r) => (
                              <option key={r._id} value={r._id}>
                                {[r.block, `Room ${r.number}`].filter(Boolean).join(' · ')} ({r.roomType})
                              </option>
                            ))}
                          </SelectInput>
                          <Input
                            type="number"
                            min="0"
                            placeholder="Rent"
                            value={ro.monthlyRoomRent}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                roomOverrides: p.roomOverrides.map((row, i) =>
                                  i === idx ? { ...row, monthlyRoomRent: Number(e.target.value) } : row
                                ),
                              }))
                            }
                            className={inputCls}
                          />
                          <Input
                            type="number"
                            min="0"
                            placeholder="Mess"
                            value={ro.monthlyMessFee}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                roomOverrides: p.roomOverrides.map((row, i) =>
                                  i === idx ? { ...row, monthlyMessFee: Number(e.target.value) } : row
                                ),
                              }))
                            }
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                roomOverrides: p.roomOverrides.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 justify-self-end cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Optional Hostel Add-Ons ({form.customAddons.length})
                    </span>
                    <Button type="button" size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddAddon}>
                      Add Facility Fee
                    </Button>
                  </div>
                  {!form.customAddons.length ? (
                    <p className="text-[11px] text-slate-500">Add optional hostel extras like Special Diet, Cooler Charge, or Gym Access.</p>
                  ) : (
                    <div className="space-y-2">
                      {form.customAddons.map((addon, idx) => (
                        <div key={addon.id || idx} className="grid grid-cols-4 gap-2 items-center">
                          <Input
                            placeholder="Add-on name"
                            value={addon.name}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                customAddons: p.customAddons.map((a, i) =>
                                  i === idx ? { ...a, name: e.target.value } : a
                                ),
                              }))
                            }
                            className={inputCls}
                          />
                          <Input
                            type="number"
                            min="0"
                            placeholder="Amount"
                            value={addon.amount}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                customAddons: p.customAddons.map((a, i) =>
                                  i === idx ? { ...a, amount: Number(e.target.value) } : a
                                ),
                              }))
                            }
                            className={inputCls}
                          />
                          <SelectInput
                            value={addon.frequency}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                customAddons: p.customAddons.map((a, i) =>
                                  i === idx ? { ...a, frequency: e.target.value } : a
                                ),
                              }))
                            }
                            className={inputCls}
                          >
                            <option value="monthly">Monthly</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="annual">Annual</option>
                            <option value="one_time">One-Time</option>
                          </SelectInput>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                customAddons: p.customAddons.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 justify-self-end cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

HostelFeesTab.propTypes = {
  hostels: PropTypes.array,
  hostelConfigs: PropTypes.array,
  globalPolicies: PropTypes.object,
  isReadOnly: PropTypes.bool,
  isSaving: PropTypes.bool,
  onSaveHostel: PropTypes.func.isRequired,
};

export default HostelFeesTab;
