"use client";

import { useEffect } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="animate-fade-in-up w-full max-w-sm rounded-3xl border border-white/12 bg-[#1A1A1E] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-dialog-title"
          className="text-lg font-bold tracking-tight text-[#F4F4F6]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
          {description}
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="key-btn min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-[#222228] px-4 text-sm font-semibold text-[#F4F4F6] hover:bg-[#2B2B33]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`key-btn min-h-[48px] flex-1 rounded-2xl px-4 text-sm font-bold ${
              destructive
                ? "bg-[#F05252] text-[#121214] hover:bg-[#F87171]"
                : "bg-[#F4F4F6] text-[#121214] hover:bg-white"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
