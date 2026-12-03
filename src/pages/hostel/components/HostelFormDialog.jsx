import { useState } from 'react';
import Button from '../../../components/ui/Button.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { hostelError } from '../../../services/hostelService.js';
import { text } from '../../../theme/color.js';

export default function HostelFormDialog({ title, submitLabel = 'Save', onClose, onSave, submit, disabled = false, children }) {
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving || disabled) return;
    setSaving(true);
    setError(null);
    try {
      const message = await submit();
      onSave(message);
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }

  return <Modal open title={title} size="md" onClose={isSaving ? undefined : onClose} showCloseButton={!isSaving}>
    <form onSubmit={handleSubmit} className="space-y-4">
      {children}
      {error && <p role="alert" className={`text-sm ${text.danger}`}>{hostelError(error)}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={isSaving} onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={isSaving} disabled={disabled}>{submitLabel}</Button>
      </div>
    </form>
  </Modal>;
}
