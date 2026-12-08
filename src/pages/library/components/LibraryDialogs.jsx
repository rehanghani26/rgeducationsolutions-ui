import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Coins,
  RefreshCw,
  Save,
  Search,
  Settings2,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  getLibraryErrorMessage,
  issueLibraryBook,
  renewLibraryBook,
  returnLibraryBook,
  saveLibraryBook,
  saveLibrarySettings,
  searchLibraryBorrowers,
  settleLibraryFine,
} from '../../../services/libraryService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import { CurrencyInput } from '../../../components/ui/CurrencyInput.jsx';
import { Input, SelectInput, SwitchInput, TextareaInput } from '../../../components/ui/FormControls.jsx';
import { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import {
  DEFAULT_BOOK_CATEGORIES,
  DEFAULT_LIBRARY_POLICY,
  INITIAL_BOOK_FORM,
  addDaysToIso,
  getId,
  getTodayIsoIst,
} from './libraryConfig.js';

const currencyValue = (e) =>
  e && typeof e === 'object' && 'target' in e ? e.target.value : e;

export function BookFormModal({ open, book, categories = [], onClose, onSaved }) {
  const [form, setForm] = useState(INITIAL_BOOK_FORM);
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (book) {
      setForm({
        title: book.title || '',
        author: book.author || '',
        isbn: book.isbn || '',
        category: book.category || 'Textbooks',
        totalQty: String(book.totalQty ?? 1),
        publisher: book.publisher || '',
        edition: book.edition || '',
        publishedYear: book.publishedYear ? String(book.publishedYear) : '',
        rackLocation: book.rackLocation || '',
        language: book.language || 'English',
        accessionPrefix: book.accessionPrefix || 'BK',
        price: book.price != null ? String(book.price) : '',
        description: book.description || '',
      });
    } else {
      setForm(INITIAL_BOOK_FORM);
    }
  }, [open, book]);

  const categoryOptions = useMemo(() => {
    const unique = new Set([...DEFAULT_BOOK_CATEGORIES, ...categories, form.category].filter(Boolean));
    return [...unique].sort((a, b) => a.localeCompare(b)).map((cat) => ({ value: cat, label: cat }));
  }, [categories, form.category]);

  const isEditing = Boolean(book);
  const issuedCount = Number(book?.issuedQty) || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const qty = Number(form.totalQty);
    if (!form.title.trim() || !form.author.trim() || !form.isbn.trim() || !form.category.trim()) {
      toast.error('Title, author, ISBN, and category are required.');
      return;
    }
    if (!Number.isInteger(qty) || qty < (isEditing ? issuedCount : 1)) {
      toast.error(
        isEditing
          ? `Total copies must be at least ${issuedCount} (currently issued).`
          : 'Enter at least 1 copy.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        isbn: form.isbn.trim(),
        category: form.category.trim(),
        totalQty: qty,
        publisher: form.publisher.trim(),
        edition: form.edition.trim(),
        publishedYear: form.publishedYear ? Number(form.publishedYear) : null,
        rackLocation: form.rackLocation.trim(),
        language: form.language.trim() || 'English',
        accessionPrefix: form.accessionPrefix.trim().toUpperCase() || 'BK',
        price: form.price === '' ? 0 : Number(form.price) || 0,
        description: form.description.trim(),
      };
      await saveLibraryBook(payload, isEditing ? getId(book) : null);
      toast.success(isEditing ? `"${payload.title}" updated.` : `"${payload.title}" added to library.`);
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Failed to save book.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title={isEditing ? 'Edit Library Book' : 'Add Book to Library Catalog'}
      subtitle={
        isEditing
          ? `Managing stock & catalog details (${issuedCount} currently issued)`
          : 'Register a new book title with ISBN, rack placement, and stock count'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Book Title"
            required
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g. Concepts of Physics (Vol. 1)"
          />
          <Input
            label="Author(s)"
            required
            value={form.author}
            onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
            placeholder="e.g. H.C. Verma"
          />
          <Input
            label="ISBN"
            required
            value={form.isbn}
            onChange={(e) => setForm((p) => ({ ...p, isbn: e.target.value }))}
            placeholder="e.g. 978-8177091878"
            inputClassName="font-mono"
          />
          <SelectInput
            label="Category"
            required
            creatable
            value={form.category}
            options={categoryOptions}
            onValueChange={(val) => setForm((p) => ({ ...p, category: val }))}
            showPlaceholder={false}
          />
          <Input
            label="Total Copies"
            type="number"
            required
            min={isEditing ? issuedCount : 1}
            step={1}
            value={form.totalQty}
            onChange={(e) => setForm((p) => ({ ...p, totalQty: e.target.value }))}
            helpText={isEditing ? `${issuedCount} issued · ${Math.max(0, (Number(form.totalQty) || 0) - issuedCount)} available` : undefined}
          />
          <CurrencyInput
            label="Replacement Price"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: currencyValue(e) }))}
            showWords={false}
          />
          <Input
            label="Publisher"
            value={form.publisher}
            onChange={(e) => setForm((p) => ({ ...p, publisher: e.target.value }))}
            placeholder="e.g. Bharati Bhawan"
          />
          <Input
            label="Rack / Shelf Location"
            value={form.rackLocation}
            onChange={(e) => setForm((p) => ({ ...p, rackLocation: e.target.value }))}
            placeholder="e.g. Rack A-04"
          />
          <Input
            label="Edition"
            value={form.edition}
            onChange={(e) => setForm((p) => ({ ...p, edition: e.target.value }))}
            placeholder="e.g. 2026 Revised"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Year"
              type="number"
              min={1400}
              max={new Date().getFullYear() + 1}
              value={form.publishedYear}
              onChange={(e) => setForm((p) => ({ ...p, publishedYear: e.target.value }))}
              placeholder="2026"
            />
            <Input
              label="Tag Prefix"
              value={form.accessionPrefix}
              onChange={(e) => setForm((p) => ({ ...p, accessionPrefix: e.target.value.toUpperCase() }))}
              placeholder="BK"
              inputClassName="font-mono uppercase"
            />
          </div>
        </div>

        <TextareaInput
          label="Notes / Synopsis"
          rows={2}
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Optional edition notes or condition guidelines"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={isSaving}>
            {isEditing ? 'Update Book' : 'Add to Catalog'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function IssueBookModal({
  open,
  books = [],
  initialBook = null,
  initialBorrower = null,
  settings = DEFAULT_LIBRARY_POLICY,
  onClose,
  onIssued,
}) {
  const [selectedBookId, setSelectedBookId] = useState('');
  const [borrowerType, setBorrowerType] = useState('student');
  const [borrowerSearch, setBorrowerSearch] = useState('');
  const [borrowers, setBorrowers] = useState([]);
  const [isSearchingBorrowers, setSearchingBorrowers] = useState(false);
  const [selectedBorrower, setSelectedBorrower] = useState(null);
  const [dueDate, setDueDate] = useState('');
  const [accessionNumber, setAccessionNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);

  const availableBooks = useMemo(
    () => books.filter((b) => b.status !== 'archived' && b.availableQty > 0),
    [books]
  );

  useEffect(() => {
    if (!open) return;
    setSelectedBookId(initialBook ? getId(initialBook) : availableBooks[0] ? getId(availableBooks[0]) : '');
    setBorrowerType(initialBorrower?.borrowerType || 'student');
    setSelectedBorrower(initialBorrower || null);
    setBorrowerSearch('');
    setDueDate(addDaysToIso(settings?.defaultLoanDays || 14));
    setAccessionNumber('');
    setNotes('');
  }, [open, initialBook, initialBorrower, settings?.defaultLoanDays]);

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingBorrowers(true);
      try {
        const res = await searchLibraryBorrowers(
          { type: borrowerType, search: borrowerSearch.trim(), limit: 20 },
          { signal: controller.signal }
        );
        if (!controller.signal.aborted) {
          setBorrowers(Array.isArray(res?.borrowers) ? res.borrowers : []);
        }
      } catch (err) {
        if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
          setBorrowers([]);
        }
      } finally {
        if (!controller.signal.aborted) setSearchingBorrowers(false);
      }
    }, 180);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [open, borrowerType, borrowerSearch]);

  const bookOptions = useMemo(
    () =>
      availableBooks.map((b) => ({
        value: getId(b),
        label: `${b.title} · ${b.author} (${b.availableQty} avail · ${b.isbn})`,
      })),
    [availableBooks]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBookId) {
      toast.error('Please select an available book.');
      return;
    }
    if (!selectedBorrower) {
      toast.error(`Please select a ${borrowerType} borrower from the list.`);
      return;
    }
    if (!dueDate) {
      toast.error('Due date is required.');
      return;
    }

    setSaving(true);
    try {
      await issueLibraryBook({
        bookId: selectedBookId,
        borrowerType,
        ...(borrowerType === 'staff'
          ? { staffId: getId(selectedBorrower) }
          : { studentId: getId(selectedBorrower) }),
        dueDate,
        accessionNumber: accessionNumber.trim(),
        notes: notes.trim(),
      });
      toast.success(`Issued book to ${selectedBorrower.name}!`);
      onIssued();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Could not issue book.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title="Issue Library Book"
      subtitle="Search eligible students or staff and check out an available copy"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectInput
          label="Select Book"
          required
          value={selectedBookId}
          options={bookOptions}
          onValueChange={setSelectedBookId}
          emptyMessage="No available books in catalog"
          showPlaceholder={false}
        />

        {/* Borrower Type Switcher */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Borrower Lookup <span className="text-rose-500">*</span>
            </label>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
              {[
                { id: 'student', label: 'Student', icon: Users },
                { id: 'staff', label: 'Staff / Faculty', icon: UserCheck },
              ].map(({ id, label, icon: Icon }) => {
                const isActive = borrowerType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setBorrowerType(id);
                      setSelectedBorrower(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            icon={<Search className="h-3.5 w-3.5" />}
            value={borrowerSearch}
            onChange={(e) => setBorrowerSearch(e.target.value)}
            placeholder={
              borrowerType === 'staff'
                ? 'Search staff by name, employee ID, designation, or username...'
                : 'Search student by name, admission number, class, or roll number...'
            }
          />

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 max-h-44 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-700/70">
            {isSearchingBorrowers ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs text-slate-500">
                <SpinnerLoader size="xs" />
                <span>Searching active {borrowerType === 'staff' ? 'staff' : 'students'}...</span>
              </div>
            ) : borrowers.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No eligible active {borrowerType === 'staff' ? 'staff members' : 'students'} matched.
              </p>
            ) : (
              borrowers.map((person) => {
                const isSelected = getId(selectedBorrower) === getId(person);
                const isAtLimit = !person.canBorrowMore;
                return (
                  <button
                    key={getId(person)}
                    type="button"
                    disabled={isAtLimit}
                    onClick={() => setSelectedBorrower(person)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition ${
                      isAtLimit
                        ? 'opacity-50 cursor-not-allowed bg-slate-100/60 dark:bg-slate-900/40'
                        : isSelected
                          ? 'bg-orange-50 dark:bg-orange-950/35 ring-1 ring-inset ring-orange-400 cursor-pointer'
                          : 'hover:bg-white dark:hover:bg-slate-800 cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {person.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {person.subtitle || person.code || 'Verified Member'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {person.unpaidFines > 0 && (
                        <span className="rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 px-1.5 py-0.5 text-[10px] font-bold">
                          Due {formatCurrency(person.unpaidFines)}
                        </span>
                      )}
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isAtLimit
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        }`}
                      >
                        {person.activeBorrowed} / {person.borrowLimit} issued
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selectedBorrower && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/50 px-3 py-2 text-xs">
              <span className="font-semibold text-orange-900 dark:text-orange-200">
                Selected: <strong>{selectedBorrower.name}</strong> ({selectedBorrower.code || selectedBorrower.borrowerType})
              </span>
              <button
                type="button"
                onClick={() => setSelectedBorrower(null)}
                className="text-[11px] font-bold text-orange-600 hover:underline dark:text-orange-400 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Due Date"
            type="date"
            required
            min={getTodayIsoIst()}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <Input
            label="Copy / Accession Number"
            value={accessionNumber}
            onChange={(e) => setAccessionNumber(e.target.value.toUpperCase())}
            placeholder="Auto-generated if left blank"
            inputClassName="font-mono uppercase"
          />
        </div>

        <TextareaInput
          label="Issue Notes (Optional)"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional note on copy condition or syllabus reference"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            icon={BookOpen}
            loading={isSaving}
            disabled={!availableBooks.length}
          >
            Confirm Issue
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function ReturnBookModal({ open, loan, settings = DEFAULT_LIBRARY_POLICY, onClose, onReturned }) {
  const [condition, setCondition] = useState('good');
  const [returnDate, setReturnDate] = useState(getTodayIsoIst());
  const [fineAmount, setFineAmount] = useState('0');
  const [settlementMode, setSettlementMode] = useState('pending');
  const [fineReference, setFineReference] = useState('');
  const [shouldWriteOffLost, setWriteOffLost] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !loan) return;
    setCondition('good');
    setReturnDate(getTodayIsoIst());
    const initialFine = Number(loan.estimatedFine ?? loan.fine ?? 0);
    setFineAmount(String(initialFine));
    setSettlementMode(initialFine > 0 ? 'collect' : 'pending');
    setFineReference('');
    setWriteOffLost(false);
    setNotes('');
  }, [open, loan]);

  if (!loan) return null;

  const handleConditionChange = (nextCondition) => {
    setCondition(nextCondition);
    const overdueFine = Number(loan.estimatedFine ?? loan.fine ?? 0);
    const bookPrice = Number(loan.book?.price) || 0;
    const computed =
      nextCondition === 'lost' && bookPrice > 0 ? overdueFine + bookPrice : overdueFine;
    setFineAmount(String(computed));
    if (computed > 0 && settlementMode === 'pending') {
      setSettlementMode('collect');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericFine = Math.max(0, Number(fineAmount) || 0);
    setSaving(true);
    try {
      await returnLibraryBook(getId(loan), {
        condition,
        returnDate,
        fine: numericFine,
        collectFineNow: numericFine > 0 && settlementMode === 'collect',
        waiveFine: numericFine > 0 && settlementMode === 'waive',
        fineReference: fineReference.trim(),
        writeOffLostCopy: condition === 'lost' && shouldWriteOffLost,
        notes: notes.trim(),
      });
      toast.success(
        condition === 'lost'
          ? `Marked "${loan.bookTitle}" as lost.`
          : `Checked in "${loan.bookTitle}" successfully.`
      );
      onReturned();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Failed to process return.'));
    } finally {
      setSaving(false);
    }
  };

  const numericFine = Math.max(0, Number(fineAmount) || 0);

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title="Return Library Book"
      subtitle={`Checking in copy borrowed by ${loan.borrowerName}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-sm">{loan.bookTitle}</p>
              <p className="text-slate-500 dark:text-slate-400">
                Borrower: <strong>{loan.borrowerName}</strong> ({loan.borrowerCode || loan.borrowerType})
              </p>
            </div>
            {loan.overdueDays > 0 && (
              <span className="rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                {loan.overdueDays}d overdue
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Issued {formatDate(loan.issueDate)} · Due {formatDate(loan.dueDate)} · Rate: {formatCurrency(settings?.finePerDay || 0)}/day
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <SelectInput
            label="Return Condition"
            value={condition}
            options={[
              { value: 'good', label: 'Good Condition' },
              { value: 'damaged', label: 'Damaged Copy' },
              { value: 'lost', label: 'Lost / Unrecoverable' },
            ]}
            onValueChange={handleConditionChange}
            showPlaceholder={false}
          />
          <Input
            label="Return Date"
            type="date"
            required
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
          />
        </div>

        {condition === 'lost' && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 p-3">
            <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Deduct 1 copy permanently from catalog stock?</span>
            </div>
            <SwitchInput
              checked={shouldWriteOffLost}
              onChange={(e) => setWriteOffLost(e.target.checked)}
              aria-label="Write off lost book copy"
            />
          </div>
        )}

        <CurrencyInput
          label="Assessed Fine Amount"
          value={fineAmount}
          onChange={(e) => setFineAmount(String(currencyValue(e) ?? '0'))}
          showWords={false}
        />

        {numericFine > 0 && (
          <div className="space-y-3 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 p-3">
            <SelectInput
              label="Fine Settlement"
              value={settlementMode}
              options={[
                { value: 'collect', label: 'Collect Fine Payment Now' },
                { value: 'pending', label: 'Leave as Unpaid Fine Due' },
                { value: 'waive', label: 'Waive Fine Completely' },
              ]}
              onValueChange={setSettlementMode}
              showPlaceholder={false}
            />
            {settlementMode === 'collect' && (
              <Input
                label="Receipt / Payment Reference"
                value={fineReference}
                onChange={(e) => setFineReference(e.target.value)}
                placeholder="e.g. CASH-REC-104"
              />
            )}
          </div>
        )}

        <TextareaInput
          label="Return Remarks (Optional)"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Condition notes, damage details, or waiver reason"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={condition === 'lost' ? 'danger' : 'primary'}
            icon={CheckCircle2}
            loading={isSaving}
          >
            {condition === 'lost' ? 'Confirm Lost Copy' : 'Complete Check-In'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function RenewBookModal({ open, loan, settings = DEFAULT_LIBRARY_POLICY, onClose, onRenewed }) {
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !loan) return;
    const baseIso = loan.dueDate && new Date(loan.dueDate) > new Date()
      ? new Date(loan.dueDate).toISOString().slice(0, 10)
      : getTodayIsoIst();
    setDueDate(addDaysToIso(settings?.defaultLoanDays || 14, baseIso));
    setNotes('');
  }, [open, loan, settings?.defaultLoanDays]);

  if (!loan) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await renewLibraryBook(getId(loan), { dueDate, notes: notes.trim() });
      toast.success(`Renewed "${loan.bookTitle}" until ${formatDate(dueDate)}.`);
      onRenewed();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Failed to renew book loan.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title="Renew Book Due Date"
      subtitle={`Extending circulation period for ${loan.borrowerName}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
          <p className="font-bold text-slate-900 dark:text-white">{loan.bookTitle}</p>
          <p className="text-slate-500 dark:text-slate-400">
            Current Due: <strong>{formatDate(loan.dueDate)}</strong> · Renewals used: <strong>{loan.renewCount || 0} / {settings?.maxRenewals ?? 2}</strong>
          </p>
        </div>

        <Input
          label="New Due Date"
          type="date"
          required
          min={getTodayIsoIst()}
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />

        <Input
          label="Renewal Note (Optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional note"
        />

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={RefreshCw} loading={isSaving}>
            Confirm Renewal
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function SettleFineModal({ open, loan, onClose, onSettled }) {
  const [action, setAction] = useState('pay');
  const [amount, setAmount] = useState('0');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !loan) return;
    setAction('pay');
    setAmount(String(loan.fineDue || 0));
    setReference('');
    setNotes('');
  }, [open, loan]);

  if (!loan) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > Number(loan.fineDue || 0)) {
      toast.error(`Enter an amount up to ${formatCurrency(loan.fineDue || 0)}.`);
      return;
    }

    setSaving(true);
    try {
      await settleLibraryFine(getId(loan), {
        action,
        amount: numeric,
        reference: reference.trim(),
        notes: notes.trim(),
      });
      toast.success(
        action === 'waive'
          ? `Waived ${formatCurrency(numeric)} fine for ${loan.borrowerName}.`
          : `Collected ${formatCurrency(numeric)} library fine!`
      );
      onSettled();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Could not settle fine.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title="Settle Library Fine"
      subtitle={`${loan.bookTitle} · ${loan.borrowerName}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 text-xs flex items-center justify-between">
          <span className="font-semibold text-amber-900 dark:text-amber-200">Remaining Balance</span>
          <span className="text-base font-black text-amber-700 dark:text-amber-300 tabular-nums">
            {formatCurrency(loan.fineDue || 0)}
          </span>
        </div>

        <SelectInput
          label="Action"
          value={action}
          options={[
            { value: 'pay', label: 'Collect Payment' },
            { value: 'waive', label: 'Waive Fine' },
          ]}
          onValueChange={setAction}
          showPlaceholder={false}
        />

        <CurrencyInput
          label="Amount"
          required
          value={amount}
          onChange={(e) => setAmount(String(currencyValue(e) ?? '0'))}
          showWords={false}
        />

        {action === 'pay' && (
          <Input
            label="Receipt / Reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. LIB-RCPT-2026"
          />
        )}

        <Input
          label={action === 'waive' ? 'Waiver Reason' : 'Notes (Optional)'}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={action === 'waive' ? 'e.g. Approved by Principal' : 'Optional note'}
        />

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={Coins} loading={isSaving}>
            {action === 'waive' ? 'Waive Fine' : 'Record Payment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function LibrarySettingsModal({ open, settings = DEFAULT_LIBRARY_POLICY, onClose, onSaved }) {
  const [form, setForm] = useState(DEFAULT_LIBRARY_POLICY);
  const [isSaving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...DEFAULT_LIBRARY_POLICY, ...(settings || {}) });
  }, [open, settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveLibrarySettings(form);
      toast.success('Library circulation rules & fine policy updated!');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getLibraryErrorMessage(error, 'Failed to save library settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={() => !isSaving && onClose()}
      title="Library Circulation & Fine Rules"
      subtitle="Configure dynamic borrow limits, overdue fine rates, and TC clearance policies"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Max Books / Student"
            type="number"
            min={1}
            max={50}
            value={form.maxBooksPerStudent}
            onChange={(e) => setForm((p) => ({ ...p, maxBooksPerStudent: Number(e.target.value) || 1 }))}
          />
          <Input
            label="Max Books / Staff"
            type="number"
            min={1}
            max={50}
            value={form.maxBooksPerStaff}
            onChange={(e) => setForm((p) => ({ ...p, maxBooksPerStaff: Number(e.target.value) || 1 }))}
          />
          <Input
            label="Default Loan Days"
            type="number"
            min={1}
            max={365}
            value={form.defaultLoanDays}
            onChange={(e) => setForm((p) => ({ ...p, defaultLoanDays: Number(e.target.value) || 14 }))}
          />
          <Input
            label="Max Renewals Allowed"
            type="number"
            min={0}
            max={20}
            value={form.maxRenewals}
            onChange={(e) => setForm((p) => ({ ...p, maxRenewals: Math.max(0, Number(e.target.value) || 0) }))}
          />
          <CurrencyInput
            label="Daily Overdue Fine"
            value={form.finePerDay}
            onChange={(e) => setForm((p) => ({ ...p, finePerDay: Math.max(0, Number(currencyValue(e)) || 0) }))}
            showWords={false}
          />
          <Input
            label="Grace Period (Days)"
            type="number"
            min={0}
            max={60}
            value={form.gracePeriodDays}
            onChange={(e) => setForm((p) => ({ ...p, gracePeriodDays: Math.max(0, Number(e.target.value) || 0) }))}
          />
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Allow Duplicate Title Borrowing</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Allow one borrower to check out multiple copies of the same book simultaneously.
              </p>
            </div>
            <SwitchInput
              checked={Boolean(form.allowDuplicateCopy)}
              onChange={(e) => setForm((p) => ({ ...p, allowDuplicateCopy: e.target.checked }))}
              aria-label="Allow duplicate title borrowing"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Enforce Library Clearance on Transfer Certificates (TC)</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Prevent issuing a TC if the student still holds unreturned books or unpaid library fines.
              </p>
            </div>
            <SwitchInput
              checked={Boolean(form.blockTcWithUnreturnedOrFines)}
              onChange={(e) => setForm((p) => ({ ...p, blockTcWithUnreturnedOrFines: e.target.checked }))}
              aria-label="Block TC on pending library clearance"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={Settings2} loading={isSaving}>
            Save Policy
          </Button>
        </div>
      </form>
    </Modal>
  );
}
