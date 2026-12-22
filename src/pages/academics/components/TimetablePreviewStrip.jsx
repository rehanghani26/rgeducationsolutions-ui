import { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, Clock, MapPin, User } from 'lucide-react';
import { timeRange } from '../../settings/masterPeriods/masterPeriodValues.js';
import { masterScheduleForTimetable } from '../../timetable/timetableUtils.js';
import { hasAssignment, readAllocations, timetableDays } from './timetable/timetableValues.js';

const COMPACT_LIMIT = 4;

export default function TimetablePreviewStrip({
  timetable,
  masterSchedules = [],
  compact = false,
}) {
  const schedule = useMemo(
    () => masterScheduleForTimetable(masterSchedules, timetable),
    [masterSchedules, timetable]
  );
  const days = useMemo(() => timetableDays(schedule), [schedule]);
  const allocations = useMemo(() => readAllocations(timetable), [timetable]);

  const [selectedDayId, setSelectedDayId] = useState('');
  const [expanded, setExpanded] = useState(!compact);

  if (!days.length) {
    return (
      <div className="academic-tt-empty">
        <Clock size={14} aria-hidden="true" />
        <span>Period slots unavailable. Link a Master Period schedule to see daily timings.</span>
      </div>
    );
  }

  const todayIndex = new Date().getDay();
  const activeDay =
    days.find((d) => d.id === selectedDayId) ||
    days.find((d) => d.index === todayIndex) ||
    days[0];

  const slots = activeDay?.slots || [];
  const visibleSlots = expanded ? slots : slots.slice(0, COMPACT_LIMIT);
  const hiddenCount = Math.max(0, slots.length - visibleSlots.length);
  const scheduleWindow = activeDay?.start && activeDay?.end ? timeRange(activeDay.start, activeDay.end) : '';
  const dayRange = days.length > 1 ? `${days[0].short} – ${days.at(-1).short}` : days[0]?.label || '';

  return (
    <div className="academic-tt-preview">
      <div className="academic-tt-preview-meta">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={13} aria-hidden="true" />
          <strong>{schedule?.name || 'Schedule'}</strong>
        </span>
        <span className="text-[var(--text-secondary)]">
          {[dayRange, scheduleWindow].filter(Boolean).join(' · ')}
        </span>
      </div>

      <div className="academic-tt-days" role="tablist" aria-label="Preview timetable day">
        {days.map((day) => {
          const isSelected = day.id === activeDay.id;
          return (
            <button
              key={day.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className="academic-tt-day-btn"
              onClick={() => setSelectedDayId(day.id)}
            >
              <span>{day.short}</span>
              {day.halfDay && <small>Half</small>}
            </button>
          );
        })}
      </div>

      <ul className="academic-tt-slots" aria-label={`${activeDay.label} period slots`}>
        {visibleSlots.map((slot) => {
          const assignment = allocations[slot.key];
          const isTeaching = Boolean(slot.number);
          const filled = isTeaching && hasAssignment(assignment);
          const slotTone = isTeaching
            ? (filled ? 'assigned' : 'open')
            : ['lunch', 'recess', 'break'].includes(slot.type)
              ? 'break'
              : 'activity';

          return (
            <li key={slot.key} className={`academic-tt-slot academic-tt-slot-${slotTone}`}>
              <span className="academic-tt-time">{timeRange(slot.startTime, slot.endTime)}</span>
              <div className="academic-tt-main">
                <span className="academic-tt-label">{slot.label}</span>
                {isTeaching ? (
                  <strong className={filled ? '' : 'academic-tt-unassigned'}>
                    {assignment?.subject || 'Unassigned'}
                  </strong>
                ) : (
                  <span className="academic-tt-kind">{slot.customLabel || slot.label}</span>
                )}
              </div>
              {isTeaching && (assignment?.teacherName || assignment?.roomNo) && (
                <div className="academic-tt-extra">
                  {assignment.teacherName && (
                    <span><User size={11} aria-hidden="true" /> {assignment.teacherName}</span>
                  )}
                  {assignment.roomNo && (
                    <span><MapPin size={11} aria-hidden="true" /> {assignment.roomNo}</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {compact && slots.length > COMPACT_LIMIT && (
        <button
          type="button"
          className="academic-tt-toggle"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              <ChevronUp size={13} aria-hidden="true" />
              <span>Show less</span>
            </>
          ) : (
            <>
              <ChevronDown size={13} aria-hidden="true" />
              <span>Show {hiddenCount} more {hiddenCount === 1 ? 'slot' : 'slots'} ({activeDay.label})</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
