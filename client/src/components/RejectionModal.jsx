import { useEffect, useRef, useState } from 'react';

export function RejectionModal({
  open,
  title = 'Reject application',
  description = 'Provide a clear reason for the artist.',
  confirmLabel = 'Reject application',
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setReason('');
      inputRef.current?.focus();

      const handleKeyDown = (event) => {
        if (event.key === 'Escape') onCancel();
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        className="confirmation-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejection-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="eyebrow">Application decision</p>
        <h2 id="rejection-title">{title}</h2>
        <p>{description}</p>
        <label className="modal-field">
          <span>Rejection reason</span>
          <textarea
            ref={inputRef}
            rows="4"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
          />
        </label>
        <div className="modal-actions">
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="reject-button"
            type="button"
            disabled={!reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
