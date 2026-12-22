import PropTypes from 'prop-types';
import { Cake, Sparkles } from 'lucide-react';
import { useSchoolBranding } from '../../../context/SchoolBrandingContext.jsx';

function BirthdayCelebrationBanner({ birthday }) {
  const { schoolName } = useSchoolBranding();

  if (!birthday?.isBirthdayToday) return null;

  const displaySchool = schoolName || 'your school community';
  const displayName = birthday.name || 'Friend';

  return (
    <section
      aria-label="Birthday greeting"
      className="relative overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 px-4 py-3.5 shadow-sm dark:border-amber-500/35 dark:from-[#261B12] dark:via-[#221614] dark:to-[#1B1416]"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/20 blur-2xl" />
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/25">
            <Cake size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-stone-900 dark:text-white">
                Happy Birthday, {displayName}!
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-0.5 text-xs font-bold text-orange-700 dark:text-orange-300">
                <Sparkles size={12} aria-hidden="true" />
                Celebrating Today
              </span>
            </div>
            <p className="mt-0.5 text-sm text-stone-700 dark:text-stone-300">
              Wishing you a joyful birthday and a wonderful year ahead from {displaySchool}.
            </p>
          </div>
        </div>
        {birthday.monthDayLongLabel && (
          <span className="shrink-0 rounded-xl border border-amber-400/40 bg-white/80 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-black/25 dark:text-amber-300">
            {birthday.monthDayLongLabel}
          </span>
        )}
      </div>
    </section>
  );
}

BirthdayCelebrationBanner.propTypes = {
  birthday: PropTypes.shape({
    isBirthdayToday: PropTypes.bool,
    name: PropTypes.string,
    monthDayLongLabel: PropTypes.string,
  }),
};

export default BirthdayCelebrationBanner;
