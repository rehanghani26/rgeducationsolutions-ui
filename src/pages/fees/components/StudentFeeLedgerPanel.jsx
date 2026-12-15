import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import {
  AlertTriangle,
  Award,
  BedDouble,
  Bell,
  BookOpen,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  GraduationCap,
  Lock,
  Percent,
  PlusCircle,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  fetchInvoicePdfBlobUrl,
  fetchReceiptPdfBlobUrl,
  getFeeErrorMessage,
  getStudentLedger,
  postLibraryFineToFees,
  removeConcession,
  sendReminders,
  syncStudentLedger,
  toggleOptIn,
  updateChequeStatus,
  verifyCashfreeOrder,
  voidReceipt,
} from '../../../services/feeService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import { normalizeRole, useRoleAccess } from '../../../config/access.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import { ListFeedSkeleton } from '../../../components/ui/Loader.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import PdfViewerModal from '../../../components/ui/PdfViewerModal.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import Tabs from '../../../components/ui/Tabs.jsx';
import CashfreePayModal from './CashfreePayModal.jsx';
import CollectPaymentModal from './CollectPaymentModal.jsx';
import {
  ApplyConcessionModal,
  HostelRebateModal,
  IssueRefundModal,
  WaiveInvoiceModal,
} from './ConcessionAndRefundModals.jsx';
import CustomFeeModal from './CustomFeeModal.jsx';
import PaginatedFeeTable from './PaginatedFeeTable.jsx';
import StudentFeesView from './StudentFeesView.jsx';

