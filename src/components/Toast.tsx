"use client";

import { RotateCcw, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center px-3"
    >
      <div className="pointer-events-auto animate-toast-in flex max-w-md items-center gap-2.5 rounded-2xl border border-white/14 bg-[#222228]/95 px-3.5 py-2.5 text-sm font-medium text-[#F4F4F6] shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-md">
        <span className="leading-snug">{toast.text}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="key-btn inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-white/14 bg-white/10 px-2.5 text-xs font-bold text-[#F4F4F6] hover:bg-white/16"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/10 hover:text-[#F4F4F6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
