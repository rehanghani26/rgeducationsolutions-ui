import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import ConfirmationBox from '../../../components/ui/ConfirmationBox.jsx';
import { Input } from '../../../components/ui/FormControls.jsx';
import { useRoleAccess } from '../../../config/access.jsx';
import {
  formatClassLabel,
  formatSectionLabel,
  normalizeClassEnum,
  normalizeSectionEnum,
} from '../../../constants/academicOptions.js';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import api from '../../../services/api.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import { copyClassTimetable } from '../../../services/classService.js';
import { getMasterPeriods } from '../../../services/masterPeriodService.js';
import { recordId } from '../../../utils/procurement.js';
import { masterScheduleForTimetable } from '../../timetable/timetableUtils.js';
import { AcademicLoad, AcademicState, Status, formatDate } from './AcademicUI.jsx';
import { CopyTimetableModal } from './ClassWorkspaceModals.jsx';
import TimetablePreviewStrip from './TimetablePreviewStrip.jsx';
import TimetableEditor from './timetable/TimetableEditor.jsx';
import {
  readAllocations,
  scheduleType,
  textKey,
  timetableDays,
  timetableProgress,
} from './timetable/timetableValues.js';
import './timetable/classTimetable.css';

const sectionKey = (value) => textKey(normalizeSectionEnum(value) || value);

function findRoomTimetable(timetables, room) {
  return timetables.find((tt) => {
    if ((tt.scheduleType || 'regular') !== scheduleType) return false;
    if (room.timetableId && String(recordId(tt)) === String(room.timetableId)) return true;
    if (tt.classRoomId && String(tt.classRoomId) === String(room.id)) return true;
    const ttClass = normalizeClassEnum(tt.className) || tt.className;
    return ttClass === room.className && sectionKey(tt.sectionName) === sectionKey(room.sectionName);
  }) || null;
}

function classShortBadge(gradeName) {
  if (gradeName === 'NURSERY') return 'NUR';
  if (['LKG', 'UKG'].includes(gradeName)) return gradeName;
  const match = /^CLASS_(\d+)$/.exec(String(gradeName || ''));
  return match ? `C${match[1]}` : String(gradeName || 'CL').slice(0, 3).toUpperCase();
}

