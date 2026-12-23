import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  Layers,
  Plus,
  School,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Input, SelectInput } from '../../components/ui/FormControls.jsx';
import { useRoleAccess } from '../../config/access.jsx';
import { formatSectionLabel } from '../../constants/academicOptions.js';
import { SUBJECT_OPTIONS, findSubjectOption } from '../../constants/subject.js';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import { createSubject } from '../../services/erpService.js';
import { getAcademicWorkspace } from '../../services/syllabusService.js';
import {
  AcademicHero,
  AcademicLoad,
  AcademicState,
  ActionFeedback,
  Status,
  roomLabel,
  useAcademicAction,
  useAcademicData,
} from './components/AcademicUI.jsx';
import ClassroomTeaching from './components/ClassroomTeaching.jsx';
import StudentAcademicView from './components/StudentAcademicView.jsx';
import { SyllabusEditor } from './components/SyllabusEditor.jsx';
import TimetableOverviewPanel from './components/TimetableOverviewPanel.jsx';

const SUB_VIEWS = ['sections', 'subjects', 'curriculum', 'syllabus', 'timetable'];

const CLASS_SHORT_CODES = {
  NURSERY: 'NUR',
  LKG: 'LKG',
  UKG: 'UKG',
};

function classShortBadge(gradeName) {
  if (CLASS_SHORT_CODES[gradeName]) return CLASS_SHORT_CODES[gradeName];
  const match = /^CLASS_(\d+)$/.exec(String(gradeName || ''));
  return match ? `C${match[1]}` : String(gradeName || 'CL').slice(0, 3).toUpperCase();
}

export default function AcademicManagement({ initialTab }) {
  const role = useSelector((state) => state.auth?.user?.role)?.toLowerCase().replaceAll('_', '-');
  if (['student', 'parent'].includes(role)) return <StudentAcademicView />;
  return <StaffAcademics initialTab={initialTab} />;
}

