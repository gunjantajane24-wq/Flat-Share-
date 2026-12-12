import { X } from "lucide-react";
import { ReactNode } from "react";

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative card w-full ${maxWidth} rounded-t-2xl sm:rounded-2xl animate-slide-up max-h-[92vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100 sticky top-0 bg-white rounded-t-2xl z-10">
          <h3 className="font-display text-base font-semibold text-ink-900">{title}</h3>
          <button onClick={onClose} className="btn-ghost h-8 w-8 !p-0 rounded-lg" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmBanner({ message, onConfirm, onCancel, confirmLabel = "Confirm" }: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
}) {
  return (
    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-center justify-between gap-3">
      <span>{message}</span>
      <div className="flex gap-2 shrink-0">
        <button className="btn-secondary !py-1.5 !px-3" onClick={onCancel}>No</button>
        <button className="btn-primary !py-1.5 !px-3" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  );
}
