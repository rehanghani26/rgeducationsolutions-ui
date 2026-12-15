import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { Input, SelectInput, SwitchInput } from '../../../components/ui/FormControls.jsx';
import { formatClassLabel } from '../../../constants/index.js';
import {
  ConfigStatusBadge,
  NotConfiguredCard,
  ViewEditSwitch,
  ViewInfoTile,
} from './ConfigPrimitives.jsx';
import {
  ADMISSION_SCOPE_OPTIONS,
  BILLING_CYCLE_OPTIONS,
  CLASS_FREQUENCY_OPTIONS,
  LATE_FEE_POLICY_OPTIONS,
  MONTH_PILLS,
  SCHOLAR_SCOPE_OPTIONS,
  calculateAnnualizedItems,
  formatMoney,
  formatMonthsList,
  optionLabel,
  ordinalDay,
} from './paymentConfigUtils.js';

const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none';

const buildDefaultItems = (feeHeads = []) => {
  const byCode = new Map(feeHeads.map((h) => [String(h.code || '').toUpperCase(), h]));
  const defaults = [
    { code: 'TUITION', frequency: 'quarterly', admissionScope: 'all' },
    { code: 'ADMISSION', frequency: 'one_time', admissionScope: 'new_only' },
    { code: 'ANNUAL_DEV', frequency: 'annual', admissionScope: 'all' },
  ];
  return defaults
    .map((entry) => {
      const head = byCode.get(entry.code);
      if (!head) return null;
      return {
        feeHeadId: head._id || head.id,
        feeHeadCode: head.code,
        feeHeadName: head.name,
        category: head.category,
        amount: head.defaultAmount || 0,
        frequency: entry.frequency,
        applicableMonths: [],
        dueDayOfMonth: 10,
        customDueDates: [],
        admissionScope: entry.admissionScope,
        scholarScope: 'all',
        streamOrCategory: '',
        isMandatory: true,
        isRefundable: Boolean(head.isRefundable),
        taxRate: head.taxRate || 0,
        notes: '',
      };
    })
    .filter(Boolean);
};

const buildFormFromStructure = (existing, classLabel, availableHeads, globalPolicies) => {
  if (existing) {
    return {
      displayName: existing.displayName || `${classLabel} Fee Structure`,
      billingCycle: existing.billingCycle || globalPolicies?.feePaymentCycle || 'Quarterly',
      dueDayOfMonth: existing.dueDayOfMonth ?? 10,
      graceDays: existing.graceDays ?? globalPolicies?.invoiceGraceDays ?? 7,
      lateFineOverride: existing.lateFineOverride
        ? { ...existing.lateFineOverride }
        : { enabled: false, policy: 'Flat Fee', amount: 0, maxCapAmount: 1000 },
      items: (existing.items || []).map((it) => ({ ...it })),
      notes: existing.notes || '',
    };
  }
  return {
    displayName: `${classLabel} Fee Structure`,
    billingCycle: globalPolicies?.feePaymentCycle || 'Quarterly',
    dueDayOfMonth: 10,
    graceDays: globalPolicies?.invoiceGraceDays ?? 7,
    lateFineOverride: { enabled: false, policy: 'Flat Fee', amount: 0, maxCapAmount: 1000 },
    items: buildDefaultItems(availableHeads),
    notes: '',
  };
};

