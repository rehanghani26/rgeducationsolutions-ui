import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { toast } from 'react-toastify';
import { AlertTriangle, PlusCircle } from 'lucide-react';
import { addCustomCharge, getFeeErrorMessage } from '../../../services/feeService.js';
import Button from '../../../components/ui/Button.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';

const defaultDueDate = () => new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default function CustomFeeModal({
  open,
  onClose,
  feeHeads = [],
  student = null,
  classOptions = [],
  currencySymbol = '₹',
  sessionId = '',
  onCreated,
}) {
  const [selectedHeadId, setSelectedHeadId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [targetClass, setTargetClass] = useState('');
  const [category, setCategory] = useState('custom');
  const [description, setDescription] = useState('');
  const [isSaving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedHeadId('');
    setTitle('');
    setAmount('');
    setDueDate(defaultDueDate());
    setTargetClass('');
    setCategory('custom');
    setDescription('');
    setErrorMsg('');
  }, [open]);

  const handleSelectHead = (headId) => {
    setSelectedHeadId(headId);
    const head = feeHeads.find((h) => String(h._id || h.id) === headId);
    if (head) {
      setTitle(head.name || '');
      if (head.defaultAmount) setAmount(String(head.defaultAmount));
      setCategory(head.category || 'custom');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim() || Number(amount) <= 0) {
      setErrorMsg('Enter a valid fee title and amount greater than zero.');
      return;
    }
    if (!student && !targetClass) {
      setErrorMsg('Select a target class to post this custom fee.');
      return;
    }

    setSaving(true);
    try {
      const res = await addCustomCharge({
        sessionId: sessionId || undefined,
        studentId: student?._id || undefined,
        className: !student ? targetClass : undefined,
        feeHeadId: selectedHeadId || undefined,
        title: title.trim(),
        amount: Number(amount),
        dueDate,
        category,
        description: description.trim(),
      });
      toast.success(`Custom fee posted to ${res.count || 1} student ledger(s).`);
      if (onCreated) await onCreated(res);
      onClose();
    } catch (err) {
      setErrorMsg(getFeeErrorMessage(err, 'Failed to post custom fee charge.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Post Custom / Supplementary Fee"
      subtitle={
        student
          ? `Student: ${student.name} (${student.className || ''})`
          : 'Bill a custom fee or event charge across a class'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {feeHeads.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              From Fee Catalog (Optional)
            </label>
            <select
              value={selectedHeadId}
              onChange={(e) => handleSelectHead(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            >
              <option value="">-- Enter Ad-hoc Custom Charge --</option>
              {feeHeads.map((h) => (
                <option key={h._id || h.id} value={h._id || h.id}>
                  {h.name} ({h.code}) {h.defaultAmount ? `· ${currencySymbol}${h.defaultAmount}` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {!student && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Target Class *
            </label>
            <select
              required
              value={targetClass}
              onChange={(e) => setTargetClass(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            >
              <option value="">Select Class...</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Charge Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science Excursion / Board Form"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Amount ({currencySymbol}) *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-bold text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
            >
              <option value="custom">Custom / Event</option>
              <option value="school">School / Academic</option>
              <option value="exam">Exam / Certification</option>
              <option value="inventory">Books / Uniform</option>
              <option value="fine">Fine / Penalty</option>
              <option value="deposit">Refundable Deposit</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Description / Ledger Note
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Reason or item breakdown visible to parent and accountant"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:border-orange-500 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={PlusCircle} loading={isSaving}>
            Post Custom Charge
          </Button>
        </div>
      </form>
    </Modal>
  );
}

CustomFeeModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  feeHeads: PropTypes.array,
  student: PropTypes.object,
  classOptions: PropTypes.arrayOf(PropTypes.string),
  currencySymbol: PropTypes.string,
  sessionId: PropTypes.string,
  onCreated: PropTypes.func,
};
