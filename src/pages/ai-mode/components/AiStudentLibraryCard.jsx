import { AlertTriangle, BookOpen, CheckCircle2, Coins } from 'lucide-react';
import { bg, border, shadow, text } from '@/theme/color';
import { formatCurrency, formatDate } from '@/utils';

export default function AiStudentLibraryCard({
  student = {},
  library = {},
}) {
  const books = Array.isArray(library?.books) ? library.books : [];
  const cardNumber = library?.cardNumber || '—';
  const borrowLimit = library?.borrowLimit ?? 4;
  const currentlyBorrowed = library?.currentlyBorrowed ?? books.length;
  const totalFines = Number(library?.totalFines ?? library?.unpaidFines ?? 0) || 0;

  return (
    <div
      className={`my-3 overflow-hidden rounded-2xl border ${border.default} ${bg.card} ${shadow.md}`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b ${border.default} px-4 sm:px-5 py-3.5 bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white shadow-sm shrink-0">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className={`text-sm font-bold ${text.primary} truncate`}>
              Library Books &amp; Borrowing Ledger
            </h3>
            <p className={`text-[11px] ${text.muted} truncate`}>
              {student?.name || 'Student'} • Card:{' '}
              <span className="font-mono font-semibold">{cardNumber}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {totalFines > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/25 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400">
              <Coins className="h-3 w-3" />
              Fine Due: {formatCurrency(totalFines)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              No Pending Fines
            </span>
          )}
          <span className="rounded-full bg-orange-500/10 border border-orange-500/25 px-2.5 py-0.5 text-[11px] font-bold text-orange-600 dark:text-orange-400">
            {currentlyBorrowed} / {borrowLimit} Borrowed
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-2.5">
        {books.length === 0 ? (
          <div className={`rounded-xl border ${border.default} ${bg.surface} p-4 text-center text-xs ${text.muted}`}>
            No books are currently checked out under this library card.
          </div>
        ) : (
          books.map((b, idx) => {
            const isOverdue = String(b.status || '').toLowerCase().includes('overdue') || (b.overdueDays || 0) > 0;
            return (
              <div
                key={b.id || b.accessionNo || idx}
                className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${border.default} ${bg.surface}`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                      isOverdue
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                    }`}
                  >
                    {isOverdue ? <AlertTriangle className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <span className={`text-xs font-bold ${text.primary} block truncate`}>
                      {b.title}
                    </span>
                    <span className={`text-[11px] ${text.muted} block truncate`}>
                      {b.author ? `By ${b.author}` : 'Library Book'}
                      {b.accessionNo && b.accessionNo !== '-' ? ` • Tag: ${b.accessionNo}` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <span className={`text-[10px] ${text.muted} block`}>Due Date</span>
                    <span
                      className={`text-xs font-bold font-mono ${
                        isOverdue
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {b.dueDate ? formatDate(b.dueDate) : '—'}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isOverdue
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {b.status || 'Borrowed'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
