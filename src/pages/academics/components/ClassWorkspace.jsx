import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  BookMarked,
  BookOpen,
  CalendarDays,
  Clock,
  Copy,
  Eye,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'react-toastify';
import ConfirmationBox from '../../../components/ui/ConfirmationBox.jsx';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import { useRoleAccess } from '../../../config/access.jsx';
import {
  formatClassLabel,
  formatSectionLabel,
  normalizeClassEnum,
  normalizeSectionEnum,
} from '../../../constants/academicOptions.js';
import { SUBJECT_OPTIONS, findSubjectOption } from '../../../constants/subject.js';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import api from '../../../services/api.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import {
  bulkAssignClassTeacher,
  bulkMoveStudents,
  copyClassTimetable,
  createClassRoom,
  deleteClassRoom,
  getClassRoomById,
  getClassRooms,
  getClassTeacherHistory,
  getStudentsByClass,
  moveStudentSection,
  removeClassTeacher,
} from '../../../services/classService.js';
import { createSubject } from '../../../services/erpService.js';
import { getMasterPeriods } from '../../../services/masterPeriodService.js';
import { getTeachers } from '../../../services/teacherService.js';
import { recordId } from '../../../utils/procurement.js';
import {
  AcademicHero,
  AcademicLoad,
  AcademicState,
  AcademicTabs,
  ActionFeedback,
  Status,
  formatDate,
  useAcademicAction,
} from './AcademicUI.jsx';
import SectionDetailsPanel from './SectionDetailsPanel.jsx';
import TimetablePreviewStrip from './TimetablePreviewStrip.jsx';
import {
  AddSectionModal,
  CopyTimetableModal,
  CreateTimetableModal,
  MoveStudentsModal,
} from './ClassWorkspaceModals.jsx';
import { SyllabusEditor } from './SyllabusEditor.jsx';
import TimetableEditor from './timetable/TimetableEditor.jsx';
import { scheduleType, timetableDays, timetableProgress, readAllocations } from './timetable/timetableValues.js';
import { masterScheduleForTimetable } from '../../timetable/timetableUtils.js';
import './timetable/classTimetable.css';

const workspaceTabs = [
  { id: 'sections', label: 'Sections', icon: Layers },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'teacher', label: 'Class Teacher', icon: UserCheck },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'syllabus', label: 'Syllabus & Subjects', icon: BookOpen },
];

const textKey = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
const sectionMatchKey = (value) => textKey(normalizeSectionEnum(value) || value);

function teacherIdOf(room) {
  if (!room?.classTeacherId) return '';
  if (typeof room.classTeacherId === 'object') return String(room.classTeacherId._id || room.classTeacherId.id || '');
  return String(room.classTeacherId);
}

function findRoomTimetable(timetables, room) {
  const roomId = room.id;
  return timetables.find((tt) => {
    if ((tt.scheduleType || 'regular') !== scheduleType) return false;
    if (room.timetableId && String(recordId(tt)) === String(room.timetableId)) return true;
    if (tt.classRoomId && String(tt.classRoomId) === roomId) return true;
    return tt.className === room.className && sectionMatchKey(tt.sectionName) === sectionMatchKey(room.sectionName);
  }) || null;
}

