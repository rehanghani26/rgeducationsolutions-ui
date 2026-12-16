import { useState } from 'react';

import Button from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/FormControls.jsx';
import Modal from '../../../components/ui/Modal.jsx';

export default function CreateRoleDialog({ isSaving, onCreate, onClose }) {
  const [name, setName] = useState('');
  const canCreate = /[a-z0-9]/i.test(name) && !isSaving;

  function handleSubmit(event) {
    event.preventDefault();
    if (canCreate) onCreate(name.trim());
  }

  return (
    <Modal open onClose={isSaving ? undefined : onClose} title="Create Role" size="sm">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input id="new-role-name" label="Role name" value={name} maxLength={64} required disabled={isSaving}
          onChange={(event) => setName(event.target.value)} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="submit" disabled={!canCreate} loading={isSaving}>Create</Button>
        </div>
      </form>
    </Modal>
  );
}