const SchoolFeesViewPane = ({
  classLabel,
  form,
  currency,
  globalPolicies,
  totals,
  isReadOnly,
  onEdit,
  onOpenClone,
}) => {
  const lateRuleText = form.lateFineOverride?.enabled
    ? `${form.lateFineOverride.policy} (${form.lateFineOverride.amount})`
    : `${globalPolicies?.lateFeePolicy || 'Flat Fee'} (Global)`;

  const lateRuleHint = form.lateFineOverride?.enabled
    ? `Custom cap ${formatMoney(form.lateFineOverride.maxCapAmount, currency)}`
    : 'Inherits global fine settings';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-2 rounded-xl bg-orange-500/10 text-orange-500">
              <BookOpenCheck size={17} />
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {classLabel} — Fee Structure
            </h3>
            <ConfigStatusBadge isConfigured isEditing={false} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {optionLabel(BILLING_CYCLE_OPTIONS, form.billingCycle)} · Due {ordinalDay(form.dueDayOfMonth)} · {form.graceDays} day(s) grace
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isReadOnly && (
            <Button type="button" size="sm" variant="outline" icon={<Copy size={13} />} onClick={onOpenClone}>
              Apply to Other Classes
            </Button>
          )}
          <ViewEditSwitch isEditing={false} isReadOnly={isReadOnly} onView={() => {}} onEdit={onEdit} />
        </div>
      </div>

      {/* Annual Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ViewInfoTile
          icon={UserPlus}
          label="New Admission Annual Total"
          value={formatMoney(totals.newAdmissionTotal, currency)}
          hint="Includes admission & one-time fees"
          tone="orange"
        />
        <ViewInfoTile
          icon={Users}
          label="Promoted / Existing Total"
          value={formatMoney(totals.existingStudentTotal, currency)}
          hint="Recurring charges for existing students"
          tone="emerald"
        />
        <ViewInfoTile
          icon={Layers}
          label="Combined Structure Value"
          value={formatMoney(totals.annualizedTotal, currency)}
          hint={`${form.items.length} fee head(s) configured`}
          tone="indigo"
        />
      </div>

      {/* Billing & Policy Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <ViewInfoTile
          icon={Calendar}
          label="Billing Cycle"
          value={optionLabel(BILLING_CYCLE_OPTIONS, form.billingCycle)}
        />
        <ViewInfoTile
          icon={Clock}
          label="Due Date"
          value={`${ordinalDay(form.dueDayOfMonth)} of cycle`}
        />
        <ViewInfoTile
          icon={ShieldCheck}
          label="Class Grace Days"
          value={`${form.graceDays} day(s)`}
        />
        <ViewInfoTile
          icon={Sparkles}
          label="Late Fine Rule"
          value={lateRuleText}
          hint={lateRuleHint}
        />
      </div>

      {/* Fee Breakdown Table */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
            <Sparkles size={14} className="text-orange-500" />
            Configured Fee Components ({form.items.length})
          </h4>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-3.5">Fee Component</th>
                <th className="py-2.5 px-3.5">Frequency & Schedule</th>
                <th className="py-2.5 px-3.5">Student Applicability</th>
                <th className="py-2.5 px-3.5 text-right">Amount</th>
                <th className="py-2.5 px-3.5 text-right">Annualized</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {form.items.map((item, idx) => {
                const annualized = calculateAnnualizedItems([item]);
                return (
                  <tr
                    key={`${item.feeHeadCode}-${idx}`}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition"
                  >
                    <td className="py-3 px-3.5 align-top">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.feeHeadName || item.feeHeadCode}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-mono text-slate-400">{item.feeHeadCode}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                            item.isMandatory !== false
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {item.isMandatory !== false ? 'Mandatory' : 'Optional'}
                        </span>
                        {item.isRefundable && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                            Refundable
                          </span>
                        )}
                        {Number(item.taxRate) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-600">
                            GST {item.taxRate}%
                          </span>
                        )}
                        {item.streamOrCategory && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            Stream: {item.streamOrCategory}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3.5 align-top">
                      <span className="inline-flex px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        {optionLabel(CLASS_FREQUENCY_OPTIONS, item.frequency)}
                      </span>
                      {item.frequency === 'monthly' && (
                        <p className="text-[10px] text-slate-500 mt-1">
                          {formatMonthsList(item.applicableMonths)}
                        </p>
                      )}
                      {item.frequency === 'custom' && item.customDueDates?.length > 0 && (
                        <p className="text-[10px] text-slate-500 mt-1">
                          {item.customDueDates.join(', ')}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3.5 align-top text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="font-semibold">
                        {optionLabel(ADMISSION_SCOPE_OPTIONS, item.admissionScope || 'all')}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {optionLabel(SCHOLAR_SCOPE_OPTIONS, item.scholarScope || 'all')}
                      </div>
                    </td>

                    <td className="py-3 px-3.5 align-top text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatMoney(item.amount, currency)}
                    </td>

                    <td className="py-3 px-3.5 align-top text-right font-extrabold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {formatMoney(annualized, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50/90 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 font-extrabold">
                <td colSpan={4} className="py-2.5 px-3.5 text-right text-xs text-slate-600 dark:text-slate-300">
                  Combined Annual Structure Total
                </td>
                <td className="py-2.5 px-3.5 text-right text-sm text-orange-600 dark:text-orange-400">
                  {formatMoney(totals.annualizedTotal, currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {form.notes && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
          <FileText size={14} className="text-orange-500 shrink-0 mt-0.5" />
          <span>{form.notes}</span>
        </div>
      )}
    </div>
  );
};

SchoolFeesViewPane.propTypes = {
  classLabel: PropTypes.string.isRequired,
  form: PropTypes.object.isRequired,
  currency: PropTypes.string.isRequired,
  globalPolicies: PropTypes.object,
  totals: PropTypes.object.isRequired,
  isReadOnly: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
  onOpenClone: PropTypes.func.isRequired,
};

const SchoolFeesTab = ({
  classes,
  classStructures,
  feeHeads,
  globalPolicies,
  isReadOnly,
  isSaving,
  onSaveClass,
  onBulkApply,
}) => {
  const currency = globalPolicies?.currencySymbol || '₹';
  const structuresByClass = useMemo(
    () => new Map((classStructures || []).map((s) => [s.className, s])),
    [classStructures]
  );

  const classList = useMemo(
    () =>
      (classes || [])
        .map((c) => {
          const name = typeof c === 'string' ? c : c.name;
          const label = (typeof c === 'object' && c?.label) || formatClassLabel(name);
          return name ? { name, label } : null;
        })
        .filter(Boolean),
    [classes]
  );

  const labelForClass = useMemo(
    () => (name) => classList.find((c) => c.name === name)?.label || formatClassLabel(name),
    [classList]
  );

  const [selectedClass, setSelectedClass] = useState(classList[0]?.name || '');
  const [isEditing, setEditing] = useState(false);
  const [isCloneOpen, setCloneOpen] = useState(false);
  const [targetClasses, setTargetClasses] = useState([]);

  const availableHeads = useMemo(
    () =>
      (feeHeads || []).filter(
        (h) => h.isActive !== false && !['hostel', 'transport'].includes(h.category)
      ),
    [feeHeads]
  );

  const [form, setForm] = useState({
    displayName: '',
    billingCycle: globalPolicies?.feePaymentCycle || 'Quarterly',
    dueDayOfMonth: 10,
    graceDays: globalPolicies?.invoiceGraceDays ?? 7,
    lateFineOverride: { enabled: false, policy: 'Flat Fee', amount: 0, maxCapAmount: 1000 },
    items: [],
    notes: '',
  });

  useEffect(() => {
    if (!selectedClass && classList.length) {
      setSelectedClass(classList[0].name);
    }
  }, [classList, selectedClass]);

  const savedStructure = structuresByClass.get(selectedClass) || null;
  const isConfigured = Boolean(savedStructure);

  useEffect(() => {
    if (!selectedClass) return;
    setForm(
      buildFormFromStructure(
        savedStructure,
        labelForClass(selectedClass),
        availableHeads,
        globalPolicies
      )
    );
  }, [selectedClass, savedStructure, availableHeads, globalPolicies, labelForClass]);

  const handleSelectClass = (cls) => {
    setSelectedClass(cls);
    setEditing(false);
  };

  const handleCancelEdit = () => {
    setForm(
      buildFormFromStructure(
        savedStructure,
        labelForClass(selectedClass),
        availableHeads,
        globalPolicies
      )
    );
    setEditing(false);
  };

  const annualizedTotal = useMemo(() => calculateAnnualizedItems(form.items), [form.items]);
  const newAdmissionTotal = useMemo(
    () => calculateAnnualizedItems(form.items.filter((it) => it.admissionScope !== 'existing_only')),
    [form.items]
  );
  const existingStudentTotal = useMemo(
    () => calculateAnnualizedItems(form.items.filter((it) => it.admissionScope !== 'new_only')),
    [form.items]
  );

  const handleAddRow = () => {
    const unused =
      availableHeads.find((h) => !form.items.some((it) => it.feeHeadCode === h.code)) ||
      availableHeads[0];
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          feeHeadId: unused?._id || unused?.id || '',
          feeHeadCode: unused?.code || '',
          feeHeadName: unused?.name || '',
          category: unused?.category || 'academic',
          amount: unused?.defaultAmount || 0,
          frequency:
            unused?.defaultFrequency && unused.defaultFrequency !== 'on_demand'
              ? unused.defaultFrequency
              : 'quarterly',
          applicableMonths: [],
          dueDayOfMonth: prev.dueDayOfMonth || 10,
          customDueDates: [],
          admissionScope: unused?.code === 'ADMISSION' ? 'new_only' : 'all',
          scholarScope: 'all',
          streamOrCategory: '',
          isMandatory: !unused?.isOptional,
          isRefundable: Boolean(unused?.isRefundable),
          taxRate: unused?.taxRate || 0,
          notes: '',
        },
      ],
    }));
  };

  const handleSelectHead = (idx, headId) => {
    const head = availableHeads.find((h) => String(h._id || h.id) === String(headId));
    if (!head) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === idx
          ? {
              ...item,
              feeHeadId: head._id || head.id,
              feeHeadCode: head.code,
              feeHeadName: head.name,
              category: head.category,
              amount: Number(item.amount) > 0 ? item.amount : head.defaultAmount || 0,
              isRefundable: Boolean(head.isRefundable),
              taxRate: head.taxRate || 0,
            }
          : item
      ),
    }));
  };

  const handleUpdateItem = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, [key]: value } : item)),
    }));
  };

  const handleToggleMonth = (idx, monthNum) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => {
        if (i !== idx) return item;
        const current = item.applicableMonths || [];
        const exists = current.includes(monthNum);
        return {
          ...item,
          applicableMonths: exists
            ? current.filter((m) => m !== monthNum)
            : [...current, monthNum].sort((a, b) => a - b),
        };
      }),
    }));
  };

  const handleRemoveItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const ok = await onSaveClass({ className: selectedClass, ...form });
    if (ok !== false) {
      setEditing(false);
    }
  };

  const handleOpenClone = () => {
    setTargetClasses(classList.map((c) => c.name).filter((c) => c !== selectedClass));
    setCloneOpen(true);
  };

  const handleToggleTargetClass = (cls) => {
    setTargetClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const handleConfirmClone = async () => {
    const ok = await onBulkApply({
      targetClassNames: targetClasses,
      billingCycle: form.billingCycle,
      dueDayOfMonth: form.dueDayOfMonth,
      graceDays: form.graceDays,
      items: form.items,
      notes: form.notes,
    });
    if (ok !== false) {
      setCloneOpen(false);
    }
  };

  if (!classList.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
        <GraduationCap size={32} className="mx-auto text-slate-400" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          No School Classes Configured Yet
        </p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Configure your school&apos;s class range in Academic Session settings first so every active class loads here automatically.
        </p>
      </div>
    );
  }

  const selectedLabel = labelForClass(selectedClass);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Class Selector */}
      <aside className="lg:col-span-3 space-y-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[var(--surface-2)]/50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Layers size={14} className="text-orange-500" />
              Classes ({classList.length})
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              {classStructures?.length || 0} configured
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5 max-h-[540px] overflow-y-auto pr-0.5">
            {classList.map(({ name: cls, label: clsLabel }) => {
              const saved = structuresByClass.get(cls);
              const isSelected = selectedClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => handleSelectClass(cls)}
                  className={`w-full text-left rounded-xl px-3 py-2.5 border transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-orange-500/15 to-amber-500/10 border-orange-500/50 text-slate-900 dark:text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-orange-400/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{clsLabel}</span>
                    {saved ? (
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle size={13} className="text-amber-500 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5">
                    <span>{saved ? `${saved.items?.length || 0} heads` : 'Not configured'}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      {saved ? formatMoney(saved.annualizedTotal, currency) : 'Setup needed'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Class Pane: Not Configured / View Mode / Edit Mode */}
      <div className="lg:col-span-9">
        {!isEditing && !isConfigured && (
          <NotConfiguredCard
            icon={GraduationCap}
            title={`${selectedLabel} — Fee Structure Not Configured`}
            description={`No fee structure has been saved for ${selectedLabel} yet. Click Configure to set up tuition, admission fees, billing schedule, and grace rules.`}
            highlights={[
              {
                icon: Calendar,
                label: `Default Cycle: ${globalPolicies?.feePaymentCycle || 'Quarterly'}`,
              },
              {
                icon: ShieldCheck,
                label: `Grace Period: ${globalPolicies?.invoiceGraceDays ?? 7} days`,
              },
            ]}
            actionLabel={`Configure ${selectedLabel}`}
            isReadOnly={isReadOnly}
            onConfigure={() => setEditing(true)}
          />
        )}

        {!isEditing && isConfigured && (
          <SchoolFeesViewPane
            classLabel={selectedLabel}
            form={form}
            currency={currency}
            globalPolicies={globalPolicies}
            totals={{ newAdmissionTotal, existingStudentTotal, annualizedTotal }}
            isReadOnly={isReadOnly}
            onEdit={() => setEditing(true)}
            onOpenClone={handleOpenClone}
          />
        )}

        {isEditing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-2xl border border-orange-500/30 dark:border-orange-500/30 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <BookOpenCheck size={17} className="text-orange-500" />
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {selectedLabel} — Class Fee Configuration
                    </h3>
                    <ConfigStatusBadge isConfigured={isConfigured} isEditing />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Configure fee heads, installment frequency, admission scope (new vs. existing), and refundable deposits.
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
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    icon={<Copy size={13} />}
                    disabled={isSaving}
                    onClick={handleOpenClone}
                  >
                    Apply to Other Classes
                  </Button>
                  <Button type="submit" size="sm" variant="primary" icon={<Save size={13} />} loading={isSaving}>
                    Save {selectedLabel}
                  </Button>
                </div>
              </div>

              {/* Live Summary Totals Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ViewInfoTile
                  icon={UserPlus}
                  label="New Admission Annual Total"
                  value={formatMoney(newAdmissionTotal, currency)}
                  tone="slate"
                />
                <ViewInfoTile
                  icon={Users}
                  label="Promoted / Existing Annual Total"
                  value={formatMoney(existingStudentTotal, currency)}
                  tone="emerald"
                />
                <ViewInfoTile
                  icon={Layers}
                  label="Combined Structure Value"
                  value={formatMoney(annualizedTotal, currency)}
                  tone="indigo"
                />
              </div>

              {/* Class Billing Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Default Class Billing Cycle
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
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Class Grace Days
                  </label>
                  <Input
                    type="number"
                    min="0"
                    max="90"
                    value={form.graceDays}
                    onChange={(e) => setForm((p) => ({ ...p, graceDays: Number(e.target.value) }))}
                    className={inputCls}
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2">
                  <div>
                    <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">Override Late Fine</p>
                    <p className="text-[10px] text-slate-500">Custom rule for {selectedLabel}</p>
                  </div>
                  <SwitchInput
                    size="sm"
                    checked={Boolean(form.lateFineOverride?.enabled)}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        lateFineOverride: { ...p.lateFineOverride, enabled: e.target.checked },
                      }))
                    }
                  />
                </div>
              </div>

              {form.lateFineOverride?.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Class Fine Policy
                    </label>
                    <SelectInput
                      value={form.lateFineOverride.policy}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          lateFineOverride: { ...p.lateFineOverride, policy: e.target.value },
                        }))
                      }
                      className={inputCls}
                    >
                      {LATE_FEE_POLICY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Fine Amount / %
                    </label>
                    <Input
                      type="number"
                      min="0"
                      value={form.lateFineOverride.amount}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          lateFineOverride: { ...p.lateFineOverride, amount: Number(e.target.value) },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Max Fine Cap ({currency})
                    </label>
                    <Input
                      type="number"
                      min="0"
                      value={form.lateFineOverride.maxCapAmount}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          lateFineOverride: { ...p.lateFineOverride, maxCapAmount: Number(e.target.value) },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              {/* Fee Heads Rows */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                    <Sparkles size={14} className="text-orange-500" />
                    Fee Components ({form.items.length})
                  </h4>
                  <Button type="button" size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddRow}>
                    Add Fee Head
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {form.items.map((item, idx) => (
                    <div
                      key={`${item.feeHeadCode}-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
                        <div className="lg:col-span-2">
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Fee Head
                          </label>
                          <SelectInput
                            value={item.feeHeadId || ''}
                            onChange={(e) => handleSelectHead(idx, e.target.value)}
                            className={inputCls}
                          >
                            <option value="">-- Select Fee Head --</option>
                            {availableHeads.map((h) => (
                              <option key={h._id || h.id} value={h._id || h.id}>
                                {h.name} ({h.code})
                              </option>
                            ))}
                          </SelectInput>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Amount ({currency})
                          </label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.amount}
                            onChange={(e) => handleUpdateItem(idx, 'amount', Number(e.target.value))}
                            className={inputCls}
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Frequency
                          </label>
                          <SelectInput
                            value={item.frequency}
                            onChange={(e) => handleUpdateItem(idx, 'frequency', e.target.value)}
                            className={inputCls}
                          >
                            {CLASS_FREQUENCY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </SelectInput>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Admission Scope
                          </label>
                          <SelectInput
                            value={item.admissionScope || 'all'}
                            onChange={(e) => handleUpdateItem(idx, 'admissionScope', e.target.value)}
                            className={inputCls}
                          >
                            {ADMISSION_SCOPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </SelectInput>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                              Student Type
                            </label>
                            <SelectInput
                              value={item.scholarScope || 'all'}
                              onChange={(e) => handleUpdateItem(idx, 'scholarScope', e.target.value)}
                              className={inputCls}
                            >
                              {SCHOLAR_SCOPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </SelectInput>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            disabled={form.items.length <= 1}
                            className="p-2 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                            title="Remove fee head"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Secondary metadata row */}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-500">Stream / Group:</span>
                          <input
                            type="text"
                            placeholder="All (or Science / Arts)"
                            value={item.streamOrCategory || ''}
                            onChange={(e) => handleUpdateItem(idx, 'streamOrCategory', e.target.value)}
                            className="w-36 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px]"
                          />
                        </div>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.isMandatory !== false}
                            onChange={(e) => handleUpdateItem(idx, 'isMandatory', e.target.checked)}
                          />
                          <span className="font-semibold text-slate-700 dark:text-slate-200">Mandatory</span>
                        </label>
                        {item.isRefundable && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold text-[10px]">
                            <ShieldCheck size={11} />
                            Refundable Deposit
                          </span>
                        )}
                        {Number(item.taxRate) > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-bold text-[10px]">
                            GST {item.taxRate}%
                          </span>
                        )}
                      </div>

                      {item.frequency === 'monthly' && (
                        <div className="flex flex-wrap items-center gap-1 pt-1">
                          <span className="text-[10px] font-bold text-slate-500 mr-1">
                            Charge Months (empty = all 12):
                          </span>
                          {MONTH_PILLS.map((m) => {
                            const active = (item.applicableMonths || []).includes(m.value);
                            return (
                              <button
                                key={m.value}
                                type="button"
                                onClick={() => handleToggleMonth(idx, m.value)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                                  active
                                    ? 'bg-orange-500 text-white border-orange-500'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                                }`}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {item.frequency === 'custom' && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                            <Calendar size={11} />
                            Custom Due Dates (comma-separated YYYY-MM-DD):
                          </span>
                          <input
                            type="text"
                            placeholder="2026-04-15, 2026-09-15"
                            value={(item.customDueDates || []).join(', ')}
                            onChange={(e) =>
                              handleUpdateItem(
                                idx,
                                'customDueDates',
                                e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                              )
                            }
                            className="flex-1 min-w-[220px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-[11px]"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Bulk Clone Modal */}
      <Modal
        open={isCloneOpen}
        onClose={() => setCloneOpen(false)}
        title={`Apply ${selectedLabel} Fee Structure to Other Classes`}
        size="md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">
            Select target classes that should receive the exact same fee heads, frequencies, and amounts currently configured for <strong>{selectedLabel}</strong>.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
            {classList
              .filter((c) => c.name !== selectedClass)
              .map(({ name: cls, label: clsLabel }) => (
                <label
                  key={cls}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 cursor-pointer hover:border-orange-400"
                >
                  <input
                    type="checkbox"
                    checked={targetClasses.includes(cls)}
                    onChange={() => handleToggleTargetClass(cls)}
                  />
                  <span className="font-bold">{clsLabel}</span>
                </label>
              ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCloneOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              icon={<Copy size={13} />}
              disabled={!targetClasses.length}
              loading={isSaving}
              onClick={handleConfirmClone}
            >
              Apply to {targetClasses.length} Class(es)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

SchoolFeesTab.propTypes = {
  classes: PropTypes.array,
  classStructures: PropTypes.array,
  feeHeads: PropTypes.array,
  globalPolicies: PropTypes.object,
  isReadOnly: PropTypes.bool,
  isSaving: PropTypes.bool,
  onSaveClass: PropTypes.func.isRequired,
  onBulkApply: PropTypes.func.isRequired,
};

export default SchoolFeesTab;
