"use client";

import { useEffect, useState } from "react";
import { Delete, Sparkles, X } from "lucide-react";
import { QWIRKLE_BONUS, QWIRKLE_COLORS } from "@/lib/constants";
import type { Turn } from "@/lib/types";
import { PlayerTile } from "./QwirkleShape";

interface EditTurnModalProps {
  turn: Turn | null;
  onClose: () => void;
  onSave: (
    turnId: string,
    patch: { points: number; qwirkleCount: number; kind: Turn["kind"] }
  ) => void;
}

export function EditTurnModal({ turn, onClose, onSave }: EditTurnModalProps) {
  const [digits, setDigits] = useState("0");
  const [qwirkleCount, setQwirkleCount] = useState(0);
  const [isSwap, setIsSwap] = useState(false);

  useEffect(() => {
    if (!turn) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDigits(String(turn.points));
    setQwirkleCount(turn.qwirkleCount || 0);
    setIsSwap(turn.kind === "swap");
  }, [turn]);

  useEffect(() => {
    if (!turn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn, onClose]);

  if (!turn) return null;

  const meta = QWIRKLE_COLORS[turn.playerColor];
  const numericPoints = parseInt(digits || "0", 10) || 0;

  const handleDigit = (d: string) => {
    setIsSwap(false);
    setDigits((prev) => {
      if (prev === "0") return d;
      if (prev.length >= 3) return prev;
      return prev + d;
    });
  };

  const handleBackspace = () => {
    setIsSwap(false);
    setDigits((prev) => (prev.length <= 1 ? "0" : prev.slice(0, -1)));
  };

  const handleAddQwirkle = () => {
    setIsSwap(false);
    const nextQ = qwirkleCount + 1;
    setQwirkleCount(nextQ);
    setDigits(String(Math.min(999, numericPoints + QWIRKLE_BONUS)));
  };

  const handleRemoveQwirkle = () => {
    if (qwirkleCount <= 0) return;
    setQwirkleCount(qwirkleCount - 1);
    setDigits(String(Math.max(0, numericPoints - QWIRKLE_BONUS)));
  };

  const handleSave = () => {
    onSave(turn.id, {
      points: isSwap ? 0 : numericPoints,
      qwirkleCount: isSwap ? 0 : qwirkleCount,
      kind: isSwap
        ? "swap"
        : turn.kind === "end_bonus"
          ? "end_bonus"
          : "score",
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-turn-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-sm rounded-t-3xl border border-white/12 bg-[#1A1A1E] p-4 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PlayerTile
              shape={turn.playerShape}
              color={turn.playerColor}
              size="sm"
              active
            />
            <div>
              <h2
                id="edit-turn-title"
                className="text-base font-bold text-[#F4F4F6] leading-tight"
              >
                Edit {turn.playerName}&apos;s Turn
              </h2>
              <p className="text-xs text-[#A1A1AA]">Round {turn.round}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/10 hover:text-[#F4F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Display (custom, no native keyboard!) */}
        <div
          className="mt-3 flex items-center justify-between rounded-2xl border bg-[#121214] px-4 py-3"
          style={{ borderColor: meta.borderRgba }}
        >
          <div>
            <div className="text-xs font-semibold text-[#A1A1AA]">
              {isSwap ? "Swap tiles" : "Turn points"}
            </div>
            <div className="text-xs font-bold" style={{ color: meta.textHex }}>
              {isSwap
                ? "0 pts"
                : qwirkleCount > 0
                  ? `${qwirkleCount}× QWIRKLE! included`
                  : "Regular play"}
            </div>
          </div>
          <div className="text-4xl font-extrabold tracking-tight text-[#F4F4F6] tabular-nums">
            {isSwap ? "0" : numericPoints}
          </div>
        </div>

        {/* Quick toggles */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleAddQwirkle}
            className="key-btn flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#EAB308]/35 bg-[#EAB308]/12 px-2 text-xs font-bold text-[#FACC15] hover:bg-[#EAB308]/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            +12 Q
          </button>
          <button
            type="button"
            disabled={qwirkleCount <= 0}
            onClick={handleRemoveQwirkle}
            className="key-btn flex min-h-[42px] items-center justify-center rounded-xl border border-white/10 bg-[#222228] px-2 text-xs font-semibold text-[#D4D4DA] disabled:opacity-35"
          >
            −12 Q ({qwirkleCount})
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !isSwap;
              setIsSwap(next);
              if (next) {
                setDigits("0");
                setQwirkleCount(0);
              }
            }}
            aria-pressed={isSwap}
            className={`key-btn flex min-h-[42px] items-center justify-center rounded-xl border px-2 text-xs font-bold ${
              isSwap
                ? "border-[#60A5FA]/60 bg-[#3B82F6]/20 text-[#93C5FD]"
                : "border-white/10 bg-[#222228] text-[#D4D4DA]"
            }`}
          >
            Swap (0)
          </button>
        </div>

        {/* Custom keypad */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {["7", "8", "9", "4", "5", "6", "1", "2", "3"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="key-btn flex h-12 items-center justify-center rounded-2xl border border-white/8 bg-[#222228] text-xl font-bold text-[#F4F4F6] hover:bg-[#2A2A33] tabular-nums"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setIsSwap(false);
              setDigits("0");
              setQwirkleCount(0);
            }}
            className="key-btn flex h-12 items-center justify-center rounded-2xl border border-white/8 bg-[#222228] text-base font-bold text-[#A1A1AA] hover:bg-[#2A2A33] hover:text-[#F4F4F6]"
          >
            C
          </button>
          <button
            type="button"
            onClick={() => handleDigit("0")}
            className="key-btn flex h-12 items-center justify-center rounded-2xl border border-white/8 bg-[#222228] text-xl font-bold text-[#F4F4F6] hover:bg-[#2A2A33] tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="key-btn flex h-12 items-center justify-center rounded-2xl border border-white/8 bg-[#222228] text-[#D4D4DA] hover:bg-[#2A2A33]"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="key-btn min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-[#222228] text-sm font-semibold text-[#D4D4DA]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="key-btn min-h-[48px] flex-1 rounded-2xl text-sm font-extrabold"
            style={{
              backgroundColor: meta.hex,
              color: meta.onHexText,
            }}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
