import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'حذف',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-navy-850 border border-navy-600/70 rounded-3xl p-6 w-full max-w-xs animate-scale-in shadow-2xl">
        <h3 className="text-base font-bold text-gray-100 mb-1.5">{title}</h3>
        <p className="text-sm text-gray-400 leading-relaxed mb-5">{message}</p>
        <div className="flex gap-2.5">
          <button onClick={onConfirm} className="btn-danger flex-1">
            {confirmLabel}
          </button>
          <button onClick={onCancel} className="btn-ghost flex-1">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
}

export function Tag({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-navy-700/80 text-gray-200 text-xs font-semibold rounded-lg px-2.5 py-1.5">
      {label}
      {onRemove && (
        <button onClick={onRemove} className="text-gray-400 hover:text-red-400 transition-colors" aria-label={`حذف ${label}`}>
          <X size={13} />
        </button>
      )}
    </span>
  );
}
