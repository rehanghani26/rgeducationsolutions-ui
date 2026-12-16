import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { getFeeErrorMessage, reportFeePayment, reviewFeePayment } from '../../../services/feeService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import { clientKey } from '../../../utils/procurement.js';
import Button from '../../../components/ui/Button.jsx';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import PaginatedFeeTable from './PaginatedFeeTable.jsx';

export function ReportPaymentModal({ ledger, selectedIds, onClose, onSubmitted }) {
  const allowPartial = ledger.globalPolicies.allowPartialPayment !== false;
  const invoices = ledger.invoices.filter((invoice) => invoice.status !== 'voided' && invoice.balanceDue > 0 &&
    !invoice.pendingClearanceAmount && (!allowPartial || !selectedIds.length || selectedIds.includes(String(invoice._id))));
  const total = Number(invoices.reduce((sum, invoice) => sum + invoice.balanceDue, 0).toFixed(2));
  const [amount, setAmount] = useState(String(total));
  const [method, setMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [requestKey] = useState(clientKey);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submitPayment() {
    setSaving(true);
    setError('');
    try {
      await reportFeePayment({
        requestKey, amount: Number(amount), method, reference: reference.trim(),
        sessionId: ledger.session._id, studentId: ledger.student._id,
        selectedInvoiceIds: invoices.map((invoice) => String(invoice._id)),
      });
      toast.success('Payment sent to the school for confirmation.');
      onClose();
      await onSubmitted();
    } catch (err) {
      setError(getFeeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const isCash = method === 'Cash';
  const canSubmit = !isSaving && Number(amount) > 0 && Number(amount) <= total &&
    (allowPartial || Number(amount) === ledger.totals.balanceDue) && (isCash || reference.trim().length > 0);
  const instructions = ledger.globalPolicies.feePaymentInstructions || 'Contact the school finance desk for transfer details or pay at the counter.';
  const invoiceNumbers = invoices.map((invoice) => invoice.invoiceNumber).join(', ');
  const referenceLabel = isCash ? 'Counter slip number (optional)' : 'Transaction reference / UTR';
  return (
    <Modal open title="Report a fee payment" onClose={isSaving ? undefined : onClose} size="sm">
      <div className="space-y-4 text-sm">
        <div className="rounded-xl bg-orange-500/10 p-3">
          <p className="font-bold">Remaining on selected invoices · {formatCurrency(total)}</p>
          <p className="max-h-20 overflow-y-auto break-words text-xs">{invoiceNumbers}</p>
        </div>
        <p className="whitespace-pre-line break-words">{instructions}</p>
        <p>Submit after paying the school. Finance will confirm the payment and issue your receipt.</p>
        {total === 0 && <p role="alert">These dues are awaiting cheque clearance.</p>}
        <Input label="Amount paid (₹)" type="number" value={amount} min="0.01" max={total} step="0.01"
          disabled={!allowPartial || isSaving} onChange={(event) => setAmount(event.target.value)} />
        <SelectInput label="Payment method" value={method} disabled={isSaving} onChange={(event) => setMethod(event.target.value)}>
          <option value="UPI">UPI</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Cash">Cash at school</option>
        </SelectInput>
        <Input label={referenceLabel} value={reference} maxLength={100} disabled={isSaving} onChange={(event) => setReference(event.target.value)} />
        {error && <p role="alert" className="text-rose-600">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" disabled={isSaving} onClick={onClose}>Cancel</Button>
          <Button disabled={!canSubmit} loading={isSaving} onClick={submitPayment}>Submit payment</Button>
        </div>
      </div>
    </Modal>
  );
}

export function PaymentRequests({ reports = [], canReview = false, showStudent = false, onReviewed }) {
  const [review, setReview] = useState(null);
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openReview(report, decision) {
    setReview({ report, decision });
    setReason('');
    setError('');
  }

  async function handleReview() {
    setSaving(true);
    try {
      const { report } = await reviewFeePayment(review.report._id, review.decision, reason.trim());
      toast.success(report.receiptNumber ? `Receipt ${report.receiptNumber} issued.` : 'Payment declined.');
      setReview(null);
      await onReviewed();
    } catch (err) {
      setError(getFeeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!reports.length && !showStudent) return null;
  const isDeclining = review?.decision === 'rejected';
  const title = isDeclining ? 'Decline payment' : 'Confirm payment received';
  const canSubmit = !isSaving && (!isDeclining || Boolean(reason.trim()));
  const term = search.toLowerCase().trim();
  const rows = reports.filter((report) => [report.studentName, report.admissionNumber, report.reference, report.status, report.receiptNumber]
    .some((value) => value?.toLowerCase().includes(term)))
    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || new Date(b.createdAt) - new Date(a.createdAt));
  const columns = [
    { headData: 'Submitted', showOnMobile: true, bodyData: (row) => (
      <div>
        {showStudent && <Link className="block font-semibold text-orange-600" to={`/fees/${row.studentId}`}>{row.studentName} · {row.admissionNumber}</Link>}
        {formatDate(row.createdAt)}
      </div>
    ) },
    { headData: 'Payment', showOnMobile: true, bodyData: (row) => (
      <div className="break-all"><strong>{formatCurrency(row.amount)}</strong> · {row.method}<div>{row.reference}</div></div>
    ) },
    { headData: 'Review', showOnMobile: true, bodyData: (row) => (
      <div className="space-y-1">
        <span className="font-semibold capitalize">{row.status === 'pending' ? 'Awaiting confirmation' : row.status}</span>
        {row.reason && <p className="whitespace-normal break-words">{row.reason}</p>}
        {row.receiptNumber && <p>{row.receiptNumber}</p>}
        {row.reviewedAt && <p className="text-xs">{row.reviewedByName} · {formatDate(row.reviewedAt)}</p>}
        {canReview && row.status === 'pending' && (
          <div className="flex flex-wrap gap-2">
            <Button size="xs" onClick={() => openReview(row, 'approved')}>Confirm receipt</Button>
            <Button size="xs" variant="secondary" onClick={() => openReview(row, 'rejected')}>Decline</Button>
          </div>
        )}
      </div>
    ) },
  ];
  return (
    <section className="space-y-3">
      <h3 className="text-base font-bold">Reported payments</h3>
      {showStudent && <Input type="search" aria-label="Search payments" placeholder="Student, reference or status" value={search} onChange={(event) => setSearch(event.target.value)} />}
      <PaginatedFeeTable rows={rows} columns={columns} tableLabel="Reported payments" resetKey={search} noRecordText="No payment requests" />
      {review && (
        <Modal open title={title} size="sm" onClose={isSaving ? undefined : () => setReview(null)}>
          <div className="space-y-4 text-sm">
            <p>{review.report.studentName} · {formatCurrency(review.report.amount)} · {review.report.method} {review.report.reference}</p>
            {isDeclining
              ? <Input label="Reason for the student" value={reason} maxLength={400} onChange={(event) => setReason(event.target.value)} />
              : <p>Check the school bank statement or cash register before issuing the receipt. This updates the student balance and cashbook.</p>}
            {error && <p role="alert" className="text-rose-600">{error}</p>}
            <Button onClick={handleReview} disabled={!canSubmit} loading={isSaving}>{title}</Button>
          </div>
        </Modal>
      )}
    </section>
  );
}
