import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Coins,
  RefreshCw,
} from 'lucide-react';
import { getLibraryErrorMessage, getStudentLibraryProfile } from '../../../services/libraryService.js';
import { formatCurrency, formatDate } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import { ListFeedSkeleton } from '../../../components/ui/Loader.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';

export default function StudentLibraryPanel({ studentId = 'me', compact = false }) {
  const [data, setData] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLibrary = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await getStudentLibraryProfile(studentId, { signal });
      if (!signal?.aborted) {
        setData(res?.library || null);
      }
    } catch (err) {
      if (err?.name !== 'CanceledError' && err?.code !== 'ERR_CANCELED') {
        setError(getLibraryErrorMessage(err, 'Unable to load library borrowing ledger.'));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    const controller = new AbortController();
    loadLibrary(controller.signal);
    return () => controller.abort();
  }, [loadLibrary]);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <ListFeedSkeleton rows={compact ? 2 : 3} compact label="Loading library books..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
        <Button variant="outline" size="xs" icon={RefreshCw} onClick={() => loadLibrary()}>
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No Library Profile Available"
        description="Library circulation details will appear here once linked."
      />
    );
  }

  const activeLoans = Array.isArray(data.activeLoans) ? data.activeLoans : [];
  const history = Array.isArray(data.history) ? data.history : [];

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-50/70 via-stone-50 to-amber-50/40 dark:from-stone-800/80 dark:via-stone-900 dark:to-orange-950/30 border border-orange-100 dark:border-orange-900/50 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-orange-100/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 shrink-0">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Library Borrowing &amp; Clearance
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Card <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{data.cardNumber}</span> · Limit {data.currentlyBorrowed} / {data.borrowLimit} books
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data.unpaidFines > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2.5 py-0.5 text-[11px] font-bold">
                <Coins className="h-3 w-3" />
                <span>Fine Due: {formatCurrency(data.unpaidFines)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                <CheckCircle2 className="h-3 w-3" />
                <span>No Pending Fines</span>
              </span>
            )}
            <Button variant="ghost" size="xs" icon={RefreshCw} onClick={() => loadLibrary()} title="Refresh" />
          </div>
        </div>

        {activeLoans.length > 0 ? (
          <div className="space-y-2.5">
            {activeLoans.map((loan) => (
              <div
                key={loan.id || loan._id}
                className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {loan.bookTitle || loan.book?.title || 'Book'}
                    </p>
                    {loan.accessionNumber && (
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                        {loan.accessionNumber}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {loan.bookAuthor ? `${loan.bookAuthor} · ` : ''}Issued {formatDate(loan.issueDate)}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <CalendarClock className="h-3 w-3 text-orange-500" />
                      Due {formatDate(loan.dueDate)}
                    </span>
                    {loan.fineDue > 0 && (
                      <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                        Est. fine {formatCurrency(loan.fineDue)}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={loan.isOverdue ? 'overdue' : 'issued'} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
            No books are currently checked out to this student.
          </div>
        )}
      </div>

      {!compact && history.length > 0 && (
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Returned &amp; Past Library Loans ({history.length})
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 8).map((loan) => (
              <div
                key={loan.id || loan._id}
                className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {loan.bookTitle}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Issued {formatDate(loan.issueDate)} · Returned {formatDate(loan.returnDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {loan.fine > 0 && (
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Fine {formatCurrency(loan.fine)} ({loan.fineStatus})
                    </span>
                  )}
                  <StatusBadge status={loan.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