export default function StudentFeeLedgerPanel({
  studentId,
  initialLedger = null,
  readOnly = false,
  selfService = false,
  sessionId = '',
  compact = false,
  onLedgerUpdated,
}) {
  const userRole = useSelector((state) => state.auth?.user?.role || '');
  const { can, hasModule } = useRoleAccess();
  const normalizedRole = normalizeRole(userRole);
  const isPortalRole = ['student', 'parent'].includes(normalizedRole);
  const isStudentMode = Boolean(selfService || isPortalRole);
  const canCollect =
    !isStudentMode && !readOnly && hasModule('fees') && can('COLLECT_FEE');
  const canEdit =
    !isStudentMode && !readOnly && hasModule('fees') && can('EDIT_FEE_RECORD');

  const [ledger, setLedger] = useState(initialLedger);
  const [isLoading, setLoading] = useState(!initialLedger);
  const [isSyncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('invoices');
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState({});
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');

  // Modals state
  const [payOnlineOpen, setPayOnlineOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);
  const [presetInvoiceIds, setPresetInvoiceIds] = useState([]);
  const [customFeeOpen, setCustomFeeOpen] = useState(false);
  const [concessionOpen, setConcessionOpen] = useState(false);
  const [waiveInvoiceTarget, setWaiveInvoiceTarget] = useState(null);
  const [rebateOpen, setRebateOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);

  // Confirm / Reason Action Modal (cheque bounce / void receipt / clear cheque / remove concession)
  const [confirmState, setConfirmState] = useState({ open: false, type: '', target: null, label: '' });
  const [reasonModal, setReasonModal] = useState({
    open: false,
    type: '', // 'bounce' | 'void'
    payment: null,
    reason: '',
    submitting: false,
  });
  const [actionBusyKey, setActionBusyKey] = useState('');

  // PDF Preview Blob state
  const [pdfViewer, setPdfViewer] = useState({ open: false, url: '', title: '', subtitle: '' });
  const activePdfRevokeRef = useRef(null);
  const onLedgerUpdatedRef = useRef(onLedgerUpdated);
  onLedgerUpdatedRef.current = onLedgerUpdated;
  const ledgerRef = useRef(ledger);
  ledgerRef.current = ledger;
  const hasInitialLedger = Boolean(initialLedger);

  useEffect(() => {
    if (initialLedger) {
      setLedger(initialLedger);
      setLoading(false);
    }
  }, [initialLedger]);

  const loadLedger = useCallback(
    async (signal) => {
      if (!studentId) return;
      if (!ledgerRef.current) setLoading(true);
      setErrorMsg('');
      try {
        const res = await getStudentLedger(
          studentId,
          sessionId ? { sessionId } : {},
          { signal, localErrorUi: true }
        );
        if (!signal?.aborted) {
          setLedger(res);
          onLedgerUpdatedRef.current?.(res);
        }
      } catch (err) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          setErrorMsg(getFeeErrorMessage(err, 'Unable to load student fee ledger.'));
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [studentId, sessionId]
  );

  useEffect(() => {
    if (hasInitialLedger || isStudentMode) return undefined;
    const controller = new AbortController();
    loadLedger(controller.signal);
    return () => controller.abort();
  }, [loadLedger, hasInitialLedger, isStudentMode]);

  // Handle redirect-back URL query ?cf_order_id=...
  useEffect(() => {
    if (typeof window === 'undefined' || !studentId) return;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get('cf_order_id');
    if (!cfOrderId) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await verifyCashfreeOrder(cfOrderId);
        if (cancelled) return;
        if (res?.verified) {
          toast.success(`Online payment verified (${res.payment?.receiptNumber || cfOrderId}).`);
        } else {
          toast('Payment verification checked. Click Verify Order if still pending.');
        }
        params.delete('cf_order_id');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
        await loadLedger();
      } catch {
        // Ignore transient verification error on unrelated query strings
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [studentId, loadLedger]);

  useEffect(
    () => () => {
      if (activePdfRevokeRef.current) {
        activePdfRevokeRef.current();
        activePdfRevokeRef.current = null;
      }
    },
    []
  );

  const openBlobPdf = async (fetcher, title, subtitle) => {
    try {
      const { url, revoke } = await fetcher();
      if (activePdfRevokeRef.current) activePdfRevokeRef.current();
      activePdfRevokeRef.current = revoke;
      setPdfViewer({ open: true, url, title, subtitle });
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Unable to generate PDF document.'));
    }
  };

  const handleClosePdfViewer = () => {
    setPdfViewer({ open: false, url: '', title: '', subtitle: '' });
    if (activePdfRevokeRef.current) {
      activePdfRevokeRef.current();
      activePdfRevokeRef.current = null;
    }
  };

  const handleSyncFromConfig = async () => {
    if (!studentId) return;
    setSyncing(true);
    try {
      const updated = await syncStudentLedger(studentId, sessionId ? { sessionId } : {});
      setLedger(updated);
      if (onLedgerUpdated) onLedgerUpdated(updated);
      toast.success('Fee ledger synced cleanly with Payment Configuration.');
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Failed to sync student fees.'));
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleOptIn = async (head, isOptedIn) => {
    const key = `optin:${head.code}`;
    setActionBusyKey(key);
    try {
      const updated = await toggleOptIn(studentId, {
        feeHeadId: head._id || head.id,
        feeHeadCode: head.code,
        optIn: !isOptedIn,
      });
      setLedger(updated);
      if (onLedgerUpdated) onLedgerUpdated(updated);
      toast.success(
        !isOptedIn ? `Opted into ${head.name}.` : `Removed optional ${head.name}.`
      );
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Could not update optional subscription.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const handlePostLibraryFine = async (loanId) => {
    setActionBusyKey(`lib:${loanId}`);
    try {
      await postLibraryFineToFees(loanId);
      toast.success('Library fine posted to Student Fee Ledger.');
      await loadLedger();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Could not post library fine.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const handleSendReminder = async () => {
    setActionBusyKey('remind');
    try {
      const res = await sendReminders({ studentIds: [studentId] });
      toast.success(`Fee reminder dispatched (${res.sentCount || 1} recipient(s)).`);
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Failed to send fee reminder.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const handleVerifyGatewayOrder = async (orderId) => {
    setActionBusyKey(`cf:${orderId}`);
    try {
      const res = await verifyCashfreeOrder(orderId);
      if (res?.verified) {
        toast.success(`Verified payment & issued receipt ${res.payment?.receiptNumber}.`);
      } else {
        toast(`Gateway status: ${res?.orderStatus || 'Pending'}`);
      }
      await loadLedger();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Verification check failed.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const executeConfirmedAction = async () => {
    const { type, target } = confirmState;
    if (!type || !target) return;
    setActionBusyKey(`${type}:${target._id || target.id}`);
    try {
      if (type === 'clear_cheque') {
        await updateChequeStatus(target._id || target.id, { action: 'clear' });
        toast.success(`Cheque ${target.receiptNumber} marked as cleared.`);
      } else if (type === 'remove_concession') {
        await removeConcession(studentId, target.id);
        toast.success('Concession removed & invoices recalculated.');
      }
      setConfirmState({ open: false, type: '', target: null, label: '' });
      await loadLedger();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Action failed.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const executeReasonAction = async (e) => {
    e.preventDefault();
    const { type, payment, reason } = reasonModal;
    if (!payment || !reason.trim()) return;
    setReasonModal((prev) => ({ ...prev, submitting: true }));
    try {
      if (type === 'bounce') {
        await updateChequeStatus(payment._id || payment.id, {
          action: 'bounce',
          reason: reason.trim(),
        });
        toast.success('Cheque marked as bounced; penalty billed if configured.');
      } else if (type === 'void') {
        await voidReceipt(payment._id || payment.id, { reason: reason.trim() });
        toast.success(`Receipt ${payment.receiptNumber} voided.`);
      }
      setReasonModal({ open: false, type: '', payment: null, reason: '', submitting: false });
      await loadLedger();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Operation failed.'));
      setReasonModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const currency = ledger?.globalPolicies?.currencySymbol || '₹';
  const totals = ledger?.totals || {};
  const invoices = useMemo(() => ledger?.invoices || [], [ledger?.invoices]);
  const payments = useMemo(() => ledger?.payments || [], [ledger?.payments]);
  const gatewayOrders = useMemo(() => ledger?.gatewayOrders || [], [ledger?.gatewayOrders]);
  const refunds = useMemo(() => ledger?.refunds || [], [ledger?.refunds]);
  const optInCodes = useMemo(
    () => new Set((ledger?.plan?.optionalOptIns || []).map((o) => o.feeHeadCode)),
    [ledger?.plan?.optionalOptIns]
  );

  const invoiceRows = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return invoices
      .filter((inv) => {
        if (invoiceStatusFilter && inv.status !== invoiceStatusFilter) return false;
        if (
          q &&
          ![inv.title, inv.invoiceNumber, inv.billingPeriodKey, inv.status].some((v) =>
            String(v || '').toLowerCase().includes(q)
          )
        ) {
          return false;
        }
        return true;
      })
      .map((inv, idx) => ({ ...inv, id: String(inv._id || inv.id || idx) }));
  }, [invoices, invoiceSearch, invoiceStatusFilter]);

  const openedInvoiceRows = useMemo(
    () => invoiceRows.filter((inv) => Boolean(expandedInvoiceIds[inv.id])),
    [invoiceRows, expandedInvoiceIds]
  );

  const paymentRows = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return payments
      .filter((pay) =>
        !q ||
        [pay.receiptNumber, pay.clearanceStatus, pay.gatewayProvider].some((v) =>
          String(v || '').toLowerCase().includes(q)
        )
      )
      .map((pay, idx) => ({ ...pay, id: String(pay._id || pay.id || idx) }));
  }, [payments, paymentSearch]);

  const gatewayOrderRows = useMemo(
    () => gatewayOrders.map((ord, idx) => ({ ...ord, id: String(ord.orderId || ord._id || idx) })),
    [gatewayOrders]
  );

  const optionalHeadRows = useMemo(
    () =>
      (ledger?.optionalHeads || []).map((head, idx) => ({
        ...head,
        id: String(head._id || head.code || idx),
      })),
    [ledger?.optionalHeads]
  );

  const refundRows = useMemo(
    () => refunds.map((rf, idx) => ({ ...rf, id: String(rf._id || rf.refundNumber || idx) })),
    [refunds]
  );

  const unpostedLibraryRows = useMemo(
    () =>
      (ledger?.unpaidLibraryLoans || [])
        .filter((l) => l.fineRemaining > 0 && !l.alreadyBilled)
        .map((l) => ({ ...l, id: String(l._id) })),
    [ledger?.unpaidLibraryLoans]
  );

  const isSessionReadOnly = readOnly || Boolean(ledger?.session?.readOnly);
  const canPayOnline =
    Boolean(ledger?.gatewayStatus?.enabled) &&
    !isSessionReadOnly &&
    hasModule('fees') &&
    can('PAY_ONLINE_FEE') &&
    Number(totals.balanceDue || 0) > 0;

  if (isStudentMode) {
    return (
      <StudentFeesView
        initialLedger={ledger || initialLedger}
        embedded
        readOnly={readOnly}
        onLedgerUpdated={onLedgerUpdated}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <ListFeedSkeleton rows={compact ? 3 : 4} label="Loading student fee ledger..." />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
        <Button variant="outline" size="xs" icon={RefreshCw} onClick={() => loadLedger()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!ledger) return null;

  const subTabs = [
    { id: 'invoices', label: 'Invoices & Breakdown', icon: Receipt, count: invoices.filter((i) => i.status !== 'voided').length },
    { id: 'payments', label: 'Receipts & Cashfree', icon: CreditCard, count: payments.length },
    { id: 'optin', label: 'Optional Fees', icon: Sparkles, count: ledger.optionalHeads?.length || 0 },
    { id: 'clearance', label: 'No-Dues & Refunds', icon: ShieldCheck, count: refunds.length },
  ];

  return (
    <div className="space-y-4">
      {isSessionReadOnly && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <Lock size={14} className="shrink-0" />
          <span>
            Viewing archived/read-only academic session ({ledger.session?.sessionName}). Collections and edits are locked.
          </span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Net Billed
          </p>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {formatCurrency(totals.grandTotal || 0, currency)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Disc: {formatCurrency(totals.discount || 0, currency)} · Fine:{' '}
            {formatCurrency(totals.fine || 0, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Total Paid
          </p>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatCurrency(totals.paidAmount || 0, currency)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {Number(totals.pendingClearanceAmount || 0) > 0
              ? `Pending Cheque: ${formatCurrency(totals.pendingClearanceAmount, currency)}`
              : `Waived: ${formatCurrency(totals.waivedAmount || 0, currency)}`}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-3.5 shadow-sm ${
            Number(totals.balanceDue || 0) > 0
              ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20'
              : 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Balance Due
          </p>
          <p
            className={`text-lg font-extrabold mt-0.5 ${
              Number(totals.balanceDue || 0) > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(totals.balanceDue || 0, currency)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {Number(totals.balanceDue || 0) <= 0 ? 'All dues settled' : `${invoices.filter((i) => i.status === 'overdue').length} overdue invoice(s)`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Deposit &amp; Wallet
          </p>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
            {formatCurrency(totals.depositHeld || 0, currency)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
            <Wallet size={11} className="text-orange-500" />
            Wallet Credit: {formatCurrency(totals.creditBalance || 0, currency)}
          </p>
        </div>
      </div>

      {/* Integrated Modules & Services Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* School Tariff */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <GraduationCap size={15} className="text-orange-500 shrink-0" />
              <span>School Plan · {ledger.student?.className || 'Class'}</span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {ledger.student?.studentType} · {ledger.student?.admissionType} ·{' '}
              {ledger.student?.studentCategory}
            </p>
          </div>
          {ledger.classStructure ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              Configured
            </span>
          ) : can('UPDATE_SETTINGS') ? (
            <Link
              to="/settings/payment-configuration"
              className="text-[11px] font-bold text-orange-600 hover:underline shrink-0"
            >
              Configure
            </Link>
          ) : null}
        </div>

        {/* Hostel Integration */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <BedDouble size={15} className="text-violet-500 shrink-0" />
              <span>
                {ledger.hostelSummary
                  ? ledger.hostelSummary.hostelName || 'Hostel Resident'
                  : 'Hostel Facility'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {ledger.hostelSummary
                ? `Room ${ledger.hostelSummary.room || '—'} · ${ledger.hostelSummary.roomType || 'Standard'}`
                : 'Day Scholar (no hostel billing)'}
            </p>
          </div>
          {ledger.hostelSummary?.messRebateEnabled && canEdit && !isSessionReadOnly && (
            <Button variant="ghost" size="xs" onClick={() => setRebateOpen(true)}>
              Mess Rebate
            </Button>
          )}
        </div>

        {/* Transport Integration */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
              <Bus size={15} className="text-sky-500 shrink-0" />
              <span>
                {ledger.transportSummary
                  ? ledger.transportSummary.routeName || 'Transport Active'
                  : 'Transport Facility'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {ledger.transportSummary
                ? `${ledger.transportSummary.stopLabel || ledger.transportSummary.sourceLabel} · ${ledger.transportSummary.direction === 'round_trip' ? 'Round Trip' : 'One Way'}`
                : 'Not enrolled on any school bus route'}
            </p>
          </div>
          {ledger.transportSummary && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 shrink-0">
              {formatCurrency(ledger.transportSummary.monthlyFare, currency)}/mo
            </span>
          )}
        </div>
      </div>

      {/* Library Pending Fines Integration */}
      {unpostedLibraryRows.length > 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
            <BookOpen size={15} />
            <span>Unposted Library Overdue / Lost Book Fines</span>
          </div>
          <PaginatedFeeTable
            rows={unpostedLibraryRows}
            pageSize={5}
            tableLabel="Unposted library fines table"
            mobileColumnsCount={3}
            columns={[
              {
                headData: 'Book Title',
                showOnMobile: true,
                bodyData: (loan) => (
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {loan.bookTitle}
                  </span>
                ),
              },
              {
                headData: 'Loan Status',
                showOnMobile: false,
                bodyData: (loan) => <StatusBadge status={loan.status} label={loan.status} />,
              },
              {
                headData: 'Remaining Fine',
                showOnMobile: true,
                bodyData: (loan) => (
                  <strong className="text-rose-600">
                    {formatCurrency(loan.fineRemaining, currency)}
                  </strong>
                ),
              },
              {
                headData: 'Action',
                showOnMobile: true,
                bodyData: (loan) =>
                  canCollect ? (
                    <Button
                      variant="outline"
                      size="xs"
                      loading={actionBusyKey === `lib:${loan._id}`}
                      onClick={() => handlePostLibraryFine(loan._id)}
                    >
                      Post Fine to Fees
                    </Button>
                  ) : (
                    '—'
                  ),
              },
            ]}
          />
        </div>
      )}

      {/* Active Scholarships / Concessions Strip */}
      {(ledger.plan?.concessions?.length || 0) > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
            <Award size={14} className="text-orange-500" />
            Active Concessions &amp; Scholarships
          </p>
          <div className="flex flex-wrap gap-2">
            {ledger.plan.concessions.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-700 dark:text-orange-300 border border-orange-500/20"
              >
                <span>
                  {c.name} ({c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value, currency)})
                  {c.autoRule && c.autoRule !== 'none' ? ` · Auto (${c.autoRule})` : ''}
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        type: 'remove_concession',
                        target: c,
                        label: `Remove "${c.name}" concession and recalculate unpaid fees?`,
                      })
                    }
                    className="text-rose-500 hover:text-rose-700"
                    title="Remove concession"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {canPayOnline && (
          <Button
            variant="primary"
            size="sm"
            icon={CreditCard}
            onClick={() => {
              setPresetInvoiceIds([]);
              setPayOnlineOpen(true);
            }}
          >
            Pay Online ({formatCurrency(totals.balanceDue || 0, currency)})
          </Button>
        )}

        {canCollect && Number(totals.balanceDue || 0) > 0 && (
          <Button
            variant={canPayOnline ? 'outline' : 'primary'}
            size="sm"
            icon={Receipt}
            onClick={() => {
              setPresetInvoiceIds([]);
              setCollectOpen(true);
            }}
          >
            Collect Counter Fee
          </Button>
        )}

        {canCollect && (
          <Button
            variant="secondary"
            size="sm"
            icon={PlusCircle}
            onClick={() => setCustomFeeOpen(true)}
          >
            Add Custom Fee
          </Button>
        )}

        {canEdit && (
          <Button
            variant="secondary"
            size="sm"
            icon={Percent}
            onClick={() => setConcessionOpen(true)}
          >
            Apply Concession
          </Button>
        )}

        {canEdit && (Number(totals.depositHeld || 0) > 0 || Number(totals.creditBalance || 0) > 0) && (
          <Button
            variant="secondary"
            size="sm"
            icon={RotateCcw}
            onClick={() => setRefundOpen(true)}
          >
            Issue Refund
          </Button>
        )}

        {canCollect && (
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            loading={isSyncing}
            onClick={handleSyncFromConfig}
          >
            Sync Config
          </Button>
        )}

        {canCollect && !isSessionReadOnly && Number(totals.balanceDue || 0) > 0 && (
          <Button
            variant="ghost"
            size="sm"
            icon={Bell}
            loading={actionBusyKey === 'remind'}
            onClick={handleSendReminder}
          >
            Send Reminder
          </Button>
        )}
      </div>

      {/* Inner Ledger Tabs */}
      <Tabs tabs={subTabs} activeTab={activeSubTab} onChange={setActiveSubTab} />

      {/* 1. Invoices & Breakdown */}
      {activeSubTab === 'invoices' && (
        <PaginatedFeeTable
          rows={invoiceRows}
          pageSize={10}
          resetKey={`${invoiceSearch}|${invoiceStatusFilter}`}
          showToolbar
          totalDataLabel="Invoices"
          tableLabel="Student fee invoices table"
          mobileColumnsCount={3}
          collapseAttribute="id"
          openedRow={openedInvoiceRows}
          onRowClick={(inv) =>
            setExpandedInvoiceIds((prev) => ({ ...prev, [inv.id]: !prev[inv.id] }))
          }
          noRecordText="No fee invoices found for this session"
          noRecordDescription={
            canCollect
              ? 'Click "Sync Config" to generate from Payment Configuration.'
              : 'Invoices will appear here once billed.'
          }
          additionalFilters={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="Search invoice #, period, title..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>
              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold"
              >
                <option value="">All Statuses</option>
                <option value="overdue">Overdue</option>
                <option value="partial">Partial</option>
                <option value="pending">Pending</option>
                <option value="pending_clearance">Pending Cheque</option>
                <option value="paid">Paid</option>
                <option value="waived">Waived</option>
              </select>
            </div>
          }
          Collapse={(inv) => {
            const lineItems = (inv.items || [])
              .filter((it) => !it.isVoided)
              .map((it, idx) => ({
                ...it,
                id: String(it.itemKey || `${inv.id}_${idx}`),
              }));
            return (
              <PaginatedFeeTable
                rows={lineItems}
                pageSize={10}
                tableLabel={`Line items for invoice ${inv.invoiceNumber}`}
                mobileColumnsCount={3}
                noRecordText="No active fee heads on this invoice"
                columns={[
                  {
                    headData: 'Fee Head',
                    showOnMobile: true,
                    bodyData: (it) => (
                      <div className="text-left">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {it.feeHeadName}
                        </span>
                        {it.accountingType === 'liability_deposit' && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500">
                            Refundable Deposit
                          </span>
                        )}
                      </div>
                    ),
                  },
                  {
                    headData: 'Source',
                    showOnMobile: false,
                    bodyData: (it) => (
                      <span className="capitalize text-slate-500">
                        {(it.sourceModule || '').replace('_', ' ')}
                      </span>
                    ),
                  },
                  {
                    headData: 'Base',
                    showOnMobile: false,
                    bodyData: (it) => formatCurrency(it.baseAmount, currency),
                  },
                  {
                    headData: 'Disc',
                    showOnMobile: false,
                    bodyData: (it) => (
                      <span className="text-emerald-600">
                        {Number(it.discountAmount || 0) > 0
                          ? `-${formatCurrency(it.discountAmount, currency)}`
                          : '—'}
                      </span>
                    ),
                  },
                  {
                    headData: 'Tax',
                    showOnMobile: false,
                    bodyData: (it) => formatCurrency(it.taxAmount || 0, currency),
                  },
                  {
                    headData: 'Fine',
                    showOnMobile: false,
                    bodyData: (it) => (
                      <span className="text-rose-500">{formatCurrency(it.fineAmount || 0, currency)}</span>
                    ),
                  },
                  {
                    headData: 'Paid',
                    showOnMobile: true,
                    bodyData: (it) => (
                      <span className="text-emerald-600">{formatCurrency(it.paidAmount || 0, currency)}</span>
                    ),
                  },
                  {
                    headData: 'Balance',
                    showOnMobile: true,
                    bodyData: (it) => (
                      <span className="font-bold">{formatCurrency(it.balanceDue || 0, currency)}</span>
                    ),
                  },
                ]}
              />
            );
          }}
          columns={[
            {
              headData: 'Invoice',
              showOnMobile: true,
              bodyData: (inv) => (
                <div className="text-left">
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {inv.title || inv.invoiceNumber}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500">
                    #{inv.invoiceNumber} · {inv.billingPeriodKey || '—'}
                  </p>
                </div>
              ),
            },
            {
              headData: 'Due Date',
              showOnMobile: false,
              bodyData: (inv) => formatDate(inv.dueDate),
            },
            {
              headData: 'Net Total',
              showOnMobile: false,
              bodyData: (inv) => formatCurrency(inv.grandTotal, currency),
            },
            {
              headData: 'Paid',
              showOnMobile: false,
              bodyData: (inv) => (
                <span className="font-semibold text-emerald-600">
                  {formatCurrency(inv.paidAmount, currency)}
                </span>
              ),
            },
            {
              headData: 'Balance Due',
              showOnMobile: true,
              bodyData: (inv) => (
                <span
                  className={`font-extrabold ${
                    Number(inv.balanceDue || 0) > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(inv.balanceDue || 0, currency)}
                </span>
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
              headData: 'Actions',
              showOnMobile: true,
              bodyData: (inv) => {
                const isExpanded = Boolean(expandedInvoiceIds[inv.id]);
                return (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={FileText}
                      onClick={() =>
                        openBlobPdf(
                          () => fetchInvoicePdfBlobUrl(inv.id, inv.invoiceNumber),
                          `Fee Challan · ${inv.invoiceNumber}`,
                          inv.title
                        )
                      }
                    >
                      Challan
                    </Button>

                    {canPayOnline && Number(inv.balanceDue || 0) > 0 && (
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          setPresetInvoiceIds([inv.id]);
                          setPayOnlineOpen(true);
                        }}
                      >
                        Pay
                      </Button>
                    )}

                    {canCollect && Number(inv.balanceDue || 0) > 0 && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setPresetInvoiceIds([inv.id]);
                          setCollectOpen(true);
                        }}
                      >
                        Collect
                      </Button>
                    )}

                    {canEdit && Number(inv.balanceDue || 0) > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => setWaiveInvoiceTarget(inv)}
                      >
                        Waive
                      </Button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedInvoiceIds((prev) => ({ ...prev, [inv.id]: !prev[inv.id] }))
                      }
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Toggle invoice line items"
                    >
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>
                );
              },
            },
          ]}
        />
      )}

      {/* 2. Receipts & Cashfree Orders */}
      {activeSubTab === 'payments' && (
        <div className="space-y-4">
          <PaginatedFeeTable
            rows={paymentRows}
            pageSize={10}
            resetKey={paymentSearch}
            showToolbar
            totalDataLabel="Receipts"
            tableLabel="Student fee receipts table"
            mobileColumnsCount={3}
            noRecordText="No payment receipts recorded yet"
            additionalFilters={
              <div className="relative min-w-[200px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Search receipt #, status..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>
            }
            columns={[
              {
                headData: 'Receipt #',
                showOnMobile: true,
                bodyData: (pay) => (
                  <div className="text-left">
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                      {pay.receiptNumber}
                    </span>
                    {pay.gatewayProvider && (
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                        Cashfree Online
                      </span>
                    )}
                    {(pay.bounceReason || pay.voidReason) && (
                      <p className="text-[11px] text-rose-500 mt-0.5">
                        {pay.bounceReason || pay.voidReason}
                      </p>
                    )}
                  </div>
                ),
              },
              {
                headData: 'Date',
                showOnMobile: false,
                bodyData: (pay) => formatDate(pay.paymentDate || pay.createdAt),
              },
              {
                headData: 'Modes',
                showOnMobile: false,
                bodyData: (pay) =>
                  (pay.tenders || [])
                    .map(
                      (t) =>
                        `${t.method}: ${formatCurrency(t.amount, currency)}${t.chequeNumber ? ` (#${t.chequeNumber})` : t.reference ? ` (${t.reference})` : ''}`
                    )
                    .join(' + '),
              },
              {
                headData: 'Status',
                showOnMobile: false,
                bodyData: (pay) => (
                  <StatusBadge
                    status={
                      pay.clearanceStatus === 'cleared'
                        ? 'paid'
                        : pay.clearanceStatus === 'bounced' || pay.clearanceStatus === 'voided'
                          ? 'rejected'
                          : 'pending'
                    }
                    label={pay.clearanceStatus?.replace('_', ' ')}
                  />
                ),
              },
              {
                headData: 'Amount',
                showOnMobile: true,
                bodyData: (pay) => (
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(pay.totalAmount, currency)}
                  </span>
                ),
              },
              {
                headData: 'Actions',
                showOnMobile: true,
                bodyData: (pay) => (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      icon={FileText}
                      onClick={() =>
                        openBlobPdf(
                          () => fetchReceiptPdfBlobUrl(pay.id, pay.receiptNumber),
                          `Fee Receipt · ${pay.receiptNumber}`,
                          `Student: ${ledger.student?.name}`
                        )
                      }
                    >
                      Receipt PDF
                    </Button>

                    {canEdit && pay.clearanceStatus === 'pending_clearance' && (
                      <>
                        <Button
                          variant="secondary"
                          size="xs"
                          icon={CheckCircle2}
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              type: 'clear_cheque',
                              target: pay,
                              label: `Mark Cheque receipt ${pay.receiptNumber} (${formatCurrency(pay.totalAmount, currency)}) as Cleared?`,
                            })
                          }
                        >
                          Clear
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="xs"
                          icon={XCircle}
                          onClick={() =>
                            setReasonModal({
                              open: true,
                              type: 'bounce',
                              payment: pay,
                              reason: 'Insufficient funds / Dishonored by bank',
                              submitting: false,
                            })
                          }
                        >
                          Bounce
                        </Button>
                      </>
                    )}

                    {canEdit && pay.clearanceStatus === 'cleared' && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() =>
                          setReasonModal({
                            open: true,
                            type: 'void',
                            payment: pay,
                            reason: '',
                            submitting: false,
                          })
                        }
                      >
                        Void
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />

          {/* Gateway Orders History */}
          {gatewayOrderRows.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Cashfree Online Gateway Attempts ({gatewayOrderRows.length})
              </p>
              <PaginatedFeeTable
                rows={gatewayOrderRows}
                pageSize={5}
                tableLabel="Cashfree gateway order history"
                mobileColumnsCount={3}
                columns={[
                  {
                    headData: 'Order ID',
                    showOnMobile: true,
                    bodyData: (ord) => (
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                        {ord.orderId}
                      </span>
                    ),
                  },
                  {
                    headData: 'Date',
                    showOnMobile: false,
                    bodyData: (ord) => formatDate(ord.createdAt),
                  },
                  {
                    headData: 'Amount',
                    showOnMobile: true,
                    bodyData: (ord) => formatCurrency(ord.amount, currency),
                  },
                  {
                    headData: 'Status',
                    showOnMobile: false,
                    bodyData: (ord) => (
                      <StatusBadge
                        status={ord.status === 'PAID' ? 'paid' : ord.status === 'FAILED' ? 'rejected' : 'pending'}
                        label={ord.status}
                      />
                    ),
                  },
                  {
                    headData: 'Action',
                    showOnMobile: true,
                    bodyData: (ord) =>
                      ord.status !== 'PAID' ? (
                        <Button
                          variant="outline"
                          size="xs"
                          loading={actionBusyKey === `cf:${ord.orderId}`}
                          onClick={() => handleVerifyGatewayOrder(ord.orderId)}
                        >
                          Re-Verify
                        </Button>
                      ) : (
                        'Settled'
                      ),
                  },
                ]}
              />
            </div>
          )}
        </div>
      )}

      {/* 3. Optional Fee Opt-Ins */}
      {activeSubTab === 'optin' && (
        <PaginatedFeeTable
          rows={optionalHeadRows}
          pageSize={10}
          showToolbar
          totalDataLabel="Optional Fees"
          tableLabel="Optional fee opt-ins table"
          mobileColumnsCount={3}
          noRecordText="No optional fee heads configured"
          noRecordDescription="Add opt-in fee heads in Settings -> Payment Configuration -> Other & Custom."
          columns={[
            {
              headData: 'Fee Head',
              showOnMobile: true,
              bodyData: (head) => (
                <span className="font-bold text-slate-900 dark:text-white">{head.name}</span>
              ),
            },
            {
              headData: 'Code',
              showOnMobile: false,
              bodyData: (head) => <span className="font-mono text-slate-500">{head.code}</span>,
            },
            {
              headData: 'Category',
              showOnMobile: false,
              bodyData: (head) => <span className="capitalize">{head.category || 'custom'}</span>,
            },
            {
              headData: 'Amount',
              showOnMobile: true,
              bodyData: (head) => (
                <span className="font-extrabold">
                  {formatCurrency(head.defaultAmount || 0, currency)}
                </span>
              ),
            },
            {
              headData: 'Subscription',
              showOnMobile: true,
              bodyData: (head) => {
                const isOpted = optInCodes.has(head.code);
                return (
                  <Button
                    variant={isOpted ? 'outline-danger' : 'outline'}
                    size="xs"
                    disabled={isSessionReadOnly}
                    loading={actionBusyKey === `optin:${head.code}`}
                    onClick={() => handleToggleOptIn(head, isOpted)}
                  >
                    {isOpted ? 'Opt Out' : 'Opt In'}
                  </Button>
                );
              },
            },
          ]}
        />
      )}

      {/* 4. No-Dues Clearance & Refunds */}
      {activeSubTab === 'clearance' && (
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              ledger.clearance?.cleared
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                : 'border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {ledger.clearance?.cleared ? (
                <ShieldCheck size={22} className="text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert size={22} className="text-rose-500 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {ledger.clearance?.cleared
                    ? 'No-Dues Cleared (Eligible for TC & Alumni Progression)'
                    : 'Clearance Pending Before Transfer Certificate Issue'}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                  Unpaid Fees: {formatCurrency(ledger.clearance?.unpaidFees || 0, currency)} · Pending
                  Cheques: {formatCurrency(ledger.clearance?.pendingCheques || 0, currency)} · Open
                  Library Books/Fines: {ledger.clearance?.libraryIssuesCount || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Deposit &amp; Excess Credit Refunds ({refundRows.length})
            </p>
            <PaginatedFeeTable
              rows={refundRows}
              pageSize={10}
              tableLabel="Student fee refunds table"
              mobileColumnsCount={3}
              noRecordText="No refunds issued for this student yet"
              columns={[
                {
                  headData: 'Refund #',
                  showOnMobile: true,
                  bodyData: (rf) => (
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {rf.refundNumber}
                    </span>
                  ),
                },
                {
                  headData: 'Source',
                  showOnMobile: false,
                  bodyData: (rf) => (
                    <span className="capitalize">{(rf.refundType || '').replace('_', ' ')}</span>
                  ),
                },
                {
                  headData: 'Method',
                  showOnMobile: false,
                  bodyData: (rf) => rf.method || 'Bank Transfer',
                },
                {
                  headData: 'Date',
                  showOnMobile: false,
                  bodyData: (rf) => formatDate(rf.paidAt || rf.createdAt),
                },
                {
                  headData: 'Net Refund',
                  showOnMobile: true,
                  bodyData: (rf) => (
                    <span className="font-extrabold">
                      {formatCurrency(rf.netRefundAmount, currency)}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      )}

      {/* Interactive Modals */}
      <CashfreePayModal
        open={payOnlineOpen}
        onClose={() => setPayOnlineOpen(false)}
        ledger={ledger}
        defaultSelectedInvoiceIds={presetInvoiceIds}
        onPaymentSettled={() => loadLedger()}
        onPreviewReceiptPdf={(payment) =>
          openBlobPdf(
            () => fetchReceiptPdfBlobUrl(payment._id || payment.id, payment.receiptNumber),
            `Fee Receipt · ${payment.receiptNumber}`,
            `Student: ${ledger.student?.name}`
          )
        }
      />

      <CollectPaymentModal
        open={collectOpen}
        onClose={() => setCollectOpen(false)}
        ledger={ledger}
        defaultSelectedInvoiceIds={presetInvoiceIds}
        onCollected={() => loadLedger()}
        onPreviewReceiptPdf={(payment) =>
          openBlobPdf(
            () => fetchReceiptPdfBlobUrl(payment._id || payment.id, payment.receiptNumber),
            `Fee Receipt · ${payment.receiptNumber}`,
            `Student: ${ledger.student?.name}`
          )
        }
      />

      <CustomFeeModal
        open={customFeeOpen}
        onClose={() => setCustomFeeOpen(false)}
        feeHeads={ledger.feeHeads || []}
        student={ledger.student}
        currencySymbol={currency}
        sessionId={ledger.session?._id || ''}
        onCreated={() => loadLedger()}
      />

      <ApplyConcessionModal
        open={concessionOpen}
        onClose={() => setConcessionOpen(false)}
        studentId={String(studentId)}
        concessionMasters={ledger.concessionMasters || []}
        currencySymbol={currency}
        onApplied={() => loadLedger()}
      />

      <WaiveInvoiceModal
        open={Boolean(waiveInvoiceTarget)}
        onClose={() => setWaiveInvoiceTarget(null)}
        invoice={waiveInvoiceTarget}
        currencySymbol={currency}
        onWaived={() => loadLedger()}
      />

      <HostelRebateModal
        open={rebateOpen}
        onClose={() => setRebateOpen(false)}
        studentId={String(studentId)}
        onApplied={() => loadLedger()}
      />

      <IssueRefundModal
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        studentId={String(studentId)}
        depositHeld={Number(totals.depositHeld || 0)}
        creditBalance={Number(totals.creditBalance || 0)}
        currencySymbol={currency}
        onIssued={() => loadLedger()}
      />

      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState({ open: false, type: '', target: null, label: '' })}
        onConfirm={executeConfirmedAction}
        danger={confirmState.type === 'remove_concession'}
        title="Confirm Action"
        message={confirmState.label}
        loading={Boolean(actionBusyKey)}
      />

      {/* Reason input modal for Void / Cheque Bounce */}
      <Modal
        open={reasonModal.open}
        onClose={() =>
          !reasonModal.submitting &&
          setReasonModal({ open: false, type: '', payment: null, reason: '', submitting: false })
        }
        title={reasonModal.type === 'bounce' ? 'Mark Cheque Bounced' : 'Void Fee Receipt'}
        subtitle={reasonModal.payment?.receiptNumber || ''}
        size="sm"
      >
        <form onSubmit={executeReasonAction} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Audit Reason *
            </label>
            <input
              type="text"
              required
              value={reasonModal.reason}
              onChange={(e) => setReasonModal((p) => ({ ...p, reason: e.target.value }))}
              placeholder={
                reasonModal.type === 'bounce'
                  ? 'e.g. Signature mismatch / Insufficient balance'
                  : 'e.g. Duplicate entry / Wrong student posted'
              }
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="secondary"
              size="sm"
              disabled={reasonModal.submitting}
              onClick={() =>
                setReasonModal({ open: false, type: '', payment: null, reason: '', submitting: false })
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={reasonModal.submitting}
            >
              {reasonModal.type === 'bounce' ? 'Mark Bounced' : 'Void Receipt'}
            </Button>
          </div>
        </form>
      </Modal>

      <PdfViewerModal
        open={pdfViewer.open}
        onClose={handleClosePdfViewer}
        url={pdfViewer.url}
        title={pdfViewer.title}
        subtitle={pdfViewer.subtitle}
      />
    </div>
  );
}

StudentFeeLedgerPanel.propTypes = {
  studentId: PropTypes.string.isRequired,
  initialLedger: PropTypes.object,
  readOnly: PropTypes.bool,
  selfService: PropTypes.bool,
  sessionId: PropTypes.string,
  compact: PropTypes.bool,
  onLedgerUpdated: PropTypes.func,
};
