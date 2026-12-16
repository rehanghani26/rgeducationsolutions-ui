import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { toast } from 'react-toastify';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  IndianRupee,
  Plus,
  Receipt,
  Trash2,
  Wallet,
} from 'lucide-react';
import { collectPayment, getFeeErrorMessage } from '../../../services/feeService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import PaginatedFeeTable from './PaginatedFeeTable.jsx';

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const createTenderRow = (method = 'Cash', amount = '') => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  method,
  amount,
  reference: '',
  upiId: '',
  bankName: '',
  chequeNumber: '',
  chequeDate: '',
});

const generateIdemKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `col_${crypto.randomUUID()}`;
  }
  return `col_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const EMPTY_LIST = [];

export default function CollectPaymentModal({
  open,
  onClose,
  ledger,
  defaultSelectedInvoiceIds = EMPTY_LIST,
  onCollected,
  onPreviewReceiptPdf,
}) {
  const invoices = ledger?.invoices || EMPTY_LIST;
  const unpaidInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'voided' && !i.pendingClearanceAmount && Number(i.balanceDue || 0) > 0),
    [invoices]
  );

  const currency = ledger?.globalPolicies?.currencySymbol || '₹';
  const allowPartial = ledger?.globalPolicies?.allowPartialPayment !== false;
  const totalBalanceDue = Number(unpaidInvoices.reduce((total, row) => total + row.balanceDue, 0).toFixed(2));
  const creditBalance = Number(ledger?.totals?.creditBalance || 0);

  const [allocationMode, setAllocationMode] = useState('auto'); // 'auto' | 'selected'
  const [selectedIds, setSelectedIds] = useState([]);
  const [useWalletCredit, setUseWalletCredit] = useState(false);
  const [tenders, setTenders] = useState([createTenderRow('Cash', '')]);
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(generateIdemKey);

  const [isSubmitting, setSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;
    setErrorMsg('');
    setReceiptResult(null);
    setIdempotencyKey(generateIdemKey());
    setUseWalletCredit(false);
    setNotes('');

    const hasPreset = defaultSelectedInvoiceIds?.length > 0;
    const initialIds = hasPreset
      ? defaultSelectedInvoiceIds.map(String)
      : unpaidInvoices.map((i) => String(i._id || i.id));
    setAllocationMode(hasPreset ? 'selected' : 'auto');
    setSelectedIds(initialIds);

    const presetAmt = hasPreset
      ? unpaidInvoices
          .filter((i) => initialIds.includes(String(i._id || i.id)))
          .reduce((s, i) => s + Number(i.balanceDue || 0), 0)
      : totalBalanceDue;
    setTenders([createTenderRow('Cash', presetAmt > 0 ? String(Math.round(presetAmt * 100) / 100) : '')]);
  }, [open, defaultSelectedInvoiceIds, unpaidInvoices, totalBalanceDue]);

  const selectedInvoiceTotal = useMemo(() => {
    const idSet = new Set(selectedIds);
    return Math.round(
      unpaidInvoices
        .filter((i) => idSet.has(String(i._id || i.id)))
        .reduce((s, i) => s + Number(i.balanceDue || 0), 0) * 100
    ) / 100;
  }, [unpaidInvoices, selectedIds]);

  const targetDue = allocationMode === 'selected' ? selectedInvoiceTotal : totalBalanceDue;
  const hasChequeTender = tenders.some((t) => t.method === 'Cheque');
  const cashTenderTotal = Math.round(
    tenders.reduce((s, t) => s + Math.max(0, Number(t.amount || 0)), 0) * 100
  ) / 100;

  const estimatedWalletUsed = useMemo(() => {
    if (!useWalletCredit || creditBalance <= 0) return 0;
    const remainingNeeded = Math.max(0, targetDue - cashTenderTotal);
    return Math.round(Math.min(creditBalance, remainingNeeded) * 100) / 100;
  }, [useWalletCredit, creditBalance, targetDue, cashTenderTotal]);

  const totalCollected = Math.round((cashTenderTotal + estimatedWalletUsed) * 100) / 100;
  const excessCredit = Math.max(0, Math.round((totalCollected - totalBalanceDue) * 100) / 100);

  const handleTenderChange = (rowId, key, val) => {
    setTenders((prev) => {
      const updated = prev.map((row) => (row.id === rowId ? { ...row, [key]: val } : row));
      if (key === 'method' && val === 'Cheque' && updated.length > 1) {
        return [updated.find((r) => r.id === rowId)];
      }
      return updated;
    });
  };

  const toggleInvoice = (iid) => {
    setSelectedIds((prev) =>
      prev.includes(iid) ? prev.filter((x) => x !== iid) : [...prev, iid]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (hasChequeTender) {
      const chequeRow = tenders.find((t) => t.method === 'Cheque');
      if (!chequeRow?.chequeNumber?.trim() || !chequeRow?.bankName?.trim()) {
        setErrorMsg('Enter Cheque Number and Bank Name for cheque realization tracking.');
        return;
      }
    }
    if (totalCollected <= 0) {
      setErrorMsg('Enter a payment amount greater than zero (or apply wallet credit).');
      return;
    }
    if (!allowPartial && totalCollected + 0.01 < totalBalanceDue) {
      setErrorMsg(
        `Partial payments are disabled for your school. Collect full ${formatCurrency(totalBalanceDue, currency)}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payloadTenders = tenders
        .filter((t) => Number(t.amount || 0) > 0)
        .map((t) => ({
          method: t.method,
          amount: Number(t.amount),
          reference: t.reference || '',
          upiId: t.upiId || '',
          bankName: t.bankName || '',
          chequeNumber: t.chequeNumber || '',
          chequeDate: t.chequeDate || undefined,
        }));

      const res = await collectPayment({
        studentId: ledger?.student?._id,
        sessionId: ledger?.session?._id,
        tenders: payloadTenders,
        useWalletCredit,
        selectedInvoiceIds: allocationMode === 'selected' ? selectedIds : [],
        idempotencyKey,
        notes,
      });

      setReceiptResult(res.payment);
      toast.success(
        hasChequeTender
          ? `Cheque receipt ${res.payment?.receiptNumber} logged (Pending Bank Clearance).`
          : `Receipt ${res.payment?.receiptNumber} issued cleanly.`
      );
      if (onCollected) await onCollected(res);
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to collect payment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Collect Counter Payment"
      subtitle={`${ledger?.student?.name || ''} · Outstanding: ${formatCurrency(totalBalanceDue, currency)}`}
      size="lg"
    >
      {receiptResult ? (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 text-center space-y-3">
          <CheckCircle2 size={38} className="mx-auto text-emerald-500" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {receiptResult.clearanceStatus === 'pending_clearance'
                ? 'Cheque Logged (Pending Clearance)'
                : 'Fee Receipt Issued'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Receipt <strong>{receiptResult.receiptNumber}</strong> ·{' '}
              <strong>{formatCurrency(receiptResult.totalAmount, currency)}</strong>
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {onPreviewReceiptPdf && (
              <Button
                variant="outline"
                size="sm"
                icon={FileText}
                onClick={() => onPreviewReceiptPdf(receiptResult)}
              >
                Print / Download PDF Receipt
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Allocation strategy */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAllocationMode('auto')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                  allocationMode === 'auto'
                    ? 'bg-orange-500 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Auto FIFO ({ledger?.globalPolicies?.paymentAllocationOrder === 'priority_first' ? 'Priority Order' : 'Oldest Due'})
              </button>
              <button
                type="button"
                onClick={() => setAllocationMode('selected')}
                disabled={!unpaidInvoices.length}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                  allocationMode === 'selected'
                    ? 'bg-orange-500 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                } disabled:opacity-50`}
              >
                Select Invoices ({selectedIds.length})
              </button>
            </div>
            <span className="font-bold text-slate-700 dark:text-slate-200">
              Target Due: {formatCurrency(targetDue, currency)}
            </span>
          </div>

          {allocationMode === 'selected' && unpaidInvoices.length > 0 && (
            <PaginatedFeeTable
              rows={unpaidInvoices.map((inv) => ({ ...inv, id: String(inv._id || inv.id) }))}
              pageSize={5}
              tableLabel="Select invoices for counter collection"
              mobileColumnsCount={3}
              columns={[
                {
                  headData: 'Select',
                  showOnMobile: true,
                  bodyData: (inv) => (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(inv.id)}
                      onChange={() => toggleInvoice(inv.id)}
                      className="rounded border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                    />
                  ),
                },
                {
                  headData: 'Invoice',
                  showOnMobile: true,
                  bodyData: (inv) => (
                    <div className="text-left">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {inv.invoiceNumber} · {inv.title}
                      </p>
                      <p className="text-[11px] text-slate-500">Due {formatDate(inv.dueDate)}</p>
                    </div>
                  ),
                },
                {
                  headData: 'Status',
                  showOnMobile: false,
                  bodyData: (inv) => (
                    <StatusBadge status={inv.status} label={inv.status?.replace('_', ' ')} />
                  ),
                },
                {
                  headData: 'Balance Due',
                  showOnMobile: true,
                  bodyData: (inv) => (
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatCurrency(inv.balanceDue, currency)}
                    </span>
                  ),
                },
              ]}
            />
          )}

          {/* Split Tender List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Payment Modes &amp; Amounts
              </p>
              {!hasChequeTender && (
                <Button
                  variant="ghost"
                  size="xs"
                  icon={Plus}
                  onClick={() => setTenders((prev) => [...prev, createTenderRow('UPI', '')])}
                >
                  Add Split Mode
                </Button>
              )}
            </div>

            {tenders.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Mode
                    </label>
                    <select
                      value={row.method}
                      onChange={(e) => handleTenderChange(row.id, 'method', e.target.value)}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
                    >
                      {METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Amount ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.amount}
                      onChange={(e) => handleTenderChange(row.id, 'amount', e.target.value)}
                      placeholder="0.00"
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-bold text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      {row.method === 'UPI' ? 'UPI / UTR Ref' : 'Reference / Slip'}
                    </label>
                    <input
                      type="text"
                      value={row.reference}
                      onChange={(e) => handleTenderChange(row.id, 'reference', e.target.value)}
                      placeholder={row.method === 'Cash' ? 'Optional slip #' : 'UTR / Txn ID'}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-1 flex justify-end sm:pt-5">
                    {tenders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTenders((prev) => prev.filter((r) => r.id !== row.id))}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        title="Remove payment row"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {row.method === 'Cheque' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      required
                      value={row.chequeNumber}
                      onChange={(e) => handleTenderChange(row.id, 'chequeNumber', e.target.value)}
                      placeholder="Cheque Number *"
                      className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={row.bankName}
                      onChange={(e) => handleTenderChange(row.id, 'bankName', e.target.value)}
                      placeholder="Issuing Bank Name *"
                      className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                    />
                    <input
                      type="date"
                      value={row.chequeDate}
                      onChange={(e) => handleTenderChange(row.id, 'chequeDate', e.target.value)}
                      className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                    />
                  </div>
                )}

                {row.method === 'UPI' && (
                  <input
                    type="text"
                    value={row.upiId}
                    onChange={(e) => handleTenderChange(row.id, 'upiId', e.target.value)}
                    placeholder="Payer UPI ID (optional, e.g. parent@okaxis)"
                    className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          {creditBalance > 0 && (
            <label className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-3.5 py-2.5 text-xs cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={useWalletCredit}
                  onChange={(e) => setUseWalletCredit(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <Wallet size={15} className="text-emerald-600 shrink-0" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Apply Wallet Credit ({formatCurrency(creditBalance, currency)} available)
                </span>
              </div>
              {estimatedWalletUsed > 0 && (
                <span className="font-bold text-emerald-600">
                  {formatCurrency(estimatedWalletUsed, currency)}
                </span>
              )}
            </label>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Remarks / Counter Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note printed/logged with receipt"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {excessCredit > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <IndianRupee size={14} className="shrink-0" />
              <span>
                Overpayment of <strong>{formatCurrency(excessCredit, currency)}</strong> will be
                safely credited to this student&apos;s Wallet Credit Balance.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-[11px] text-slate-500">Total Receipt Amount</p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(totalCollected, currency)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" icon={Receipt} loading={isSubmitting}>
                {hasChequeTender ? 'Record Cheque Receipt' : 'Collect & Issue Receipt'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}

CollectPaymentModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ledger: PropTypes.object,
  defaultSelectedInvoiceIds: PropTypes.arrayOf(PropTypes.string),
  onCollected: PropTypes.func,
  onPreviewReceiptPdf: PropTypes.func,
};
