import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRightLeft, Copy, Layers, Plus } from 'lucide-react';
import Modal from '../../../components/ui/Modal.jsx';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import {
  SECTION_OPTIONS,
  formatClassLabel,
  formatSectionLabel,
  normalizeSectionEnum,
} from '../../../constants/academicOptions.js';

const NUMBER_SECTION_OPTIONS = Array.from({ length: 10 }, (_, idx) => ({
  name: `SECTION_${idx + 1}`,
  label: `Section ${idx + 1}`,
  short: String(idx + 1),
}));

const textKey = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function AddSectionModal({
  open,
  className,
  existingRooms,
  teachers,
  onSubmit,
  onClose,
}) {
  const [mode, setMode] = useState('preset'); // 'preset' | 'custom'
  const [selectedPreset, setSelectedPreset] = useState('');
  const [customName, setCustomName] = useState('');
  const [room, setRoom] = useState('');
  const [capacity, setCapacity] = useState('');
  const [classTeacherId, setClassTeacherId] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const existingKeys = useMemo(
    () => new Set(existingRooms.map((item) => textKey(item.sectionName))),
    [existingRooms]
  );

  const presetOptions = useMemo(
    () => [
      ...SECTION_OPTIONS.map((opt) => ({ name: opt.name, label: opt.label, short: opt.letter })),
      ...NUMBER_SECTION_OPTIONS,
    ],
    []
  );

  const chosenRaw = mode === 'custom' ? customName : selectedPreset;
  const normalizedPreview = normalizeSectionEnum(chosenRaw);
  const isDuplicate = Boolean(normalizedPreview && existingKeys.has(textKey(normalizedPreview)));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!normalizedPreview) {
      setError('Choose a section from A–Z / 1–10, or enter a valid custom section name.');
      return;
    }
    if (isDuplicate) {
      setError(`${formatSectionLabel(normalizedPreview)} already exists for ${formatClassLabel(className)}.`);
      return;
    }
    const trimmedCapacity = capacity.trim();
    const seats = trimmedCapacity === '' ? null : Number(trimmedCapacity);
    if (seats !== null && (!Number.isInteger(seats) || seats < 1)) {
      setError('Student limit must be a positive whole number, or leave blank for no limit.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSubmit({
        sectionName: normalizedPreview,
        room: room.trim(),
        capacity: seats,
        classTeacherId: classTeacherId || undefined,
      });
      setSelectedPreset('');
      setCustomName('');
      setRoom('');
      setCapacity('');
      setClassTeacherId('');
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Could not create section.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={isSaving ? undefined : onClose}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <Plus size={18} className="text-[var(--brand-primary)]" />
          <span>Add Section — {formatClassLabel(className)}</span>
        </div>
      }
      subtitle="Section A is added by default. Pick A–Z / 1–10 or type a custom section name."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`academic-btn ${mode === 'preset' ? 'academic-btn-primary' : ''}`}
            onClick={() => { setMode('preset'); setError(''); }}
          >
            Select A–Z / 1–10
          </button>
          <button
            type="button"
            className={`academic-btn ${mode === 'custom' ? 'academic-btn-primary' : ''}`}
            onClick={() => { setMode('custom'); setError(''); }}
          >
            Custom section name
          </button>
        </div>

        {mode === 'preset' ? (
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--text-secondary)]">Pick a letter (A–Z) or number (1–10)</span>
            <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5" role="radiogroup" aria-label="Preset sections">
              {presetOptions.map((opt) => {
                const taken = existingKeys.has(textKey(opt.name));
                const active = selectedPreset === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    disabled={taken}
                    aria-pressed={active}
                    title={taken ? `${opt.label} (already added)` : opt.label}
                    onClick={() => { setSelectedPreset(opt.name); setError(''); }}
                    className={`h-9 rounded-lg border text-xs font-bold transition ${
                      taken
                        ? 'cursor-not-allowed border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)] opacity-45 line-through'
                        : active
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white shadow-xs'
                          : 'border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-primary)] hover:border-[var(--brand-primary)]'
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
            {selectedPreset && (
              <p className="text-xs text-[var(--text-secondary)]">
                Selected: <strong className="text-[var(--text-primary)]">{formatSectionLabel(selectedPreset)}</strong>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <Input
              label="Custom section name"
              required
              maxLength={40}
              placeholder="e.g. Rose, Lotus, Science, Commerce, Blue"
              value={customName}
              onChange={(event) => { setCustomName(event.target.value); setError(''); }}
            />
            {customName.trim() && (
              <p className="text-xs text-[var(--text-secondary)]">
                {normalizedPreview
                  ? <>Will be created as: <strong className="text-[var(--text-primary)]">{formatSectionLabel(normalizedPreview)}</strong>{isDuplicate ? ' (already exists)' : ''}</>
                  : 'Use letters, numbers, spaces, hyphens, or parentheses (max 40 characters).'}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Room number (optional)"
            placeholder="e.g. Room 101"
            value={room}
            onChange={(event) => setRoom(event.target.value)}
          />
          <Input
            label="Student limit (optional)"
            type="number"
            min="1"
            placeholder="No limit (leave blank)"
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
        </div>

        <SelectInput
          label="Class teacher (optional)"
          value={classTeacherId}
          onChange={(event) => setClassTeacherId(event.target.value)}
        >
          <option value="">Assign later</option>
          {teachers.map((teacher) => (
            <option key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
              {teacher.name}{teacher.employeeId ? ` · ${teacher.employeeId}` : ''}
            </option>
          ))}
        </SelectInput>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <button type="button" className="academic-btn" disabled={isSaving} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="academic-btn academic-btn-primary"
            disabled={isSaving || !normalizedPreview || isDuplicate}
          >
            {isSaving ? 'Creating…' : 'Create Section'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateTimetableModal({
  open,
  className,
  availableRooms,
  onConfirm,
  onClose,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const allSelected = availableRooms.length > 0 && selectedIds.length === availableRooms.length;

  function toggleRoom(id) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function toggleAll() {
    setSelectedIds(allSelected ? [] : availableRooms.map((room) => room.id));
  }

  function handleOpen(event) {
    event.preventDefault();
    const chosen = availableRooms.filter((room) => selectedIds.includes(room.id));
    if (!chosen.length) return;
    setSelectedIds([]);
    onConfirm(chosen);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-[var(--brand-primary)]" />
          <span>Create Timetable — {formatClassLabel(className)}</span>
        </div>
      }
      subtitle="Pick one section for a separate timetable, or select multiple sections to apply the same schedule to all of them."
    >
      <form onSubmit={handleOpen} className="space-y-4">
        {availableRooms.length > 1 && (
          <label className="academic-check rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] px-3">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} />
            <strong>Select all available sections ({availableRooms.length})</strong>
          </label>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {availableRooms.map((room) => {
            const checked = selectedIds.includes(room.id);
            return (
              <label
                key={room.id}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm cursor-pointer transition ${
                  checked
                    ? 'border-[var(--brand-primary)] bg-[color-mix(in_srgb,var(--brand-primary)_10%,var(--surface-1))]'
                    : 'border-[var(--border-color)] bg-[var(--surface-1)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleRoom(room.id)}
                />
                <span className="font-semibold">{formatSectionLabel(room.sectionName)}</span>
              </label>
            );
          })}
        </div>

        <p className="text-xs text-[var(--text-secondary)]">
          {selectedIds.length === 0
            ? 'Choose at least one section to open the timetable builder.'
            : selectedIds.length === 1
              ? 'Opens the timetable builder for this section.'
              : `Each of the ${selectedIds.length} sections will receive a separate timetable starting with the same periods. You can edit them separately afterward.`}
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <button type="button" className="academic-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="academic-btn academic-btn-primary" disabled={!selectedIds.length}>
            Open Timetable Builder
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function CopyTimetableModal({
  open,
  sourceRoom,
  sourceTimetable,
  targetRooms,
  onCopy,
  onClose,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [allowOverwrite, setAllowOverwrite] = useState(false);
  const [isCopying, setCopying] = useState(false);
  const [error, setError] = useState('');

  const selectedHasExisting = targetRooms.some(
    (room) => selectedIds.includes(room.id) && room.hasTimetable
  );

  function toggleTarget(id) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selectedIds.length || !sourceTimetable) return;
    if (selectedHasExisting && !allowOverwrite) {
      setError('Confirm overwrite to replace timetables on sections that already have one.');
      return;
    }
    setCopying(true);
    setError('');
    try {
      await onCopy({
        sourceTimetableId: sourceTimetable._id || sourceTimetable.id,
        targetClassRoomIds: selectedIds,
        overwrite: allowOverwrite,
      });
      setSelectedIds([]);
      setAllowOverwrite(false);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Could not copy timetable.');
    } finally {
      setCopying(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={isCopying ? undefined : onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <Copy size={18} className="text-[var(--brand-primary)]" />
          <span>Copy Timetable</span>
        </div>
      }
      subtitle={`Apply ${sourceRoom ? formatSectionLabel(sourceRoom.sectionName) : 'this'} timetable to other sections of the same class.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!targetRooms.length ? (
          <p className="text-sm text-[var(--text-secondary)]">Add another section to this class before copying this timetable.</p>
        ) : (
          <div className="space-y-2">
            {targetRooms.map((room) => {
              const checked = selectedIds.includes(room.id);
              return (
                <label
                  key={room.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2.5 text-sm cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <input type="checkbox" checked={checked} onChange={() => toggleTarget(room.id)} />
                    <strong>{formatSectionLabel(room.sectionName)}</strong>
                  </span>
                  <span className="academic-status">
                    {room.hasTimetable ? 'Has timetable' : 'Empty'}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {selectedHasExisting && (
          <label className="academic-check rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-medium">
            <input
              type="checkbox"
              checked={allowOverwrite}
              onChange={(event) => { setAllowOverwrite(event.target.checked); setError(''); }}
            />
            <span>Replace existing timetable(s) on selected sections</span>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <button type="button" className="academic-btn" disabled={isCopying} onClick={onClose}>Cancel</button>
          <button
            type="submit"
            className="academic-btn academic-btn-primary"
            disabled={isCopying || !selectedIds.length || (selectedHasExisting && !allowOverwrite)}
          >
            {isCopying ? 'Applying…' : 'Apply Timetable'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function MoveStudentsModal({
  open,
  studentsToMove,
  sourceRoomId,
  rooms,
  onMove,
  onClose,
}) {
  const [targetRoomId, setTargetRoomId] = useState('');
  const [isMoving, setMoving] = useState(false);
  const [error, setError] = useState('');

  const targetOptions = rooms.filter((room) => room.id !== sourceRoomId);
  const chosenTarget = targetOptions.find((room) => room.id === targetRoomId);
  const count = studentsToMove.length;
  const targetCap = chosenTarget?.capacity > 0 ? Number(chosenTarget.capacity) : null;
  const availableSeats = targetCap !== null
    ? Math.max(0, targetCap - (chosenTarget.studentCount || 0))
    : null;
  const isOverCapacity = Boolean(targetCap !== null && count > availableSeats);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!targetRoomId || !count) return;
    setMoving(true);
    setError('');
    try {
      await onMove(targetRoomId);
      setTargetRoomId('');
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Could not move student(s).');
    } finally {
      setMoving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={isMoving ? undefined : onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={18} className="text-[var(--brand-primary)]" />
          <span>{count === 1 ? `Move ${studentsToMove[0]?.name || 'Student'}` : `Move ${count} Students`}</span>
        </div>
      }
      subtitle="Roll number, classroom roster, and session history update automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!targetOptions.length ? (
          <p className="text-sm text-[var(--text-secondary)]">Create another section in this class first before moving students.</p>
        ) : (
          <SelectInput
            label="Target section"
            required
            value={targetRoomId}
            onChange={(event) => { setTargetRoomId(event.target.value); setError(''); }}
          >
            <option value="">Choose target section</option>
            {targetOptions.map((room) => (
              <option key={room.id} value={room.id}>
                {room.capacity > 0
                  ? `${formatSectionLabel(room.sectionName)} (${room.studentCount || 0} / ${room.capacity} seats)`
                  : `${formatSectionLabel(room.sectionName)} (${room.studentCount || 0} students · No limit)`}
              </option>
            ))}
          </SelectInput>
        )}

        {isOverCapacity && (
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
            Selected section only has {availableSeats} seat(s) free. Increase capacity or choose another section.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
          <button type="button" className="academic-btn" disabled={isMoving} onClick={onClose}>Cancel</button>
          <button
            type="submit"
            className="academic-btn academic-btn-primary"
            disabled={isMoving || !targetRoomId || isOverCapacity}
          >
            {isMoving ? 'Moving…' : count === 1 ? 'Move Student' : `Move ${count} Students`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
