import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { toast } from 'react-toastify';
import {
  AlertTriangle,
  Award,
  BedDouble,
  Percent,
  ReceiptText,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import {
  applyConcession,
  applyHostelRebate,
  createExpense,
  createMiscIncome,
  getFeeErrorMessage,
  issueRefund,
  saveConcessionMaster,
  waiveInvoice,
} from '../../../services/feeService.js';
import { formatCurrency } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';

const inputCls =
  'w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none';

export function ApplyConcessionModal({
  open,
  onClose,
  studentId,
  concessionMasters = [],
  currencySymbol = '₹',
  onApplied,
}) {
  const [concessionId, setConcessionId] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setConcessionId('');
    setName('');
    setType('percentage');
    setValue('');
    setReason('');
    setErrorMsg('');
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const payload = concessionId
        ? { concessionId, reason }
        : { name, type, value: Number(value), reason };
      const res = await applyConcession(studentId, payload);
      toast.success('Concession applied & invoices recalculated.');
      if (onApplied) await onApplied(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to apply concession.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Apply Scholarship / Concession" size="md">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {concessionMasters.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Preconfigured Concession Template
            </label>
            <select
              value={concessionId}
              onChange={(e) => setConcessionId(e.target.value)}
              className={inputCls}
            >
              <option value="">-- Custom One-Off Concession --</option>
              {concessionMasters.map((m) => (
                <option key={m._id || m.id} value={m._id || m.id}>
                  {m.name} ({m.type === 'percentage' ? `${m.value}%` : `${currencySymbol}${m.value}`})
                </option>
              ))}
            </select>
          </div>
        )}

        {!concessionId && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Merit Waiver"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Type
              </label>
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ({currencySymbol})</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Value *
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={type === 'percentage' ? '25' : '2000'}
                className={inputCls}
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Approval Justification / Remarks
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Principal merit recommendation / Staff ward policy"
            className={inputCls}
          />
        </div>

        <p className="text-[11px] text-slate-500">
          Note: Refundable caution deposits &amp; already-paid items are automatically protected from
          discounts.
        </p>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle size={14} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={Percent} loading={isSaving}>
            Apply Concession
          </Button>
        </div>
      </form>
    </Modal>
  );
}

ApplyConcessionModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  studentId: PropTypes.string.isRequired,
  concessionMasters: PropTypes.array,
  currencySymbol: PropTypes.string,
  onApplied: PropTypes.func,
};

