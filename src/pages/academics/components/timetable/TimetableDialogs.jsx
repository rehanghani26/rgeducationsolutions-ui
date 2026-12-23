import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Trash2 } from 'lucide-react';
import Modal from '../../../../components/ui/Modal.jsx';
import { Empty, ErrorMessage, Field, Pending } from '../../../../components/ui/ProcurementUI.jsx';
import { formatClassLabel } from '../../../../constants/academicOptions.js';
import { SUBJECT_OPTIONS, findSubjectOption } from '../../../../constants/subject.js';
import { timeRange } from '../../../settings/masterPeriods/masterPeriodValues.js';
import { emptyAllocation, hasAssignment, textKey } from './timetableValues.js';
import { SelectInput } from '../../../../components/ui/FormControls.jsx';
import ReactSelect from '../../../../components/ui/ReactSelect.jsx';

export function AssignmentDialog({ selection, assignment, options, canCopy, onRetry, onApply, onClose }) {
  const [draft, setDraft] = useState(assignment || emptyAllocation);
  const [pendingInput, setPendingInput] = useState('');
  const [shouldCopy, setCopy] = useState(false);
  const { day, slot } = selection;
  const syllabus = options.syllabus?.subjects || [];

  const subjectGroups = useMemo(() => {
    const seen = new Set();
    const takeUnique = (items) =>
      items.filter((item) => {
        const key = textKey(item.value);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });

    const syllabusGroup = takeUnique(
      syllabus
        .map((item) => item.subjectName)
        .filter(Boolean)
        .map((name) => ({ value: name, label: name }))
    );
    const masterGroup = takeUnique(
      (options.subjects || [])
        .filter(Boolean)
        .map((name) => ({ value: name, label: name }))
    );
    const catalogGroup = takeUnique(
      SUBJECT_OPTIONS.map((item) => ({ value: item.label, label: item.label }))
    );

    return [
      syllabusGroup.length && { label: 'Class Syllabus', options: syllabusGroup },
      masterGroup.length && { label: 'Subject Master', options: masterGroup },
      catalogGroup.length && { label: `Standard Subjects (${catalogGroup.length})`, options: catalogGroup },
    ].filter(Boolean);
  }, [syllabus, options.subjects]);

  const subject = syllabus.find((item) => textKey(item.subjectName) === textKey(draft.subject));
  const catalogMatch = findSubjectOption(draft.subject);
  const book = draft.bookName || subject?.bookName;
  const savedTeacher = draft.teacherId || (draft.teacherName ? 'saved-teacher' : '');
  const fallbackTeacher = savedTeacher && !options.teachers.some((item) => String(item._id || item.id) === String(savedTeacher));
  const optionError = options.syllabusError || options.teachersError || options.subjectsError;

  function changeSubject(value) {
    const text = String(value || '');
    const match = syllabus.find((item) => textKey(item.subjectName) === textKey(text));
    const preset = findSubjectOption(text);
    setDraft((previous) => ({
      ...previous,
      subject: text,
      bookName: match?.bookName || '',
      subjectCode: match?.subjectCode || preset?.code || '',
    }));
  }

  function changeTeacher(value) {
    const teacher = options.teachers.find((item) => String(item._id || item.id) === value);
    setDraft((previous) => ({ ...previous, teacherId: teacher ? value : '', teacherName: teacher?.name || '' }));
  }

  const effectiveSubject = (draft.subject || pendingInput).trim();
  const canApply = hasAssignment({ ...draft, subject: effectiveSubject });

  function apply() {
    const chosenSubject = effectiveSubject;
    const match = syllabus.find((item) => textKey(item.subjectName) === textKey(chosenSubject));
    const preset = findSubjectOption(chosenSubject);
    onApply({
      ...draft,
      subject: chosenSubject,
      roomNo: draft.roomNo.trim(),
      bookName: draft.bookName || match?.bookName || '',
      subjectCode: draft.subjectCode || match?.subjectCode || preset?.code || '',
    }, shouldCopy);
  }

  const footer = <>
    {hasAssignment(assignment) && <button type="button" className="proc-btn ct-danger ct-clear" onClick={() => onApply(emptyAllocation, false)}>
      <Trash2 size={15} /> Clear period
    </button>}
    <button type="button" className="proc-btn" onClick={onClose}>Cancel</button>
    <button type="button" className="proc-btn proc-primary" disabled={!canApply} onClick={apply}>Apply assignment</button>
  </>;

  return (
    <Modal open onClose={onClose} title={hasAssignment(assignment) ? 'Edit teaching period' : 'Assign teaching period'}
      subtitle={day.label + ' · ' + slot.label + ' · ' + timeRange(slot.startTime, slot.endTime)}
      size="md" className="ct-dialog" footer={footer}
    >
      <div className="ct-assignment-fields">
        {optionError && <ErrorMessage error={optionError} onRetry={onRetry} />}
        <Field label="Subject" hint={`Choose from ${SUBJECT_OPTIONS.length}+ subjects or type a custom subject.`}>
          <ReactSelect
            creatable
            isClearable
            openMenuOnFocus={false}
            openMenuOnClick
            className="form-control form-control--default ct-control"
            value={draft.subject ? { value: draft.subject, label: draft.subject } : null}
            options={subjectGroups}
            placeholder="Select or type a subject…"
            formatCreateLabel={(input) => `Use custom subject "${input}"`}
            isValidNewOption={(input) => {
              const key = textKey(input);
              return Boolean(key) && !subjectGroups.some((g) => g.options.some((o) => textKey(o.value) === key));
            }}
            onInputChange={(input, meta) => {
              if (meta.action === 'input-change') setPendingInput(input);
              else if (meta.action === 'set-value') setPendingInput('');
            }}
            onChange={(option) => {
              setPendingInput('');
              changeSubject(option ? option.value : '');
            }}
            onBlur={() => {
              const typed = pendingInput.trim();
              if (typed) {
                setPendingInput('');
                changeSubject(typed);
              }
            }}
          />
        </Field>
        {book && <div className="ct-book-note"><BookOpen size={16} /><div><strong>{book}</strong>
          <p>{[subject?.author, subject?.publisher].filter(Boolean).join(' · ') || 'Prescribed book'}</p>
        </div></div>}
        {!book && catalogMatch && (
          <p className="text-xs text-[var(--text-secondary)]">
            Code: <strong className="font-mono">{catalogMatch.code}</strong> · {catalogMatch.type === 'practical' ? 'Practical' : 'Theory'} ({catalogMatch.category})
          </p>
        )}
        <div className="ct-assignment-pair">
          <Field label="Teacher">
            <SelectInput className="ct-control" value={savedTeacher} onChange={(event) => changeTeacher(event.target.value)}>
              <option value="">{options.loading ? 'Loading teachers…' : 'Choose a teacher'}</option>
              {fallbackTeacher && <option value={savedTeacher}>{draft.teacherName || 'Saved teacher'}</option>}
              {options.teachers.map((teacher) => <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                {teacher.name}{teacher.employeeId ? ' · ' + teacher.employeeId : ''}
              </option>)}
            </SelectInput>
          </Field>
          <Field label="Room">
            <input type="text" className="ct-control" placeholder="e.g. Room 12" value={draft.roomNo} onChange={(event) => setDraft({ ...draft, roomNo: event.target.value })} />
          </Field>
        </div>
        {canCopy && <label className="ct-copy-option">
          <input type="checkbox" checked={shouldCopy} onChange={(event) => setCopy(event.target.checked)} />
          <span><strong>Apply to other school days</strong><small>Replace assignments for {slot.label} on days that have it.</small></span>
        </label>}
      </div>
    </Modal>
  );
}

