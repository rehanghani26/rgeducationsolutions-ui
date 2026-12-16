import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Clock3,
  FileCheck2,
  IndianRupee,
  Percent,
  Plus,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { Input, SelectInput, SwitchInput } from '../../../components/ui/FormControls.jsx';
import {
  ALLOCATION_BUCKET_LABELS,
  BILLING_CYCLE_OPTIONS,
  LATE_FEE_POLICY_OPTIONS,
  PRORATION_OPTIONS,
} from './paymentConfigUtils.js';

const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none';

const labelCls = 'block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1';

const GlobalPoliciesModal = ({ open, onClose, policies, onSave, isSaving }) => {
  const [form, setForm] = useState(policies || {});

  useEffect(() => {
    if (open && policies) {
      setForm({
        ...policies,
        lateFeeSlabs: Array.isArray(policies.lateFeeSlabs) ? [...policies.lateFeeSlabs] : [],
        paymentAllocationOrder: Array.isArray(policies.paymentAllocationOrder)
          ? [...policies.paymentAllocationOrder]
          : Object.keys(ALLOCATION_BUCKET_LABELS),
        reminderChannels: {
          inApp: policies.reminderChannels?.inApp ?? true,
          email: policies.reminderChannels?.email ?? true,
          sms: policies.reminderChannels?.sms ?? false,
          push: policies.reminderChannels?.push ?? true,
        },
      });
    }
  }, [open, policies]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateChannel = (channel, checked) => {
    setForm((prev) => ({
      ...prev,
      reminderChannels: { ...(prev.reminderChannels || {}), [channel]: checked },
    }));
  };

  const handleMoveBucket = (index, delta) => {
    setForm((prev) => {
      const next = [...(prev.paymentAllocationOrder || [])];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, paymentAllocationOrder: next };
    });
  };

  const handleAddSlab = () => {
    setForm((prev) => {
      const slabs = prev.lateFeeSlabs || [];
      const last = slabs[slabs.length - 1];
      const nextStart = last?.toDay ? Number(last.toDay) + 1 : 1;
      return {
        ...prev,
        lateFeeSlabs: [...slabs, { fromDay: nextStart, toDay: nextStart + 14, amount: 100, type: 'flat' }],
      };
    });
  };

  const handleUpdateSlab = (index, key, val) => {
    setForm((prev) => ({
      ...prev,
      lateFeeSlabs: (prev.lateFeeSlabs || []).map((slab, idx) =>
        idx === index ? { ...slab, [key]: val } : slab
      ),
    }));
  };

  const handleRemoveSlab = (index) => {
    setForm((prev) => ({
      ...prev,
      lateFeeSlabs: (prev.lateFeeSlabs || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, currency: 'INR', currencySymbol: '₹' });
  };

  return (
    <Modal open={open} onClose={isSaving ? undefined : onClose} title="Global Payment & Billing Policies" size="xl">
      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Currency, Billing Cycle & Prefixes */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
          <h4 className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100 text-xs">
            <IndianRupee size={15} className="text-orange-500" />
            INR Currency, Cycle &amp; Document Numbering
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Currency</label>
              <div className="h-[34px] flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/70 px-3 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                <span className="text-orange-600 dark:text-orange-400">₹</span>
                <span>Indian Rupee (INR)</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>Default Payment Cycle</label>
              <SelectInput
                value={form.feePaymentCycle || 'Quarterly'}
                onChange={(e) => updateField('feePaymentCycle', e.target.value)}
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
              <label className={labelCls}>Invoice Prefix</label>
              <Input
                value={form.invoicePrefix || 'INV'}
                onChange={(e) => updateField('invoicePrefix', e.target.value.toUpperCase())}
                maxLength={12}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Receipt Prefix</label>
              <Input
                value={form.receiptPrefix || 'RCPT'}
                onChange={(e) => updateField('receiptPrefix', e.target.value.toUpperCase())}
                maxLength={12}
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className={labelCls}>Invoice Consolidation Mode</label>
              <SelectInput
                value={form.invoiceConsolidationMode || 'consolidated_period'}
                onChange={(e) => updateField('invoiceConsolidationMode', e.target.value)}
                className={inputCls}
              >
                <option value="consolidated_period">Single Consolidated Period Challan (School + Hostel + Transport)</option>
                <option value="separate_by_service">Separate Invoices per Service (Academic / Hostel / Transport)</option>
              </SelectInput>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">Allow Installment & Partial Payment</p>
                <p className="text-[11px] text-slate-500">Parents can pay dues across installments or partial tenders.</p>
              </div>
              <SwitchInput
                size="sm"
                checked={Boolean(form.allowPartialPayment ?? form.enableInstallmentPayment)}
                onChange={(e) => {
                  updateField('allowPartialPayment', e.target.checked);
                  updateField('enableInstallmentPayment', e.target.checked);
                }}
              />
            </div>
          </div>
          <label className="block text-xs font-semibold">
            School payment instructions
            <textarea maxLength={500} rows={3} className={inputCls} placeholder="School UPI ID, bank details or counter hours"
              value={form.feePaymentInstructions || ''} onChange={(event) => updateField('feePaymentInstructions', event.target.value)} />
          </label>
        </section>

        {/* Late Fine Engine & Safety Caps */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
          <h4 className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100 text-xs">
            <Percent size={15} className="text-rose-500" />
            Late Payment Fine Engine & Caps
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className={labelCls}>Grace Period (Days)</label>
              <Input
                type="number"
                min="0"
                max="90"
                value={form.invoiceGraceDays ?? 7}
                onChange={(e) => updateField('invoiceGraceDays', Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Late Fine Policy</label>
              <SelectInput
                value={form.lateFeePolicy || 'Flat Fee'}
                onChange={(e) => updateField('lateFeePolicy', e.target.value)}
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
              <label className={labelCls}>
                {form.lateFeePolicy === 'Percentage' ? 'Fine Rate (%)' : 'Fine Amount (₹)'}
              </label>
              <Input
                type="number"
                min="0"
                step="0.5"
                disabled={form.lateFeePolicy === 'None' || form.lateFeePolicy === 'Slab Based'}
                value={form.lateFeeAmount ?? 50}
                onChange={(e) => updateField('lateFeeAmount', Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Max Fine Cap (₹)</label>
              <Input
                type="number"
                min="0"
                value={form.lateFeeMaxCap ?? 1000}
                onChange={(e) => updateField('lateFeeMaxCap', Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Cheque Bounce Penalty</label>
              <Input
                type="number"
                min="0"
                value={form.chequeBouncePenalty ?? 500}
                onChange={(e) => updateField('chequeBouncePenalty', Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          {form.lateFeePolicy === 'Slab Based' && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Overdue Day Slabs</span>
                <Button size="xs" variant="outline" icon={<Plus size={12} />} onClick={handleAddSlab}>
                  Add Day Slab
                </Button>
              </div>
              {(form.lateFeeSlabs || []).map((slab, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <Input
                    type="number"
                    min="1"
                    placeholder="From day"
                    value={slab.fromDay}
                    onChange={(e) => handleUpdateSlab(idx, 'fromDay', Number(e.target.value))}
                    className={inputCls}
                  />
                  <Input
                    type="number"
                    min="1"
                    placeholder="To day (blank = open)"
                    value={slab.toDay ?? ''}
                    onChange={(e) => handleUpdateSlab(idx, 'toDay', e.target.value === '' ? null : Number(e.target.value))}
                    className={inputCls}
                  />
                  <SelectInput
                    value={slab.type || 'flat'}
                    onChange={(e) => handleUpdateSlab(idx, 'type', e.target.value)}
                    className={inputCls}
                  >
                    <option value="flat">Flat Amount</option>
                    <option value="percentage">% of Overdue</option>
                  </SelectInput>
                  <Input
                    type="number"
                    min="0"
                    placeholder="Value"
                    value={slab.amount}
                    onChange={(e) => handleUpdateSlab(idx, 'amount', Number(e.target.value))}
                    className={inputCls}
                  />
                  <Button size="xs" variant="outline-danger" icon={<Trash2 size={12} />} onClick={() => handleRemoveSlab(idx)}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Proration, Clearance, Approval & Allocation Order */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
            <h4 className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100 text-xs">
              <Clock3 size={15} className="text-sky-500" />
              Mid-Month Proration & Governance
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Default Hostel Proration</label>
                <SelectInput
                  value={form.hostelProrationPolicy || 'half_month_cutoff'}
                  onChange={(e) => updateField('hostelProrationPolicy', e.target.value)}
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
                <label className={labelCls}>Default Transport Proration</label>
                <SelectInput
                  value={form.transportProrationPolicy || 'half_month_cutoff'}
                  onChange={(e) => updateField('transportProrationPolicy', e.target.value)}
                  className={inputCls}
                >
                  {PRORATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
              </div>
            </div>
            <div>
              <label className={labelCls}>
                Require Principal/Admin Approval for Waivers Above (₹, 0 = Direct)
              </label>
              <Input
                type="number"
                min="0"
                value={form.requireApprovalForWaiverAbove ?? 0}
                onChange={(e) => updateField('requireApprovalForWaiverAbove', Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <FileCheck2 size={14} className="text-emerald-500" />
                  Block Transfer Certificate (TC) on Unpaid Fee Dues
                </span>
                <SwitchInput
                  size="sm"
                  checked={Boolean(form.blockTcOnUnpaidFees)}
                  onChange={(e) => updateField('blockTcOnUnpaidFees', e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <ShieldAlert size={14} className="text-amber-500" />
                  Block Exam Hall Ticket for Unpaid Dues
                </span>
                <SwitchInput
                  size="sm"
                  checked={Boolean(form.blockExamAdmitOnUnpaidFees)}
                  onChange={(e) => updateField('blockExamAdmitOnUnpaidFees', e.target.checked)}
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <ShieldCheck size={14} className="text-indigo-500" />
                  Require Approval Before Disbursing Refunds
                </span>
                <SwitchInput
                  size="sm"
                  checked={Boolean(form.requireApprovalForRefund)}
                  onChange={(e) => updateField('requireApprovalForRefund', e.target.checked)}
                />
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
            <h4 className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100 text-xs">
              <Sliders size={15} className="text-violet-500" />
              Partial Payment Allocation Priority & Reminders
            </h4>
            <div className="space-y-1.5">
              {(form.paymentAllocationOrder || []).map((bucket, idx) => (
                <div
                  key={bucket}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {idx + 1}. {ALLOCATION_BUCKET_LABELS[bucket] || bucket}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveBucket(idx, -1)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${bucket} up`}
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === (form.paymentAllocationOrder?.length || 1) - 1}
                      onClick={() => handleMoveBucket(idx, 1)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${bucket} down`}
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                  <Bell size={14} className="text-orange-500" />
                  Automated Fee Reminders
                </span>
                <SwitchInput
                  size="sm"
                  checked={Boolean(form.enableAutoReminder)}
                  onChange={(e) => updateField('enableAutoReminder', e.target.checked)}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  ['inApp', 'In-App'],
                  ['email', 'Email'],
                  ['sms', 'SMS'],
                  ['push', 'Push'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form.reminderChannels?.[key])}
                      onChange={(e) => updateChannel(key, e.target.checked)}
                    />
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={<Save size={14} />} loading={isSaving}>
            Save Global Policies
          </Button>
        </div>
      </form>
    </Modal>
  );
};

GlobalPoliciesModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  policies: PropTypes.object,
  onSave: PropTypes.func.isRequired,
  isSaving: PropTypes.bool,
};

export default GlobalPoliciesModal;