export default function ClassWorkspace() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { sessionId, selected: session, readOnly, sessionsLoading, sessionsError } = useAcademicSession();
  const { can } = useRoleAccess();

  const [resolvedClass, setResolvedClass] = useState({ className: '', roomId: '', error: null, resolving: true });
  const [rooms, setRooms] = useState([]);
  const [timetables, setTimetables] = useState([]);
  const [masterSchedules, setMasterSchedules] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Active tab & timetable editor state
  const activeTab = workspaceTabs.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'sections';
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [editor, setEditor] = useState(null);
  const [teachingMode, setTeachingMode] = useState('syllabus'); // 'syllabus' | 'subjects'
  const [syllabusRefreshTick, setSyllabusRefreshTick] = useState(0);

  // Modals & confirmations
  const [isAddSectionOpen, setAddSectionOpen] = useState(false);
  const [isCreateTimetableOpen, setCreateTimetableOpen] = useState(false);
  const [copyState, setCopyState] = useState(null); // { sourceRoom, sourceTimetable }
  const [deletingRoom, setDeletingRoom] = useState(null);
  const [deletingTimetable, setDeletingTimetable] = useState(null);
  const [moveModal, setMoveModal] = useState(null); // { sourceRoomId, studentsToMove }

  // Students filters & selection
  const [studentSectionFilter, setStudentSectionFilter] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Add subject inline form
  const [isAddingSubject, setAddingSubject] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', type: 'theory' });
  const subjectAction = useAcademicAction();

  // Class teacher assignment state
  const [teacherMode, setTeacherMode] = useState('all'); // 'all' | 'section'
  const [sharedTeacherId, setSharedTeacherId] = useState('');
  const [sectionTeacherMap, setSectionTeacherMap] = useState({});
  const [teacherHistory, setTeacherHistory] = useState([]);
  const [historyRoomId, setHistoryRoomId] = useState('');
  const [isSavingTeacher, setSavingTeacher] = useState(false);

  const canCreateSection = !readOnly && can('CREATE_CLASS');
  const canEditSection = !readOnly && can('EDIT_CLASS');
  const canDeleteSection = !readOnly && can('DELETE_CLASS');
  const canEditTimetable = !readOnly && can('SAVE_TIMETABLE');
  const canAssignTeacher = !readOnly && can('ASSIGN_CLASS_TEACHER');
  const canMoveStudents = !readOnly && can('ENROLL_STUDENTS');
  const canAddSubject = !readOnly && can('CREATE_SUBJECT');

  const className = resolvedClass.className;
  const classLabelText = formatClassLabel(className) || className;

  // Resolve URL param: accepts either a class enum (e.g. CLASS_1) OR a classroom ID (for existing deep links)
  useEffect(() => {
    const normalized = normalizeClassEnum(classId);
    if (normalized) {
      setResolvedClass({ className: normalized, roomId: '', error: null, resolving: false });
      return;
    }
    let cancelled = false;
    setResolvedClass({ className: '', roomId: '', error: null, resolving: true });
    getClassRoomById(classId)
      .then((res) => {
        if (cancelled) return;
        const room = res?.classRoom || res?.data?.classRoom;
        if (!room?.className) throw new Error('Class or section not found.');
        const roomKey = String(recordId(room));
        setSelectedSectionId(roomKey);
        setResolvedClass({
          className: room.className,
          roomId: roomKey,
          error: null,
          resolving: false,
        });
      })
      .catch((error) => {
        if (!cancelled) setResolvedClass({ className: '', roomId: '', error, resolving: false });
      });
    return () => { cancelled = true; };
  }, [classId]);

  const reloadAll = useCallback(() => setRefreshTick((tick) => tick + 1), []);

  // Load class rooms, timetables, master schedules, teachers, and class students
  useEffect(() => {
    if (!sessionId || sessionId === 'legacy' || !className) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    Promise.all([
      getClassRooms({ sessionId, className, limit: 100 }),
      api.get('/periods/timetable', {
        params: { scheduleType, sessionId },
        signal: controller.signal,
      }),
      getMasterPeriods(scheduleType, controller.signal, sessionId),
      getTeachers({ limit: 200 }, controller.signal).catch(() => ({ teachers: [] })),
      getStudentsByClass(className, controller.signal).catch(() => ({ students: [] })),
      api.get('/erp/subjects', { signal: controller.signal }).then(({ data }) => data?.subjects || []).catch(() => []),
    ])
      .then(([roomsRes, ttRes, masters, teachersRes, studentsRes, subjectsList]) => {
        if (controller.signal.aborted) return;
        const rawRooms = roomsRes?.classRooms || roomsRes?.data?.classRooms || [];
        const rawTimetables = ttRes?.data?.data?.timetables ?? ttRes?.data?.timetables ?? [];
        const normalizedRooms = rawRooms
          .filter((room) => room.status !== 'archived')
          .map((room) => ({
            ...room,
            id: String(recordId(room)),
            studentCount: room.studentCount ?? room.students?.length ?? 0,
            hasTimetable: Boolean(findRoomTimetable(rawTimetables, { ...room, id: String(recordId(room)) })),
          }))
          .sort((a, b) => formatSectionLabel(a.sectionName).localeCompare(formatSectionLabel(b.sectionName), undefined, { numeric: true }));

        setRooms(normalizedRooms);
        setTimetables(rawTimetables);
        setMasterSchedules(masters || []);
        setTeachers((teachersRes?.teachers || teachersRes?.data?.teachers || []).filter((t) => t.status !== 'inactive'));
        setStudents(studentsRes?.students || studentsRes?.data?.students || []);
        setSubjects(subjectsList || []);

        const map = {};
        for (const room of normalizedRooms) map[room.id] = teacherIdOf(room);
        setSectionTeacherMap(map);
        const uniqueTeachers = [...new Set(Object.values(map).filter(Boolean))];
        if (normalizedRooms.length && uniqueTeachers.length === 1 && Object.values(map).every((id) => id === uniqueTeachers[0])) {
          setSharedTeacherId(uniqueTeachers[0]);
        } else {
          setSharedTeacherId('');
        }
        setHistoryRoomId((prev) =>
          normalizedRooms.some((room) => room.id === prev) ? prev : (resolvedClass.roomId || normalizedRooms[0]?.id || '')
        );
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(error);
        setLoading(false);
      });
    return () => controller.abort();
  }, [sessionId, className, refreshTick, resolvedClass.roomId]);

  // Load teacher history for selected section
  useEffect(() => {
    if (activeTab !== 'teacher' || !historyRoomId) return;
    let cancelled = false;
    getClassTeacherHistory(historyRoomId)
      .then((res) => {
        if (!cancelled) setTeacherHistory(res?.history || res?.data?.history || []);
      })
      .catch(() => {
        if (!cancelled) setTeacherHistory([]);
      });
    return () => { cancelled = true; };
  }, [activeTab, historyRoomId, refreshTick]);

  const masterState = useMemo(
    () => ({ rows: masterSchedules, loading: isLoading, error: null }),
    [masterSchedules, isLoading]
  );
  const defaultSchedule = useMemo(() => masterScheduleForTimetable(masterSchedules), [masterSchedules]);
  const hasTeachingPeriods = useMemo(
    () => timetableDays(defaultSchedule).some((day) => day.slots.some((slot) => slot.number)),
    [defaultSchedule]
  );

  const enrichedRooms = useMemo(
    () =>
      rooms.map((room) => {
        const timetable = findRoomTimetable(timetables, room);
        const schedule = masterScheduleForTimetable(masterSchedules, timetable);
        const days = timetableDays(schedule);
        const progress = timetable ? timetableProgress(days, readAllocations(timetable)) : { total: 0, assigned: 0 };
        const sectionStudents = students.filter(
          (student) => sectionMatchKey(student.section || student.sectionName) === sectionMatchKey(room.sectionName)
        );
        return {
          ...room,
          timetable,
          hasTimetable: Boolean(timetable),
          assignedPeriods: progress.assigned,
          totalPeriods: progress.total,
          sectionStudents,
          actualStudentCount: Math.max(sectionStudents.length, room.studentCount || 0),
        };
      }),
    [rooms, timetables, masterSchedules, students]
  );

  const selectedRoom = useMemo(
    () => enrichedRooms.find((room) => room.id === selectedSectionId) || null,
    [enrichedRooms, selectedSectionId]
  );

  const unassignedStudents = useMemo(() => {
    const activeKeys = new Set(enrichedRooms.map((room) => sectionMatchKey(room.sectionName)));
    return students.filter((student) => !activeKeys.has(sectionMatchKey(student.section || student.sectionName)));
  }, [students, enrichedRooms]);

  const roomsWithoutTimetable = useMemo(
    () => enrichedRooms.filter((room) => !room.hasTimetable),
    [enrichedRooms]
  );
  const timetableCount = useMemo(
    () => enrichedRooms.filter((room) => room.hasTimetable).length,
    [enrichedRooms]
  );

  const filteredStudents = useMemo(() => {
    const query = textKey(studentSearch);
    return students.filter((student) => {
      const sec = student.section || student.sectionName || '';
      if (studentSectionFilter === '__unassigned__') {
        const activeKeys = new Set(enrichedRooms.map((room) => sectionMatchKey(room.sectionName)));
        if (activeKeys.has(sectionMatchKey(sec))) return false;
      } else if (studentSectionFilter && sectionMatchKey(sec) !== sectionMatchKey(studentSectionFilter)) {
        return false;
      }
      if (!query) return true;
      return [student.name, student.admissionNumber, student.rollNumber, student.contactNumber, student.parentName]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [students, enrichedRooms, studentSectionFilter, studentSearch]);

  const setTab = (tab) => {
    setEditor(null);
    setSelectedStudentIds([]);
    if (tab !== 'sections') setSelectedSectionId('');
    setParams({ tab });
  };

  function openNewTimetable(selectedRooms) {
    const identity = {
      className,
      classLabel: classLabelText,
      ...(selectedRooms.length === 1 && {
        sectionName: selectedRooms[0].sectionName,
        sectionLabel: formatSectionLabel(selectedRooms[0].sectionName),
      }),
    };
    setEditor({
      identity,
      sections: selectedRooms.map((room) => ({
        id: room.id,
        name: room.sectionName,
        label: formatSectionLabel(room.sectionName),
      })),
      row: null,
      editing: true,
    });
    setParams({ tab: 'timetable' });
  }

  function openExistingTimetable(room, editing) {
    if (!room.timetable) return;
    setEditor({
      identity: {
        className,
        classLabel: classLabelText,
        sectionName: room.sectionName,
        sectionLabel: formatSectionLabel(room.sectionName),
      },
      sections: [{ id: room.id, name: room.sectionName, label: formatSectionLabel(room.sectionName) }],
      row: room.timetable,
      editing: canEditTimetable && editing,
    });
    setParams({ tab: 'timetable' });
  }

  function handleAddTimetableClick() {
    if (!enrichedRooms.length) {
      toast.info('Add at least one section for this class first.');
      setAddSectionOpen(true);
      return;
    }
    if (!hasTeachingPeriods) {
      toast.info('Configure a default regular Master Period schedule in Settings first.');
      navigate('/settings/master-period');
      return;
    }
    if (!roomsWithoutTimetable.length) {
      setTab('timetable');
      return;
    }
    setCreateTimetableOpen(true);
  }

  async function handleCreateSection(payload) {
    await createClassRoom({ ...payload, sessionId, className });
    reloadAll();
  }

  async function handleDeleteSection() {
    if (!deletingRoom) return;
    try {
      await deleteClassRoom(deletingRoom.id);
      setDeletingRoom(null);
      reloadAll();
    } catch (error) {
      notifyApiError(error);
    }
  }

  async function handleDeleteTimetable() {
    const id = recordId(deletingTimetable?.timetable);
    if (!id) return;
    try {
      const { data } = await api.delete('/periods/timetable/' + encodeURIComponent(id), {
        params: { byId: true, sessionId },
      });
      if (!data.success) {
        notifyApiError(data);
        return;
      }
      setDeletingTimetable(null);
      toast.success('Timetable deleted.');
      reloadAll();
    } catch (error) {
      notifyApiError(error);
    }
  }

  async function handleCopyTimetable(payload) {
    await copyClassTimetable({ ...payload, sessionId });
    reloadAll();
  }

  async function handleSaveClassTeachers(event) {
    event.preventDefault();
    if (!enrichedRooms.length) return;
    setSavingTeacher(true);
    try {
      if (teacherMode === 'all') {
        await bulkAssignClassTeacher({
          sessionId,
          className,
          mode: 'all',
          teacherId: sharedTeacherId || '',
        });
      } else {
        await bulkAssignClassTeacher({
          sessionId,
          className,
          mode: 'section',
          assignments: enrichedRooms.map((room) => ({
            classRoomId: room.id,
            teacherId: sectionTeacherMap[room.id] || '',
          })),
        });
      }
      reloadAll();
    } catch (error) {
      notifyApiError(error);
    } finally {
      setSavingTeacher(false);
    }
  }

  async function handleRemoveTeacher(room) {
    try {
      await removeClassTeacher(room.id, { reason: 'Unassigned by administrator' });
      reloadAll();
    } catch (error) {
      notifyApiError(error);
    }
  }

  async function handleMoveStudents(targetRoomId) {
    if (!moveModal) return;
    const { sourceRoomId, studentsToMove } = moveModal;
    if (studentsToMove.length === 1) {
      const sid = studentsToMove[0]._id || studentsToMove[0].id;
      await moveStudentSection(sourceRoomId, sid, targetRoomId);
    } else {
      const ids = studentsToMove.map((s) => s._id || s.id);
      await bulkMoveStudents(sourceRoomId, ids, targetRoomId);
    }
    setSelectedStudentIds([]);
    reloadAll();
  }

  function handleOpenBulkMove() {
    const chosen = students.filter((student) => selectedStudentIds.includes(student._id || student.id));
    if (!chosen.length) return;
    const firstKey = sectionMatchKey(chosen[0].section || chosen[0].sectionName);
    const firstRoom = enrichedRooms.find((room) => sectionMatchKey(room.sectionName) === firstKey);
    const sameSection = chosen.every(
      (student) => sectionMatchKey(student.section || student.sectionName) === firstKey
    );
    if (!sameSection) {
      toast.info('Select students from the same section to move them together.');
      return;
    }
    setMoveModal({ sourceRoomId: firstRoom?.id || 'unassigned', studentsToMove: chosen });
  }

  async function handleAddSubject(event) {
    event.preventDefault();
    const saved = await subjectAction.run(() => createSubject(subjectForm), 'Subject added to Subject Master.');
    if (saved) {
      setSubjectForm({ name: '', code: '', type: 'theory' });
      setAddingSubject(false);
      setSyllabusRefreshTick((tick) => tick + 1);
      reloadAll();
    }
  }

  function toggleStudentCheckbox(id) {
    setSelectedStudentIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  const loadingView = sessionsLoading || resolvedClass.resolving || (isLoading && !enrichedRooms.length && !loadError);
  const fatalError = sessionsError || resolvedClass.error || loadError;

  if (loadingView) {
    return <div className="academic-workspace academic-staff pb-8"><AcademicLoad state={{ loading: true }} /></div>;
  }

  if (fatalError || !className) {
    return (
      <div className="academic-workspace academic-staff pb-8">
        <AcademicState
          title="Could not open class workspace"
          detail={fatalError?.response?.data?.message || fatalError?.message || 'Select a valid class from Academics.'}
          action={<Link className="academic-btn academic-btn-primary" to="/academics"><ArrowLeft size={15} /> Back to Classes</Link>}
        />
      </div>
    );
  }

  return (
    <div className="academic-workspace academic-staff pb-8">
      <div className="academic-staff-frame">
        <div className="px-4 pt-3">
          <Link to="/academics" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to All Classes</span>
          </Link>
        </div>
        <AcademicHero
          icon={GraduationCap}
          title={classLabelText}
          description={[
            session?.sessionName ? `Academic session ${session.sessionName}` : '',
            'Class workspace for sections, timetables, class teachers, students, and class-wise syllabus',
          ].filter(Boolean).join(' · ')}
          actions={
            <>
              {canCreateSection && (
                <button type="button" className="academic-btn" onClick={() => setAddSectionOpen(true)}>
                  <Plus size={15} aria-hidden="true" /> Add Section
                </button>
              )}
              {canEditTimetable && (
                <button type="button" className="academic-btn academic-btn-primary" onClick={handleAddTimetableClick}>
                  <CalendarDays size={15} aria-hidden="true" />
                  {roomsWithoutTimetable.length ? 'Add Timetable' : 'Timetable'}
                </button>
              )}
            </>
          }
        />
        <div className="academic-workspace-stats">
          <div className="academic-workspace-stat">
            <span>Sections</span>
            <strong>{enrichedRooms.length}</strong>
          </div>
          <div className="academic-workspace-stat">
            <span>Students</span>
            <strong>{students.length}</strong>
          </div>
          <div className="academic-workspace-stat">
            <span>Timetables</span>
            <strong>{timetableCount} / {enrichedRooms.length}</strong>
          </div>
          <div className="academic-workspace-stat">
            <span>Subjects</span>
            <strong>{subjects.length}</strong>
          </div>
        </div>
        <AcademicTabs
          tabs={workspaceTabs.map((item) => ({
            ...item,
            badge:
              item.id === 'sections'
                ? enrichedRooms.length
                : item.id === 'students'
                  ? students.length
                  : item.id === 'timetable'
                    ? `${timetableCount}/${enrichedRooms.length}`
                    : undefined,
          }))}
          active={activeTab}
          change={setTab}
          label={`${classLabelText} views`}
        />
      </div>

      {/* TAB 1: SECTIONS & SECTION DETAILS */}
      {activeTab === 'sections' && (
        selectedRoom ? (
          <SectionDetailsPanel
            classLabelText={classLabelText}
            room={selectedRoom}
            rooms={enrichedRooms}
            masterSchedules={masterSchedules}
            students={selectedRoom.sectionStudents || []}
            unassignedStudents={unassignedStudents}
            teachers={teachers}
            canEditSection={canEditSection}
            canAssignTeacher={canAssignTeacher}
            canMoveStudents={canMoveStudents}
            canEditTimetable={canEditTimetable}
            hasTeachingPeriods={hasTeachingPeriods}
            onBack={() => setSelectedSectionId('')}
            onReload={reloadAll}
            onOpenTimetable={openExistingTimetable}
            onAddTimetable={(targetRoom) =>
              hasTeachingPeriods ? openNewTimetable([targetRoom]) : navigate('/settings/master-period')
            }
            onMoveStudents={(sourceRoomId, studentsToMove) =>
              setMoveModal({ sourceRoomId, studentsToMove })
            }
          />
        ) : (
          <section className="academic-panel academic-directory">
            <header className="academic-directory-header">
              <div className="academic-directory-title">
                <Layers size={19} aria-hidden="true" />
                <div>
                  <h2>Sections in {classLabelText}</h2>
                  <p>Click any section to view its class teacher, student list, room, and timetable.</p>
                </div>
              </div>
              <div className="academic-directory-tools">
                {canAssignTeacher && enrichedRooms.length > 0 && (
                  <button type="button" className="academic-btn" onClick={() => setTab('teacher')}>
                    <UserCheck size={15} /> Assign Class Teacher
                  </button>
                )}
                {canCreateSection && (
                  <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddSectionOpen(true)}>
                    <Plus size={15} /> Add Section
                  </button>
                )}
              </div>
            </header>
            <div className="academic-directory-body">
              {enrichedRooms.length === 0 ? (
                <AcademicState
                  icon={Layers}
                  title={`No sections created for ${classLabelText}`}
                  detail="Click Add Section to choose A–Z, 1–10, or enter a custom section name."
                  action={canCreateSection && (
                    <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddSectionOpen(true)}>
                      <Plus size={15} /> Add Section
                    </button>
                  )}
                />
              ) : (
                <div className="academic-directory-grid">
                  {enrichedRooms.map((room) => {
                    const secLabel = formatSectionLabel(room.sectionName);
                    const cap = room.capacity > 0 ? Number(room.capacity) : null;
                    const count = room.actualStudentCount;
                    const pct = cap ? Math.min(100, Math.round((count / cap) * 100)) : 0;
                    const shortCode = secLabel.replace(/^Section\s+/i, '').slice(0, 3).toUpperCase();
                    const isLastSection = enrichedRooms.length <= 1;
                    return (
                      <article key={room.id} className="academic-directory-card academic-section-card">
                        <div className="academic-section-card-head">
                          <div className="academic-class-card-id">
                            <span className="academic-class-badge" aria-hidden="true">{shortCode}</span>
                            <div>
                              <strong>{secLabel}</strong>
                              <small>
                                {room.room || 'No room assigned'} · {cap ? `${count} / ${cap} students` : `${count} ${count === 1 ? 'student' : 'students'}`}
                              </small>
                            </div>
                          </div>
                          <Status value={room.hasTimetable ? 'published' : undefined}>
                            {room.hasTimetable ? 'Timetable set' : 'No timetable'}
                          </Status>
                        </div>

                        <div className="academic-section-card-body">
                          <div className="academic-section-capacity">
                            <div>
                              <span>{cap ? 'Seats filled' : 'Student limit'}</span>
                              <strong>{cap ? `${count} / ${cap} (${pct}%)` : `No limit · ${count} enrolled`}</strong>
                            </div>
                            {cap !== null && (
                              <progress value={count} max={cap} aria-label={`${secLabel} seat capacity`} />
                            )}
                          </div>

                          <div className="academic-class-detail-line">
                            <UserCheck size={14} aria-hidden="true" />
                            <span>
                              Class teacher: <strong>{room.classTeacherName || 'Unassigned'}</strong>
                            </span>
                          </div>
                        </div>

                        <div className="academic-directory-card-footer">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              className="academic-btn academic-btn-primary"
                              onClick={() => setSelectedSectionId(room.id)}
                            >
                              <Users size={14} /> Section Details
                            </button>
                            {room.hasTimetable ? (
                              <button type="button" className="academic-btn" onClick={() => openExistingTimetable(room, false)}>
                                <Eye size={14} /> Timetable
                              </button>
                            ) : canEditTimetable ? (
                              <button
                                type="button"
                                className="academic-btn"
                                onClick={() => hasTeachingPeriods ? openNewTimetable([room]) : navigate('/settings/master-period')}
                              >
                                <Plus size={14} /> Add Timetable
                              </button>
                            ) : null}
                          </div>
                          {canDeleteSection && (
                            <button
                              type="button"
                              className="academic-btn"
                              title={
                                count > 0
                                  ? 'Move students before deleting this section'
                                  : isLastSection
                                    ? 'Keep at least one section per class'
                                    : `Delete ${secLabel}`
                              }
                              disabled={count > 0 || isLastSection}
                              onClick={() => setDeletingRoom(room)}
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
          </section>
        )
      )}

      {/* TAB 2: TIMETABLE (REUSES EXACT SETTINGS TIMETABLE EDITOR) */}
      {activeTab === 'timetable' && (
        editor ? (
          <div className="ct-page">
            <TimetableEditor
              timetable={editor.row}
              identity={editor.identity}
              sections={editor.sections}
              startEditing={editor.editing}
              master={masterState}
              sessionId={sessionId}
              canEdit={canEditTimetable}
              backLabel={`Back to ${classLabelText} timetables`}
              onReloadMaster={reloadAll}
              onClose={() => { setEditor(null); reloadAll(); }}
              onSaved={(savedRows) => {
                if (savedRows.length === 1) {
                  setEditor((current) => ({ ...current, row: savedRows[0], editing: false }));
                } else {
                  setEditor(null);
                }
                reloadAll();
              }}
              onCreateConflict={reloadAll}
              onCopyToSections={
                enrichedRooms.length > 1
                  ? (savedTimetable) => {
                      const srcRoom = enrichedRooms.find((r) => recordId(r.timetable) === recordId(savedTimetable));
                      setCopyState({ sourceRoom: srcRoom || null, sourceTimetable: savedTimetable });
                    }
                  : undefined
              }
              onOpenSyllabus={() => { setEditor(null); setTeachingMode('syllabus'); setTab('syllabus'); }}
            />
          </div>
        ) : (
          <section className="academic-panel academic-compact">
            <div className="academic-panel-head">
              <div>
                <h2>{classLabelText} Timetables</h2>
                <p className="academic-muted">Create separate timetables per section, or apply the same timetable to multiple / all sections.</p>
              </div>
              {canEditTimetable && enrichedRooms.length > 0 && roomsWithoutTimetable.length > 0 && (
                <button type="button" className="academic-btn academic-btn-primary" onClick={handleAddTimetableClick}>
                  <Plus size={15} /> Add Timetable
                </button>
              )}
            </div>

            {!hasTeachingPeriods && (
              <div className="academic-notice flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2"><Clock size={16} /> Configure a default regular Master Period schedule first.</span>
                <Link className="academic-btn" to="/settings/master-period">Open Master Period</Link>
              </div>
            )}

            {enrichedRooms.length === 0 ? (
              <AcademicState
                icon={CalendarDays}
                title="Add a section first"
                detail="Timetables are built per created section. Add Section A (or a custom section) to get started."
                action={canCreateSection && (
                  <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddSectionOpen(true)}>
                    <Plus size={15} /> Add Section
                  </button>
                )}
              />
            ) : (
              <div className="academic-directory-grid">
                {enrichedRooms.map((room) => {
                  const secLabel = formatSectionLabel(room.sectionName);
                  const shortCode = secLabel.replace(/^Section\s+/i, '').slice(0, 3).toUpperCase();
                  const total = room.totalPeriods || 0;
                  const assigned = room.assignedPeriods || 0;
                  const pct = total ? Math.round((assigned / total) * 100) : 0;
                  return (
                    <article key={room.id} className="academic-directory-card academic-section-card">
                      <div className="academic-section-card-head">
                        <div className="academic-class-card-id">
                          <span className="academic-class-badge" aria-hidden="true">{shortCode}</span>
                          <div>
                            <strong>{classLabelText} · {secLabel}</strong>
                            <small>{room.room || 'No room assigned'}</small>
                          </div>
                        </div>
                        <Status value={room.hasTimetable ? 'published' : undefined}>
                          {room.hasTimetable ? 'Set' : 'Pending'}
                        </Status>
                      </div>

                      <div className="academic-section-card-body">
                        <div className="academic-section-capacity">
                          <div>
                            <span>Teaching periods</span>
                            <strong>{room.hasTimetable ? `${assigned} / ${total} (${pct}%)` : 'Not created'}</strong>
                          </div>
                          {room.hasTimetable && total > 0 && (
                            <progress value={assigned} max={total} aria-label={`${secLabel} timetable periods assigned`} />
                          )}
                        </div>
                        {room.hasTimetable && (
                          <TimetablePreviewStrip
                            timetable={room.timetable}
                            masterSchedules={masterSchedules}
                            compact
                          />
                        )}
                      </div>

                      <div className="academic-directory-card-footer">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {room.hasTimetable ? (
                            <>
                              <button type="button" className="academic-btn academic-btn-primary" onClick={() => openExistingTimetable(room, false)}>
                                <Eye size={14} /> View
                              </button>
                              {canEditTimetable && (
                                <>
                                  <button type="button" className="academic-btn" onClick={() => openExistingTimetable(room, true)}>
                                    <Pencil size={14} /> Edit
                                  </button>
                                  {enrichedRooms.length > 1 && (
                                    <button
                                      type="button"
                                      className="academic-btn"
                                      onClick={() => setCopyState({ sourceRoom: room, sourceTimetable: room.timetable })}
                                    >
                                      <Copy size={14} /> Copy
                                    </button>
                                  )}
                                </>
                              )}
                            </>
                          ) : canEditTimetable ? (
                            <button
                              type="button"
                              className="academic-btn academic-btn-primary"
                              onClick={() => hasTeachingPeriods ? openNewTimetable([room]) : navigate('/settings/master-period')}
                            >
                              <Plus size={14} /> Add Timetable
                            </button>
                          ) : (
                            <Status>Pending</Status>
                          )}
                        </div>
                        {room.hasTimetable && canEditTimetable && (
                          <button
                            type="button"
                            className="academic-btn"
                            title={`Delete timetable for ${secLabel}`}
                            onClick={() => setDeletingTimetable(room)}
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
          </section>
        )
      )}

      {/* TAB 3: CLASS TEACHER (ONE FOR ALL SECTIONS OR SECTION-WISE) */}
      {activeTab === 'teacher' && (
        <div className="academic-compact">
          <section className="academic-panel academic-compact">
            <div className="academic-panel-head">
              <div>
                <h2>Assign Class Teacher — {classLabelText}</h2>
                <p className="academic-muted">Assign one class teacher to all sections, or pick a different class teacher for each section.</p>
              </div>
              {canAssignTeacher && enrichedRooms.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className={`academic-btn ${teacherMode === 'all' ? 'academic-btn-primary' : ''}`}
                    onClick={() => setTeacherMode('all')}
                  >
                    One for all sections
                  </button>
                  <button
                    type="button"
                    className={`academic-btn ${teacherMode === 'section' ? 'academic-btn-primary' : ''}`}
                    onClick={() => setTeacherMode('section')}
                  >
                    Section-wise
                  </button>
                </div>
              )}
            </div>

            {enrichedRooms.length === 0 ? (
              <AcademicState
                icon={UserCheck}
                title="Add a section first"
                detail="Create sections for this class before assigning a class teacher."
                action={canCreateSection && (
                  <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddSectionOpen(true)}>
                    <Plus size={15} /> Add Section
                  </button>
                )}
              />
            ) : (
              <form onSubmit={handleSaveClassTeachers} className="academic-compact">
                {teacherMode === 'all' && canAssignTeacher ? (
                  <div className="academic-fields">
                    <SelectInput
                      label={`Class teacher for all ${enrichedRooms.length} section(s)`}
                      value={sharedTeacherId}
                      onChange={(event) => setSharedTeacherId(event.target.value)}
                    >
                      <option value="">-- Unassigned --</option>
                      {teachers.map((teacher) => (
                        <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                          {teacher.name}{teacher.employeeId ? ` · ${teacher.employeeId}` : ''}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                ) : (
                  <div className="academic-compact">
                    {enrichedRooms.map((room) => (
                      <div key={room.id} className="academic-row">
                        <span>
                          <strong>{formatSectionLabel(room.sectionName)}</strong>
                          <small>Current: {room.classTeacherName || 'Unassigned'}</small>
                        </span>
                        <span className="academic-actions">
                          {canAssignTeacher ? (
                            <SelectInput
                              label={`Class teacher for ${formatSectionLabel(room.sectionName)}`}
                              showLabel={false}
                              value={sectionTeacherMap[room.id] || ''}
                              onChange={(event) =>
                                setSectionTeacherMap((prev) => ({ ...prev, [room.id]: event.target.value }))
                              }
                            >
                              <option value="">-- Unassigned --</option>
                              {teachers.map((teacher) => (
                                <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                                  {teacher.name}{teacher.employeeId ? ` · ${teacher.employeeId}` : ''}
                                </option>
                              ))}
                            </SelectInput>
                          ) : (
                            <Status>{room.classTeacherName || 'Unassigned'}</Status>
                          )}
                          {canAssignTeacher && room.classTeacherId && (
                            <button type="button" className="academic-btn" onClick={() => handleRemoveTeacher(room)}>
                              Remove
                            </button>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {canAssignTeacher && (
                  <div className="academic-form-footer flex justify-end">
                    <button type="submit" className="academic-btn academic-btn-primary" disabled={isSavingTeacher}>
                      {isSavingTeacher ? 'Saving…' : teacherMode === 'all' ? 'Apply to All Sections' : 'Save Section Teachers'}
                    </button>
                  </div>
                )}
              </form>
            )}
          </section>

          {enrichedRooms.length > 0 && (
            <section className="academic-panel academic-compact">
              <div className="academic-panel-head">
                <h3>Assignment History</h3>
                <SelectInput
                  label="Section history"
                  showLabel={false}
                  value={historyRoomId}
                  onChange={(event) => setHistoryRoomId(event.target.value)}
                >
                  {enrichedRooms.map((room) => (
                    <option key={room.id} value={room.id}>{formatSectionLabel(room.sectionName)}</option>
                  ))}
                </SelectInput>
              </div>
              {teacherHistory.length === 0 ? (
                <p className="academic-muted">No teacher assignment history recorded for this section yet.</p>
              ) : (
                teacherHistory.map((item, idx) => (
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
            </section>
          )}
        </div>
      )}

      {/* TAB 4: STUDENTS TABLE WITH MOVE SECTION */}
      {activeTab === 'students' && (
        <section className="academic-panel academic-compact">
          <div className="academic-panel-head">
            <div>
              <h2>{classLabelText} Students ({filteredStudents.length})</h2>
              <p className="academic-muted">View all students in this class and move students between created sections.</p>
            </div>
            <div className="academic-actions">
              {canMoveStudents && selectedStudentIds.length > 0 && enrichedRooms.length > 0 && (
                <button type="button" className="academic-btn academic-btn-primary" onClick={handleOpenBulkMove}>
                  <ArrowRightLeft size={14} /> Move Selected ({selectedStudentIds.length})
                </button>
              )}
              <Link className="academic-btn" to="/students/new">
                <Plus size={14} /> Add Student
              </Link>
            </div>
          </div>

          <div className="academic-fields">
            <Input
              type="search"
              label="Search students"
              placeholder="Name, admission no, roll no…"
              value={studentSearch}
              onChange={(event) => setStudentSearch(event.target.value)}
            />
            <SelectInput
              label="Filter by section"
              value={studentSectionFilter}
              onChange={(event) => { setStudentSectionFilter(event.target.value); setSelectedStudentIds([]); }}
            >
              <option value="">All sections ({students.length})</option>
              {enrichedRooms.map((room) => (
                <option key={room.id} value={room.sectionName}>
                  {formatSectionLabel(room.sectionName)} ({room.actualStudentCount})
                </option>
              ))}
              {unassignedStudents.length > 0 && (
                <option value="__unassigned__">Unassigned section ({unassignedStudents.length})</option>
              )}
            </SelectInput>
          </div>

          {!filteredStudents.length ? (
            <AcademicState
              icon={Users}
              title="No students found"
              detail={students.length ? 'Try clearing your search or section filter.' : `No students are enrolled in ${classLabelText} yet.`}
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)] font-semibold uppercase tracking-wide">
                    {canMoveStudents && enrichedRooms.length > 0 && <th className="py-3 px-3 w-8"></th>}
                    <th className="py-3 px-3">Roll</th>
                    <th className="py-3 px-3">Student</th>
                    <th className="py-3 px-3">Admission No</th>
                    <th className="py-3 px-3">Section</th>
                    <th className="py-3 px-3">Gender</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {filteredStudents.map((student) => {
                    const sid = student._id || student.id;
                    const secName = student.section || student.sectionName || '';
                    const studentRoom = enrichedRooms.find((r) => sectionMatchKey(r.sectionName) === sectionMatchKey(secName));
                    const canMoveRow = canMoveStudents && ((studentRoom && enrichedRooms.length > 1) || (!studentRoom && enrichedRooms.length > 0));
                    return (
                      <tr key={sid} className="hover:bg-[var(--surface-2)]">
                        {canMoveStudents && enrichedRooms.length > 0 && (
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              aria-label={`Select ${student.name}`}
                              checked={selectedStudentIds.includes(sid)}
                              onChange={() => toggleStudentCheckbox(sid)}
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
                        <td className="py-3 px-3">
                          <Status value={studentRoom ? 'published' : undefined}>{formatSectionLabel(secName) || 'Unassigned'}</Status>
                        </td>
                        <td className="py-3 px-3 text-[var(--text-secondary)]">{student.gender || '—'}</td>
                        <td className="py-3 px-3"><Status>{student.status || 'active'}</Status></td>
                        <td className="py-3 px-3 text-right">
                          {canMoveRow ? (
                            <button
                              type="button"
                              className="academic-btn"
                              onClick={() => setMoveModal({ sourceRoomId: studentRoom?.id || 'unassigned', studentsToMove: [student] })}
                            >
                              <ArrowRightLeft size={13} /> {studentRoom ? 'Move Section' : 'Assign Section'}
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
      )}

      {/* TAB 5: CLASS-WISE SYLLABUS & SUBJECTS */}
      {activeTab === 'syllabus' && (
        <div className="academic-compact">
          <div className="academic-panel flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={`academic-btn ${teachingMode === 'syllabus' ? 'academic-btn-primary' : ''}`}
                onClick={() => setTeachingMode('syllabus')}
              >
                <BookOpen size={14} /> {classLabelText} Syllabus & Books
              </button>
              <button
                type="button"
                className={`academic-btn ${teachingMode === 'subjects' ? 'academic-btn-primary' : ''}`}
                onClick={() => setTeachingMode('subjects')}
              >
                <BookMarked size={14} /> Subject Master ({subjects.length})
              </button>
            </div>
            {canAddSubject && !isAddingSubject && (
              <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddingSubject(true)}>
                <Plus size={14} /> Add New Subject
              </button>
            )}
          </div>

          {canAddSubject && isAddingSubject && (
            <form className="academic-panel academic-compact" onSubmit={handleAddSubject}>
              <div className="academic-panel-head">
                <div>
                  <h3>Add Subject to Subject Master</h3>
                  <p className="academic-muted">Pick from {SUBJECT_OPTIONS.length} standard subjects or enter a custom subject.</p>
                </div>
                <button type="button" className="academic-btn" onClick={() => setAddingSubject(false)}>Cancel</button>
              </div>
              <SelectInput
                label="Quick-pick from subject catalog (optional)"
                value={findSubjectOption(subjectForm.code)?.value || ''}
                onChange={(event) => {
                  const preset = findSubjectOption(event.target.value);
                  if (preset) {
                    setSubjectForm({ name: preset.label, code: preset.code, type: preset.type });
                  }
                }}
              >
                <option value="">Choose from {SUBJECT_OPTIONS.length} preset subjects (or type below)</option>
                {SUBJECT_OPTIONS.map((item) => (
                  <option key={item.code} value={item.value}>
                    {item.label} ({item.code} · {item.type === 'practical' ? 'Practical' : 'Theory'})
                  </option>
                ))}
              </SelectInput>
              <div className="academic-fields">
                <Input
                  label="Subject name"
                  required
                  maxLength={100}
                  placeholder="e.g. Mathematics"
                  value={subjectForm.name}
                  onChange={(event) => setSubjectForm((prev) => ({ ...prev, name: event.target.value }))}
                />
                <Input
                  label="Code"
                  required
                  maxLength={30}
                  placeholder="e.g. MATH"
                  value={subjectForm.code}
                  onChange={(event) => setSubjectForm((prev) => ({ ...prev, code: event.target.value }))}
                />
                <SelectInput
                  label="Type"
                  options={[{ label: 'Theory', value: 'theory' }, { label: 'Practical', value: 'practical' }]}
                  value={subjectForm.type}
                  onChange={(event) => setSubjectForm((prev) => ({ ...prev, type: event.target.value }))}
                />
              </div>
              <ActionFeedback action={subjectAction} />
              <div className="academic-form-footer flex justify-end">
                <button type="submit" className="academic-btn academic-btn-primary" disabled={subjectAction.busy}>
                  {subjectAction.busy ? 'Saving…' : 'Save Subject'}
                </button>
              </div>
            </form>
          )}

          {teachingMode === 'syllabus' ? (
            <SyllabusEditor
              className={className}
              hideClassPicker
              refreshTrigger={syllabusRefreshTick}
              refreshWorkspace={reloadAll}
            />
          ) : (
            <section className="academic-panel academic-directory">
              <header className="academic-directory-header">
                <div className="academic-directory-title">
                  <BookMarked size={19} aria-hidden="true" />
                  <div>
                    <h2>Subject Master ({subjects.length})</h2>
                    <p>School-wide subject catalog used to build class-wise syllabuses across all classes.</p>
                  </div>
                </div>
              </header>
              <div className="academic-directory-body">
                {subjects.length ? (
                  <div className="academic-directory-grid">
                    {subjects.map((sub) => (
                      <article key={sub._id || sub.id} className="academic-directory-card p-4 gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="academic-icon"><BookMarked size={16} aria-hidden="true" /></span>
                            <div className="min-w-0">
                              <strong className="block text-sm truncate">{sub.name}</strong>
                              <small className="block text-xs text-[var(--text-secondary)] font-mono">{sub.code}</small>
                            </div>
                          </div>
                          <Status value={sub.type === 'practical' ? 'in-progress' : 'published'}>
                            {sub.type === 'practical' ? 'Practical' : 'Theory'}
                          </Status>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <AcademicState
                    icon={BookMarked}
                    title="No subjects yet"
                    detail="Click Add New Subject to register subjects for your school."
                    action={canAddSubject && (
                      <button type="button" className="academic-btn academic-btn-primary" onClick={() => setAddingSubject(true)}>
                        <Plus size={14} /> Add New Subject
                      </button>
                    )}
                  />
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* MODALS */}
      <AddSectionModal
        open={isAddSectionOpen}
        className={className}
        existingRooms={enrichedRooms}
        teachers={teachers}
        onSubmit={handleCreateSection}
        onClose={() => setAddSectionOpen(false)}
      />

      <CreateTimetableModal
        open={isCreateTimetableOpen}
        className={className}
        availableRooms={roomsWithoutTimetable}
        onConfirm={openNewTimetable}
        onClose={() => setCreateTimetableOpen(false)}
      />

      <CopyTimetableModal
        open={Boolean(copyState)}
        sourceRoom={copyState?.sourceRoom}
        sourceTimetable={copyState?.sourceTimetable}
        targetRooms={enrichedRooms.filter((room) => recordId(room.timetable) !== recordId(copyState?.sourceTimetable))}
        onCopy={handleCopyTimetable}
        onClose={() => setCopyState(null)}
      />

      <MoveStudentsModal
        open={Boolean(moveModal)}
        studentsToMove={moveModal?.studentsToMove || []}
        sourceRoomId={moveModal?.sourceRoomId}
        rooms={enrichedRooms}
        onMove={handleMoveStudents}
        onClose={() => setMoveModal(null)}
      />

      {deletingRoom && (
        <ConfirmationBox
          heading="Delete section?"
          confirmationMessage={`Delete ${classLabelText} - ${formatSectionLabel(deletingRoom.sectionName)} and its linked timetable?`}
          leftButtonName="Cancel"
          rightButtonName="Delete section"
          onLeftButtonClick={() => setDeletingRoom(null)}
          onRightButtonClick={handleDeleteSection}
        />
      )}

      {deletingTimetable && (
        <ConfirmationBox
          heading="Delete timetable?"
          confirmationMessage={`Delete the timetable for ${classLabelText} - ${formatSectionLabel(deletingTimetable.sectionName)}?`}
          leftButtonName="Cancel"
          rightButtonName="Delete timetable"
          onLeftButtonClick={() => setDeletingTimetable(null)}
          onRightButtonClick={handleDeleteTimetable}
        />
      )}
    </div>
  );
}
