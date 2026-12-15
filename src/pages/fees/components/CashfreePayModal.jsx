import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { toast } from 'react-toastify';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { load as loadCashfree } from '@cashfreepayments/cashfree-js';
import {
  createCashfreeOrder,
  getFeeErrorMessage,
  verifyCashfreeOrder,
} from '../../../services/feeService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import PaginatedFeeTable from './PaginatedFeeTable.jsx';

const EMPTY_LIST = [];

export default function CashfreePayModal({
  open,
  onClose,
  ledger,
  defaultSelectedInvoiceIds = EMPTY_LIST,
  onPaymentSettled,
  onPreviewReceiptPdf,
}) {
  const invoices = ledger?.invoices || EMPTY_LIST;
  const unpaidInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'voided' && Number(i.balanceDue || 0) > 0.01),
    [invoices]
  );

  const currency = ledger?.globalPolicies?.currencySymbol || '₹';
  const allowPartial = ledger?.globalPolicies?.allowPartialPayment !== false;
  const gatewayStatus = ledger?.gatewayStatus || {};
  const totalBalanceDue = Number(ledger?.totals?.balanceDue || 0);
  const creditBalance = Number(ledger?.totals?.creditBalance || 0);

  const [payScope, setPayScope] = useState('all'); // 'all' | 'selected' | 'custom'
  const [selectedIds, setSelectedIds] = useState([]);
  const [customAmount, setCustomAmount] = useState('');
  const [useWalletCredit, setUseWalletCredit] = useState(false);

  const [isLaunching, setLaunching] = useState(false);
  const [isVerifying, setVerifying] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [settledPayment, setSettledPayment] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!justOpened) return;
    setErrorMsg('');
    setPendingOrder(null);
    setSettledPayment(null);
    setUseWalletCredit(false);
    if (defaultSelectedInvoiceIds?.length) {
      setPayScope('selected');
      setSelectedIds(defaultSelectedInvoiceIds.map(String));
    } else {
      setPayScope('all');
      setSelectedIds(unpaidInvoices.map((i) => String(i._id || i.id)));
    }
    setCustomAmount(totalBalanceDue > 0 ? String(totalBalanceDue) : '');
  }, [open, defaultSelectedInvoiceIds, unpaidInvoices, totalBalanceDue]);

  const selectedInvoiceTotal = useMemo(() => {
    const set = new Set(selectedIds);
    return Math.round(
      unpaidInvoices
        .filter((i) => set.has(String(i._id || i.id)))
        .reduce((s, i) => s + Number(i.balanceDue || 0), 0) * 100
    ) / 100;
  }, [unpaidInvoices, selectedIds]);

  const rawPayable = useMemo(() => {
    if (payScope === 'selected') return selectedInvoiceTotal;
    if (payScope === 'custom') return Math.max(0, Number(customAmount || 0));
    return totalBalanceDue;
  }, [payScope, selectedInvoiceTotal, customAmount, totalBalanceDue]);

  const walletOffset = useMemo(() => {
    if (!useWalletCredit || creditBalance <= 0) return 0;
    return Math.min(creditBalance, Math.max(0, rawPayable - 1));
  }, [useWalletCredit, creditBalance, rawPayable]);

  const gatewayPayable = useMemo(
    () => Math.max(0, Math.round((rawPayable - walletOffset) * 100) / 100),
    [rawPayable, walletOffset]
  );

  const toggleInvoice = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleVerifyOrder = async (orderIdToCheck) => {
    if (!orderIdToCheck) return;
    setVerifying(true);
    setErrorMsg('');
    try {
      const res = await verifyCashfreeOrder(orderIdToCheck);
      if (res?.verified && res?.payment) {
        setSettledPayment(res.payment);
        setPendingOrder(null);
        toast.success(`Online payment verified! Receipt ${res.payment.receiptNumber} issued.`);
        if (onPaymentSettled) await onPaymentSettled(res);
      } else {
        setErrorMsg(
          `Order status is currently "${res?.orderStatus || 'ACTIVE'}". Complete payment in Cashfree popup or click Re-Verify.`
        );
      }
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Unable to verify Cashfree payment status.'));
    } finally {
      setVerifying(false);
    }
  };

  const handlePayNow = async () => {
    setErrorMsg('');
    if (!gatewayStatus.enabled) {
      setErrorMsg('Online payment gateway is currently disabled.');
      return;
    }
    if (!gatewayStatus.configured) {
      setErrorMsg(
        'Cashfree credentials are not configured yet on the server (set CASHFREE_APP_ID & CASHFREE_SECRET_KEY in server/.env).'
      );
      return;
    }
    if (gatewayPayable < 1) {
      setErrorMsg(`Minimum online transaction amount is ${currency}1.`);
      return;
    }
    if (!allowPartial && gatewayPayable + walletOffset + 0.01 < totalBalanceDue) {
      setErrorMsg(
        `Partial payments are disabled for your school. Pay the full balance of ${formatCurrency(totalBalanceDue, currency)}.`
      );
      return;
    }
    if (payScope === 'selected' && selectedIds.length === 0) {
      setErrorMsg('Select at least one invoice to pay.');
      return;
    }

    setLaunching(true);
    try {
      const returnUrl =
        typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
      const orderResp = await createCashfreeOrder({
        studentId: ledger?.student?._id,
        sessionId: ledger?.session?._id,
        amount: gatewayPayable,
        selectedInvoiceIds: payScope === 'selected' ? selectedIds : [],
        applyWallet: useWalletCredit,
        returnUrl,
      });

      setPendingOrder(orderResp);

      const cashfree = await loadCashfree({
        mode: orderResp.mode === 'production' ? 'production' : 'sandbox',
      });
      if (!cashfree) {
        throw new Error('Failed to load Cashfree Web SDK. Check browser script blockers.');
      }

      const checkoutResult = await cashfree.checkout({
        paymentSessionId: orderResp.paymentSessionId,
        redirectTarget: '_modal',
      });

      if (checkoutResult?.error) {
        setErrorMsg(
          checkoutResult.error.message ||
            'Payment window closed or cancelled before completion.'
        );
      }

      // Always verify server-side with Cashfree PG API after checkout closes
      await handleVerifyOrder(orderResp.orderId);
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Could not initialize Cashfree checkout.'));
    } finally {
      setLaunching(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pay School Fees Online"
      subtitle={`Powered by Cashfree (${gatewayStatus.mode === 'production' ? 'Live' : 'Sandbox'})`}
      size="lg"
    >
      <div className="space-y-4">
        {/* Status & Security Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
            <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
            <span>
              Student: <strong className="font-bold">{ledger?.student?.name}</strong> (
              {ledger?.student?.className} · {ledger?.student?.admissionNumber})
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              gatewayStatus.configured
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
            }`}
          >
            <Lock size={11} />
            {gatewayStatus.configured
              ? `Cashfree ${gatewayStatus.mode === 'production' ? 'Live' : 'Sandbox'} Ready`
              : 'Gateway Credentials Missing'}
          </span>
        </div>

        {!gatewayStatus.configured && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-bold">Cashfree API keys are still set to placeholders.</p>
              <p className="mt-0.5 opacity-90">
                Set real sandbox/production <code>CASHFREE_APP_ID</code> and{' '}
                <code>CASHFREE_SECRET_KEY</code> in <code>server/.env</code> and restart the backend
                to accept live test UPI/card/netbanking transactions.
              </p>
            </div>
          </div>
        )}

        {settledPayment ? (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25 p-5 text-center space-y-3">
            <CheckCircle2 size={38} className="mx-auto text-emerald-500" />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Payment Successful &amp; Verified!
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Official Receipt <strong>{settledPayment.receiptNumber}</strong> for{' '}
                <strong>{formatCurrency(settledPayment.totalAmount, currency)}</strong> has been
                posted to the student ledger.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {onPreviewReceiptPdf && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={FileText}
                  onClick={() => onPreviewReceiptPdf(settledPayment)}
                >
                  View Official PDF Receipt
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Scope Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPayScope('all')}
                className={`rounded-xl border p-3 text-left transition-all ${
                  payScope === 'all'
                    ? 'border-orange-500 bg-orange-500/5 ring-1 ring-orange-500/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Full Balance
                </p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrency(totalBalanceDue, currency)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPayScope('selected')}
                disabled={!unpaidInvoices.length}
                className={`rounded-xl border p-3 text-left transition-all ${
                  payScope === 'selected'
                    ? 'border-orange-500 bg-orange-500/5 ring-1 ring-orange-500/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                } disabled:opacity-50`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Selected Invoices ({selectedIds.length})
                </p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrency(selectedInvoiceTotal, currency)}
                </p>
              </button>

              <button
                type="button"
                onClick={() => allowPartial && setPayScope('custom')}
                disabled={!allowPartial}
                className={`rounded-xl border p-3 text-left transition-all ${
                  payScope === 'custom'
                    ? 'border-orange-500 bg-orange-500/5 ring-1 ring-orange-500/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                } disabled:opacity-50`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Custom Amount
                </p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1">
                  {allowPartial ? 'Enter partial payment' : 'Full payment required'}
                </p>
              </button>
            </div>

            {payScope === 'selected' && unpaidInvoices.length > 0 && (
              <PaginatedFeeTable
                rows={unpaidInvoices.map((inv) => ({ ...inv, id: String(inv._id || inv.id) }))}
                pageSize={5}
                tableLabel="Select invoices to pay online"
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
                          {inv.title || inv.invoiceNumber}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">#{inv.invoiceNumber}</p>
                      </div>
                    ),
                  },
                  {
                    headData: 'Due Date',
                    showOnMobile: false,
                    bodyData: (inv) => formatDate(inv.dueDate),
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

            {payScope === 'custom' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Amount to Pay ({currency})
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-semibold text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  placeholder="Enter amount"
                />
              </div>
            )}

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
                    Apply Student Wallet Credit ({formatCurrency(creditBalance, currency)} available)
                  </span>
                </div>
                {walletOffset > 0 && (
                  <span className="font-bold text-emerald-600">
                    -{formatCurrency(walletOffset, currency)}
                  </span>
                )}
              </label>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500">Payable via Cashfree</p>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {formatCurrency(gatewayPayable, currency)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pendingOrder?.orderId && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={RefreshCw}
                    loading={isVerifying}
                    onClick={() => handleVerifyOrder(pendingOrder.orderId)}
                  >
                    Verify Payment Status
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={onClose} disabled={isLaunching || isVerifying}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={CreditCard}
                  iconRight={ExternalLink}
                  loading={isLaunching || isVerifying}
                  disabled={!gatewayStatus.enabled || !gatewayStatus.configured || gatewayPayable < 1}
                  onClick={handlePayNow}
                >
                  Pay {formatCurrency(gatewayPayable, currency)}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

CashfreePayModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ledger: PropTypes.object,
  defaultSelectedInvoiceIds: PropTypes.arrayOf(PropTypes.string),
  onPaymentSettled: PropTypes.func,
  onPreviewReceiptPdf: PropTypes.func,
};
