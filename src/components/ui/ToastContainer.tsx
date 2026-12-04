import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useDirectory } from '../../context/DirectoryContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useDirectory();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-[#0F172A] text-white rounded-2xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
            ) : toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{toast.title}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-white/60 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
