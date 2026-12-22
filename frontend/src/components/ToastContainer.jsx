import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (!toasts.length) return null;

  return (
    <div className="jc-toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 size={18} className="text-success flex-shrink-0 mt-1" />
          ) : t.type === 'error' ? (
            <AlertCircle size={18} className="text-danger flex-shrink-0 mt-1" />
          ) : (
            <Info size={18} className="text-primary flex-shrink-0 mt-1" />
          );

        return (
          <div key={t.id} className={`jc-toast jc-toast-${t.type}`} role="alert">
            {icon}
            <div className="flex-grow-1 small fw-medium text-ink">{t.message}</div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="btn btn-sm p-0 border-0 text-muted-jc"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