export function WaiveInvoiceModal({ open, onClose, invoice, currencySymbol = '₹', onWaived }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open || !invoice) return;
    setAmount(String(invoice.balanceDue || ''));
    setReason('');
    setErrorMsg('');
  }, [open, invoice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await waiveInvoice(invoice._id || invoice.id, {
        amount: Number(amount),
        reason,
      });
      toast.success(`Waiver applied to ${invoice.invoiceNumber}.`);
      if (onWaived) await onWaived(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Unable to apply waiver.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Waive Invoice Balance"
      subtitle={`${invoice?.invoiceNumber || ''} · Remaining Due: ${formatCurrency(invoice?.balanceDue || 0, currencySymbol)}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Waiver Amount ({currencySymbol}) *
          </label>
          <input
            type="number"
            required
            min="1"
            max={Number(invoice?.balanceDue || 0)}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Audit Reason *
          </label>
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Hardship relief / billing adjustment"
            className={inputCls}
          />
        </div>
        {errorMsg && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={isSaving}>
            Confirm Waiver
          </Button>
        </div>
      </form>
    </Modal>
  );
}

WaiveInvoiceModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  invoice: PropTypes.object,
  currencySymbol: PropTypes.string,
  onWaived: PropTypes.func,
};

export function HostelRebateModal({ open, onClose, studentId, onApplied }) {
  const [days, setDays] = useState('7');
  const [reason, setReason] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setDays('7');
    setReason('');
    setErrorMsg('');
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await applyHostelRebate(studentId, { days: Number(days), reason });
      toast.success('Hostel mess rebate credited.');
      if (onApplied) await onApplied(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to apply hostel mess rebate.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Hostel Mess Leave Rebate"
      subtitle="Credits approved consecutive leave days against Hostel Mess dues or Wallet"
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Approved Leave Days *
          </label>
          <input
            type="number"
            required
            min="1"
            max="90"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Leave Note / Reference
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Medical leave approved by Warden"
            className={inputCls}
          />
        </div>
        {errorMsg && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={BedDouble} loading={isSaving}>
            Apply Mess Rebate
          </Button>
        </div>
      </form>
    </Modal>
  );
}

HostelRebateModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  studentId: PropTypes.string.isRequired,
  onApplied: PropTypes.func,
};

export function IssueRefundModal({
  open,
  onClose,
  studentId,
  depositHeld = 0,
  creditBalance = 0,
  currencySymbol = '₹',
  onIssued,
}) {
  const [refundType, setRefundType] = useState(depositHeld > 0 ? 'caution_deposit' : 'excess_credit');
  const [grossAmount, setGrossAmount] = useState('');
  const [deductionAmount, setDeductionAmount] = useState('0');
  const [deductionReason, setDeductionReason] = useState('');
  const [method, setMethod] = useState('Bank Transfer');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    const defaultType = depositHeld > 0 ? 'caution_deposit' : 'excess_credit';
    setRefundType(defaultType);
    setGrossAmount(String(defaultType === 'caution_deposit' ? depositHeld : creditBalance));
    setDeductionAmount('0');
    setDeductionReason('');
    setMethod('Bank Transfer');
    setReference('');
    setRemarks('');
    setErrorMsg('');
  }, [open, depositHeld, creditBalance]);

  const netRefund = Math.max(0, Number(grossAmount || 0) - Number(deductionAmount || 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await issueRefund({
        studentId,
        refundType,
        grossAmount: Number(grossAmount),
        deductionAmount: Number(deductionAmount || 0),
        deductionReason,
        method,
        reference,
        remarks,
      });
      toast.success(`Refund ${res.refund?.refundNumber || ''} issued.`);
      if (onIssued) await onIssued(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to issue refund.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Issue Deposit / Credit Refund" size="md">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Refund Source
            </label>
            <select
              value={refundType}
              onChange={(e) => {
                const next = e.target.value;
                setRefundType(next);
                setGrossAmount(String(next === 'caution_deposit' ? depositHeld : creditBalance));
              }}
              className={inputCls}
            >
              <option value="caution_deposit">
                Caution Deposit ({formatCurrency(depositHeld, currencySymbol)})
              </option>
              <option value="excess_credit">
                Wallet Credit ({formatCurrency(creditBalance, currencySymbol)})
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Payout Method
            </label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputCls}>
              <option value="Bank Transfer">Bank Transfer / NEFT</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="UPI">UPI</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Gross Refund ({currencySymbol}) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={grossAmount}
              onChange={(e) => setGrossAmount(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Damage / Due Deduction ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={deductionAmount}
              onChange={(e) => setDeductionAmount(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {Number(deductionAmount || 0) > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Deduction Reason
            </label>
            <input
              type="text"
              value={deductionReason}
              onChange={(e) => setDeductionReason(e.target.value)}
              placeholder="e.g. Lab glassware / Hostel room damage"
              className={inputCls}
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Transaction / Cheque Reference
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="UTR / Cheque #"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional remarks"
              className={inputCls}
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-500">Net Refund Payable</span>
          <strong className="text-sm font-extrabold text-slate-900 dark:text-white">
            {formatCurrency(netRefund, currencySymbol)}
          </strong>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={RotateCcw} loading={isSaving}>
            Issue {formatCurrency(netRefund, currencySymbol)} Refund
          </Button>
        </div>
      </form>
    </Modal>
  );
}

IssueRefundModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  studentId: PropTypes.string.isRequired,
  depositHeld: PropTypes.number,
  creditBalance: PropTypes.number,
  currencySymbol: PropTypes.string,
  onIssued: PropTypes.func,
};

export function ConcessionMasterModal({ open, onClose, initial, currencySymbol = '₹', onSaved }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState('');
  const [maxAnnualCap, setMaxAnnualCap] = useState('');
  const [autoRule, setAutoRule] = useState('none');
  const [description, setDescription] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setCode(initial?.code || '');
    setType(initial?.type || 'percentage');
    setValue(initial?.value != null ? String(initial.value) : '');
    setMaxAnnualCap(initial?.maxAnnualCap != null ? String(initial.maxAnnualCap) : '');
    setAutoRule(initial?.autoRule || 'none');
    setDescription(initial?.description || '');
    setErrorMsg('');
  }, [open, initial]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await saveConcessionMaster(initial?._id || initial?.id || null, {
        name,
        code,
        type,
        value: Number(value),
        maxAnnualCap: maxAnnualCap ? Number(maxAnnualCap) : null,
        autoRule,
        description,
      });
      toast.success(initial ? 'Concession policy updated.' : 'Concession policy created.');
      if (onSaved) await onSaved(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to save concession template.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Concession Policy' : 'New Scholarship / Concession Policy'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Policy Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Second Child Sibling Waiver"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SIBLING_2ND"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Benefit Type
            </label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount ({currencySymbol})</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Value *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Annual Cap ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={maxAnnualCap}
              onChange={(e) => setMaxAnnualCap(e.target.value)}
              placeholder="Unlimited"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Auto-Enrollment Rule
          </label>
          <select value={autoRule} onChange={(e) => setAutoRule(e.target.value)} className={inputCls}>
            <option value="none">Manual Assignment Only</option>
            <option value="sibling">Auto-Detect Sibling Discount (Same Parent Contact)</option>
            <option value="rte">Auto-Apply to RTE Category Students</option>
            <option value="staff_ward">Auto-Apply to Staff Ward</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Eligibility rules and covered categories"
            className={inputCls}
          />
        </div>

        {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={Award} loading={isSaving}>
            Save Policy
          </Button>
        </div>
      </form>
    </Modal>
  );
}

ConcessionMasterModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  initial: PropTypes.object,
  currencySymbol: PropTypes.string,
  onSaved: PropTypes.func,
};

export function RecordExpenseModal({ open, onClose, currencySymbol = '₹', onCreated }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Operations');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [paidTo, setPaidTo] = useState('');
  const [refInvoice, setRefInvoice] = useState('');
  const [budgetBucket, setBudgetBucket] = useState('none');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setAmount('');
    setCategory('Operations');
    setPaymentMethod('Bank Transfer');
    setPaidTo('');
    setRefInvoice('');
    setBudgetBucket('none');
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setErrorMsg('');
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await createExpense({
        title,
        amount: Number(amount),
        category,
        paymentMethod,
        paidTo,
        refInvoice,
        budgetBucket,
        date,
        notes,
      });
      toast.success('Expense recorded in finance ledger.');
      if (onCreated) await onCreated(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to log expense.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record School Expense" size="md">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Expense Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electricity Bill / Lab Chemicals"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount ({currencySymbol}) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Category
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              <option value="Operations">Operations</option>
              <option value="Payroll">Payroll</option>
              <option value="Utilities">Utilities</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Repairs">Repairs</option>
              <option value="Academic Supplies">Academic Supplies</option>
              <option value="Transport">Transport</option>
              <option value="Food Services">Food Services</option>
              <option value="Events">Events</option>
              <option value="Others">Others</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Paid Via
            </label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputCls}>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Budget Bucket
            </label>
            <select value={budgetBucket} onChange={(e) => setBudgetBucket(e.target.value)} className={inputCls}>
              <option value="none">Unassigned</option>
              <option value="salary">Salary Budget</option>
              <option value="schoolRequirements">School Requirements</option>
              <option value="operationalBuffer">Operational Buffer</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Paid To / Vendor
            </label>
            <input type="text" value={paidTo} onChange={(e) => setPaidTo(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Invoice / Ref #
            </label>
            <input type="text" value={refInvoice} onChange={(e) => setRefInvoice(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Date
            </label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Notes
          </label>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={ReceiptText} loading={isSaving}>
            Save Expense
          </Button>
        </div>
      </form>
    </Modal>
  );
}

RecordExpenseModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  currencySymbol: PropTypes.string,
  onCreated: PropTypes.func,
};

export function RecordMiscIncomeModal({ open, onClose, currencySymbol = '₹', onCreated }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other Income');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [receivedFrom, setReceivedFrom] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setAmount('');
    setCategory('Other Income');
    setPaymentMethod('Bank Transfer');
    setReceivedFrom('');
    setReference('');
    setNotes('');
    setErrorMsg('');
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const res = await createMiscIncome({
        title,
        amount: Number(amount),
        category,
        paymentMethod,
        receivedFrom,
        reference,
        notes,
      });
      toast.success('Miscellaneous income recorded.');
      if (onCreated) await onCreated(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to record income.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Miscellaneous Income" size="md">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Income Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Admission Form Sale / Hall Rental"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount ({currencySymbol}) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Category
            </label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              <option value="Admission Forms">Admission Forms</option>
              <option value="Prospectus / Scrap">Prospectus / Scrap</option>
              <option value="Donations / Grants">Donations / Grants</option>
              <option value="Hall / Ground Rental">Hall / Ground Rental</option>
              <option value="Other Income">Other Income</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Received Via
            </label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputCls}>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Received From
            </label>
            <input type="text" value={receivedFrom} onChange={(e) => setReceivedFrom(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Reference #
            </label>
            <input type="text" value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Notes
          </label>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        {errorMsg && <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={Wallet} loading={isSaving}>
            Save Income
          </Button>
        </div>
      </form>
    </Modal>
  );
}

RecordMiscIncomeModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  currencySymbol: PropTypes.string,
  onCreated: PropTypes.func,
};
