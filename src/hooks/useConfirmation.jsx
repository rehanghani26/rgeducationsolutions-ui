import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';

export function useConfirmation() {
  const [message, setMessage] = useState(null);
  const pending = useRef(null);

  useEffect(() => () => {
    pending.current?.(false);
    pending.current = null;
  }, []);

  function requestConfirmation(nextMessage) {
    if (pending.current) return Promise.resolve(false);

    return new Promise((resolve) => {
      pending.current = resolve;
      setMessage(nextMessage);
    });
  }

  function finishConfirmation(isConfirmed) {
    const resolve = pending.current;
    pending.current = null;
    setMessage(null);
    resolve?.(isConfirmed);
  }

  const confirmationDialog = (
    <ConfirmDialog
      isOpen={message !== null}
      title="Confirm change"
      message={message}
      onClose={() => finishConfirmation(false)}
      onConfirm={() => finishConfirmation(true)}
    />
  );

  return { requestConfirmation, confirmationDialog };
}
