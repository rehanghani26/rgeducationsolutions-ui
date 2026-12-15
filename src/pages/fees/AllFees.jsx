import PropTypes from "prop-types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  BedDouble,
  Bus,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  PlusCircle,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { normalizeRole, useRoleAccess } from "../../config/access.jsx";
import { useAcademicSession } from "../../context/AcademicSessionContext.jsx";
import {
  downloadFeesCsvFile,
  fetchReceiptPdfBlobUrl,
  getConcessions,
  getFeeErrorMessage,
  getFinanceDashboard,
  getStudentFeeDirectory,
  sendReminders,
  syncBulkLedgers,
  updateChequeStatus,
} from "../../services/feeService.js";
import { getPaymentConfigWorkspace } from "../../services/paymentConfigService.js";
import { ROUTES } from "../../routes/routes.js";
import { formatCurrency, formatDate } from "../../utils/index.js";
import Button from "../../components/ui/Button.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { ListFeedSkeleton } from "../../components/ui/Loader.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import PdfViewerModal from "../../components/ui/PdfViewerModal.jsx";
import StatusBadge from "../../components/ui/StatusBadge.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import {
  ConcessionMasterModal,
  RecordExpenseModal,
  RecordMiscIncomeModal,
} from "./components/ConcessionAndRefundModals.jsx";
import CustomFeeModal from "./components/CustomFeeModal.jsx";
import PaginatedFeeTable from "./components/PaginatedFeeTable.jsx";
import StudentFeesView from "./components/StudentFeesView.jsx";

export default function AllFees() {
  const navigate = useNavigate();
  const userRole = useSelector((state) => state.auth?.user?.role || "");
  const normalizedRole = normalizeRole(userRole);
  const isSelfService =
    normalizedRole === "student" || normalizedRole === "parent";

  if (isSelfService) {
    return <StudentFeesView />;
  }

  return (
    <AdminFinanceCommandCenter userRole={normalizedRole} navigate={navigate} />
  );
}