export default function TimetableOverviewPanel({ classes, rooms, readOnly, onWorkspaceChanged }) {
  const navigate = useNavigate();
  const { sessionId } = useAcademicSession();
  const { can } = useRoleAccess();
  const canEdit = !readOnly && can('SAVE_TIMETABLE');

  const [timetables, setTimetables] = useState([]);
  const [masterSchedules, setMasterSchedules] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [tick, setTick] = useState(0);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'created'
  const [editor, setEditor] = useState(null);
  const [copyState, setCopyState] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const reload = useCallback(() => {
    setTick((t) => t + 1);
    onWorkspaceChanged?.();
  }, [onWorkspaceChanged]);

  useEffect(() => {
    if (!sessionId || sessionId === 'legacy') return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      api.get('/periods/timetable', { params: { scheduleType, sessionId }, signal: controller.signal }),
      getMasterPeriods(scheduleType, controller.signal, sessionId),
    ])
      .then(([ttRes, masters]) => {
        if (controller.signal.aborted) return;
        setTimetables(ttRes?.data?.data?.timetables ?? ttRes?.data?.timetables ?? []);
        setMasterSchedules(masters || []);
        setHasLoaded(true);
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(error);
        setLoading(false);
      });
    return () => controller.abort();
  }, [sessionId, tick]);

  const masterState = useMemo(
    () => ({ rows: masterSchedules, loading: isLoading, error: null }),
    [masterSchedules, isLoading]
  );
  const defaultSchedule = useMemo(() => masterScheduleForTimetable(masterSchedules), [masterSchedules]);
  const hasTeachingPeriods = useMemo(
    () => timetableDays(defaultSchedule).some((day) => day.slots.some((slot) => slot.number)),
    [defaultSchedule]
  );

  const roomCards = useMemo(() => {
    const classOrder = new Map(classes.map((c, idx) => [c.name, idx]));
    return rooms
      .map((room) => {
        const classLabel = formatClassLabel(room.className) || room.className;
        const sectionLabel = formatSectionLabel(room.sectionName) || room.sectionName;
        const timetable = findRoomTimetable(timetables, room);
        const schedule = masterScheduleForTimetable(masterSchedules, timetable);
        const days = timetableDays(schedule);
        const allocations = readAllocations(timetable);
        const progress = timetable ? timetableProgress(days, allocations) : { total: 0, assigned: 0 };
        const rawSlots = timetable?.allocations || [];
        const subjectNames = [...new Set(rawSlots.map((s) => String(s.subject || '').trim()).filter(Boolean))];
        const teacherCount = new Set(rawSlots.map((s) => s.teacherId || textKey(s.teacherName)).filter(Boolean)).size;
        return {
          room,
          className: room.className,
          classLabel,
          sectionName: room.sectionName,
          sectionLabel,
          timetable,
          hasTimetable: Boolean(timetable),
          scheduleName: schedule?.name || defaultSchedule?.name || 'Master Schedule',
          assigned: progress.assigned,
          total: progress.total,
          subjectNames,
          teacherCount,
          updatedAt: timetable?.updatedAt || timetable?.createdAt || null,
          searchText: [
            classLabel,
            sectionLabel,
            room.classTeacherName,
            room.room,
            ...subjectNames,
            ...rawSlots.map((s) => s.teacherName),
          ]
            .join(' ')
            .toLowerCase(),
        };
      })
      .sort(
        (a, b) =>
          (classOrder.get(a.className) ?? 999) - (classOrder.get(b.className) ?? 999) ||
          a.sectionLabel.localeCompare(b.sectionLabel, undefined, { numeric: true })
      );
  }, [rooms, classes, timetables, masterSchedules, defaultSchedule]);

  const query = textKey(search);
  const matchingCards = useMemo(
    () => roomCards.filter((card) => !query || card.searchText.includes(query)),
    [roomCards, query]
  );

  const pendingCards = useMemo(() => matchingCards.filter((card) => !card.hasTimetable), [matchingCards]);
  const createdCards = useMemo(() => matchingCards.filter((card) => card.hasTimetable), [matchingCards]);
  const totalPendingCount = useMemo(() => roomCards.filter((card) => !card.hasTimetable).length, [roomCards]);
  const totalCreatedCount = useMemo(() => roomCards.filter((card) => card.hasTimetable).length, [roomCards]);

  const activeClassCount = useMemo(
    () => new Set(roomCards.map((card) => card.className)).size,
    [roomCards]
  );

  const classesWithPendingCount = useMemo(
    () => new Set(roomCards.filter((card) => !card.hasTimetable).map((card) => card.className)).size,
    [roomCards]
  );

  const classSummaries = useMemo(() => {
    const classOrder = new Map(classes.map((c, idx) => [c.name, idx]));
    const grouped = new Map();
    matchingCards.forEach((card) => {
      if (!grouped.has(card.className)) {
        grouped.set(card.className, {
          className: card.className,
          classLabel: card.classLabel,
          cards: [],
          assignedCount: 0,
          pendingCount: 0,
        });
      }
      const entry = grouped.get(card.className);
      entry.cards.push(card);
      if (card.hasTimetable) entry.assignedCount += 1;
      else entry.pendingCount += 1;
    });
    return [...grouped.values()].sort(
      (a, b) =>
        (b.pendingCount > 0 ? 1 : 0) - (a.pendingCount > 0 ? 1 : 0) ||
        (classOrder.get(a.className) ?? 999) - (classOrder.get(b.className) ?? 999)
    );
  }, [matchingCards, classes]);

  function openNewBuilder(card) {
    if (!hasTeachingPeriods) {
      toast.info('Configure a default regular Master Period schedule first.');
      navigate('/settings/master-period');
      return;
    }
    setEditor({
      identity: {
        className: card.className,
        classLabel: card.classLabel,
        sectionName: card.sectionName,
        sectionLabel: card.sectionLabel,
      },
      sections: [{ id: card.room.id, name: card.sectionName, label: card.sectionLabel }],
      row: null,
      editing: true,
    });
  }

  function openExistingBuilder(card, editing) {
    if (!card.timetable) return;
    setEditor({
      identity: {
        className: card.className,
        classLabel: card.classLabel,
        sectionName: card.sectionName,
        sectionLabel: card.sectionLabel,
      },
      sections: [{ id: card.room.id, name: card.sectionName, label: card.sectionLabel }],
      row: card.timetable,
      editing: canEdit && editing,
    });
  }

  async function handleDeleteTimetable() {
    const id = recordId(deleting?.timetable);
    if (!id) return;
    try {
      const { data } = await api.delete('/periods/timetable/' + encodeURIComponent(id), {
        params: { byId: true, sessionId },
      });
      if (!data.success) {
        notifyApiError(data);
        return;
      }
      setDeleting(null);
      toast.success('Timetable deleted.');
      reload();
    } catch (error) {
      notifyApiError(error);
    }
  }

  async function handleCopy(payload) {
    await copyClassTimetable({ ...payload, sessionId });
    reload();
  }

  if ((isLoading && !hasLoaded) || loadError) {
    return <AcademicLoad state={{ loading: isLoading, error: loadError, reload }} />;
  }

  if (editor) {
    return (
      <div className="ct-page">
        <TimetableEditor
          timetable={editor.row}
          identity={editor.identity}
          sections={editor.sections}
          startEditing={editor.editing}
          master={masterState}
          sessionId={sessionId}
          canEdit={canEdit}
          backLabel="Back to Timetable overview"
          onReloadMaster={reload}
          onClose={() => { setEditor(null); reload(); }}
          onSaved={(savedRows) => {
            if (savedRows.length === 1) {
              setEditor((current) => ({ ...current, row: savedRows[0], editing: false }));
            } else {
              setEditor(null);
            }
            reload();
          }}
          onCreateConflict={reload}
          onCopyToSections={(savedTimetable) => {
            const card = roomCards.find((c) => recordId(c.timetable) === recordId(savedTimetable));
            if (!card) return;
            const siblings = roomCards.filter((c) => c.className === card.className && c.room.id !== card.room.id);
            if (!siblings.length) {
              toast.info(`Add another section in ${card.classLabel} before copying.`);
              return;
            }
            setCopyState({ sourceCard: card, sourceTimetable: savedTimetable });
          }}
        />
        <CopyTimetableModal
          open={Boolean(copyState)}
          sourceRoom={copyState?.sourceCard?.room}
          sourceTimetable={copyState?.sourceTimetable}
          targetRooms={
            copyState
              ? roomCards
                  .filter((c) => c.className === copyState.sourceCard.className && c.room.id !== copyState.sourceCard.room.id)
                  .map((c) => ({ ...c.room, hasTimetable: c.hasTimetable }))
              : []
          }
          onCopy={handleCopy}
          onClose={() => setCopyState(null)}
        />
      </div>
    );
  }

  const showPending = filter === 'all' || filter === 'pending';
  const showCreated = filter === 'all' || filter === 'created';

  return (
    <div className="academic-directory-stack">
      {/* KPI Strip */}
      <div className="academic-overview-stats">
        <div className="academic-overview-stat">
          <span className="academic-icon"><Layers size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Active sections</dt>
            <dd>{roomCards.length}</dd>
          </dl>
          <span className="academic-overview-sub">
            Across {activeClassCount} {activeClassCount === 1 ? 'class' : 'classes'}
          </span>
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><Clock size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Pending timetables</dt>
            <dd>{totalPendingCount}</dd>
          </dl>
          <span className="academic-overview-sub">
            {totalPendingCount === 0
              ? 'All active sections scheduled'
              : `${totalPendingCount} ${totalPendingCount === 1 ? 'section' : 'sections'} across ${classesWithPendingCount} ${classesWithPendingCount === 1 ? 'class' : 'classes'}`}
          </span>
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><CheckCircle2 size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Created timetables</dt>
            <dd>{totalCreatedCount}{roomCards.length > 0 && <span> / {roomCards.length}</span>}</dd>
          </dl>
          {roomCards.length > 0 && (
            <progress value={totalCreatedCount} max={roomCards.length} aria-label="Created timetable progress" />
          )}
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><CalendarDays size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Master period</dt>
            <dd className="text-base">{defaultSchedule?.name || 'Not set'}</dd>
          </dl>
          <span className="academic-overview-sub">
            <Link className="text-[var(--academic-accent)] hover:underline" to="/settings/master-period">
              {hasTeachingPeriods ? 'Manage bell schedule →' : 'Configure bell schedule →'}
            </Link>
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <section className="academic-panel academic-directory">
        <header className="academic-directory-header">
          <div className="academic-directory-title">
            <CalendarDays size={19} aria-hidden="true" />
            <div>
              <h2>Class & Section Timetables</h2>
              <p>Pending sections are listed first, followed by created timetables with period coverage details.</p>
            </div>
          </div>
          <div className="academic-directory-tools">
            <Input
              className="academic-directory-search"
              type="search"
              label="Search timetables"
              showLabel={false}
              placeholder="Search class, section, subject, teacher…"
              icon={<Search size={16} aria-hidden="true" />}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="academic-filter-pills w-full" role="group" aria-label="Filter timetables">
            {[
              { id: 'all', label: `All (${roomCards.length})` },
              { id: 'pending', label: `Pending (${totalPendingCount})` },
              { id: 'created', label: `Created (${totalCreatedCount})` },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="academic-filter-pill"
                aria-pressed={filter === chip.id}
                onClick={() => setFilter(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </header>

        <div className="academic-directory-body space-y-6">
          {!hasTeachingPeriods && (
            <div className="academic-notice flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Clock size={16} /> Configure a default regular Master Period schedule before creating timetables.
              </span>
              <Link className="academic-btn academic-btn-primary" to="/settings/master-period">
                Open Master Period
              </Link>
            </div>
          )}

          {/* SECTION 0: CLASS & SECTION COVERAGE SUMMARY */}
          {classSummaries.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Layers size={16} className="text-[var(--academic-accent)]" aria-hidden="true" />
                  <span>Class & Section Status ({classSummaries.length})</span>
                </h3>
                <span className="text-xs text-[var(--text-secondary)]">
                  Click any section pill to view or assign its timetable
                </span>
              </div>
              <div className="academic-tt-class-grid">
                {classSummaries.map((group) => (
                  <article key={group.className} className="academic-tt-class-card">
                    <div className="academic-tt-class-head">
                      <div className="academic-tt-class-id">
                        <span className="academic-tt-class-badge" aria-hidden="true">{classShortBadge(group.className)}</span>
                        <div>
                          <strong>{group.classLabel}</strong>
                          <small>{group.assignedCount} / {group.cards.length} sections assigned</small>
                        </div>
                      </div>
                      <Status value={group.pendingCount > 0 ? 'pending' : 'ok'}>
                        {group.pendingCount > 0 ? (
                          <>
                            <Clock size={11} aria-hidden="true" />
                            <span>{group.pendingCount} pending</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={11} aria-hidden="true" />
                            <span>All set</span>
                          </>
                        )}
                      </Status>
                    </div>
                    <div className="academic-tt-sec-pills">
                      {group.cards.map((card) => (
                        <button
                          key={card.room.id}
                          type="button"
                          className={`academic-tt-sec-pill ${card.hasTimetable ? 'academic-tt-sec-ok' : 'academic-tt-sec-pending'}`}
                          title={
                            card.hasTimetable
                              ? `${card.classLabel} ${card.sectionLabel}: Timetable assigned — click to view`
                              : `${card.classLabel} ${card.sectionLabel}: Timetable not assigned — click to create`
                          }
                          onClick={() => {
                            if (card.hasTimetable) {
                              openExistingBuilder(card, false);
                            } else if (canEdit) {
                              openNewBuilder(card);
                            } else {
                              navigate(`/academics/classes/${encodeURIComponent(card.className)}?tab=sections`);
                            }
                          }}
                        >
                          {card.hasTimetable ? (
                            <CheckCircle2 size={12} aria-hidden="true" />
                          ) : (
                            <Clock size={12} aria-hidden="true" />
                          )}
                          <span>{card.sectionLabel}</span>
                          <span className="opacity-80">· {card.hasTimetable ? 'OK' : 'Pending'}</span>
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 1: PENDING TIMETABLES */}
          {showPending && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Clock size={16} className="text-amber-500" aria-hidden="true" />
                  <span>Pending Timetables ({pendingCards.length})</span>
                </h3>
                <Status value={pendingCards.length === 0 ? 'ok' : 'pending'}>
                  {pendingCards.length > 0 ? (
                    <>
                      <Clock size={11} aria-hidden="true" />
                      <span>{pendingCards.length} not assigned</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={11} aria-hidden="true" />
                      <span>All set</span>
                    </>
                  )}
                </Status>
              </div>

              {pendingCards.length === 0 ? (
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-5 text-xs text-[var(--text-secondary)]">
                  {roomCards.length === 0
                    ? 'No sections created yet. Open any class and create sections first.'
                    : query
                      ? 'No pending timetables match your search.'
                      : 'Every created class section already has a timetable assigned.'}
                </div>
              ) : (
                <div className="academic-directory-grid">
                  {pendingCards.map((card) => {
                    const siblingCreated = roomCards.find(
                      (c) => c.className === card.className && c.hasTimetable && c.room.id !== card.room.id
                    );
                    return (
                      <article key={card.room.id} className="academic-directory-card academic-section-card">
                        <div className="academic-section-card-head">
                          <div className="academic-class-card-id">
                            <span className="academic-class-badge" aria-hidden="true">{classShortBadge(card.className)}</span>
                            <div>
                              <strong>{card.classLabel} · {card.sectionLabel}</strong>
                              <small>
                                {card.room.room || 'No room assigned'} ·{' '}
                                {card.room.capacity > 0
                                  ? `${card.room.studentCount} / ${card.room.capacity} students`
                                  : `${card.room.studentCount} ${card.room.studentCount === 1 ? 'student' : 'students'} · No limit`}
                              </small>
                            </div>
                          </div>
                          <Status value="pending">
                            <Clock size={11} aria-hidden="true" />
                            <span>Pending</span>
                          </Status>
                        </div>

                        <div className="academic-section-card-body">
                          <div className="academic-class-detail-lines">
                            <div className="academic-class-detail-line">
                              <UserCheck size={13} aria-hidden="true" />
                              <span>Class Teacher: <strong>{card.room.classTeacherName || 'Unassigned'}</strong></span>
                            </div>
                            <div className="academic-class-detail-line">
                              <Clock size={13} aria-hidden="true" />
                              <span>Master Period: <strong>{defaultSchedule?.name || 'Not configured'}</strong></span>
                            </div>
                            {siblingCreated && (
                              <div className="academic-class-detail-line">
                                <CheckCircle2 size={13} className="text-emerald-600" aria-hidden="true" />
                                <span>{siblingCreated.sectionLabel} already has a timetable — you can copy it</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="academic-directory-card-footer">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canEdit ? (
                              <>
                                <button
                                  type="button"
                                  className="academic-btn academic-btn-primary"
                                  onClick={() => openNewBuilder(card)}
                                >
                                  <Plus size={14} /> Create Timetable
                                </button>
                                {siblingCreated && (
                                  <button
                                    type="button"
                                    className="academic-btn"
                                    onClick={() => setCopyState({ sourceCard: siblingCreated, sourceTimetable: siblingCreated.timetable })}
                                  >
                                    <Copy size={14} /> Copy {siblingCreated.sectionLabel}
                                  </button>
                                )}
                              </>
                            ) : (
                              <Status>Read only</Status>
                            )}
                          </div>
                          <Link
                            className="academic-directory-link"
                            to={`/academics/classes/${encodeURIComponent(card.className)}?tab=sections`}
                          >
                            Open class <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: CREATED TIMETABLES */}
          {showCreated && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" aria-hidden="true" />
                  <span>Created Timetables ({createdCards.length})</span>
                </h3>
                <Status value="ok">
                  <CheckCircle2 size={11} aria-hidden="true" />
                  <span>{createdCards.length} saved</span>
                </Status>
              </div>

              {createdCards.length === 0 ? (
                <AcademicState
                  icon={CalendarDays}
                  title={query ? 'No created timetables match your search' : 'No timetables created yet'}
                  detail={totalPendingCount > 0 ? 'Click Create Timetable on a pending section above to build one.' : undefined}
                />
              ) : (
                <div className="academic-directory-grid">
                  {createdCards.map((card) => {
                    const pct = card.total > 0 ? Math.round((card.assigned / card.total) * 100) : 0;
                    const sameClassSiblings = roomCards.filter(
                      (c) => c.className === card.className && c.room.id !== card.room.id
                    );
                    return (
                      <article key={card.room.id} className="academic-directory-card academic-section-card">
                        <div className="academic-section-card-head">
                          <div className="academic-class-card-id">
                            <span className="academic-class-badge" aria-hidden="true">{classShortBadge(card.className)}</span>
                            <div>
                              <strong>{card.classLabel} · {card.sectionLabel}</strong>
                              <small>
                                {card.room.room || 'No room assigned'}
                                {card.updatedAt ? ` · Updated ${formatDate(card.updatedAt)}` : ''}
                              </small>
                            </div>
                          </div>
                          <Status value="ok">
                            <CheckCircle2 size={11} aria-hidden="true" />
                            <span>Assigned</span>
                          </Status>
                        </div>

                        <div className="academic-section-card-body">
                          <div className="academic-section-capacity">
                            <div>
                              <span>Teaching periods</span>
                              <strong>{card.total > 0 ? `${card.assigned} / ${card.total} (${pct}%)` : 'Configured'}</strong>
                            </div>
                            {card.total > 0 && (
                              <progress value={card.assigned} max={card.total} aria-label={`${card.classLabel} ${card.sectionLabel} periods assigned`} />
                            )}
                          </div>

                          <TimetablePreviewStrip
                            timetable={card.timetable}
                            masterSchedules={masterSchedules}
                            compact
                          />

                          <div className="academic-class-detail-lines">
                            <div className="academic-class-detail-line">
                              <BookOpen size={13} aria-hidden="true" />
                              <span>
                                <strong>{card.subjectNames.length}</strong> {card.subjectNames.length === 1 ? 'subject' : 'subjects'} ·{' '}
                                <strong>{card.teacherCount}</strong> {card.teacherCount === 1 ? 'teacher' : 'teachers'}
                              </span>
                            </div>
                            <div className="academic-class-detail-line">
                              <UserCheck size={13} aria-hidden="true" />
                              <span>Class Teacher: <strong>{card.room.classTeacherName || 'Unassigned'}</strong></span>
                            </div>
                            <div className="academic-class-detail-line">
                              <Users size={13} aria-hidden="true" />
                              <span>
                                Students:{' '}
                                <strong>
                                  {card.room.capacity > 0
                                    ? `${card.room.studentCount} / ${card.room.capacity}`
                                    : `${card.room.studentCount} · No limit`}
                                </strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="academic-directory-card-footer">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              className="academic-btn academic-btn-primary"
                              onClick={() => openExistingBuilder(card, false)}
                            >
                              <Eye size={14} /> View
                            </button>
                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  className="academic-btn"
                                  onClick={() => openExistingBuilder(card, true)}
                                >
                                  <Pencil size={14} /> Edit
                                </button>
                                {sameClassSiblings.length > 0 && (
                                  <button
                                    type="button"
                                    className="academic-btn"
                                    onClick={() => setCopyState({ sourceCard: card, sourceTimetable: card.timetable })}
                                  >
                                    <Copy size={14} /> Copy
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              className="academic-btn"
                              title={`Delete timetable for ${card.classLabel} · ${card.sectionLabel}`}
                              onClick={() => setDeleting(card)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <CopyTimetableModal
        open={Boolean(copyState)}
        sourceRoom={copyState?.sourceCard?.room}
        sourceTimetable={copyState?.sourceTimetable}
        targetRooms={
          copyState
            ? roomCards
                .filter((c) => c.className === copyState.sourceCard.className && c.room.id !== copyState.sourceCard.room.id)
                .map((c) => ({ ...c.room, hasTimetable: c.hasTimetable }))
            : []
        }
        onCopy={handleCopy}
        onClose={() => setCopyState(null)}
      />

      {deleting && (
        <ConfirmationBox
          heading="Delete timetable?"
          confirmationMessage={`Delete the timetable for ${deleting.classLabel} - ${deleting.sectionLabel}?`}
          leftButtonName="Cancel"
          rightButtonName="Delete timetable"
          onLeftButtonClick={() => setDeleting(null)}
          onRightButtonClick={handleDeleteTimetable}
        />
      )}
    </div>
  );
}
