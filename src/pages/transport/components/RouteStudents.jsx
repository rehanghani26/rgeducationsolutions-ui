import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import FormSelect from '../../../components/ui/FormSelect.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import ReactSelect from '../../../components/ui/ReactSelect.jsx';
import { idOf, pointName, runLabel, transportError, transportRequest } from '../../../services/transportService.js';
import { border, text } from '../../../theme/color.js';
import { TransportActions, useTransportSave } from './TransportEditors.jsx';
import { formatClassLabel } from '../../../constants/academicOptions.js';

const pending = '__pending__';

function sharesOperatingDay(first, second) {
  const date = new Date(first.startDate > second.startDate ? first.startDate : second.startDate);
  const end = new Date(first.endDate < second.endDate ? first.endDate : second.endDate);
  const days = first.days.filter((day) => second.days.includes(day));
  for (let index = 0; index < 7 && date <= end; index += 1) {
    if (days.includes(date.getUTCDay())) return true;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return false;
}

export default function AssignmentEditor({ run, workspace, initialStopId, legacy, legacyRef, assignment, sessionId, onSaved, onClose }) {
  const existing = assignment || legacy || legacyRef;
  const [runId, setRunId] = useState(idOf(run));
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState({ rows: [], loading: true, error: '' });
  const [shouldReplace, setReplace] = useState(false);
  const [pairedChoice, setPairedChoice] = useState(null);
  const [selected, setSelected] = useState(() => existing ? [{
    value: String(existing.studentId),
    label: existing.studentName || 'Student',
    className: existing.className || '',
    admissionNumber: existing.admissionNumber || '',
    stopId: existing.stopId || '',
  }] : []);
  const actions = useTransportSave(onSaved, sessionId);
  const runs = workspace.runs.filter((item) => item.available && (!legacyRef || item.routeId === legacyRef.routeId));
  const target = run || runs.find((item) => idOf(item) === runId);
  const points = target?.points || [];
  const booked = new Set(workspace.allocations.filter((row) => row.runId === runId).map((row) => row.studentId));
  const pairedRuns = target && !target.sharedStops && !legacy && !legacyRef ? runs.filter((item) =>
    !item.sharedStops && item.routeId === target.routeId && item.vehicleId === target.vehicleId &&
    item.direction !== target.direction && sharesOperatingDay(target, item)
  ) : [];
  const pairedRunId = pairedChoice ?? (!assignment && pairedRuns.length === 1 ? idOf(pairedRuns[0]) : '');
  const stopOptions = [
    { value: pending, label: 'Stop pending' },
    ...points.map((point, index) => ({ value: point.id, label: pointName(index, points.length) + ' · ' + point.label })),
  ];

  useEffect(() => {
    if (existing) return undefined;
    const controller = new AbortController();
    setSearch((current) => ({ ...current, loading: true, error: '' }));
    const timer = setTimeout(() => {
      transportRequest('/students', { sessionId, search: query.trim() || undefined, signal: controller.signal })
        .then((rows) => {
          if (!controller.signal.aborted) setSearch({ rows, loading: false, error: '' });
        }, (error) => {
          if (!controller.signal.aborted) setSearch({ rows: [], loading: false, error: transportError(error) });
        });
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [existing, query, sessionId]);

  const options = search.rows.filter((row) => !booked.has(row.id)).map((row) => ({
    value: row.id, label: row.name, className: formatClassLabel(row.class || row.className),
    admissionNumber: row.admissionNumber, stopId: initialStopId || '',
  }));

  const handleFormSubmit = (event) => {
    event.preventDefault();
    actions.save('/allocations', {
      runId, students: selected.map((row) => ({ studentId: row.value, stopId: row.stopId || null })),
      pairedRunId, replace: shouldReplace, ...(legacy && { legacyAssignmentId: idOf(legacy) }),
    });
  };

  const handleRunIdChange = (event) => {
    setRunId(event.target.value);
    setSelected((current) => current.map((row) => ({ ...row, stopId: '' })));
    setPairedChoice(null);
  };

  return (
    <Modal open title={legacy || legacyRef ? 'Review student assignment' : assignment ? 'Change student stop' : 'Add students'}
      onClose={actions.saving ? undefined : onClose} size="xl">
      <form className="space-y-4" onSubmit={handleFormSubmit}>
        {!run && (
          <FormSelect label="Run" placeholder="Select a run" value={runId}
            options={runs.map((item) => ({
              value: idOf(item),
              label: [item.routeName, workspace.vehicles.find((vehicle) => idOf(vehicle) === item.vehicleId)?.plate, runLabel(item)].filter(Boolean).join(' · '),
            }))}
            onChange={handleRunIdChange} />
        )}
        {target && (
          <p className={'text-sm ' + text.secondary}>{target.routeName} · {runLabel(target)} · {target.seatsLeft} seats left</p>
        )}
        {!existing && (
          <label className={'block space-y-2 text-sm font-semibold ' + text.primary}>
            <span>Search and select students</span>
            <ReactSelect
              aria-label="Search and select students" isMulti isLoading={search.loading}
              placeholder="Name, class or admission number"
              value={selected} options={options} controlShouldRenderValue={false}
              onInputChange={(value, meta) => { if (meta.action === 'input-change') setQuery(value); }}
              onChange={(items) => setSelected((items || []).map((item) => selected.find((row) => row.value === item.value) || item))}
              filterOption={null} noOptionsMessage={() => 'No matching students available'}
              formatOptionLabel={(item) => (
                <div className="min-w-0">
                  <div className="truncate">{item.label}</div>
                  <div className={'truncate text-xs ' + text.secondary}>
                    {[item.className, item.admissionNumber].filter(Boolean).join(' · ')}
                  </div>
                </div>
              )}
            />
          </label>
        )}
        {search.error && <p role="alert" className={'text-sm ' + text.danger}>{search.error}</p>}
        {selected.length > 0 && (
          <div className="overflow-x-auto">
            <table className={'w-full min-w-[30rem] text-left text-sm ' + text.primary}>
              <caption className="sr-only">Selected students</caption>
              <thead><tr className={'border-b ' + border.default}>
                <th scope="col" className="p-2">Student</th><th scope="col" className="p-2">Class</th>
                <th scope="col" className="p-2">Admission no.</th><th scope="col" className="p-2">Stop</th>
                {!existing && <th scope="col" className="sr-only">Remove</th>}
              </tr></thead>
              <tbody>
                {selected.map((row) => (
                  <tr key={row.value} className={'border-b ' + border.default}>
                    <td className="p-2 font-medium">{row.label}</td>
                    <td className="p-2">{row.className || '—'}</td>
                    <td className="p-2">{row.admissionNumber || '—'}</td>
                    <td className="min-w-48 p-2">
                      <FormSelect value={row.stopId || pending} aria-label={'Stop for ' + row.label}
                        options={stopOptions} disabled={!target}
                        onChange={(event) => setSelected((current) => current.map((item) => item.value === row.value
                          ? { ...item, stopId: event.target.value === pending ? '' : event.target.value } : item))} />
                    </td>
                    {!existing && <td className="p-2">
                      <Button size="xs" variant="outline-danger" icon={Trash2} aria-label={'Remove ' + row.label}
                        onClick={() => setSelected((current) => current.filter((item) => item.value !== row.value))} />
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pairedRuns.length > 0 && (
          <FormSelect label="Use the same stops on the paired run" value={pairedRunId || pending}
            options={[{ value: pending, label: 'This run only' }, ...pairedRuns.map((item) => ({ value: idOf(item), label: runLabel(item) }))]}
            onChange={(event) => setPairedChoice(event.target.value === pending ? '' : event.target.value)} />
        )}
        <label className={'flex items-center gap-2 text-sm ' + text.primary}>
          <input type="checkbox" checked={shouldReplace} onChange={(event) => setReplace(event.target.checked)} />
          Move selected students from conflicting runs
        </label>
        <TransportActions {...actions} {...{ onClose }} label="Save assignments"
          disabled={!target || !selected.length || Boolean(legacy && !selected[0]?.stopId)} />
      </form>
    </Modal>
  );
}
