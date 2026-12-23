import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export default function Toast() {
  const { toast, dismissToast } = useStore();
  if (!toast) return null;
  const Icon = ICONS[toast.type] || Info;

  return (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite" key={toast.id}>
      <Icon size={19} aria-hidden="true" />
      <p>{toast.message}</p>
      <button type="button" aria-label="Dismiss notification" onClick={dismissToast}>
        <X size={16} />
      </button>
    </div>
  );
}
