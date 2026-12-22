import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarDays,
  Clock,
  Eye,
  Pencil,
  Plus,
  Save,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import { formatSectionLabel } from '../../../constants/academicOptions.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import {
  assignClassTeacher,
  bulkMoveStudents,
  getClassTeacherHistory,
  removeClassTeacher,
  updateClassRoom,
} from '../../../services/classService.js';
import { AcademicState, Status, formatDate } from './AcademicUI.jsx';
import TimetablePreviewStrip from './TimetablePreviewStrip.jsx';

const textKey = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

function teacherIdOf(room) {
  if (!room?.classTeacherId) return '';
  if (typeof room.classTeacherId === 'object') return String(room.classTeacherId._id || room.classTeacherId.id || '');
  return String(room.classTeacherId);
}

function teacherContact(room) {
  const t = typeof room?.classTeacherId === 'object' ? room.classTeacherId : null;
  if (!t) return '';
  return [t.employeeId, t.phone || t.email].filter(Boolean).join(' · ');
}

export default function SectionDetailsPanel({
  classLabelText,
  room,
  rooms,
  masterSchedules = [],
  students,
  unassignedStudents,
  teachers,
  canEditSection,
  canAssignTeacher,
  canMoveStudents,
  canEditTimetable,
  hasTeachingPeriods,
  onBack,
  onReload,
  onOpenTimetable,
  onAddTimetable,
  onMoveStudents,
}) {
  const secLabel = formatSectionLabel(room.sectionName);
  const currentTeacherId = teacherIdOf(room);
  const [teacherChoice, setTeacherChoice] = useState(currentTeacherId);
  const [teacherNotes, setTeacherNotes] = useState('');
  const [isSavingTeacher, setSavingTeacher] = useState(false);
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setLoadingHistory] = useState(true);

  const [isEditingRoom, setEditingRoom] = useState(false);
  const [roomInput, setRoomInput] = useState(room.room || '');
  const [capacityInput, setCapacityInput] = useState(room.capacity > 0 ? String(room.capacity) : '');
  const [isSavingRoom, setSavingRoom] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showUnassignedPicker, setShowUnassignedPicker] = useState(false);
  const [assignIds, setAssignIds] = useState([]);
  const [isAssigningStudents, setAssigningStudents] = useState(false);

  useEffect(() => {
    setTeacherChoice(teacherIdOf(room));
    setRoomInput(room.room || '');
    setCapacityInput(room.capacity > 0 ? String(room.capacity) : '');
    setSelectedIds([]);
  }, [room]);

  useEffect(() => {
    let cancelled = false;
    setLoadingHistory(true);
    getClassTeacherHistory(room.id)
      .then((res) => {
        if (!cancelled) setHistory(res?.history || res?.data?.history || []);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => { cancelled = true; };
  }, [room.id, room.classTeacherName]);

  const filteredStudents = useMemo(() => {
    const query = textKey(search);
    if (!query) return students;
    return students.filter((s) =>
      [s.name, s.admissionNumber, s.rollNumber, s.contactNumber, s.parentName]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [students, search]);

  const capacity = room.capacity > 0 ? Number(room.capacity) : null;
  const studentCount = students.length;
  const fillPct = capacity ? Math.min(100, Math.round((studentCount / capacity) * 100)) : 0;

  async function handleSaveRoom(event) {
    event.preventDefault();
    const trimmed = capacityInput.trim();
    const seats = trimmed === '' ? null : Number(trimmed);
    if (seats !== null && (!Number.isInteger(seats) || seats < 1)) {
      toast.error('Student limit must be a positive whole number, or leave blank for no limit.');
      return;
    }
    setSavingRoom(true);
    try {
      await updateClassRoom(room.id, { room: roomInput.trim(), capacity: seats });
      setEditingRoom(false);
      onReload();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setSavingRoom(false);
    }
  }

  async function handleSaveTeacher(event) {
    event.preventDefault();
    if (!teacherChoice) return;
    setSavingTeacher(true);
    try {
      await assignClassTeacher(room.id, { teacherId: teacherChoice, notes: teacherNotes.trim() });
      setTeacherNotes('');
      onReload();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setSavingTeacher(false);
    }
  }

  async function handleRemoveTeacher() {
    setSavingTeacher(true);
    try {
      await removeClassTeacher(room.id, { reason: 'Unassigned from section details' });
      onReload();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setSavingTeacher(false);
    }
  }

  async function handleAssignUnplaced(event) {
    event.preventDefault();
    if (!assignIds.length) return;
    setAssigningStudents(true);
    try {
      await bulkMoveStudents('unassigned', assignIds, room.id);
      setAssignIds([]);
      setShowUnassignedPicker(false);
      onReload();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setAssigningStudents(false);
    }
  }

  function toggleStudent(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function toggleAssignStudent(id) {
    setAssignIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  return (
    <div className="academic-compact">
      {/* Top Section Details Card */}
      <section className="academic-panel academic-compact">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
            onClick={onBack}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to all sections in {classLabelText}</span>
          </button>
          <div className="academic-actions">
            {room.hasTimetable ? (
              <>
                <button type="button" className="academic-btn" onClick={() => onOpenTimetable(room, false)}>
                  <Eye size={14} /> View Timetable
                </button>
                {canEditTimetable && (
                  <button type="button" className="academic-btn academic-btn-primary" onClick={() => onOpenTimetable(room, true)}>
                    <Pencil size={14} /> Edit Timetable
                  </button>
                )}
              </>
            ) : canEditTimetable ? (
              <button
                type="button"
                className="academic-btn academic-btn-primary"
                onClick={() => onAddTimetable(room)}
                title={hasTeachingPeriods ? 'Create timetable for this section' : 'Configure Master Period first'}
              >
                <Plus size={14} /> Add Timetable
              </button>
            ) : null}
          </div>
        </div>

        <div className="academic-panel-head pt-2 border-t border-[var(--border-color)]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2>{classLabelText} — {secLabel}</h2>
              <Status value={room.hasTimetable ? 'published' : undefined}>
                {room.hasTimetable ? `${room.assignedPeriods}/${room.totalPeriods} periods` : 'No timetable'}
              </Status>
            </div>
            <p className="academic-muted mt-1">
              {room.room || 'No room assigned'} · {capacity ? `${studentCount} of ${capacity} seats occupied (${fillPct}%)` : `${studentCount} ${studentCount === 1 ? 'student' : 'students'} enrolled · No seat limit`}
            </p>
          </div>
          {canEditSection && !isEditingRoom && (
            <button type="button" className="academic-btn" onClick={() => setEditingRoom(true)}>
              <Pencil size={14} /> Edit Room / Limit
            </button>
          )}
        </div>

        {isEditingRoom && (
          <form onSubmit={handleSaveRoom} className="academic-item-editor">
            <div className="academic-fields">
              <Input
                label="Lecture room"
                placeholder="e.g. Room 101"
                value={roomInput}
                onChange={(event) => setRoomInput(event.target.value)}
              />
              <Input
                label="Student limit (leave blank for no limit)"
                type="number"
                min="1"
                placeholder="No limit"
                value={capacityInput}
                onChange={(event) => setCapacityInput(event.target.value)}
              />
            </div>
            <div className="academic-actions">
              <button type="submit" className="academic-btn academic-btn-primary" disabled={isSavingRoom}>
                <Save size={14} /> {isSavingRoom ? 'Saving…' : 'Save section info'}
              </button>
              <button type="button" className="academic-btn" disabled={isSavingRoom} onClick={() => setEditingRoom(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Section Timetable Preview inside Section Details */}
      <section className="academic-panel academic-compact">
        <div className="academic-panel-head">
          <div className="flex items-center gap-2.5">
            <span className="academic-icon"><CalendarDays size={18} aria-hidden="true" /></span>
            <div>
              <h3>Section Timetable</h3>
              <p className="academic-muted">
                {room.hasTimetable
                  ? `${room.assignedPeriods} of ${room.totalPeriods} teaching periods assigned`
                  : 'No timetable configured for this section yet'}
              </p>
            </div>
          </div>
          <div className="academic-actions">
            {room.hasTimetable ? (
              <>
                <button type="button" className="academic-btn" onClick={() => onOpenTimetable(room, false)}>
                  <Eye size={14} /> Full Week
                </button>
                {canEditTimetable && (
                  <button type="button" className="academic-btn academic-btn-primary" onClick={() => onOpenTimetable(room, true)}>
                    <Pencil size={14} /> Edit Timetable
                  </button>
                )}
              </>
            ) : canEditTimetable ? (
              <button type="button" className="academic-btn academic-btn-primary" onClick={() => onAddTimetable(room)}>
                <Plus size={14} /> Create Timetable
              </button>
            ) : null}
          </div>
        </div>
        {room.hasTimetable ? (
          <TimetablePreviewStrip
            timetable={room.timetable}
            masterSchedules={masterSchedules}
            compact={false}
          />
        ) : (
          <p className="academic-notice">Click Create Timetable to assign subjects and teachers to {secLabel} periods.</p>
        )}
      </section>

      {/* Class Teacher Panel inside Section Details */}
      <section className="academic-panel academic-compact">
        <div className="academic-panel-head">
          <div className="flex items-center gap-2.5">
            <span className="academic-icon"><UserCheck size={18} aria-hidden="true" /></span>
            <div>
              <h3>Section Class Teacher</h3>
              <p className="academic-muted">Assigned class teacher for {secLabel}</p>
            </div>
          </div>
          {canAssignTeacher && currentTeacherId && (
            <button type="button" className="academic-btn" disabled={isSavingTeacher} onClick={handleRemoveTeacher}>
              Remove Teacher
            </button>
          )}
        </div>

        {room.classTeacherName ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <span className="academic-class-badge" aria-hidden="true">
                {room.classTeacherName.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <strong className="block text-sm">{room.classTeacherName}</strong>
                <small className="block text-xs text-[var(--text-secondary)]">
                  {teacherContact(room) || 'Active Class Teacher'}
                </small>
              </div>
            </div>
            {currentTeacherId && (
              <Link className="academic-btn" to={`/teachers/${currentTeacherId}`}>
                Teacher Profile
              </Link>
            )}
          </div>
        ) : (
          <p className="academic-notice">No class teacher assigned to {secLabel} yet.</p>
        )}

        {canAssignTeacher && (
          <form onSubmit={handleSaveTeacher} className="academic-fields pt-2 border-t border-[var(--border-color)]">
            <SelectInput
              label={currentTeacherId ? 'Change class teacher' : 'Assign class teacher'}
              value={teacherChoice}
              onChange={(event) => setTeacherChoice(event.target.value)}
            >
              <option value="">Choose a teacher</option>
              {teachers.map((teacher) => (
                <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                  {teacher.name}{teacher.employeeId ? ` · ${teacher.employeeId}` : ''}
                </option>
              ))}
            </SelectInput>
            <Input
              label="Note (optional)"
              placeholder="e.g. Term 1 lead"
              value={teacherNotes}
              onChange={(event) => setTeacherNotes(event.target.value)}
            />
            <button
              type="submit"
              className="academic-btn academic-btn-primary"
              disabled={isSavingTeacher || !teacherChoice || teacherChoice === currentTeacherId}
            >
              <UserCheck size={14} /> {isSavingTeacher ? 'Saving…' : currentTeacherId ? 'Update Teacher' : 'Assign Teacher'}
            </button>
          </form>
        )}

        {history.length > 0 && (
          <details className="pt-2 border-t border-[var(--border-color)]">
            <summary className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Clock size={13} /> Teacher assignment history ({history.length})
            </summary>
            <div className="academic-compact pt-3">
              {isLoadingHistory ? (
                <p className="academic-muted">Loading history…</p>
              ) : (
                history.map((item, idx) => (
                  <div key={item._id || item.id || idx} className="academic-row">
                    <span>
                      <strong>{item.teacherName || item.teacherId?.name || 'Teacher'}</strong>
                      <small>
                        Assigned {formatDate(item.assignedAt)}
                        {item.removedAt ? ` · Removed ${formatDate(item.removedAt)}` : ''}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </small>
                    </span>
                    <Status value={item.isCurrent ? 'published' : undefined}>
                      {item.isCurrent ? 'Active' : 'Past'}
                    </Status>
                  </div>
                ))
              )}
            </div>
          </details>
        )}
      </section>

      {/* Section Students Panel inside Section Details */}
      <section className="academic-panel academic-compact">
        <div className="academic-panel-head">
          <div className="flex items-center gap-2.5">
            <span className="academic-icon"><Users size={18} aria-hidden="true" /></span>
            <div>
              <h3>Students in {secLabel} ({studentCount})</h3>
              <p className="academic-muted">Manage enrolled students and move students to other sections of {classLabelText}.</p>
            </div>
          </div>
          <div className="academic-actions">
            {canMoveStudents && selectedIds.length > 0 && rooms.length > 1 && (
              <button
                type="button"
                className="academic-btn academic-btn-primary"
                onClick={() =>
                  onMoveStudents(
                    room.id,
                    students.filter((s) => selectedIds.includes(s._id || s.id))
                  )
                }
              >
                <ArrowRightLeft size={14} /> Move Selected ({selectedIds.length})
              </button>
            )}
            {canMoveStudents && unassignedStudents.length > 0 && (
              <button
                type="button"
                className="academic-btn"
                onClick={() => setShowUnassignedPicker((prev) => !prev)}
              >
                <UserPlus size={14} /> Assign Unplaced ({unassignedStudents.length})
              </button>
            )}
            <Link className="academic-btn" to="/students/new">
              <Plus size={14} /> Add Student
            </Link>
          </div>
        </div>

        {showUnassignedPicker && unassignedStudents.length > 0 && (
          <form onSubmit={handleAssignUnplaced} className="academic-item-editor">
            <div className="academic-panel-head">
              <strong className="text-xs">Unplaced students in {classLabelText} — select to place in {secLabel}</strong>
              <button type="button" className="academic-btn" onClick={() => setShowUnassignedPicker(false)}>Close</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto">
              {unassignedStudents.map((stu) => {
                const sid = stu._id || stu.id;
                return (
                  <label key={sid} className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={assignIds.includes(sid)}
                      onChange={() => toggleAssignStudent(sid)}
                    />
                    <span className="font-semibold truncate">{stu.name}</span>
                    <span className="ml-auto font-mono text-[var(--text-secondary)]">{stu.admissionNumber}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button type="submit" className="academic-btn academic-btn-primary" disabled={isAssigningStudents || !assignIds.length}>
                {isAssigningStudents ? 'Assigning…' : `Assign ${assignIds.length || ''} to ${secLabel}`}
              </button>
            </div>
          </form>
        )}

        {students.length > 0 && (
          <div className="max-w-sm">
            <Input
              type="search"
              label="Search section students"
              showLabel={false}
              placeholder="Search name, admission no, roll no…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        )}

        {!filteredStudents.length ? (
          <AcademicState
            icon={Users}
            title={students.length ? 'No matching students' : `No students in ${secLabel} yet`}
            detail={
              students.length
                ? 'Try clearing your search.'
                : rooms.length > 1
                  ? 'Register new students or move students from another section.'
                  : 'Register students under this class and section to see them here.'
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)] font-semibold uppercase tracking-wide">
                  {canMoveStudents && rooms.length > 1 && <th className="py-3 px-3 w-8"></th>}
                  <th className="py-3 px-3">Roll</th>
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Admission No</th>
                  <th className="py-3 px-3">Gender</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filteredStudents.map((student) => {
                  const sid = student._id || student.id;
                  return (
                    <tr key={sid} className="hover:bg-[var(--surface-2)]">
                      {canMoveStudents && rooms.length > 1 && (
                        <td className="py-3 px-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${student.name}`}
                            checked={selectedIds.includes(sid)}
                            onChange={() => toggleStudent(sid)}
                          />
                        </td>
                      )}
                      <td className="py-3 px-3 font-mono font-bold">{student.rollNumber ?? '—'}</td>
                      <td className="py-3 px-3 font-semibold">
                        <Link className="inline-flex items-center gap-2 hover:underline" to={`/students/${sid}`}>
                          <span className="academic-avatar-chip" aria-hidden="true">
                            {(student.name || 'S').trim().slice(0, 2).toUpperCase()}
                          </span>
                          <span>{student.name}</span>
                        </Link>
                      </td>
                      <td className="py-3 px-3 font-mono text-[var(--text-secondary)]">{student.admissionNumber || '—'}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{student.gender || '—'}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{student.contactNumber || '—'}</td>
                      <td className="py-3 px-3"><Status>{student.status || 'active'}</Status></td>
                      <td className="py-3 px-3 text-right">
                        {canMoveStudents && rooms.length > 1 ? (
                          <button
                            type="button"
                            className="academic-btn"
                            onClick={() => onMoveStudents(room.id, [student])}
                          >
                            <ArrowRightLeft size={13} /> Move Section
                          </button>
                        ) : (
                          <Link className="academic-btn" to={`/students/${sid}`}>Profile</Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
