export const DEFAULT_BOOK_CATEGORIES = [
  'Textbooks',
  'Reference',
  'Science & Mathematics',
  'Literature & Fiction',
  'History & Social Studies',
  'Computer Science',
  'Languages',
  'Competitive Exams',
  'Periodicals & Journals',
];

export const DEFAULT_LIBRARY_POLICY = {
  maxBooksPerStudent: 4,
  maxBooksPerStaff: 6,
  defaultLoanDays: 14,
  finePerDay: 5,
  gracePeriodDays: 0,
  maxRenewals: 2,
  allowDuplicateCopy: false,
  blockTcWithUnreturnedOrFines: true,
};

export const INITIAL_BOOK_FORM = {
  title: '',
  author: '',
  isbn: '',
  category: 'Textbooks',
  totalQty: '1',
  publisher: '',
  edition: '',
  publishedYear: '',
  rackLocation: '',
  language: 'English',
  accessionPrefix: 'BK',
  price: '',
  description: '',
};

export const LIBRARY_EVENT_LABELS = {
  bookCreated: { label: 'Cataloged', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' },
  bookUpdated: { label: 'Book Updated', tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50' },
  bookArchived: { label: 'Archived', tone: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  bookRestored: { label: 'Restored', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' },
  bookDeleted: { label: 'Removed', tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50' },
  bookIssued: { label: 'Issued', tone: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50' },
  bookReturned: { label: 'Returned', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' },
  bookRenewed: { label: 'Renewed', tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50' },
  bookMarkedLost: { label: 'Marked Lost', tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50' },
  fineCollected: { label: 'Fine Paid', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' },
  fineWaived: { label: 'Fine Waived', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/50' },
  settingsUpdated: { label: 'Policy Updated', tone: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/50' },
};

export const getTodayIsoIst = () => {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
};

export const addDaysToIso = (days = 14, baseIso = getTodayIsoIst()) => {
  const date = new Date(`${baseIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return getTodayIsoIst();
  date.setUTCDate(date.getUTCDate() + Math.max(0, Number(days) || 0));
  return date.toISOString().slice(0, 10);
};

export const getId = (item) => String(item?._id || item?.id || '');
