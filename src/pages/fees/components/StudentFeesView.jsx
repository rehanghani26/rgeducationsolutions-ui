import PropTypes from 'prop-types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Building2,
  Bus,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useRoleAccess } from '../../../config/access.jsx';
import { ROUTES } from '../../../routes/routes.js';
import Button from '../../../components/ui/Button.jsx';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import Tabs from '../../../components/ui/Tabs.jsx';
import { ListFeedSkeleton } from '../../../components/ui/Loader.jsx';
import PdfViewerModal from '../../../components/ui/PdfViewerModal.jsx';
import {
  fetchInvoicePdfBlobUrl,
  fetchReceiptPdfBlobUrl,
  getFeeErrorMessage,
  getMyFees,
  toggleOptIn,
  verifyCashfreeOrder,
} from '../../../services/feeService.js';
import CashfreePayModal from './CashfreePayModal.jsx';
import PaginatedFeeTable from './PaginatedFeeTable.jsx';

const formatCurrency = (amount, symbol = '₹') => {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
};

const INVOICE_BADGE = {
  paid: 'paid',
  partial: 'partial',
  pending: 'pending',
  overdue: 'overdue',
  waived: 'settled',
  voided: 'rejected',
};

/**
 * Student-facing Self-Service Fees & Online Payment View.
 * Strictly exposes student-safe actions: Online Cashfree Payment, Challan/Receipt PDF,
 * Re-Verify online orders, Optional Fee Opt-In/Opt-Out, and Clearance read-only summary.
 */
