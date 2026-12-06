interface ConfirmDialogProps {
  title: string;
  kicker: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  onButtonHover: () => void;
}

export function ConfirmDialog({
  title,
  kicker,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  onButtonHover,
}: ConfirmDialogProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#090807]/86 p-4 animate-eh-fade"
    >
      <div className="relative w-full max-w-md bg-forged-panel border border-[#8C6239]/80 p-6 shadow-2xl space-y-5 animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="space-y-1 border-b border-stone-800 pb-3">
          <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
            {kicker}
          </p>
          <h2 id="confirm-dialog-title" className="font-display text-xl font-bold text-stone-50">
            {title}
          </h2>
        </header>

        <p className="text-sm leading-relaxed text-stone-300">{message}</p>

        <footer className="flex items-center justify-end gap-3 pt-2 border-t border-stone-800">
          <button
            type="button"
            onClick={onCancel}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-5 py-2 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
