import { useEffect, useState } from 'react';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { resolveClassSectionSelector } from '../../../constants/academicOptions.js';
import { STUDENT_STATUS_OPTIONS, studentStatusLabel } from '../../../constants/studentOptions.js';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import { getSections } from '../../../services/erpService.js';
import { updateStudentStatus } from '../../../services/studentService.js';
import { formatDate } from '../../../utils';

const guidance = {
  active: 'Restores student login and class enrollment. Staff can make new hostel and transport assignments.',
  hold: 'The student stays in the Students table with a Hold badge. Sign-in is blocked, the student is removed from current rosters and reports, and any hostel bed or transport seat is released.',
  transferred: 'Records the student’s departure, ends portal access and releases any hostel bed or transport seat. Previous records stay on file.',
};

const inputStyle = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';

export default function StudentStatusDialog({ student, onClose, onSaved }) {
  const { classOptions } = useAcademicSession();
  const [status, setStatus] = useState('');
  const [comment, setComment] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [sections, setSections] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const current = student.status || 'active';
  const needsPlacement = status === 'active' && (student.needsPlacement ||
    (classOptions.length > 0 && !classOptions.some(({ name }) => name === (student.class || student.className))));
  const sectionSelector = selectedClass ? resolveClassSectionSelector(sections, selectedClass) : { options: [], lockedDefault: false, defaultSection: '' };
  const sectionLocked = Boolean(selectedClass && sectionSelector.lockedDefault);

  useEffect(() => {
    if (!needsPlacement) return;
    let active = true;
    getSections()
      .then((res) => { if (active) setSections(res?.sections || res?.data?.sections || []); })
      .catch(() => { if (active) setSections([]); });
    return () => { active = false; };
  }, [needsPlacement]);

  useEffect(() => {
    if (!selectedClass) return;
    if (sectionSelector.lockedDefault && selectedSection !== 'SECTION_A') {
      setSelectedSection('SECTION_A');
    }
  }, [selectedClass, selectedSection, sectionSelector.lockedDefault]);
  const history = (student.statusHistory || []).slice().reverse();
  const isCommentRequired = status === 'transferred';
  const isSaveDisabled = isSaving || !status || (isCommentRequired && !comment.trim()) ||
    (needsPlacement && (!selectedClass || !selectedSection));

  async function handleSave(event) {
    event.preventDefault();
    if (isSaveDisabled) return;
    setError('');
    setIsSaving(true);
    try {
      await updateStudentStatus(student._id || student.id, {
        status, comment: comment.trim(), expectedVersion: student.statusVersion || 0,
        ...(needsPlacement && { class: selectedClass, section: selectedSection }),
      });
      await onSaved(status);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The student status could not be updated.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal open onClose={isSaving ? undefined : onClose} showCloseButton={!isSaving}
      title="Change student status" subtitle={student.name} size="sm">
      <form onSubmit={handleSave} className="space-y-4">
        <label className="block space-y-1 text-xs font-semibold">
          <span>New status</span>
          <select className={inputStyle} value={status} onChange={(event) => setStatus(event.target.value)} required>
            <option value="" disabled>{studentStatusLabel(current)}</option>
            {STUDENT_STATUS_OPTIONS.filter(({ value }) => value !== current).map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        {status && <p className="text-sm text-slate-600 dark:text-slate-300">{guidance[status]}</p>}
        {needsPlacement && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              <span>Class</span>
              <select
                className={inputStyle}
                value={selectedClass}
                onChange={(event) => {
                  const nextClass = event.target.value;
                  const nextSel = resolveClassSectionSelector(sections, nextClass);
                  setSelectedClass(nextClass);
                  setSelectedSection(nextSel.defaultSection || '');
                }}
                required
              >
                <option value="">Choose a class</option>
                {classOptions.map(({ name, label }) => <option key={name} value={name}>{label || name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Section</span>
              <select
                className={inputStyle}
                value={selectedSection}
                onChange={(event) => setSelectedSection(event.target.value)}
                required
                disabled={!selectedClass || sectionLocked}
              >
                {!sectionLocked && (
                  <option value="">{!selectedClass ? 'Choose a class first' : 'Choose a section'}</option>
                )}
                {sectionSelector.options.map((sec) => (
                  <option key={sec.value} value={sec.value}>{sec.label}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        {status && (
          <label className="block space-y-1 text-xs font-semibold">
            <span>{isCommentRequired ? 'Transfer comment (required)' : 'Comment (optional)'}</span>
            <textarea className={inputStyle} value={comment} onChange={(event) => setComment(event.target.value)}
              rows={3} maxLength={1000} required={isCommentRequired} />
          </label>
        )}
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" disabled={isSaving} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSaveDisabled}>{isSaving ? 'Saving…' : 'Save status'}</Button>
        </div>
      </form>
      {history.length > 0 && (
        <details className="mt-4 border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
          <summary className="cursor-pointer font-semibold">Status history</summary>
          <ul className="mt-2 space-y-3">
            {history.map(({ changedAt, changedBy, previousStatus, status: next, comment: note }, index) => (
              <li key={changedAt + index} className="space-y-1">
                <p>{studentStatusLabel(previousStatus)} → {studentStatusLabel(next)}</p>
                <p className="text-xs text-slate-500">{formatDate(changedAt)} · {changedBy}</p>
                {note && <p className="whitespace-pre-wrap break-words">{note}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Modal>
  );
}