export function SyllabusDialog({ className, options, onClose, onRetry, onOpenSettings }) {
  const subjects = options.syllabus?.subjects || [];
  return (
    <Modal open onClose={onClose} title={(formatClassLabel(className) || className) + ' syllabus and books'} size="xl" className="ct-dialog"
      footer={<>
        <button type="button" className="proc-btn" onClick={onOpenSettings}><ExternalLink size={15} /> Syllabus settings</button>
        <button type="button" className="proc-btn" onClick={onClose}>Close</button>
      </>}
    >
      {options.loading ? <Pending label="Loading syllabus…" />
        : options.syllabusError ? <ErrorMessage error={options.syllabusError} onRetry={onRetry} />
        : subjects.length ? <div className="ct-book-grid">
          {subjects.map((item, index) => <article key={item.subjectCode || item.subjectName + index}>
            <strong>{item.subjectName}{item.subjectCode && <span>{item.subjectCode}</span>}</strong>
            <p>{item.bookName || 'No prescribed book'}</p>
            {(item.author || item.publisher) && <small>{[item.author, item.publisher].filter(Boolean).join(' · ')}</small>}
            <small>Maximum {item.maxMarks ?? 100} marks · Pass {item.passMarks ?? 35}</small>
          </article>)}
        </div> : <Empty icon={BookOpen} title="No syllabus configured" description="Add class subjects and prescribed books in Syllabus settings." />}
    </Modal>
  );
}
