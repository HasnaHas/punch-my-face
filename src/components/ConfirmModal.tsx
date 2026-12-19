import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="card-arcade w-full max-w-md p-6 space-y-5 relative">
        <button
          type="button"
          onClick={onCancel}
          className="btn-ghost p-2 rounded-xl absolute top-4 right-4"
          aria-label="Cancel"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-arcade-coral border-[3px] border-arcade-ink flex items-center justify-center shrink-0 shadow-arcade-sm">
            <AlertTriangle className="w-6 h-6 text-arcade-cream" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-xl text-arcade-cream">{title}</h3>
            <p className="text-sm text-arcade-cream/75 mt-1 font-semibold leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="btn-ghost px-4 py-2.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="btn-arcade bg-arcade-coral text-arcade-cream px-5 py-2.5 text-sm"
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