function StaffAcademics({ initialTab }) {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const [isAddingSubject, setAddingSubject] = useState(false);
  const { sessionId, selected, sessionsLoading, sessionsError } = useAcademicSession();
  const workspace = useAcademicData(sessionId, getAcademicWorkspace);
  const data = workspace.data;
  const { can } = useRoleAccess();
  const manager = can('VIEW_SCHOOL_ACADEMICS');

  const pathTab = ({ '/academics/sections': 'sections', '/academics/subjects': 'subjects' })[pathname];
  const queryTab = params.get('tab');
  const explicitSubView = SUB_VIEWS.includes(queryTab)
    ? queryTab
    : SUB_VIEWS.includes(initialTab)
      ? initialTab
      : SUB_VIEWS.includes(pathTab)
        ? pathTab
        : '';

  const activeView = manager ? (explicitSubView || 'classes') : 'curriculum';
  const isHomeOverview = manager && (activeView === 'classes' || activeView === 'timetable');
  const className = params.get('class') || '';
  const roomId = params.get('room') || '';
  const rooms = (data?.rooms || []).filter((room) => room.status !== 'archived');
  const canAddSubject = can('CREATE_SUBJECT') && data && !data.readOnly && activeView === 'subjects';
  const pendingTimetableCount = rooms.filter((room) => !room.timetableId).length;

  function navigateView(tab, filters = {}) {
    setAddingSubject(false);
    setParams({ tab, ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) });
  }

  function onSubjectCreated() {
    setAddingSubject(false);
    workspace.reload();
  }

  return (
    <div className="academic-workspace academic-staff pb-8">
      <div className="academic-staff-frame">
        {manager && !isHomeOverview && (
          <div className="px-4 pt-3">
            <Link to="/academics" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)]">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to All Classes</span>
            </Link>
          </div>
        )}
        <AcademicHero
          icon={GraduationCap}
          title={manager ? 'Academics' : 'My Classes & Subjects'}
          description={
            manager
              ? [
                  selected?.sessionName ? `Academic session ${selected.sessionName}` : '',
                  activeView === 'classes'
                    ? 'Select a class card to manage sections, timetables, class teachers, students, and syllabus'
                    : activeView === 'timetable'
                      ? 'Pending and created class-section timetables across the school'
                      : '',
                ].filter(Boolean).join(' · ')
              : 'Track chapter coverage and share resources with your classes.'
          }
          actions={
            <>
              {isHomeOverview && (
                <div className="academic-mode-switch" role="tablist" aria-label="Academics view switch">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'classes'}
                    onClick={() => setParams({})}
                  >
                    <School size={14} aria-hidden="true" />
                    <span>Classes</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'timetable'}
                    onClick={() => setParams({ tab: 'timetable' })}
                  >
                    <CalendarDays size={14} aria-hidden="true" />
                    <span>Timetable</span>
                    {pendingTimetableCount > 0 && (
                      <span className="academic-tab-badge">{pendingTimetableCount}</span>
                    )}
                  </button>
                </div>
              )}
              {isHomeOverview && (
                <Link className="academic-btn" to="/settings/master-period">
                  <Clock size={15} aria-hidden="true" /> Master Period Schedule
                </Link>
              )}
              {canAddSubject && !isAddingSubject && (
                <button
                  type="button"
                  className="academic-btn academic-btn-primary"
                  onClick={() => setAddingSubject(true)}
                >
                  <Plus size={16} aria-hidden="true" /> Add subject
                </button>
              )}
            </>
          }
        />
      </div>

      {(sessionsLoading || sessionsError || workspace.loading || workspace.error) && (
        <AcademicLoad state={sessionsError ? { error: sessionsError } : workspace} />
      )}
      {!sessionsLoading && !sessionsError && !sessionId && (
        <AcademicState
          title="Set up your academic session"
          detail="Choose an active session and set your school’s class range to start."
          action={
            manager && (
              <Link className="academic-btn academic-btn-primary" to="/settings">
                Open settings <ArrowUpRight size={14} />
              </Link>
            )
          }
        />
      )}
      {data?.legacy && <LegacyRecords data={data} />}
      {data && !data.legacy && (
        <>
          {canAddSubject && isAddingSubject && (
            <CreateSubject cancel={() => setAddingSubject(false)} onCreated={onSubjectCreated} />
          )}
          {activeView === 'classes' && (
            <ClassDirectory data={data} rooms={rooms} />
          )}
          {activeView === 'timetable' && (
            <TimetableOverviewPanel
              classes={data.classes || []}
              rooms={rooms}
              readOnly={data.readOnly}
              onWorkspaceChanged={workspace.reload}
            />
          )}
          {activeView === 'sections' && (
            <SectionDirectory
              rooms={rooms}
              classes={data.classes}
              className={className}
              selectClass={(value) => navigateView('sections', { class: value })}
              openRoom={(room) => navigateView('curriculum', { room: room.id })}
            />
          )}
          {activeView === 'subjects' && <SubjectDirectory subjects={data.subjects} />}
          {activeView === 'curriculum' && (
            <ClassroomTeaching
              rooms={rooms}
              roomId={roomId}
              manage={manager}
              teachers={data.teachers}
              onRoomChange={(room) => navigateView('curriculum', { room })}
            />
          )}
          {activeView === 'syllabus' && (
            <SyllabusEditor
              className={className}
              onClassChange={(value) => navigateView('syllabus', { class: value })}
              refreshWorkspace={workspace.reload}
            />
          )}
          {manager && data.legacyCourses.length > 0 && activeView === 'curriculum' && (
            <details className="academic-panel">
              <summary className="cursor-pointer text-sm font-semibold">
                Legacy courses in this session ({data.legacyCourses.length})
              </summary>
              <div className="academic-compact pt-3">
                <LegacyCourses rows={data.legacyCourses} />
              </div>
            </details>
          )}
          {data.readOnly && <footer className="academic-muted">Academics · Read-only session</footer>}
        </>
      )}
    </div>
  );
}