export default function StudentFeesView({
  initialLedger = null,
  embedded = false,
  readOnly = false,
  onLedgerUpdated = null,
}) {
  const { hasModule, can } = useRoleAccess();

  const [ledgerData, setLedgerData] = useState(initialLedger);
  const [childrenList, setChildrenList] = useState(initialLedger ? [initialLedger] : []);
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialLedger?.student?._id ? String(initialLedger.student._id) : ''
  );
  const [gatewayStatus, setGatewayStatus] = useState(initialLedger?.gatewayStatus || null);
  const [isLoading, setLoading] = useState(!initialLedger);
  const [errorMsg, setErrorMsg] = useState('');

  const [activeSubTab, setActiveSubTab] = useState('invoices');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState({});
  const [actionBusyKey, setActionBusyKey] = useState('');

  const [payOnlineOpen, setPayOnlineOpen] = useState(false);
  const [presetInvoiceIds, setPresetInvoiceIds] = useState([]);
  const [pdfViewer, setPdfViewer] = useState({
    open: false,
    url: '',
    title: '',
    subtitle: '',
  });
  const activePdfRevokeRef = useRef(null);
  const onLedgerUpdatedRef = useRef(onLedgerUpdated);
  onLedgerUpdatedRef.current = onLedgerUpdated;

  const hasInitialLedger = Boolean(initialLedger);
  const initialStudentId = initialLedger?.student?._id ? String(initialLedger.student._id) : '';

  useEffect(() => {
    if (initialLedger) {
      setLedgerData(initialLedger);
      setChildrenList([initialLedger]);
      setSelectedStudentId(String(initialLedger.student?._id || ''));
      setGatewayStatus(initialLedger.gatewayStatus || null);
      setLoading(false);
    }
  }, [initialLedger]);

  const loadMyFees = useCallback(async (signal) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await getMyFees({ signal, localErrorUi: true });
      if (signal?.aborted) return;
      const list = res?.children || [];
      setChildrenList(list);
      setGatewayStatus(res?.gatewayStatus || null);
      if (hasInitialLedger) {
        const matched =
          list.find((c) => String(c.student?._id) === initialStudentId) ||
          list[0] ||
          null;
        if (matched) {
          setLedgerData(matched);
          onLedgerUpdatedRef.current?.(matched);
        }
      }
      setSelectedStudentId((prev) => {
        if (prev && list.some((c) => String(c.student?._id) === prev)) return prev;
        return list[0]?.student?._id ? String(list[0].student._id) : '';
      });
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        setErrorMsg(getFeeErrorMessage(err, 'Unable to load your fee ledger.'));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [hasInitialLedger, initialStudentId]);

  useEffect(() => {
    if (hasInitialLedger) return undefined;
    const controller = new AbortController();
    loadMyFees(controller.signal);
    return () => controller.abort();
  }, [loadMyFees, hasInitialLedger]);

  // Handle redirect-back URL query ?cf_order_id=...
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get('cf_order_id');
    if (!cfOrderId) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const res = await verifyCashfreeOrder(cfOrderId);
        if (cancelled) return;
        if (res?.verified) {
          toast.success(`Online payment verified (${res.payment?.receiptNumber || cfOrderId}).`);
        } else {
          toast('Payment verification checked. Click Re-Verify if still pending.');
        }
        params.delete('cf_order_id');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
        await loadMyFees();
      } catch {
        // Ignore unrelated query string errors
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadMyFees]);

  useEffect(
    () => () => {
      if (activePdfRevokeRef.current) {
        activePdfRevokeRef.current();
        activePdfRevokeRef.current = null;
      }
    },
    []
  );

  const ledger = useMemo(() => {
    if (initialLedger && ledgerData) return ledgerData;
    return (
      childrenList.find((c) => String(c.student?._id) === String(selectedStudentId)) ||
      childrenList[0] ||
      ledgerData ||
      null
    );
  }, [initialLedger, ledgerData, childrenList, selectedStudentId]);

  const studentId = String(ledger?.student?._id || '');
  const currency = '₹';
  const totals = ledger?.totals || {};
  const invoices = useMemo(() => ledger?.invoices || [], [ledger?.invoices]);
  const payments = useMemo(() => ledger?.payments || [], [ledger?.payments]);
  const gatewayOrders = useMemo(() => ledger?.gatewayOrders || [], [ledger?.gatewayOrders]);
  const refunds = useMemo(() => ledger?.refunds || [], [ledger?.refunds]);
  const isSessionReadOnly = readOnly || Boolean(ledger?.session?.readOnly);

  const gatewayInfo = ledger?.gatewayStatus || gatewayStatus;
  const canPayPermission = hasModule('fees') && can('PAY_ONLINE_FEE');
  const canPayOnline =
    canPayPermission &&
    Boolean(gatewayInfo?.enabled) &&
    !isSessionReadOnly &&
    Number(totals.balanceDue || 0) > 0;

  const overdueInvoices = useMemo(
    () => invoices.filter((inv) => inv.status === 'overdue' && Number(inv.balanceDue || 0) > 0),
    [invoices]
  );

  const invoiceRows = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return invoices
      .filter((inv) => {
        if (invoiceStatusFilter && inv.status !== invoiceStatusFilter) return false;
        if (!q) return true;
        return [inv.invoiceNumber, inv.title, inv.periodLabel, inv.status].some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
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
      .filter(
        (pay) =>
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

  const unpaidLibraryRows = useMemo(
    () => (ledger?.unpaidLibraryLoans || []).filter((l) => Number(l.fineRemaining || 0) > 0),
    [ledger?.unpaidLibraryLoans]
  );

  const optInCodes = new Set(
    (ledger?.plan?.optInHeads || []).map((o) => o.feeHeadCode).filter(Boolean)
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

  const handleToggleOptIn = async (head, isOptedIn) => {
    if (!studentId || isSessionReadOnly) return;
    const key = `optin:${head.code}`;
    setActionBusyKey(key);
    try {
      const updated = await toggleOptIn(studentId, {
        feeHeadId: head._id || head.id,
        feeHeadCode: head.code,
        optIn: !isOptedIn,
      });
      if (hasInitialLedger) {
        setLedgerData(updated);
      } else {
        setChildrenList((prev) =>
          prev.map((item) =>
            String(item.student?._id) === studentId ? { ...item, ...updated } : item
          )
        );
      }
      onLedgerUpdatedRef.current?.(updated);
      toast.success(!isOptedIn ? `Opted into ${head.name}.` : `Removed optional ${head.name}.`);
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Could not update optional subscription.'));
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
      await loadMyFees();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, 'Verification check failed.'));
    } finally {
      setActionBusyKey('');
    }
  };

  const studentTabs = [
    {
      id: 'invoices',
      label: 'Fee Schedule & Invoices',
      icon: Receipt,
      count: invoices.filter((i) => i.status !== 'voided').length,
    },
    {
      id: 'payments',
      label: 'Receipts & Online Attempts',
      icon: CreditCard,
      count: payments.length,
    },
    {
      id: 'optin',
      label: 'Optional Fees',
      icon: Sparkles,
      count: optionalHeadRows.length,
    },
    {
      id: 'clearance',
      label: 'No-Dues & Refunds',
      icon: ShieldCheck,
      count: refundRows.length,
    },
  ];

  return (
    <div className="space-y-4">
      {!embedded && (
        <PageHeader
          title="My Fees & Online Payment"
          subtitle="View your itemized school, hostel, transport, and custom dues — pay securely online via Cashfree."
          breadcrumbs={[
            { label: 'Dashboard', to: ROUTES.DASHBOARD },
            { label: 'My Fees' },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {gatewayInfo && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    gatewayInfo.configured
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <CreditCard size={13} />
                  {gatewayInfo.configured
                    ? `Cashfree Online Active (${gatewayInfo.mode === 'production' ? 'Live' : 'Sandbox'})`
                    : 'Pay at School Counter'}
                </span>
              )}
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
              <Button
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                onClick={() => loadMyFees()}
              >
                Refresh
              </Button>
            </div>
          }
        />
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <ListFeedSkeleton rows={4} label="Loading your fee summary..." />
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
          <Button variant="outline" size="xs" icon={RefreshCw} onClick={() => loadMyFees()}>
            Retry
          </Button>
        </div>
      ) : !ledger ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
          No linked student fee account found for your login yet.
        </div>
      ) : (
        <>
          {childrenList.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {childrenList.map((child) => {
                const sid = String(child.student?._id || '');
                const isSelected = sid === studentId;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => setSelectedStudentId(sid)}
                    className={`rounded-xl border px-3.5 py-2 text-left transition-all ${
                      isSelected
                        ? 'border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {child.student?.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {child.student?.className} · Due:{' '}
                      <strong>{formatCurrency(child.totals?.balanceDue || 0, currency)}</strong>
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {isSessionReadOnly && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <Lock size={14} className="shrink-0" />
              <span>
                Viewing archived academic session ({ledger.session?.sessionName}). Online payments and opt-ins are locked.
              </span>
            </div>
          )}

          {/* Student Details Summary Banner (Standalone /fees view) */}
          {!embedded && ledger.student && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {ledger.student.name}
                  </span>
                  {ledger.student.admissionNumber && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      {ledger.student.admissionNumber}
                    </span>
                  )}
                  {ledger.session?.sessionName && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      Session {ledger.session.sessionName}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>
                    {ledger.student.className || ledger.student.class || 'Class'}
                    {ledger.student.sectionName ? ` (${ledger.student.sectionName})` : ''}
                  </span>
                  {ledger.student.rollNumber != null && ledger.student.rollNumber !== '' && (
                    <span>· Roll #{ledger.student.rollNumber}</span>
                  )}
                  {ledger.student.studentType && <span>· {ledger.student.studentType}</span>}
                  {ledger.student.email && <span>· {ledger.student.email}</span>}
                  {ledger.student.contactNumber && <span>· {ledger.student.contactNumber}</span>}
                </p>
              </div>
              <Link to={`${ROUTES.SETTINGS}/my-profile`}>
                <Button variant="outline" size="xs" icon={UserCheck}>
                  My Full Profile
                </Button>
              </Link>
            </div>
          )}

          {/* Embedded primary Pay CTA when inside Student Profile tab */}
          {embedded && canPayOnline && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-200 dark:border-orange-900/50 bg-orange-50/70 dark:bg-orange-950/20 px-4 py-3">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Pending Fee Balance: {formatCurrency(totals.balanceDue || 0, currency)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Pay securely via UPI, Cards, or NetBanking with Cashfree.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={CreditCard}
                onClick={() => {
                  setPresetInvoiceIds([]);
                  setPayOnlineOpen(true);
                }}
              >
                Pay Online Now
              </Button>
            </div>
          )}

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Net Billed
              </p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                {formatCurrency(totals.grandTotal || 0, currency)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Discount: {formatCurrency(totals.discount || 0, currency)} · Fine:{' '}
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
                  : `${payments.length} receipt(s) recorded`}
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
                {Number(totals.balanceDue || 0) <= 0
                  ? 'All dues settled'
                  : `${overdueInvoices.length} overdue invoice(s)`}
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

          {/* Enrolled Services Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <GraduationCap size={15} className="text-orange-500 shrink-0" />
                  <span>School Plan · {ledger.student?.className || 'Class'}</span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {ledger.student?.studentType || 'Day Scholar'} · {ledger.student?.studentCategory || 'General'}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  ledger.classStructure
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/10 text-amber-600'
                }`}
              >
                {ledger.classStructure ? 'Active' : 'Pending Setup'}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Building2 size={15} className="text-orange-500 shrink-0" />
                  <span>Hostel Plan</span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {ledger.hostelSummary
                    ? `${ledger.hostelSummary.hostelName} (${ledger.hostelSummary.roomType}) · Bed ${ledger.hostelSummary.bedLabel}`
                    : 'Not enrolled in hostel'}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  ledger.hostelSummary
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {ledger.hostelSummary ? 'Active' : 'None'}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <Bus size={15} className="text-orange-500 shrink-0" />
                  <span>Transport Plan</span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {ledger.transportSummary
                    ? `${ledger.transportSummary.routeName} (${ledger.transportSummary.stopName || 'Stop'})`
                    : 'No transport route assigned'}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  ledger.transportSummary
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {ledger.transportSummary ? 'Active' : 'None'}
              </span>
            </div>
          </div>

          {/* Overdue Banner for Student */}
          {overdueInvoices.length > 0 && canPayOnline && (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/20 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                <AlertTriangle size={15} className="shrink-0" />
                <span>
                  {overdueInvoices.length} overdue invoice(s) totaling{' '}
                  {formatCurrency(
                    overdueInvoices.reduce((s, inv) => s + Number(inv.balanceDue || 0), 0),
                    currency
                  )}
                </span>
              </div>
              <Button
                variant="primary"
                size="xs"
                icon={CreditCard}
                onClick={() => {
                  setPresetInvoiceIds(overdueInvoices.map((i) => String(i._id)));
                  setPayOnlineOpen(true);
                }}
              >
                Pay Overdue Now
              </Button>
            </div>
          )}

          {/* Read-Only Unpaid Library Fine Notice */}
          {unpaidLibraryRows.length > 0 && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <BookOpen size={15} className="shrink-0" />
              <span>
                You have {unpaidLibraryRows.length} pending library fine(s) totaling{' '}
                <strong>
                  {formatCurrency(
                    unpaidLibraryRows.reduce((s, l) => s + Number(l.fineRemaining || 0), 0),
                    currency
                  )}
                </strong>
                . Return overdue books or contact the school library counter.
              </span>
            </div>
          )}

          {/* Read-Only Applied Scholarships & Concessions */}
          {(ledger.plan?.concessions || []).length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                <Award size={14} className="text-orange-500" />
                <span>Applied Scholarships &amp; Concessions</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ledger.plan.concessions.map((c) => (
                  <span
                    key={c.id || c.concessionCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-orange-500/10 text-orange-700 dark:text-orange-300 border border-orange-500/20"
                  >
                    <strong>{c.name || c.concessionCode}</strong>
                    <span>
                      ({c.type === 'percentage' ? `${c.value}%` : formatCurrency(c.value, currency)})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <Tabs tabs={studentTabs} activeTab={activeSubTab} onChange={setActiveSubTab} />

          {/* 1. Invoices & Breakdown */}
          {activeSubTab === 'invoices' && (
            <PaginatedFeeTable
              rows={invoiceRows}
              pageSize={10}
              resetKey={`${invoiceSearch}|${invoiceStatusFilter}`}
              showToolbar
              totalDataLabel="Invoices"
              tableLabel="Student fee schedule and invoices"
              mobileColumnsCount={3}
              openedRow={openedInvoiceRows}
              noRecordText="No invoices found for your fee account"
              additionalFilters={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px]">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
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
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="overdue">Overdue</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
              }
              columns={[
                {
                  headData: 'Invoice',
                  showOnMobile: true,
                  bodyData: (inv) => (
                    <div className="text-left">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {inv.periodLabel || inv.title}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">{inv.invoiceNumber}</p>
                    </div>
                  ),
                },
                {
                  headData: 'Due Date',
                  showOnMobile: false,
                  bodyData: (inv) => formatDate(inv.dueDate),
                },
                {
                  headData: 'Gross',
                  showOnMobile: false,
                  bodyData: (inv) => formatCurrency(inv.grossAmount, currency),
                },
                {
                  headData: 'Disc / Fine',
                  showOnMobile: false,
                  bodyData: (inv) => (
                    <span className="text-[11px]">
                      {Number(inv.discountAmount || 0) > 0 && (
                        <span className="text-emerald-600 mr-1.5">
                          -{formatCurrency(inv.discountAmount, currency)}
                        </span>
                      )}
                      {Number(inv.fineAmount || 0) > 0 && (
                        <span className="text-rose-600">
                          +{formatCurrency(inv.fineAmount, currency)}
                        </span>
                      )}
                      {Number(inv.discountAmount || 0) <= 0 &&
                        Number(inv.fineAmount || 0) <= 0 &&
                        '—'}
                    </span>
                  ),
                },
                {
                  headData: 'Paid',
                  showOnMobile: false,
                  bodyData: (inv) => formatCurrency(inv.paidAmount, currency),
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
                      {formatCurrency(inv.balanceDue, currency)}
                    </span>
                  ),
                },
                {
                  headData: 'Status',
                  showOnMobile: false,
                  bodyData: (inv) => (
                    <StatusBadge
                      status={INVOICE_BADGE[inv.status] || 'pending'}
                      label={inv.status}
                    />
                  ),
                },
                {
                  headData: 'Actions',
                  showOnMobile: true,
                  bodyData: (inv) => {
                    const isOpen = Boolean(expandedInvoiceIds[inv.id]);
                    return (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {canPayOnline && Number(inv.balanceDue || 0) > 0 && (
                          <Button
                            variant="primary"
                            size="xs"
                            icon={CreditCard}
                            onClick={() => {
                              setPresetInvoiceIds([String(inv._id)]);
                              setPayOnlineOpen(true);
                            }}
                          >
                            Pay
                          </Button>
                        )}
                        {inv.status !== 'voided' && (
                          <Button
                            variant="outline"
                            size="xs"
                            icon={FileText}
                            onClick={() =>
                              openBlobPdf(
                                () => fetchInvoicePdfBlobUrl(inv._id, inv.invoiceNumber),
                                `Fee Challan · ${inv.invoiceNumber}`,
                                `${inv.periodLabel || inv.title} · Balance ${formatCurrency(inv.balanceDue, currency)}`
                              )
                            }
                          >
                            Challan
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedInvoiceIds((prev) => ({ ...prev, [inv.id]: !isOpen }))
                          }
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="View itemized breakdown"
                        >
                          {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </div>
                    );
                  },
                },
              ]}
              openedRowBodyData={(inv) => (
                <div className="space-y-2 text-left">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {(inv.items || []).map((item, idx) => (
                      <div
                        key={item.itemKey || idx}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {item.feeHeadName}
                          </p>
                          <p className="text-[11px] text-slate-500 capitalize">
                            {item.sourceModule} · Paid {formatCurrency(item.paidAmount, currency)}
                            {Number(item.discountAmount || 0) > 0 &&
                              ` · Disc ${formatCurrency(item.discountAmount, currency)}`}
                          </p>
                        </div>
                        <span
                          className={`font-extrabold shrink-0 ${
                            Number(item.balanceDue || 0) > 0
                              ? 'text-rose-600'
                              : 'text-emerald-600'
                          }`}
                        >
                          {formatCurrency(item.balanceDue, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            />
          )}

          {/* 2. Receipts & Cashfree Online Attempts */}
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
                noRecordText="No payments recorded for your account yet"
                additionalFilters={
                  <div className="relative min-w-[200px]">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={paymentSearch}
                      onChange={(e) => setPaymentSearch(e.target.value)}
                      placeholder="Search receipt #, mode, status..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                }
                columns={[
                  {
                    headData: 'Receipt #',
                    showOnMobile: true,
                    bodyData: (pay) => (
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {pay.receiptNumber}
                      </span>
                    ),
                  },
                  {
                    headData: 'Date',
                    showOnMobile: false,
                    bodyData: (pay) => formatDate(pay.paidAt || pay.createdAt),
                  },
                  {
                    headData: 'Mode & Reference',
                    showOnMobile: false,
                    bodyData: (pay) => (
                      <span className="text-[11px]">
                        {(pay.tenders || []).map((t) => t.method).join(' + ') || 'Cashfree'}
                        {pay.gatewayOrderId ? ` · ${pay.gatewayOrderId}` : ''}
                      </span>
                    ),
                  },
                  {
                    headData: 'Status',
                    showOnMobile: false,
                    bodyData: (pay) => (
                      <StatusBadge
                        status={
                          pay.clearanceStatus === 'cleared'
                            ? 'paid'
                            : pay.clearanceStatus === 'pending_clearance'
                              ? 'pending'
                              : 'rejected'
                        }
                        label={(pay.clearanceStatus || '').replace('_', ' ')}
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
                    headData: 'Receipt',
                    showOnMobile: true,
                    bodyData: (pay) =>
                      pay.clearanceStatus !== 'voided' ? (
                        <Button
                          variant="outline"
                          size="xs"
                          icon={Download}
                          onClick={() =>
                            openBlobPdf(
                              () => fetchReceiptPdfBlobUrl(pay._id || pay.id, pay.receiptNumber),
                              `Fee Receipt · ${pay.receiptNumber}`,
                              `Paid ${formatCurrency(pay.totalAmount, currency)}`
                            )
                          }
                        >
                          Receipt PDF
                        </Button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Voided</span>
                      ),
                  },
                ]}
              />

              {gatewayOrderRows.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Online Payment Attempts ({gatewayOrderRows.length})
                  </p>
                  <PaginatedFeeTable
                    rows={gatewayOrderRows}
                    pageSize={5}
                    tableLabel="Cashfree online attempts"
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
                            status={
                              ord.status === 'PAID'
                                ? 'paid'
                                : ord.status === 'FAILED'
                                  ? 'rejected'
                                  : 'pending'
                            }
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
                            <span className="text-xs font-semibold text-emerald-600">Settled</span>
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
              tableLabel="Student optional fee subscriptions"
              mobileColumnsCount={3}
              noRecordText="No optional fee heads available for enrollment"
              noRecordDescription="Optional services configured by your school appear here."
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
                        ? 'No-Dues Cleared (Eligible for TC & Progression)'
                        : 'Clearance Pending'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                      Unpaid Fees: {formatCurrency(ledger.clearance?.unpaidFees || 0, currency)} ·
                      Pending Cheques: {formatCurrency(ledger.clearance?.pendingCheques || 0, currency)} ·
                      Open Library Books/Fines: {ledger.clearance?.libraryIssuesCount || 0}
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
                  tableLabel="Student fee refunds history"
                  mobileColumnsCount={3}
                  noRecordText="No refunds issued for your account yet"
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
                        <span className="capitalize">
                          {(rf.refundType || '').replace('_', ' ')}
                        </span>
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

          {/* Student Online Payment Modal */}
          <CashfreePayModal
            open={payOnlineOpen}
            onClose={() => setPayOnlineOpen(false)}
            ledger={ledger}
            defaultSelectedInvoiceIds={presetInvoiceIds}
            onPaymentSettled={() => loadMyFees()}
            onPreviewReceiptPdf={(payment) =>
              openBlobPdf(
                () => fetchReceiptPdfBlobUrl(payment._id || payment.id, payment.receiptNumber),
                `Fee Receipt · ${payment.receiptNumber}`,
                `Student: ${ledger.student?.name || ''}`
              )
            }
          />

          <PdfViewerModal
            open={pdfViewer.open}
            onClose={handleClosePdfViewer}
            url={pdfViewer.url}
            title={pdfViewer.title}
            subtitle={pdfViewer.subtitle}
          />
        </>
      )}
    </div>
  );
}

StudentFeesView.propTypes = {
  initialLedger: PropTypes.object,
  embedded: PropTypes.bool,
  readOnly: PropTypes.bool,
  onLedgerUpdated: PropTypes.func,
};
