import { X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmText = 'Confirm',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="jc-modal-backdrop" onClick={onCancel} role="dialog" aria-modal="true">
      <div className="jc-modal-panel p-4" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div className="d-flex align-items-start justify-content-between mb-2">
          <h5 className="fw-bold mb-0">{title}</h5>
          <button
            type="button"
            className="btn btn-sm p-0 border-0 text-muted-jc"
            onClick={onCancel}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>
        <p className="text-muted-jc small mb-4">{message}</p>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn-jc-outline" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant} fw-semibold px-3`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Please wait...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