function ClassDirectory({ data, rooms }) {
  const routerNavigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'with-sections' | 'no-sections' | 'published'

  const classes = data.classes || [];
  const publishedCount = classes.filter((grade) => grade.version > 0).length;
  const draftCount = classes.filter((grade) => ['draft', 'in-review'].includes(grade.status)).length;
  const totalSections = classes.reduce((sum, grade) => sum + (grade.sectionCount ?? 0), 0) || rooms.length;
  const totalTimetables = classes.reduce((sum, grade) => sum + (grade.timetableCount ?? 0), 0);
  const totalStudents = classes.reduce((sum, grade) => sum + (grade.studentCount ?? 0), 0);
  const totalCapacity = classes.reduce((sum, grade) => sum + (grade.capacity ?? 0), 0);
  const hasUnlimitedSections = classes.some((grade) => grade.hasUnlimitedSections);
  const rangeLabel = classes.length > 1
    ? `${classes[0].label || classes[0].name} – ${classes.at(-1).label || classes.at(-1).name}`
    : classes[0]?.label || 'Configured range';

  const query = search.trim().toLowerCase();
  const shown = classes.filter((grade) => {
    const secCount = grade.sectionCount ?? 0;
    if (filter === 'with-sections' && secCount === 0) return false;
    if (filter === 'no-sections' && secCount > 0) return false;
    if (filter === 'published' && !grade.version) return false;
    if (!query) return true;
    const sectionText = (grade.sections || []).map((s) => formatSectionLabel(s.sectionName)).join(' ');
    const teacherText = (grade.classTeachers || []).join(' ');
    return [grade.label, grade.name, sectionText, teacherText].join(' ').toLowerCase().includes(query);
  });

  const filterChips = [
    { id: 'all', label: `All (${classes.length})` },
    { id: 'with-sections', label: `With sections (${classes.filter((g) => (g.sectionCount ?? 0) > 0).length})` },
    { id: 'no-sections', label: `Needs sections (${classes.filter((g) => (g.sectionCount ?? 0) === 0).length})` },
    { id: 'published', label: `Syllabus ready (${publishedCount})` },
  ];

  return (
    <div className="academic-directory-stack">
      <div className="academic-overview-stats">
        <div className="academic-overview-stat">
          <span className="academic-icon"><School size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Class levels</dt>
            <dd>{classes.length}</dd>
          </dl>
          <span className="academic-overview-sub">{rangeLabel}</span>
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><Layers size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Active sections</dt>
            <dd>{totalSections}</dd>
          </dl>
          <span className="academic-overview-sub">
            {totalTimetables} {totalTimetables === 1 ? 'timetable' : 'timetables'} configured
          </span>
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><Users size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Enrolled students</dt>
            <dd>{totalStudents}{totalCapacity > 0 && !hasUnlimitedSections && <span> / {totalCapacity}</span>}</dd>
          </dl>
          {totalCapacity > 0 && !hasUnlimitedSections ? (
            <progress value={Math.min(totalStudents, totalCapacity)} max={totalCapacity} aria-label="Seat capacity used" />
          ) : (
            <span className="academic-overview-sub">
              {totalCapacity > 0 ? `${totalCapacity} limited seats · rest unlimited` : 'No section capacity limit'}
            </span>
          )}
        </div>

        <div className="academic-overview-stat">
          <span className="academic-icon"><BookOpen size={20} aria-hidden="true" /></span>
          <dl>
            <dt>Published syllabuses</dt>
            <dd>{publishedCount}{classes.length > 0 && <span> / {classes.length}</span>}</dd>
          </dl>
          {classes.length > 0 && (
            <progress value={publishedCount} max={classes.length} aria-label="Syllabus publication progress" />
          )}
          <span className="academic-overview-sub">
            {draftCount > 0 ? `${draftCount} in draft / review` : 'All published plans up to date'}
          </span>
        </div>
      </div>

      <section className="academic-panel academic-directory">
        <header className="academic-directory-header">
          <div className="academic-directory-title">
            <School size={19} aria-hidden="true" />
            <div>
              <h2>Classes in the school range</h2>
              <p>Click any class card to manage sections, timetable, class teachers, students, and syllabus</p>
            </div>
          </div>
          <div className="academic-directory-tools">
            {classes.length > 0 && (
              <DirectorySearch
                label="Search classes, sections, or teachers"
                placeholder="Search class, section, teacher…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            )}
          </div>
          {classes.length > 0 && (
            <div className="academic-filter-pills w-full" role="group" aria-label="Filter classes">
              {filterChips.map((chip) => (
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
          )}
        </header>

        <div className="academic-directory-body">
          {shown.length > 0 ? (
            <div className="academic-directory-grid">
              {shown.map((grade) => (
                <ClassCard
                  key={grade.name}
                  grade={grade}
                  onOpen={() => routerNavigate('/academics/classes/' + encodeURIComponent(grade.name))}
                />
              ))}
            </div>
          ) : (
            <AcademicState
              title={query || filter !== 'all' ? 'No matching classes' : 'Set the school class range'}
              detail={
                query || filter !== 'all'
                  ? 'Try clearing your search or choosing another filter.'
                  : 'Choose the first and last class for your school in Settings.'
              }
            />
          )}
        </div>
      </section>
    </div>
  );
}

function ClassCard({ grade, onOpen }) {
  const sections = grade.sections || [];
  const secCount = grade.sectionCount ?? sections.length;
  const studentCount = grade.studentCount ?? 0;
  const capacity = grade.capacity ?? 0;
  const timetableCount = grade.timetableCount ?? 0;
  const teachers = grade.classTeachers || [];
  const subjectCount = grade.subjectCount ?? 0;
  const chapterCount = grade.chapterCount ?? 0;
  const shownSections = sections.slice(0, 4);
  const extraSections = Math.max(0, sections.length - shownSections.length);

  const teacherSummary = teachers.length === 0
    ? 'Class teacher unassigned'
    : teachers.length === 1
      ? teachers[0]
      : `${teachers[0]} +${teachers.length - 1} more`;

  const syllabusSummary = subjectCount > 0
    ? `${subjectCount} ${subjectCount === 1 ? 'subject' : 'subjects'} · ${chapterCount} ${chapterCount === 1 ? 'chapter' : 'chapters'}`
    : 'No subjects added yet';

  const readinessLabel = secCount === 0
    ? 'Setup needed'
    : timetableCount === secCount
      ? 'Timetable complete'
      : `${timetableCount} of ${secCount} timetables set`;

  return (
    <button
      type="button"
      className="academic-directory-card academic-directory-card-link"
      onClick={onOpen}
    >
      <div>
        <div className="academic-class-card-head">
          <div className="academic-class-card-id">
            <span className="academic-class-badge" aria-hidden="true">{classShortBadge(grade.name)}</span>
            <div>
              <strong>{grade.label || grade.name}</strong>
              <small>{secCount === 0 ? 'No sections created' : secCount === 1 ? '1 active section' : `${secCount} active sections`}</small>
            </div>
          </div>
          <Status value={grade.status}>
            {grade.version > 0 ? `Published v${grade.version}` : undefined}
          </Status>
        </div>

        <div className="academic-class-metrics">
          <div className="academic-class-metric">
            <span>Sections</span>
            <strong>{secCount}</strong>
            <small>{secCount ? 'Active' : 'Empty'}</small>
          </div>
          <div className="academic-class-metric">
            <span>Students</span>
            <strong>{studentCount}</strong>
            <small>
              {secCount === 0
                ? 'No capacity'
                : capacity > 0
                  ? (grade.hasUnlimitedSections ? `${capacity} capped + open` : `of ${capacity} seats`)
                  : 'No limit'}
            </small>
          </div>
          <div className="academic-class-metric">
            <span>Timetable</span>
            <strong>{secCount ? `${timetableCount}/${secCount}` : '—'}</strong>
            <small>{secCount ? 'Sections set' : 'Add section'}</small>
          </div>
        </div>

        <div className="academic-class-meta">
          <div className="academic-class-sections" aria-label="Created sections">
            {shownSections.length > 0 ? (
              <>
                {shownSections.map((sec) => (
                  <span key={sec.id || sec.sectionName} className="academic-section-chip">
                    {formatSectionLabel(sec.sectionName)}
                    <span>· {sec.studentCount}</span>
                  </span>
                ))}
                {extraSections > 0 && <span className="academic-section-chip">+{extraSections} more</span>}
              </>
            ) : (
              <span className="academic-section-empty">No sections created yet</span>
            )}
          </div>

          <div className="academic-class-detail-lines">
            <div className="academic-class-detail-line">
              <UserCheck size={13} aria-hidden="true" />
              <span>Class Teacher: <strong>{teacherSummary}</strong></span>
            </div>
            <div className="academic-class-detail-line">
              <BookMarked size={13} aria-hidden="true" />
              <span>Syllabus: <strong>{syllabusSummary}</strong></span>
            </div>
          </div>
        </div>
      </div>

      <div className="academic-directory-card-footer">
        <span className="academic-directory-statuses">
          <Status value={secCount > 0 && timetableCount === secCount ? 'completed' : undefined}>
            <CalendarDays size={11} className="inline mr-1" aria-hidden="true" />
            {readinessLabel}
          </Status>
        </span>
        <span className="academic-directory-link">
          Open class <ArrowRight size={14} aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}

function DirectorySearch({ label, ...props }) {
  return (
    <Input
      className="academic-directory-search"
      type="search"
      label={label}
      showLabel={false}
      icon={<Search size={16} aria-hidden="true" />}
      {...props}
    />
  );
}

function DirectoryCard({ icon: Icon, title, detail, status, destination, onClick }) {
  const card = (
    <>
      <span className="academic-directory-card-main">
        <span className="academic-icon"><Icon size={17} aria-hidden="true" /></span>
        <span><strong>{title}</strong><small>{detail}</small></span>
      </span>
      <span className="academic-directory-card-footer">
        <span className="academic-directory-statuses">{status}</span>
        {destination && <span className="academic-directory-link">{destination}<ArrowRight size={15} aria-hidden="true" /></span>}
      </span>
    </>
  );
  return onClick
    ? <button type="button" className="academic-directory-card academic-directory-card-link" onClick={onClick}>{card}</button>
    : <div className="academic-directory-card">{card}</div>;
}

function SectionDirectory({ rooms, classes, className, selectClass, openRoom }) {
  const filter = classes.some((row) => row.name === className) ? className : '';
  const matches = rooms.filter((room) => !filter || room.className === filter);
  return (
    <section className="academic-panel academic-directory">
      <header className="academic-directory-header">
        <div className="academic-directory-title"><Layers size={19} aria-hidden="true" /><h2>Session sections</h2></div>
        <div className="academic-directory-tools">
          <SelectInput
            className="academic-directory-filter"
            label="Filter by class"
            showLabel={false}
            value={filter}
            onChange={(event) => selectClass(event.target.value)}
          >
            <option value="">All classes</option>
            {classes.map((row) => <option value={row.name} key={row.name}>{row.label || row.name}</option>)}
          </SelectInput>
          <Link className="academic-btn" to="/academics">Choose class <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
      </header>
      <div className="academic-directory-body">
        {matches.length > 0 ? (
          <div className="academic-directory-grid">
            {matches.map((room) => (
              <DirectoryCard
                key={room.id}
                icon={Layers}
                title={roomLabel(room)}
                detail={[room.classTeacherName || 'Class teacher unassigned', room.studentCount + ' enrolled'].join(' · ')}
                destination="Courses"
                onClick={() => openRoom(room)}
                status={
                  <>
                    <Status value={room.timetableId ? 'published' : undefined}>{room.timetableId ? 'Timetable linked' : 'Timetable pending'}</Status>
                    {room.openRequests > 0 && <Status value="in-review">{room.openRequests} open {room.openRequests === 1 ? 'request' : 'requests'}</Status>}
                  </>
                }
              />
            ))}
          </div>
        ) : <AcademicState icon={Layers} title="No sections in this view" />}
      </div>
    </section>
  );
}

function SubjectDirectory({ subjects }) {
  const [search, setSearch] = useState('');
  const rows = subjects.filter((row) => (row.name + ' ' + row.code).toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <section className="academic-panel academic-directory">
      <header className="academic-directory-header">
        <div className="academic-directory-title"><BookMarked size={19} aria-hidden="true" /><h2>Subject Master</h2></div>
        <DirectorySearch label="Search subjects" placeholder="Search subjects" value={search} onChange={(event) => setSearch(event.target.value)} />
      </header>
      <div className="academic-directory-body">
        {rows.length > 0 ? (
          <div className="academic-directory-grid">
            {rows.map((row) => (
              <DirectoryCard
                key={row.id}
                icon={BookMarked}
                title={row.name}
                detail={row.code}
                status={<Status>{row.type === 'practical' ? 'Practical' : 'Theory'}</Status>}
              />
            ))}
          </div>
        ) : <AcademicState icon={BookMarked} title={search.trim() ? 'No matching subjects' : 'No subjects yet'} />}
      </div>
    </section>
  );
}

function CreateSubject({ cancel, onCreated }) {
  const [fields, setFields] = useState({ name: '', code: '', type: 'theory' });
  const action = useAcademicAction();
  const field = (name) => ({ value: fields[name], onChange: (event) => setFields({ ...fields, [name]: event.target.value }) });
  async function submit(event) {
    event.preventDefault();
    if (await action.run(() => createSubject(fields))) onCreated();
  }
  return (
    <form className="academic-panel academic-compact" onSubmit={submit}>
      <div className="academic-panel-head">
        <div>
          <h2>Add subject</h2>
          <p className="academic-muted">Pick from {SUBJECT_OPTIONS.length} standard subjects or enter a custom one.</p>
        </div>
        <button type="button" className="academic-btn" disabled={action.busy} onClick={cancel}>Cancel</button>
      </div>
      <SelectInput
        label="Quick-pick from subject catalog (optional)"
        value={findSubjectOption(fields.code)?.value || ''}
        onChange={(event) => {
          const preset = findSubjectOption(event.target.value);
          if (preset) setFields({ name: preset.label, code: preset.code, type: preset.type });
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
        <Input label="Subject name" required maxLength={100} {...field('name')} />
        <Input label="Code" required maxLength={30} placeholder="e.g. MATH" {...field('code')} />
        <SelectInput label="Type" options={[{ label: 'Theory', value: 'theory' }, { label: 'Practical', value: 'practical' }]} {...field('type')} />
      </div>
      <ActionFeedback action={action} />
      <div className="academic-form-footer">
        <button type="submit" className="academic-btn academic-btn-primary" disabled={action.busy}>
          {action.busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}

function LegacyRecords({ data }) {
  return (
    <section className="academic-panel academic-compact">
      <h2>Legacy / Unassigned</h2>
      <p className="academic-muted">These records need review before they can be associated with a session.</p>
      {data.legacySyllabus.map((row) => (
        <div className="academic-row" key={row.id}>
          <span><strong>{row.className}</strong><small>{row.academicYear} · {row.subjectCount} subjects</small></span>
          <Status>Syllabus</Status>
        </div>
      ))}
      <LegacyCourses rows={data.legacyCourses} />
      {!data.legacySyllabus.length && !data.legacyCourses.length && <AcademicState title="No unassigned records" />}
    </section>
  );
}

function LegacyCourses({ rows }) {
  return rows.map((row) => (
    <div className="academic-row" key={row.id}>
      <span><strong>{row.name || row.code || 'Course'}</strong><small>{roomLabel(row)}</small></span>
      <Status>Needs review</Status>
    </div>
  ));
}