function AdminFinanceCommandCenter({ userRole, navigate }) {
  const { activeSession, isReadOnly: isSessionReadOnly } =
    useAcademicSession() || {};
  const { can, hasModule } = useRoleAccess();
  const sessionId = activeSession?._id || "";
  const canCollectFinance = hasModule("fees") && can("COLLECT_FEE");
  const canEditFinance = hasModule("fees") && can("EDIT_FEE_RECORD");
  const canAddExpense = hasModule("fees") && can("ADD_EXPENSE");
  const canExportFinance = hasModule("fees") && can("EXPORT_FINANCE");
  const canConfigFinance =
    ["super-admin", "school-admin"].includes(userRole) ||
    (hasModule("settings") && can("UPDATE_SETTINGS"));

  const [activeTab, setActiveTab] = useState("ledgers");
  const [dashboard, setDashboard] = useState(null);
  const [directory, setDirectory] = useState([]);
  const [concessions, setConcessions] = useState([]);
  const [feeHeads, setFeeHeads] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Directory & Sub-Table filters
  const [searchTerm, setSearchTerm] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [receiptSearch, setReceiptSearch] = useState("");
  const [concessionSearch, setConcessionSearch] = useState("");
  const [expenseSearch, setExpenseSearch] = useState("");
  const [cashbookSearch, setCashbookSearch] = useState("");

  // Hub actions state
  const [isSyncingAll, setSyncingAll] = useState(false);
  const [isExporting, setExporting] = useState(false);
  const [isSendingReminders, setSendingReminders] = useState(false);
  const [customChargeOpen, setCustomChargeOpen] = useState(false);
  const [concessionModal, setConcessionModal] = useState({
    open: false,
    item: null,
  });
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [miscIncomeModalOpen, setMiscIncomeModalOpen] = useState(false);

  // Cheque actions & PDF preview
  const [clearConfirm, setClearConfirm] = useState({
    open: false,
    payment: null,
    loading: false,
  });
  const [bounceModal, setBounceModal] = useState({
    open: false,
    payment: null,
    reason: "Cheque dishonored by bank",
    loading: false,
  });
  const [pdfViewer, setPdfViewer] = useState({
    open: false,
    url: "",
    title: "",
    subtitle: "",
  });
  const pdfRevokeRef = useRef(null);

  const loadFinanceHub = useCallback(
    async (signal) => {
      setLoading(true);
      setErrorMsg("");
      try {
        const params = sessionId ? { sessionId } : {};
        const [dashRes, dirRes, concRes, configRes] = await Promise.all([
          getFinanceDashboard(params, { signal, localErrorUi: true }),
          getStudentFeeDirectory(params, { signal, localErrorUi: true }),
          getConcessions(params, { signal }).catch(() => ({ concessions: [] })),
          getPaymentConfigWorkspace(sessionId, { signal }).catch(() => ({
            feeHeads: [],
          })),
        ]);
        if (!signal?.aborted) {
          setDashboard(dashRes);
          setDirectory(dirRes?.students || []);
          setConcessions(concRes?.concessions || []);
          setFeeHeads(configRes?.feeHeads || []);
        }
      } catch (err) {
        if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
          setErrorMsg(
            getFeeErrorMessage(err, "Unable to load Fees & Finance workspace.")
          );
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [sessionId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadFinanceHub(controller.signal);
    return () => controller.abort();
  }, [loadFinanceHub]);

  useEffect(
    () => () => {
      if (pdfRevokeRef.current) {
        pdfRevokeRef.current();
        pdfRevokeRef.current = null;
      }
    },
    []
  );

  const handleBulkSync = async () => {
    setSyncingAll(true);
    try {
      const res = await syncBulkLedgers({ sessionId: sessionId || undefined });
      toast.success(
        `Synced ${res.count || 0} active student ledgers with Payment Configuration.`
      );
      await loadFinanceHub();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, "Bulk fee synchronization failed."));
    } finally {
      setSyncingAll(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadFeesCsvFile(
        sessionId ? { sessionId } : {},
        `fees-ledger-${activeSession?.sessionName || "current"}.csv`
      );
      toast.success("Fee directory CSV exported.");
    } catch (err) {
      toast.error(getFeeErrorMessage(err, "Failed to export fee CSV."));
    } finally {
      setExporting(false);
    }
  };

  const handleSendAllOverdueReminders = async () => {
    const overdueIds = (dashboard?.overdueAccounts || [])
      .map((o) => o.studentId)
      .filter(Boolean);
    if (!overdueIds.length) {
      toast.info("No overdue student balances right now.");
      return;
    }
    setSendingReminders(true);
    try {
      const res = await sendReminders({ studentIds: overdueIds });
      toast.success(
        `Dispatched fee reminders to ${res.sentCount || overdueIds.length} recipient(s).`
      );
    } catch (err) {
      toast.error(
        getFeeErrorMessage(err, "Failed to dispatch overdue reminders.")
      );
    } finally {
      setSendingReminders(false);
    }
  };

  const handleClearCheque = async () => {
    const pay = clearConfirm.payment;
    if (!pay) return;
    setClearConfirm((p) => ({ ...p, loading: true }));
    try {
      await updateChequeStatus(pay._id || pay.id, { action: "clear" });
      toast.success(`Cheque ${pay.receiptNumber} cleared and settled.`);
      setClearConfirm({ open: false, payment: null, loading: false });
      await loadFinanceHub();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, "Could not mark cheque cleared."));
      setClearConfirm((p) => ({ ...p, loading: false }));
    }
  };

  const handleBounceCheque = async (e) => {
    e.preventDefault();
    const pay = bounceModal.payment;
    if (!pay) return;
    setBounceModal((p) => ({ ...p, loading: true }));
    try {
      await updateChequeStatus(pay._id || pay.id, {
        action: "bounce",
        reason: bounceModal.reason,
      });
      toast.success("Cheque marked as bounced.");
      setBounceModal({
        open: false,
        payment: null,
        reason: "",
        loading: false,
      });
      await loadFinanceHub();
    } catch (err) {
      toast.error(getFeeErrorMessage(err, "Could not process cheque bounce."));
      setBounceModal((p) => ({ ...p, loading: false }));
    }
  };

  const handleOpenReceiptPdf = async (payment) => {
    try {
      const { url, revoke } = await fetchReceiptPdfBlobUrl(
        payment._id || payment.id,
        payment.receiptNumber
      );
      if (pdfRevokeRef.current) pdfRevokeRef.current();
      pdfRevokeRef.current = revoke;
      setPdfViewer({
        open: true,
        url,
        title: `Official Fee Receipt · ${payment.receiptNumber}`,
        subtitle: `Student: ${payment.studentName || ""}`,
      });
    } catch (err) {
      toast.error(getFeeErrorMessage(err, "Unable to open PDF receipt."));
    }
  };

  const classOptions = useMemo(
    () =>
      Array.from(
        new Set(directory.map((d) => d.className).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [directory]
  );

  const filteredDirectory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return directory
      .filter((row) => {
        if (
          q &&
          ![row.name, row.admissionNumber, row.className].some((v) =>
            String(v || "")
              .toLowerCase()
              .includes(q)
          )
        ) {
          return false;
        }
        if (classFilter && row.className !== classFilter) return false;
        if (statusFilter && row.status !== statusFilter) return false;
        if (serviceFilter === "hostel" && !row.hasHostel) return false;
        if (serviceFilter === "transport" && !row.hasTransport) return false;
        return true;
      })
      .map((row) => ({ ...row, id: String(row.studentId) }));
  }, [directory, searchTerm, classFilter, statusFilter, serviceFilter]);

  const pendingChequeRows = useMemo(
    () =>
      (dashboard?.pendingCheques || []).map((ch, idx) => ({
        ...ch,
        id: String(ch._id || ch.receiptNumber || idx),
      })),
    [dashboard?.pendingCheques]
  );

  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    return (dashboard?.recentReceipts || [])
      .filter((p) =>
        !q ||
        [p.receiptNumber, p.studentName, p.className, p.clearanceStatus]
          .some((v) => String(v || "").toLowerCase().includes(q))
      )
      .map((p, idx) => ({ ...p, id: String(p._id || p.receiptNumber || idx) }));
  }, [dashboard?.recentReceipts, receiptSearch]);

  const refundRows = useMemo(
    () =>
      (dashboard?.refunds || []).map((rf, idx) => ({
        ...rf,
        id: String(rf._id || rf.refundNumber || idx),
      })),
    [dashboard?.refunds]
  );

  const filteredConcessions = useMemo(() => {
    const q = concessionSearch.trim().toLowerCase();
    return concessions
      .filter((c) =>
        !q ||
        [c.name, c.code, c.autoRule, c.description].some((v) =>
          String(v || "").toLowerCase().includes(q)
        )
      )
      .map((c, idx) => ({ ...c, id: String(c._id || c.code || idx) }));
  }, [concessions, concessionSearch]);

  const filteredExpenses = useMemo(() => {
    const q = expenseSearch.trim().toLowerCase();
    return (dashboard?.expenses || [])
      .filter((ex) =>
        !q ||
        [ex.title, ex.category, ex.paymentMethod, ex.paidTo, ex.expenseNumber]
          .some((v) => String(v || "").toLowerCase().includes(q))
      )
      .map((ex, idx) => ({ ...ex, id: String(ex._id || ex.expenseNumber || idx) }));
  }, [dashboard?.expenses, expenseSearch]);

  const filteredCashbook = useMemo(() => {
    const q = cashbookSearch.trim().toLowerCase();
    return (dashboard?.recentTransactions || [])
      .filter((tx) =>
        !q ||
        [tx.entryNumber, tx.description, tx.category, tx.sourceModule]
          .some((v) => String(v || "").toLowerCase().includes(q))
      )
      .map((tx, idx) => ({ ...tx, id: String(tx._id || tx.entryNumber || idx) }));
  }, [dashboard?.recentTransactions, cashbookSearch]);

  const currency = dashboard?.globalPolicies?.currencySymbol || "₹";
  const kpis = dashboard?.kpis || {};
  const readOnly = Boolean(isSessionReadOnly || dashboard?.session?.readOnly);

  const hubTabs = [
    {
      id: "ledgers",
      label: "Student Ledgers",
      icon: Users,
      count: directory.length,
    },
    {
      id: "receipts",
      label: "Receipts, Cheques & Refunds",
      icon: Receipt,
      count: dashboard?.pendingCheques?.length || 0,
    },
    {
      id: "concessions",
      label: "Scholarships & Concessions",
      icon: Award,
      count: concessions.length,
    },
    { id: "cashbook", label: "Expenses & Cashbook", icon: Wallet },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fees & Finance"
        subtitle="Manage student fee ledgers, receipts, cheque clearances, concessions, refunds, and cashbook."
        breadcrumbs={[
          { label: "Dashboard", to: ROUTES.DASHBOARD },
          { label: "Fees & Finance" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {dashboard?.gatewayStatus && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  dashboard.gatewayStatus.configured
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                }`}
              >
                <CreditCard size={12} />
                Cashfree{" "}
                {dashboard.gatewayStatus.mode === "production"
                  ? "Live"
                  : "Sandbox"}{" "}
                {dashboard.gatewayStatus.configured ? "Active" : "Keys Missing"}
              </span>
            )}
            {canConfigFinance && (
              <Link to="/settings/payment-configuration">
                <Button variant="secondary" size="sm" icon={Settings}>
                  Payment Config
                </Button>
              </Link>
            )}
            {canCollectFinance && !readOnly && (
              <Button
                variant="outline"
                size="sm"
                icon={PlusCircle}
                onClick={() => setCustomChargeOpen(true)}
              >
                Post Class Fee
              </Button>
            )}
          </div>
        }
      />

      {readOnly && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <Lock size={14} className="shrink-0" />
          <span>
            Archived academic session ({dashboard?.session?.sessionName}).
            Viewing historical finance records in read-only mode.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <ListFeedSkeleton rows={5} label="Loading Fees & Finance hub..." />
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
          <Button
            variant="outline"
            size="xs"
            icon={RefreshCw}
            onClick={() => loadFinanceHub()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <Tabs tabs={hubTabs} activeTab={activeTab} onChange={setActiveTab} />

          {/* ── TAB 1: STUDENT LEDGERS DIRECTORY ──────────────────────────────────── */}
          {activeTab === "ledgers" && (
            <PaginatedFeeTable
              rows={filteredDirectory}
              pageSize={10}
              resetKey={`${searchTerm}|${classFilter}|${statusFilter}|${serviceFilter}`}
              tableLabel="Student fee ledgers directory"
              showToolbar
              totalDataLabel="Students"
              mobileColumnsCount={3}
              noRecordText="No matching student ledgers found"
              onRowClick={(row) => navigate(ROUTES.FEES.detail(row.studentId))}
              additionalButtons={
                <div className="flex flex-wrap items-center gap-2">
                  {canCollectFinance &&
                    !readOnly &&
                    (dashboard?.overdueAccounts?.length || 0) > 0 && (
                    <Button
                      variant="outline"
                      size="xs"
                      icon={Send}
                      loading={isSendingReminders}
                      onClick={handleSendAllOverdueReminders}
                    >
                      Remind Overdue
                    </Button>
                  )}
                  {canEditFinance && !readOnly && (
                    <Button
                      variant="secondary"
                      size="xs"
                      icon={RefreshCw}
                      loading={isSyncingAll}
                      onClick={handleBulkSync}
                    >
                      Sync All
                    </Button>
                  )}
                  {canExportFinance && (
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={Download}
                      loading={isExporting}
                      onClick={handleExportCsv}
                    >
                      Export CSV
                    </Button>
                  )}
                </div>
              }
              additionalFilters={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px]">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search student name, admission no., class..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold"
                  >
                    <option value="">All Classes</option>
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold"
                  >
                    <option value="">All Fee Statuses</option>
                    <option value="overdue">Overdue</option>
                    <option value="partial">Partial</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="pending_clearance">Pending Cheque</option>
                    <option value="paid">Paid</option>
                    <option value="unbilled">Not Billed Yet</option>
                  </select>

                  <select
                    value={serviceFilter}
                    onChange={(e) => setServiceFilter(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold"
                  >
                    <option value="">All Services</option>
                    <option value="hostel">Hostel Residents</option>
                    <option value="transport">Transport Subscribers</option>
                  </select>
                </div>
              }
              columns={[
                {
                  headData: "Student",
                  showOnMobile: true,
                  bodyData: (row) => (
                    <div className="text-left">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {row.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.admissionNumber}
                      </p>
                    </div>
                  ),
                },
                {
                  headData: "Class & Services",
                  showOnMobile: false,
                  bodyData: (row) => (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {row.className} {row.sectionName ? `(${row.sectionName})` : ""}
                      </span>
                      {row.hasHostel && (
                        <span
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-600 text-[10px] font-bold"
                          title="Hostel Resident"
                        >
                          <BedDouble size={10} />
                          Hostel
                        </span>
                      )}
                      {row.hasTransport && (
                        <span
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 text-[10px] font-bold"
                          title="Transport Subscriber"
                        >
                          <Bus size={10} />
                          Bus
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  headData: "Net Billed",
                  showOnMobile: false,
                  bodyData: (row) => formatCurrency(row.totalBilled, currency),
                },
                {
                  headData: "Paid",
                  showOnMobile: false,
                  bodyData: (row) => (
                    <span className="font-semibold text-emerald-600">
                      {formatCurrency(row.paidAmount, currency)}
                    </span>
                  ),
                },
                {
                  headData: "Balance Due",
                  showOnMobile: true,
                  bodyData: (row) => (
                    <span className="font-extrabold text-rose-600">
                      {formatCurrency(row.balanceDue, currency)}
                    </span>
                  ),
                },
                {
                  headData: "Next Due",
                  showOnMobile: false,
                  bodyData: (row) => (row.nextDueDate ? formatDate(row.nextDueDate) : "—"),
                },
                {
                  headData: "Status",
                  showOnMobile: false,
                  bodyData: (row) => (
                    <StatusBadge
                      status={row.status === "pending_clearance" ? "pending" : row.status}
                      label={row.status?.replace("_", " ")}
                    />
                  ),
                },
                {
                  headData: "Ledger",
                  showOnMobile: true,
                  bodyData: (row) => (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => navigate(ROUTES.FEES.detail(row.studentId))}
                    >
                      Open Ledger
                    </Button>
                  ),
                },
              ]}
            />
          )}

          {/* ── TAB 3: RECEIPTS, CHEQUES & REFUNDS ────────────────────────────────── */}
          {activeTab === "receipts" && (
            <div className="space-y-4">
              {pendingChequeRows.length > 0 && (
                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 p-4 space-y-3">
                  <p className="text-xs font-extrabold text-amber-800 dark:text-amber-200">
                    Cheque Realization Queue ({pendingChequeRows.length})
                  </p>
                  <PaginatedFeeTable
                    rows={pendingChequeRows}
                    pageSize={5}
                    tableLabel="Pending cheque realization queue"
                    mobileColumnsCount={3}
                    columns={[
                      {
                        headData: "Receipt / Student",
                        showOnMobile: true,
                        bodyData: (ch) => (
                          <div className="text-left">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {ch.receiptNumber} · {ch.studentName}
                            </p>
                            <p className="text-[11px] text-slate-500">{ch.className}</p>
                          </div>
                        ),
                      },
                      {
                        headData: "Cheque & Bank",
                        showOnMobile: false,
                        bodyData: (ch) => {
                          const chequeMeta =
                            (ch.tenders || []).find((t) => t.method === "Cheque") || {};
                          return `#${chequeMeta.chequeNumber || "—"} · ${chequeMeta.bankName || "Bank"}`;
                        },
                      },
                      {
                        headData: "Amount",
                        showOnMobile: true,
                        bodyData: (ch) => (
                          <span className="font-extrabold">
                            {formatCurrency(ch.totalAmount, currency)}
                          </span>
                        ),
                      },
                      {
                        headData: "Actions",
                        showOnMobile: true,
                        bodyData: (ch) =>
                          canEditFinance && !readOnly ? (
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="xs"
                                icon={CheckCircle2}
                                onClick={() =>
                                  setClearConfirm({
                                    open: true,
                                    payment: ch,
                                    loading: false,
                                  })
                                }
                              >
                                Clear Cheque
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="xs"
                                icon={XCircle}
                                onClick={() =>
                                  setBounceModal({
                                    open: true,
                                    payment: ch,
                                    reason: "Cheque dishonored / insufficient funds",
                                    loading: false,
                                  })
                                }
                              >
                                Bounce
                              </Button>
                            </div>
                          ) : (
                            "—"
                          ),
                      },
                    ]}
                  />
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Fee Receipts Registry
                </p>
                <PaginatedFeeTable
                  rows={filteredReceipts}
                  pageSize={10}
                  resetKey={receiptSearch}
                  showToolbar
                  totalDataLabel="Receipts"
                  tableLabel="Fee receipts table"
                  mobileColumnsCount={3}
                  noRecordText="No fee receipts issued yet"
                  additionalFilters={
                    <div className="relative min-w-[220px]">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={receiptSearch}
                        onChange={(e) => setReceiptSearch(e.target.value)}
                        placeholder="Search receipt #, student, status..."
                        className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  }
                  columns={[
                    {
                      headData: "Receipt #",
                      showOnMobile: true,
                      bodyData: (p) => (
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {p.receiptNumber}
                        </span>
                      ),
                    },
                    {
                      headData: "Student",
                      showOnMobile: true,
                      bodyData: (p) => (
                        <div className="text-left">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            {p.studentName}
                          </p>
                          <p className="text-[11px] text-slate-500">{p.className}</p>
                        </div>
                      ),
                    },
                    {
                      headData: "Date",
                      showOnMobile: false,
                      bodyData: (p) => formatDate(p.paymentDate || p.createdAt),
                    },
                    {
                      headData: "Payment Modes",
                      showOnMobile: false,
                      bodyData: (p) =>
                        (p.tenders || [])
                          .map((t) => `${t.method} ${formatCurrency(t.amount, currency)}`)
                          .join(" + "),
                    },
                    {
                      headData: "Status",
                      showOnMobile: false,
                      bodyData: (p) => (
                        <StatusBadge
                          status={
                            p.clearanceStatus === "cleared"
                              ? "paid"
                              : p.clearanceStatus === "bounced" ||
                                  p.clearanceStatus === "voided"
                                ? "rejected"
                                : "pending"
                          }
                          label={p.clearanceStatus?.replace("_", " ")}
                        />
                      ),
                    },
                    {
                      headData: "Amount",
                      showOnMobile: true,
                      bodyData: (p) => (
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {formatCurrency(p.totalAmount, currency)}
                        </span>
                      ),
                    },
                    {
                      headData: "Actions",
                      showOnMobile: true,
                      bodyData: (p) => (
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            icon={FileText}
                            onClick={() => handleOpenReceiptPdf(p)}
                          >
                            PDF
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => navigate(ROUTES.FEES.detail(p.studentId))}
                          >
                            Ledger
                          </Button>
                        </div>
                      ),
                    },
                  ]}
                />
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Caution Deposit &amp; Excess Credit Refunds
                </p>
                <PaginatedFeeTable
                  rows={refundRows}
                  pageSize={10}
                  tableLabel="Fee refunds table"
                  mobileColumnsCount={3}
                  noRecordText="No refunds issued yet"
                  noRecordDescription="Refunds for deposits and credit balances appear here."
                  columns={[
                    {
                      headData: "Refund #",
                      showOnMobile: true,
                      bodyData: (rf) => (
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {rf.refundNumber}
                        </span>
                      ),
                    },
                    {
                      headData: "Student",
                      showOnMobile: true,
                      bodyData: (rf) => rf.studentName || "—",
                    },
                    {
                      headData: "Type",
                      showOnMobile: false,
                      bodyData: (rf) => (rf.refundType || "").replace("_", " "),
                    },
                    {
                      headData: "Method",
                      showOnMobile: false,
                      bodyData: (rf) => rf.method || "Bank Transfer",
                    },
                    {
                      headData: "Date",
                      showOnMobile: false,
                      bodyData: (rf) => formatDate(rf.paidAt || rf.createdAt),
                    },
                    {
                      headData: "Net Refund",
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

          {/* ── TAB 4: SCHOLARSHIPS & CONCESSIONS MASTER ──────────────────────────── */}
          {activeTab === "concessions" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Define school-wide scholarship, sibling, RTE, and staff-ward
                  concession rules (deposits and fines are never discounted).
                </p>
                {canEditFinance && !readOnly && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Award}
                    onClick={() =>
                      setConcessionModal({ open: true, item: null })
                    }
                  >
                    New Concession Policy
                  </Button>
                )}
              </div>

              <PaginatedFeeTable
                rows={filteredConcessions}
                pageSize={10}
                resetKey={concessionSearch}
                showToolbar
                totalDataLabel="Policies"
                tableLabel="Scholarships and concessions table"
                mobileColumnsCount={3}
                noRecordText="No concession templates created yet for this session"
                additionalFilters={
                  <div className="relative min-w-[220px]">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={concessionSearch}
                      onChange={(e) => setConcessionSearch(e.target.value)}
                      placeholder="Search policy name, code, rule..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                }
                columns={[
                  {
                    headData: "Policy Name & Code",
                    showOnMobile: true,
                    bodyData: (c) => (
                      <div className="text-left">
                        <p className="font-extrabold text-slate-900 dark:text-white">
                          {c.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {c.code}
                        </p>
                      </div>
                    ),
                  },
                  {
                    headData: "Benefit",
                    showOnMobile: true,
                    bodyData: (c) => (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500/10 text-orange-600">
                        {c.type === "percentage"
                          ? `${c.value}%`
                          : formatCurrency(c.value, currency)}
                      </span>
                    ),
                  },
                  {
                    headData: "Annual Cap",
                    showOnMobile: false,
                    bodyData: (c) =>
                      c.maxAnnualCap != null
                        ? formatCurrency(c.maxAnnualCap, currency)
                        : "Unlimited",
                  },
                  {
                    headData: "Auto Rule",
                    showOnMobile: false,
                    bodyData: (c) => (
                      <span className="capitalize">
                        {(c.autoRule || "manual").replace("_", " ")}
                      </span>
                    ),
                  },
                  {
                    headData: "Description",
                    showOnMobile: false,
                    bodyData: (c) => c.description || "Applicable per student plan",
                  },
                  {
                    headData: "Action",
                    showOnMobile: true,
                    bodyData: (c) =>
                      canEditFinance && !readOnly ? (
                        <Button
                          variant="ghost"
                          size="xs"
                          icon={SlidersHorizontal}
                          onClick={() => setConcessionModal({ open: true, item: c })}
                        >
                          Edit
                        </Button>
                      ) : (
                        "—"
                      ),
                  },
                ]}
              />
            </div>
          )}

          {/* ── TAB 5: EXPENSES, MISC INCOME & CASHBOOK ───────────────────────────── */}
          {activeTab === "cashbook" && (
            <div className="space-y-4">
              {canAddExpense && !readOnly && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={ArrowUpRight}
                    onClick={() => setExpenseModalOpen(true)}
                  >
                    Record Expense
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={ArrowDownLeft}
                    onClick={() => setMiscIncomeModalOpen(true)}
                  >
                    Record Misc Income
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Expenses Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      School Expenses ({filteredExpenses.length})
                    </p>
                    <span className="text-xs font-extrabold text-rose-600">
                      {formatCurrency(kpis.totalExpenses || 0, currency)}
                    </span>
                  </div>
                  <PaginatedFeeTable
                    rows={filteredExpenses}
                    pageSize={10}
                    resetKey={expenseSearch}
                    showToolbar
                    totalDataLabel="Expenses"
                    tableLabel="School expenses table"
                    mobileColumnsCount={3}
                    noRecordText="No expenses logged yet"
                    additionalFilters={
                      <div className="relative min-w-[180px]">
                        <Search
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="text"
                          value={expenseSearch}
                          onChange={(e) => setExpenseSearch(e.target.value)}
                          placeholder="Search title, category..."
                          className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                    }
                    columns={[
                      {
                        headData: "Expense Title",
                        showOnMobile: true,
                        bodyData: (ex) => (
                          <div className="text-left">
                            <p className="font-bold text-slate-800 dark:text-slate-100">
                              {ex.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {ex.category} · {ex.paymentMethod || "Bank"}
                            </p>
                          </div>
                        ),
                      },
                      {
                        headData: "Date",
                        showOnMobile: false,
                        bodyData: (ex) => formatDate(ex.date || ex.createdAt),
                      },
                      {
                        headData: "Amount",
                        showOnMobile: true,
                        bodyData: (ex) => (
                          <span className="font-bold text-rose-600">
                            -{formatCurrency(ex.amount, currency)}
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>

                {/* Unified Ledger Cashbook Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Cashbook Ledger Entries ({filteredCashbook.length})
                    </p>
                    <span className="text-xs font-bold text-emerald-600">
                      Misc: {formatCurrency(kpis.totalMiscIncome || 0, currency)}
                    </span>
                  </div>
                  <PaginatedFeeTable
                    rows={filteredCashbook}
                    pageSize={10}
                    resetKey={cashbookSearch}
                    showToolbar
                    totalDataLabel="Entries"
                    tableLabel="Cashbook ledger entries table"
                    mobileColumnsCount={3}
                    noRecordText="No cashbook entries yet"
                    noRecordDescription="Cashbook entries appear as receipts, expenses, and refunds occur."
                    additionalFilters={
                      <div className="relative min-w-[180px]">
                        <Search
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="text"
                          value={cashbookSearch}
                          onChange={(e) => setCashbookSearch(e.target.value)}
                          placeholder="Search entry #, description..."
                          className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                    }
                    columns={[
                      {
                        headData: "Description",
                        showOnMobile: true,
                        bodyData: (tx) => (
                          <div className="text-left">
                            <p className="font-bold text-slate-800 dark:text-slate-100">
                              {tx.description || tx.category}
                            </p>
                            <p className="text-[11px] text-slate-500 capitalize">
                              {tx.entryNumber} · {tx.sourceModule?.replace("_", " ")}
                            </p>
                          </div>
                        ),
                      },
                      {
                        headData: "Date",
                        showOnMobile: false,
                        bodyData: (tx) => formatDate(tx.entryDate || tx.createdAt),
                      },
                      {
                        headData: "Amount",
                        showOnMobile: true,
                        bodyData: (tx) => (
                          <span
                            className={`font-extrabold ${
                              tx.direction === "inflow"
                                ? "text-emerald-600"
                                : "text-rose-600"
                            }`}
                          >
                            {tx.direction === "inflow" ? "+" : "-"}
                            {formatCurrency(tx.amount, currency)}
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Hub Modals */}
      <CustomFeeModal
        open={customChargeOpen}
        onClose={() => setCustomChargeOpen(false)}
        feeHeads={feeHeads}
        classOptions={classOptions}
        currencySymbol={currency}
        sessionId={sessionId}
        onCreated={() => loadFinanceHub()}
      />

      <ConcessionMasterModal
        open={concessionModal.open}
        onClose={() => setConcessionModal({ open: false, item: null })}
        initial={concessionModal.item}
        currencySymbol={currency}
        onSaved={() => loadFinanceHub()}
      />

      <RecordExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        currencySymbol={currency}
        onCreated={() => loadFinanceHub()}
      />

      <RecordMiscIncomeModal
        open={miscIncomeModalOpen}
        onClose={() => setMiscIncomeModalOpen(false)}
        currencySymbol={currency}
        onCreated={() => loadFinanceHub()}
      />

      <ConfirmDialog
        open={clearConfirm.open}
        onClose={() =>
          setClearConfirm({ open: false, payment: null, loading: false })
        }
        onConfirm={handleClearCheque}
        title="Confirm Cheque Realization"
        message={`Mark cheque receipt ${clearConfirm.payment?.receiptNumber || ""} (${formatCurrency(
          clearConfirm.payment?.totalAmount || 0,
          currency
        )}) as cleared?`}
        loading={clearConfirm.loading}
      />

      <Modal
        open={bounceModal.open}
        onClose={() =>
          !bounceModal.loading &&
          setBounceModal({
            open: false,
            payment: null,
            reason: "",
            loading: false,
          })
        }
        title="Mark Cheque Dishonored"
        subtitle={bounceModal.payment?.receiptNumber || ""}
        size="sm"
      >
        <form onSubmit={handleBounceCheque} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Bank Bounce Reason *
            </label>
            <input
              type="text"
              required
              value={bounceModal.reason}
              onChange={(e) =>
                setBounceModal((p) => ({ ...p, reason: e.target.value }))
              }
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="secondary"
              size="sm"
              disabled={bounceModal.loading}
              onClick={() =>
                setBounceModal({
                  open: false,
                  payment: null,
                  reason: "",
                  loading: false,
                })
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={bounceModal.loading}
            >
              Confirm Bounce
            </Button>
          </div>
        </form>
      </Modal>

      <PdfViewerModal
        open={pdfViewer.open}
        onClose={() => {
          setPdfViewer({ open: false, url: "", title: "", subtitle: "" });
          if (pdfRevokeRef.current) {
            pdfRevokeRef.current();
            pdfRevokeRef.current = null;
          }
        }}
        url={pdfViewer.url}
        title={pdfViewer.title}
        subtitle={pdfViewer.subtitle}
      />
    </div>
  );
}

AdminFinanceCommandCenter.propTypes = {
  userRole: PropTypes.string.isRequired,
  navigate: PropTypes.func.isRequired,
};
