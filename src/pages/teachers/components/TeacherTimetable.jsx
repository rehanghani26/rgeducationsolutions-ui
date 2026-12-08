import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock3,
  Layers,
  MapPin,
  School,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../../../constants/dateTime.js';
import {
  timeLabel,
  validTime,
} from '../../settings/masterPeriods/masterPeriodValues.js';
import { ErrorMessage } from '../../../components/ui/ProcurementUI.jsx';

function groupByDay(periods) {
  const days = new Map(
    DAYS_OF_WEEK.map(({ id, label, short }) => [
      id,
      { id, label, short, periods: [] },
    ])
  );
  for (const period of periods) {
    const { day } = period;
    if (!days.has(day)) {
      const label = day || 'Day not recorded';
      days.set(day, { id: day, label, short: label, periods: [] });
    }
    days.get(day).periods.push(period);
  }
  return [...days.values()];
}

const periodCount = (count) => count + (count === 1 ? ' period' : ' periods');
const hasTime = ({ startTime, endTime }) =>
  validTime(startTime) && validTime(endTime) && startTime < endTime;

function AssignmentSummary({ teacher }) {
  const groups = [
    { label: 'Subjects', icon: BookOpen, values: teacher.subjectsAssigned || [] },
    { label: 'Classes', icon: School, values: teacher.classesAssigned || [] },
    { label: 'Sections', icon: Layers, values: teacher.sectionsAssigned || [] },
  ];

  return (
    <details className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-3" open>
      <summary className="flex items-center justify-between gap-2 cursor-pointer text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 select-none list-none">
        <span>Weekly Teaching Assignments</span>
        <ChevronDown size={15} className="text-slate-400" aria-hidden="true" />
      </summary>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/80">
        {groups.map(({ label, icon: Icon, values }) => (
          <div
            key={label}
            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2"
          >
            <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Icon size={12} className="text-orange-500" />
              <span>{label}</span>
            </dt>
            <dd className="text-xs">
              {values.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {values.map((value) => (
                    <li
                      key={value}
                      className="px-2 py-0.5 rounded-lg bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/40 font-bold text-[11px]"
                    >
                      {value}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-slate-400 font-semibold">—</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function TimelineBoundary({ label, time }) {
  return (
    <div className="teacher-timeline-boundary">
      <span className="teacher-timeline-dot" aria-hidden="true" />
      <span>{label}</span>
      {time && <time dateTime={time}>{timeLabel(time)}</time>}
    </div>
  );
}

function TimetablePeriod({ period }) {
  const classroom = [period.className, period.sectionName]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="teacher-timeline-period">
      <span className="teacher-timeline-dot" aria-hidden="true" />
      <article className="mx-1.5 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-2xs space-y-1.5">
        <strong className="text-xs font-extrabold text-orange-600 dark:text-orange-400 block">
          {period.periodLabel}
        </strong>
        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-1">
          {hasTime(period) ? (
            <>
              <time dateTime={period.startTime}>{timeLabel(period.startTime)}</time>
              <span>–</span>
              <time dateTime={period.endTime}>{timeLabel(period.endTime)}</time>
            </>
          ) : (
            'Time not recorded'
          )}
        </p>
        <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug pt-0.5">
          {period.subject || 'Subject pending'}
        </h4>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {classroom || 'Class not recorded'}
        </p>
        {period.roomNo && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 pt-0.5">
            <MapPin size={12} className="text-orange-500" aria-hidden="true" />
            <span>Room {period.roomNo}</span>
          </p>
        )}
      </article>
    </li>
  );
}

function DailyTimeline({ day }) {
  const { label, periods } = day;
  const fullyTimed = periods.every(hasTime);
  const start = fullyTimed ? periods[0].startTime : '';
  const end = fullyTimed
    ? periods.reduce(
        (latest, { endTime }) => (endTime > latest ? endTime : latest),
        ''
      )
    : '';

  return (
    <div
      className="teacher-timeline-scroll"
      role="region"
      tabIndex={0}
      aria-label={`${label} timeline`}
    >
      <div className="teacher-timeline-track">
        <TimelineBoundary label="Start" time={start} />
        <ol aria-label={`${label} periods`}>
          {periods.map((period) => (
            <TimetablePeriod period={period} key={period.id} />
          ))}
        </ol>
        <TimelineBoundary label="End" time={end} />
      </div>
    </div>
  );
}

export default function TeacherTimetable({
  teacher,
  timetable,
  canManage,
  onRetry,
}) {
  const [selectedDayId, setSelectedDayId] = useState(null);
  const periods = timetable?.periods || [];
  const days = groupByDay(periods);
  const weekday = new Date().getDay();
  const today = DAYS_OF_WEEK.find(({ index }) => index === weekday);
  const day =
    days.find(({ id }) => id === selectedDayId) ||
    days.find(({ id }) => id === today?.id) ||
    days[0];
  const dayIndex = days.indexOf(day);
  const nextDay = [
    ...days.slice(dayIndex + 1),
    ...days.slice(0, dayIndex),
  ].find((entry) => entry.periods.length > 0);
  const sessionLabel = timetable?.sessionName
    ? `Academic session ${timetable.sessionName}`
    : timetable?.sessionId === 'legacy'
      ? 'Unassigned academic records'
      : '';

  return (
    <section
      className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4 shadow-sm"
      aria-labelledby="teacher-timetable-heading"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/25 flex items-center justify-center shrink-0">
            <CalendarDays size={18} aria-hidden="true" />
          </div>
          <div>
            <h2
              id="teacher-timetable-heading"
              className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white"
            >
              Teaching Timetable
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {sessionLabel || 'Weekly period schedule across assigned classes'}
            </p>
          </div>
        </div>

        {canManage && (
          <Link
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/40 text-xs font-bold transition"
            to="/settings/class-timetable"
          >
            <span>Class Timetable</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        )}
      </header>

      {!timetable ? (
        <ErrorMessage
          error="The teacher timetable could not be loaded."
          onRetry={onRetry}
        />
      ) : (
        <>
          <nav
            className="grid grid-cols-7 gap-1.5 max-w-2xl"
            aria-label="Timetable days"
          >
            {days.map(({ id, label, short, periods: slots }) => {
              const isSelected = day?.id === id;
              const isToday = id === today?.id;

              return (
                <button
                  type="button"
                  key={id}
                  aria-label={`${label}, ${periodCount(slots.length)}`}
                  aria-current={isToday ? 'date' : undefined}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDayId(id)}
                  className={`relative flex flex-col sm:flex-row items-center justify-between gap-1 px-2 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-400 shadow-sm shadow-orange-500/20'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{short}</span>
                  <span
                    className={`min-w-[20px] px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {slots.length}
                  </span>
                  {isToday && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-orange-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {day && (
            <section
              className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/50 overflow-hidden"
              aria-labelledby="teacher-timetable-day-heading"
            >
              <header className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/80">
                <h3
                  id="teacher-timetable-day-heading"
                  className="text-sm font-extrabold text-slate-900 dark:text-white"
                >
                  {day.label}
                </h3>
                {day.id === today?.id && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/25 text-[10px] font-bold">
                    Today
                  </span>
                )}
                {day.periods.length > 0 && (
                  <p className="ml-auto text-xs font-bold text-slate-500 dark:text-slate-400">
                    {periodCount(day.periods.length)}
                  </p>
                )}
              </header>

              {day.periods.length ? (
                <DailyTimeline day={day} key={day.id} />
              ) : (
                <div className="py-10 px-4 text-center space-y-2.5">
                  <Clock3
                    size={28}
                    className="mx-auto text-slate-300 dark:text-slate-600"
                  />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {periods.length
                      ? `No periods on ${day.label}`
                      : 'No teaching periods assigned'}
                  </p>
                  {!periods.length && canManage && (
                    <p className="text-[11px] text-slate-500">
                      Assign teaching periods in the Class Timetable Builder.
                    </p>
                  )}
                  {nextDay && (
                    <button
                      type="button"
                      onClick={() => setSelectedDayId(nextDay.id)}
                      className="inline-flex items-center px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/40 text-xs font-bold hover:bg-orange-100 transition cursor-pointer"
                    >
                      View {nextDay.label}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          {periods.length > 0 && <AssignmentSummary teacher={teacher} />}
        </>
      )}
    </section>
  );
}
