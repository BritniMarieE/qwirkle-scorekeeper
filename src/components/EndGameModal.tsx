"use client";

import { useEffect, useState } from "react";
import { Check, Flag, X } from "lucide-react";
import { END_GAME_BONUS, QWIRKLE_COLORS } from "@/lib/constants";
import type { Player } from "@/lib/types";
import { PlayerTile } from "./QwirkleShape";

interface EndGameModalProps {
  open: boolean;
  players: Player[];
  scores: Record<string, number>;
  defaultPlayerId: string;
  onClose: () => void;
  onFinish: (lastTilePlayerId: string | null, includeBonus: boolean) => void;
}

export function EndGameModal({
  open,
  players,
  scores,
  defaultPlayerId,
  onClose,
  onFinish,
}: EndGameModalProps) {
  const [selectedId, setSelectedId] = useState<string>(defaultPlayerId);
  const [includeBonus, setIncludeBonus] = useState(true);

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(defaultPlayerId || players[0]?.id || "");
      setIncludeBonus(true);
    }
  }, [open, defaultPlayerId, players]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-game-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-md rounded-t-3xl border border-white/12 bg-[#1A1A1E] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              id="end-game-title"
              className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#F4F4F6]"
            >
              <Flag className="h-5 w-5 text-[#4ADE80]" />
              Finish Game
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Who played the last tile? They earn the +{END_GAME_BONUS} pt bonus.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close finish game dialog"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/10 hover:text-[#F4F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {players.map((p) => {
            const meta = QWIRKLE_COLORS[p.color];
            const selected = includeBonus && selectedId === p.id;
            const currentScore = scores[p.id] ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedId(p.id);
                  setIncludeBonus(true);
                }}
                aria-pressed={selected}
                className="key-btn relative flex min-h-[72px] flex-col justify-between rounded-2xl border p-3 text-left"
                style={{
                  backgroundColor: selected ? meta.softBg : "#141417",
                  borderColor: selected
                    ? meta.borderRgba
                    : "rgba(255,255,255,0.08)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <PlayerTile shape={p.shape} color={p.color} size="xs" active={selected} />
                  {selected && (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full"
                      style={{ backgroundColor: meta.hex, color: meta.onHexText }}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span className="text-sm font-bold text-[#F4F4F6] break-words">
                    {p.name}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[#A1A1AA]">
                    {currentScore}
                    {selected && (
                      <span style={{ color: meta.textHex }}>
                        →{currentScore + END_GAME_BONUS}
                      </span>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIncludeBonus((v) => !v)}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/8 bg-[#141417] px-3 text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6]"
        >
          {includeBonus
            ? "Ending early without the +6 bonus? Tap here"
            : "No +6 bonus selected · Tap to award +6 last-tile bonus"}
        </button>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="key-btn min-h-[50px] flex-1 rounded-2xl border border-white/10 bg-[#222228] text-sm font-semibold text-[#F4F4F6]"
          >
            Keep Playing
          </button>
          <button
            type="button"
            onClick={() => {
              onFinish(includeBonus ? selectedId : null, includeBonus);
              onClose();
            }}
            className="key-btn min-h-[50px] flex-[1.4] rounded-2xl bg-[#22C55E] px-4 text-sm font-extrabold text-[#121214] hover:bg-[#4ADE80]"
          >
            {includeBonus ? `Add +${END_GAME_BONUS} & Finish` : "Finish Game"}
          </button>
        </div>
      </div>
    </div>
  );
}
