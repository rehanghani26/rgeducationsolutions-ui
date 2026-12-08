import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  BookPlus,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Edit,
  History,
  Library,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Settings2,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CanButton, normalizeRole, useRoleAccess } from '../../config/access.jsx';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import {
  deleteLibraryBook,
  getLibraryErrorMessage,
  getLibraryHistory,
  getLibraryWorkspace,
  updateLibraryBookStatus,
} from '../../services/libraryService.js';
import { ROUTES } from '../../routes/routes.js';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/index.js';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { SelectInput } from '../../components/ui/FormControls.jsx';
import ModuleHistory from '../../components/ui/ModuleHistory.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SearchFilters from '../../components/ui/SearchFilters.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import {
  BookFormModal,
  IssueBookModal,
  LibrarySettingsModal,
  RenewBookModal,
  ReturnBookModal,
  SettleFineModal,
} from './components/LibraryDialogs.jsx';
import StudentLibraryPanel from './components/StudentLibraryPanel.jsx';
import { DEFAULT_LIBRARY_POLICY, LIBRARY_EVENT_LABELS, getId } from './components/libraryConfig.js';

function BookRowActions({
  book,
  isReadOnly,
  canIssue,
  canEdit,
  canDelete,
  onIssueBook,
  onEditBook,
  onToggleArchive,
  onDeleteBook,
}) {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isArchived = book.status === 'archived';
  const isAvailable = !isArchived && book.availableQty > 0;

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isMenuOpen]);

  if (isReadOnly) return <span className="text-[11px] text-slate-400">Read-only</span>;

  return (
    <div className="flex items-center justify-end gap-1">
      <div className="hidden sm:flex items-center justify-end gap-1">
        {canIssue && isAvailable && (
          <button
            type="button"
            onClick={() => onIssueBook(book)}
            title="Issue copy of this book"
            className="inline-flex items-center gap-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 dark:bg-orange-950/40 dark:hover:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/50 px-2 py-1 text-[11px] font-bold transition cursor-pointer"
          >
            <BookOpen className="h-3 w-3" />
            <span>Issue</span>
          </button>
        )}

        {canEdit && (
          <>
            <button
              type="button"
              onClick={() => onEditBook(book)}
              title="Edit catalog details & stock"
              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 dark:text-slate-400 dark:hover:text-orange-400 dark:hover:bg-orange-950/30 transition cursor-pointer"
            >
              <Edit className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onToggleArchive(book)}
              title={isArchived ? 'Restore to active catalog' : 'Archive book'}
              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-400 dark:hover:bg-amber-950/30 transition cursor-pointer"
            >
              {isArchived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
            </button>
          </>
        )}

        {canDelete && (
          <button
            type="button"
            onClick={() => onDeleteBook(book)}
            title="Delete catalog entry"
            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/30 transition cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="sm:hidden relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((p) => !p)}
          aria-label="Open book actions"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {isMenuOpen && (
          <div className="absolute right-0 top-full mt-1 w-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 z-30 text-xs font-semibold">
            {canIssue && isAvailable && (
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onIssueBook(book); }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 text-orange-600 dark:text-orange-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Issue Copy</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onEditBook(book); }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Edit Book</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleArchive(book); }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {isArchived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                <span>{isArchived ? 'Restore' : 'Archive'}</span>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onDeleteBook(book); }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LoanRowActions({
  loan,
  isReadOnly,
  maxRenewals,
  canReturn,
  canRenew,
  canManageFines,
  onReturn,
  onRenew,
  onSettleFine,
}) {
  if (isReadOnly) return <span className="text-[11px] text-slate-400">Read-only</span>;
  const isActiveLoan = loan.status === 'issued';
  const canDoRenew = isActiveLoan && canRenew && (loan.renewCount || 0) < maxRenewals;
  const hasUnpaidFine = loan.fineDue > 0 && canManageFines;

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {isActiveLoan && canReturn && (
        <button
          type="button"
          onClick={() => onReturn(loan)}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50 px-2 py-1 text-[11px] font-bold transition cursor-pointer"
        >
          <ClipboardCheck className="h-3 w-3" />
          <span>Return</span>
        </button>
      )}

      {canDoRenew && (
        <button
          type="button"
          onClick={() => onRenew(loan)}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50 px-2 py-1 text-[11px] font-bold transition cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Renew</span>
        </button>
      )}

      {hasUnpaidFine && (
        <button
          type="button"
          onClick={() => onSettleFine(loan)}
          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/50 px-2 py-1 text-[11px] font-bold transition cursor-pointer"
        >
          <Coins className="h-3 w-3" />
          <span>Fine</span>
        </button>
      )}

      {!isActiveLoan && !hasUnpaidFine && (
        <span className="text-[11px] font-medium text-slate-400">Closed</span>
      )}
    </div>
  );
}

export default function LibraryManagement() {
  const { sessionId, readOnly: sessionReadOnly } = useAcademicSession() || {};
  const { can, hasModule } = useRoleAccess();
  const authUser = useSelector((state) => state.auth?.user);
  const role = normalizeRole(authUser?.role);
  const isStudent = role === 'student';

  const canBrowseLists = hasModule('syllabus');

  const [workspace, setWorkspace] = useState({
    books: [],
    issues: [],
    summary: null,
    settings: DEFAULT_LIBRARY_POLICY,
    categories: [],
    permissions: {},
    readOnly: false,
  });
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState('catalog');

  // Catalog filters
  const [bookSearch, setBookSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [bookStatusFilter, setBookStatusFilter] = useState('active');

  // Loans filters
  const [loanSearch, setLoanSearch] = useState('');
  const [borrowerTypeFilter, setBorrowerTypeFilter] = useState('all');
  const [loanStatusFilter, setLoanStatusFilter] = useState('all');

  // Audit history
  const [historyData, setHistoryData] = useState({ events: [], total: 0, page: 1, pages: 1 });
  const [historyPage, setHistoryPage] = useState(1);
  const [historyEventFilter, setHistoryEventFilter] = useState('all');
  const [isHistoryLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  // Modals & confirmations
  const [bookModalState, setBookModalState] = useState({ open: false, book: null });
  const [issueModalState, setIssueModalState] = useState({ open: false, book: null });
  const [returnTarget, setReturnTarget] = useState(null);
  const [renewTarget, setRenewTarget] = useState(null);
  const [fineTarget, setFineTarget] = useState(null);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setDeleting] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [isArchiving, setArchiving] = useState(false);

  const loadWorkspace = useCallback(async (signal) => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await getLibraryWorkspace({ sessionId, signal });
      if (signal?.aborted) return;
      setWorkspace({
        books: Array.isArray(res?.books) ? res.books : [],
        issues: Array.isArray(res?.issues) ? res.issues : [],
        summary: res?.summary || null,
        settings: res?.settings || DEFAULT_LIBRARY_POLICY,
        categories: Array.isArray(res?.categories) ? res.categories : [],
        permissions: res?.permissions || {},
        readOnly: Boolean(res?.readOnly),
      });
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        setLoadError(getLibraryErrorMessage(err, 'Unable to load library workspace.'));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  const loadHistory = useCallback(async (signal) => {
    if (isStudent) return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const res = await getLibraryHistory(
        { page: historyPage, limit: 20, event: historyEventFilter },
        { signal }
      );
      if (!signal?.aborted) {
        setHistoryData({
          events: Array.isArray(res?.events) ? res.events : [],
          total: Number(res?.total) || 0,
          page: Number(res?.page) || 1,
          pages: Number(res?.pages) || 1,
        });
      }
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        setHistoryError(getLibraryErrorMessage(err, 'Could not load library audit history.'));
      }
    } finally {
      if (!signal?.aborted) setHistoryLoading(false);
    }
  }, [historyPage, historyEventFilter, isStudent]);

  useEffect(() => {
    if (activeTab !== 'history' || isStudent) return undefined;
    const controller = new AbortController();
    loadHistory(controller.signal);
    return () => controller.abort();
  }, [activeTab, isStudent, loadHistory]);

  const isReadOnly = Boolean(sessionReadOnly || workspace.readOnly);
  const perms = workspace.permissions || {};
  const canAddBook = !isReadOnly && (perms.canAddBook ?? can('ADD_BOOK'));
  const canEditBook = !isReadOnly && (perms.canEditBook ?? can('EDIT_BOOK'));
  const canDeleteBook = !isReadOnly && (perms.canDeleteBook ?? can('DELETE_BOOK'));
  const canIssueBook = !isReadOnly && (perms.canIssueBook ?? can('ISSUE_BOOK'));
  const canReturnBook = !isReadOnly && (perms.canReturnBook ?? can('RETURN_BOOK'));
  const canRenewBook = !isReadOnly && (perms.canRenewBook ?? can('RENEW_BOOK'));
  const canManageFines = !isReadOnly && (perms.canManageFines ?? can('MANAGE_LIBRARY_FINES'));
  const canUpdateSettings = !isReadOnly && (perms.canUpdateSettings ?? can('UPDATE_LIBRARY_SETTINGS'));

  const filteredBooks = useMemo(() => {
    const query = bookSearch.trim().toLowerCase();
    return workspace.books.filter((book) => {
      if (bookStatusFilter !== 'all' && book.status !== bookStatusFilter) return false;
      if (categoryFilter !== 'all' && book.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (availabilityFilter === 'available' && book.availableQty <= 0) return false;
      if (availabilityFilter === 'out-of-stock' && book.availableQty > 0) return false;
      if (!query) return true;
      return [book.title, book.author, book.isbn, book.category, book.publisher, book.rackLocation]
        .some((field) => String(field || '').toLowerCase().includes(query));
    });
  }, [workspace.books, bookSearch, bookStatusFilter, categoryFilter, availabilityFilter]);

  const filteredLoans = useMemo(() => {
    const query = loanSearch.trim().toLowerCase();
    return workspace.issues.filter((loan) => {
      if (borrowerTypeFilter !== 'all' && loan.borrowerType !== borrowerTypeFilter) return false;
      if (loanStatusFilter !== 'all') {
        if (loanStatusFilter === 'overdue' && !loan.isOverdue) return false;
        else if (loanStatusFilter === 'carryover' && !loan.isCarryover) return false;
        else if (loanStatusFilter === 'unpaid-fines' && !(loan.fineDue > 0)) return false;
        else if (
          !['overdue', 'carryover', 'unpaid-fines'].includes(loanStatusFilter) &&
          loan.status !== loanStatusFilter
        ) {
          return false;
        }
      }
      if (!query) return true;
      return [
        loan.bookTitle,
        loan.bookIsbn,
        loan.borrowerName,
        loan.borrowerCode,
        loan.className,
        loan.accessionNumber,
      ].some((field) => String(field || '').toLowerCase().includes(query));
    });
  }, [workspace.issues, loanSearch, borrowerTypeFilter, loanStatusFilter]);

  const attentionLoans = useMemo(
    () => workspace.issues.filter((loan) => loan.isOverdue || loan.fineDue > 0),
    [workspace.issues]
  );

  const handleConfirmDeleteBook = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLibraryBook(getId(deleteTarget));
      toast.success(`Removed "${deleteTarget.title}" from library catalog.`);
      setDeleteTarget(null);
      await loadWorkspace();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Could not delete book.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmArchiveToggle = async () => {
    if (!archiveTarget) return;
    const nextStatus = archiveTarget.status === 'archived' ? 'active' : 'archived';
    setArchiving(true);
    try {
      await updateLibraryBookStatus(getId(archiveTarget), nextStatus);
      toast.success(
        nextStatus === 'archived'
          ? `Archived "${archiveTarget.title}".`
          : `Restored "${archiveTarget.title}" to active catalog.`
      );
      setArchiveTarget(null);
      await loadWorkspace();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Could not update book status.'));
    } finally {
      setArchiving(false);
    }
  };

  const catalogColumns = useMemo(
    () => [
      {
        key: 'book',
        label: 'Book & Metadata',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => String(row.title || '').toLowerCase(),
        render: (row) => (
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                {row.title}
              </span>
              {row.edition && (
                <span className="rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 text-[10px] font-semibold">
                  {row.edition}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {row.author}
              {row.publisher ? ` · ${row.publisher}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
              <span>ISBN: {row.isbn}</span>
              {row.rackLocation && <span>• Rack: {row.rackLocation}</span>}
            </div>
          </div>
        ),
      },
      {
        key: 'category',
        label: 'Category',
        sortable: true,
        hideOnMobile: true,
        render: (row) => (
          <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-800/50 px-2.5 py-0.5 text-[11px] font-bold">
            {row.category || 'General'}
          </span>
        ),
      },
      {
        key: 'stock',
        label: 'Availability',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => row.availableQty,
        render: (row) => {
          const isLow = row.availableQty === 0;
          return (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <span className={isLow ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  {row.availableQty} avail
                </span>
                <span className="text-slate-400 font-normal">/ {row.totalQty}</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {row.issuedQty} issued{row.price > 0 ? ` · ${formatCurrency(row.price)}` : ''}
              </p>
            </div>
          );
        },
      },
      {
        key: 'status',
        label: 'Status',
        hideOnMobile: true,
        render: (row) => <StatusBadge status={row.status || 'active'} />,
      },
      ...(!isStudent
        ? [
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              showOnMobile: true,
              render: (row) => (
                <BookRowActions
                  book={row}
                  isReadOnly={isReadOnly}
                  canIssue={canIssueBook}
                  canEdit={canEditBook}
                  canDelete={canDeleteBook}
                  onIssueBook={(b) => setIssueModalState({ open: true, book: b })}
                  onEditBook={(b) => setBookModalState({ open: true, book: b })}
                  onToggleArchive={(b) => setArchiveTarget(b)}
                  onDeleteBook={(b) => setDeleteTarget(b)}
                />
              ),
            },
          ]
        : []),
    ],
    [isStudent, isReadOnly, canIssueBook, canEditBook, canDeleteBook]
  );

  const loanColumns = useMemo(
    () => [
      {
        key: 'loan',
        label: 'Book & Copy',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => String(row.bookTitle || '').toLowerCase(),
        render: (row) => (
          <div className="min-w-0 space-y-0.5">
            <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
              {row.bookTitle}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
              {row.accessionNumber && (
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-bold text-slate-600 dark:text-slate-300">
                  {row.accessionNumber}
                </span>
              )}
              {row.bookIsbn && <span>ISBN: {row.bookIsbn}</span>}
              {row.isCarryover && (
                <span className="rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 px-1.5 py-0.5 font-sans font-bold">
                  Prior Session
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'borrower',
        label: 'Borrower',
        sortable: true,
        hideOnMobile: true,
        sortValue: (row) => String(row.borrowerName || '').toLowerCase(),
        render: (row) => (
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {row.borrowerName}
              </span>
              <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {row.borrowerType}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {[row.borrowerCode, row.className, row.sectionName].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
        ),
      },
      {
        key: 'due',
        label: 'Dates & Fine',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => String(row.dueDate || ''),
        render: (row) => (
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              {row.returnDate ? `Returned ${formatDate(row.returnDate)}` : `Due ${formatDate(row.dueDate)}`}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="text-slate-400">Issued {formatDate(row.issueDate)}</span>
              {row.isOverdue && (
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  ({row.overdueDays}d overdue)
                </span>
              )}
              {row.fineDue > 0 && (
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  • Fine {formatCurrency(row.fineDue)}
                </span>
              )}
              {row.fine > 0 && row.fineDue === 0 && (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  • Fine {row.fineStatus}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'displayStatus',
        label: 'Status',
        hideOnMobile: true,
        render: (row) => <StatusBadge status={row.displayStatus || row.status} />,
      },
      {
        key: 'actions',
        label: 'Actions',
        align: 'right',
        showOnMobile: true,
        render: (row) => (
          <LoanRowActions
            loan={row}
            isReadOnly={isReadOnly}
            maxRenewals={workspace.settings?.maxRenewals ?? 2}
            canReturn={canReturnBook}
            canRenew={canRenewBook}
            canManageFines={canManageFines}
            onReturn={setReturnTarget}
            onRenew={setRenewTarget}
            onSettleFine={setFineTarget}
          />
        ),
      },
    ],
    [isReadOnly, workspace.settings?.maxRenewals, canReturnBook, canRenewBook, canManageFines]
  );

  // ── Student Self-Service Portal View ───────────────────────────────────────
  if (isStudent) {
    return (
      <div className="space-y-4 sm:space-y-6 pb-8">
        <PageHeader
          title="Library & My Borrowings"
          subtitle="Track your borrowed books, due dates, overdue fines, and browse available library titles"
          actions={
            canBrowseLists && (
              <Link to={ROUTES.LIBRARY_BOOK_LISTS}>
                <Button variant="secondary" size="sm" icon={BookOpen}>
                  Prescribed Book Lists
                </Button>
              </Link>
            )
          }
        />

        <StudentLibraryPanel studentId="me" />

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Browse School Library Catalog
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Check real-time copy availability and shelf locations before visiting the library desk
              </p>
            </div>
            <SearchFilters
              search={bookSearch}
              onSearchChange={setBookSearch}
              placeholder="Search books by title, author, ISBN, category, or rack..."
              filters={[
                {
                  key: 'category',
                  label: 'Category',
                  value: categoryFilter,
                  onChange: setCategoryFilter,
                  options: [
                    { value: 'all', label: 'All Categories' },
                    ...workspace.categories.map((c) => ({ value: c, label: c })),
                  ],
                },
                {
                  key: 'availability',
                  label: 'Stock',
                  value: availabilityFilter,
                  onChange: setAvailabilityFilter,
                  options: [
                    { value: 'all', label: 'All Books' },
                    { value: 'available', label: 'Available Now' },
                  ],
                },
              ]}
              onClear={() => {
                setBookSearch('');
                setCategoryFilter('all');
                setAvailabilityFilter('all');
              }}
            />
          </div>

          <DataTable
            columns={catalogColumns}
            data={filteredBooks}
            keyField="_id"
            loading={isLoading}
            pagination
            pageSize={15}
            mobileColumns={['book', 'stock']}
            emptyIcon={<Library size={24} />}
            emptyTitle="No Matching Library Books"
            emptyDescription="Try clearing your search or category filters."
          />
        </div>
      </div>
    );
  }

  // ── Staff / Librarian / Admin Workspace ────────────────────────────────────
  const summary = workspace.summary || {
    totalTitles: workspace.books.filter((b) => b.status !== 'archived').length,
    totalCopies: 0,
    availableCopies: 0,
    activeLoans: workspace.issues.filter((l) => l.status === 'issued').length,
    studentLoans: 0,
    staffLoans: 0,
    overdueCount: attentionLoans.filter((l) => l.isOverdue).length,
    pendingFines: 0,
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-8">
      <PageHeader
        title="Library & Circulation"
        subtitle="Manage catalog inventory, student & staff book issues, returns, renewals, and overdue fines"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canBrowseLists && (
              <Link to={ROUTES.LIBRARY_BOOK_LISTS}>
                <Button variant="secondary" size="sm" icon={BookOpen}>
                  Prescribed Book Lists
                </Button>
              </Link>
            )}

            <CanButton id="UPDATE_LIBRARY_SETTINGS">
              <Button
                variant="secondary"
                size="sm"
                icon={Settings2}
                disabled={isReadOnly}
                onClick={() => setSettingsOpen(true)}
              >
                Policy Rules
              </Button>
            </CanButton>

            <CanButton id="ADD_BOOK">
              <Button
                variant="outline"
                size="sm"
                icon={BookPlus}
                disabled={isReadOnly}
                onClick={() => setBookModalState({ open: true, book: null })}
              >
                Add Book
              </Button>
            </CanButton>

            <CanButton id="ISSUE_BOOK">
              <Button
                variant="primary"
                size="sm"
                icon={Library}
                disabled={isReadOnly}
                onClick={() => setIssueModalState({ open: true, book: null })}
              >
                Issue Book
              </Button>
            </CanButton>
          </div>
        }
      />

      {isReadOnly && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Viewing a historical academic session in read-only mode. Switch to the active session to issue, return, or edit library records.</span>
        </div>
      )}

      {loadError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <span className="font-semibold">{loadError}</span>
          <Button variant="outline" size="xs" icon={RefreshCw} onClick={() => loadWorkspace()}>
            Retry
          </Button>
        </div>
      )}

      {/* 4-Card Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Catalog Titles</p>
              <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {summary.totalTitles}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{summary.totalCopies} total copies</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
              <Library className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Available Stock</p>
              <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {summary.availableCopies}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Ready on shelves</p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Loans</p>
              <p className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {summary.activeLoans}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {summary.studentLoans} students · {summary.staffLoans} staff
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Overdue &amp; Fines</p>
              <p className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                {summary.overdueCount}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatCurrency(summary.pendingFines)} pending fine
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Coins className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Section Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {[
          { id: 'catalog', label: 'Book Catalog', count: workspace.books.length, icon: Library },
          { id: 'loans', label: 'Circulation & Loans', count: workspace.issues.length, icon: BookOpen },
          { id: 'overdue', label: 'Overdue & Fines', count: attentionLoans.length, icon: Coins },
          { id: 'history', label: 'Audit History', icon: History },
        ].map(({ id, label, count, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 shadow-sm shadow-orange-500/25'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Catalog */}
      {activeTab === 'catalog' && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800">
            <SearchFilters
              search={bookSearch}
              onSearchChange={setBookSearch}
              placeholder="Search books by title, author, ISBN, publisher, or rack location..."
              filters={[
                {
                  key: 'category',
                  label: 'Category',
                  value: categoryFilter,
                  onChange: setCategoryFilter,
                  options: [
                    { value: 'all', label: 'All Categories' },
                    ...workspace.categories.map((c) => ({ value: c, label: c })),
                  ],
                },
                {
                  key: 'availability',
                  label: 'Availability',
                  value: availabilityFilter,
                  onChange: setAvailabilityFilter,
                  options: [
                    { value: 'all', label: 'All Stock' },
                    { value: 'available', label: 'Available Copies' },
                    { value: 'out-of-stock', label: 'Out of Stock' },
                  ],
                },
                {
                  key: 'status',
                  label: 'Catalog State',
                  value: bookStatusFilter,
                  onChange: setBookStatusFilter,
                  options: [
                    { value: 'active', label: 'Active Titles' },
                    { value: 'archived', label: 'Archived Only' },
                    { value: 'all', label: 'All Records' },
                  ],
                },
              ]}
              onClear={() => {
                setBookSearch('');
                setCategoryFilter('all');
                setAvailabilityFilter('all');
                setBookStatusFilter('active');
              }}
            />
          </div>

          <DataTable
            columns={catalogColumns}
            data={filteredBooks}
            keyField="_id"
            loading={isLoading}
            pagination
            pageSize={15}
            pageSizeOptions={[10, 15, 30, 50]}
            mobileColumns={['book', 'stock', 'actions']}
            emptyIcon={<Library size={24} />}
            emptyTitle="No Matching Catalog Books"
            emptyDescription={
              bookSearch || categoryFilter !== 'all' || availabilityFilter !== 'all'
                ? 'No books match your current search or filter settings.'
                : 'Catalog your school library inventory by adding your first book.'
            }
            emptyAction={
              canAddBook && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={BookPlus}
                  onClick={() => setBookModalState({ open: true, book: null })}
                >
                  Add First Book
                </Button>
              )
            }
          />
        </div>
      )}

      {/* Tab 2: Circulation & Loans */}
      {activeTab === 'loans' && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800">
            <SearchFilters
              search={loanSearch}
              onSearchChange={setLoanSearch}
              placeholder="Search loans by book title, borrower name, admission no., employee ID, or accession tag..."
              filters={[
                {
                  key: 'borrowerType',
                  label: 'Borrower',
                  value: borrowerTypeFilter,
                  onChange: setBorrowerTypeFilter,
                  options: [
                    { value: 'all', label: 'Students & Staff' },
                    { value: 'student', label: 'Students Only' },
                    { value: 'staff', label: 'Staff Only' },
                  ],
                },
                {
                  key: 'status',
                  label: 'Loan Status',
                  value: loanStatusFilter,
                  onChange: setLoanStatusFilter,
                  options: [
                    { value: 'all', label: 'All Loans' },
                    { value: 'issued', label: 'Active Loans' },
                    { value: 'overdue', label: 'Overdue Only' },
                    { value: 'returned', label: 'Returned' },
                    { value: 'lost', label: 'Lost Copies' },
                    { value: 'carryover', label: 'Carryover from Prior Session' },
                    { value: 'unpaid-fines', label: 'Has Unpaid Fine' },
                  ],
                },
              ]}
              onClear={() => {
                setLoanSearch('');
                setBorrowerTypeFilter('all');
                setLoanStatusFilter('all');
              }}
            />
          </div>

          <DataTable
            columns={loanColumns}
            data={filteredLoans}
            keyField="_id"
            loading={isLoading}
            pagination
            pageSize={15}
            pageSizeOptions={[10, 15, 30, 50]}
            mobileColumns={['loan', 'due', 'actions']}
            emptyIcon={<BookOpen size={24} />}
            emptyTitle="No Circulation Records Found"
            emptyDescription="Books issued to students or faculty will appear here."
          />
        </div>
      )}

      {/* Tab 3: Overdue & Fines Queue */}
      {activeTab === 'overdue' && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          {attentionLoans.length === 0 && !isLoading ? (
            <EmptyState
              icon={CheckCircle2}
              title="All Clear — No Overdue Books or Pending Fines"
              description="Every active library loan is within its due date and all assessed fines are settled."
              className="py-10"
            />
          ) : (
            <DataTable
              columns={loanColumns}
              data={attentionLoans}
              keyField="_id"
              loading={isLoading}
              pagination
              pageSize={15}
              mobileColumns={['loan', 'due', 'actions']}
            />
          )}
        </div>
      )}

      {/* Tab 4: Audit History */}
      {activeTab === 'history' && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <ModuleHistory
            title="Library Circulation & Catalog Audit Log"
            entries={historyData.events}
            pagination={{ page: historyData.page, pages: historyData.pages, total: historyData.total }}
            loading={isHistoryLoading}
            error={historyError}
            onRetry={() => loadHistory()}
            onPageChange={(nextPage) => setHistoryPage(nextPage)}
            filters={
              <div className="w-56">
                <SelectInput
                  label="Event Type"
                  value={historyEventFilter}
                  onValueChange={(val) => {
                    setHistoryEventFilter(val);
                    setHistoryPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Events' },
                    { value: 'bookIssued', label: 'Book Issued' },
                    { value: 'bookReturned', label: 'Book Returned' },
                    { value: 'bookRenewed', label: 'Book Renewed' },
                    { value: 'bookCreated', label: 'Book Added' },
                    { value: 'bookUpdated', label: 'Book Edited' },
                    { value: 'fineCollected', label: 'Fine Collected' },
                    { value: 'fineWaived', label: 'Fine Waived' },
                    { value: 'settingsUpdated', label: 'Policy Updated' },
                  ]}
                  showPlaceholder={false}
                />
              </div>
            }
            renderEntry={(entry) => {
              const badgeMeta = LIBRARY_EVENT_LABELS[entry.event] || {
                label: entry.event,
                tone: 'bg-slate-100 text-slate-700 border-slate-200',
              };
              return (
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeMeta.tone}`}>
                        {badgeMeta.label}
                      </span>
                      {entry.bookTitle && (
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {entry.bookTitle}
                        </span>
                      )}
                      {entry.borrowerName && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          · {entry.borrowerName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{entry.details}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-400 shrink-0">
                    <p>{formatDateTime(entry.createdAt)}</p>
                    <p>By {entry.actorName || 'Staff'}</p>
                  </div>
                </div>
              );
            }}
          />
        </div>
      )}

      {/* Dialogs */}
      <BookFormModal
        open={bookModalState.open}
        book={bookModalState.book}
        categories={workspace.categories}
        onClose={() => setBookModalState({ open: false, book: null })}
        onSaved={loadWorkspace}
      />

      <IssueBookModal
        open={issueModalState.open}
        books={workspace.books}
        initialBook={issueModalState.book}
        settings={workspace.settings}
        onClose={() => setIssueModalState({ open: false, book: null })}
        onIssued={loadWorkspace}
      />

      <ReturnBookModal
        open={Boolean(returnTarget)}
        loan={returnTarget}
        settings={workspace.settings}
        onClose={() => setReturnTarget(null)}
        onReturned={loadWorkspace}
      />

      <RenewBookModal
        open={Boolean(renewTarget)}
        loan={renewTarget}
        settings={workspace.settings}
        onClose={() => setRenewTarget(null)}
        onRenewed={loadWorkspace}
      />

      <SettleFineModal
        open={Boolean(fineTarget)}
        loan={fineTarget}
        onClose={() => setFineTarget(null)}
        onSettled={loadWorkspace}
      />

      <LibrarySettingsModal
        open={isSettingsOpen}
        settings={workspace.settings}
        onClose={() => setSettingsOpen(false)}
        onSaved={loadWorkspace}
      />

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        title={archiveTarget?.status === 'archived' ? 'Restore Book to Active Catalog?' : 'Archive Library Book?'}
        message={
          archiveTarget?.status === 'archived'
            ? `"${archiveTarget?.title}" will become available again for circulation.`
            : `"${archiveTarget?.title}" will be hidden from active lending while keeping historical loan records intact.`
        }
        confirmText={archiveTarget?.status === 'archived' ? 'Restore Book' : 'Archive Book'}
        loading={isArchiving}
        onConfirm={handleConfirmArchiveToggle}
        onCancel={() => setArchiveTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Book from Catalog?"
        message={`Permanently delete "${deleteTarget?.title || 'this book'}"? Books with circulation history or syllabus links cannot be deleted and must be archived instead.`}
        confirmText="Delete Book"
        type="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDeleteBook}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
