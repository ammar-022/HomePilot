import { useState } from 'react';
import Modal from './Modal';

/** Confirmation dialog used before every delete (no browser confirm()). */
export default function ConfirmDialog({ title = 'Please confirm', message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      footer={(
        <>
          <button type="button" className="btn-hp btn-hp-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="btn-hp btn-hp-primary" onClick={handleConfirm} disabled={busy}>
            {busy ? 'Working...' : confirmLabel}
          </button>
        </>
      )}
    >
      <p className="mb-0">{message}</p>
      {error && <p className="hp-error mt-2 mb-0" role="alert">{error}</p>}
    </Modal>
  );
}
