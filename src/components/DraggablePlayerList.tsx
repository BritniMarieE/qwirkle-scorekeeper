"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Crown,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import {
  COLOR_ORDER,
  MAX_PLAYERS,
  MIN_PLAYERS,
  QWIRKLE_COLORS,
  QWIRKLE_SHAPES,
} from "@/lib/constants";
import type { Player, QwirkleColor, QwirkleShape } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { PlayerTile, QwirkleShapeIcon } from "./QwirkleShape";

interface DraggablePlayerListProps {
  players: Player[];
  onReorder: (nextOrder: Player[]) => void;
  onUpdate: (id: string, patch: Partial<Omit<Player, "id">>) => void;
  onRemove: (id: string) => void;
  onAdd?: () => void;
  lastWinnerNames?: string[];
  currentTurnPlayerId?: string;
  confirmRemovalMessage?: (player: Player) => string;
  compact?: boolean;
}

export function DraggablePlayerList({
  players,
  onReorder,
  onUpdate,
  onRemove,
  onAdd,
  lastWinnerNames = [],
  currentTurnPlayerId,
  confirmRemovalMessage,
  compact = false,
}: DraggablePlayerListProps) {
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<Player | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const listRef = useRef<HTMLUListElement | null>(null);
  const dragStartYRef = useRef(0);
  const rowCentersRef = useRef<number[]>([]);
  const dragIndexRef = useRef<number | null>(null);
  const hoverIndexRef = useRef<number | null>(null);

  const winnerSet = new Set(lastWinnerNames.map((n) => n.trim().toLowerCase()));

  const moveItem = useCallback(
    (from: number, to: number) => {
      if (from === to || to < 0 || to >= players.length) return;
      const next = [...players];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorder(next);
    },
    [players, onReorder]
  );

  const measureRows = () => {
    const ul = listRef.current;
    if (!ul) return [];
    const items = Array.from(ul.querySelectorAll<HTMLLIElement>("[data-player-row]"));
    return items.map((el) => {
      const rect = el.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setOpenPickerId(null);
    rowCentersRef.current = measureRows();
    dragStartYRef.current = e.clientY;
    dragIndexRef.current = index;
    hoverIndexRef.current = index;
    setDragIndex(index);
    setHoverIndex(index);
    setDragOffsetY(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const from = dragIndexRef.current;
    if (from === null) return;
    const dy = e.clientY - dragStartYRef.current;
    setDragOffsetY(dy);

    const centers = rowCentersRef.current;
    let target = from;
    for (let i = 0; i < centers.length; i++) {
      if (e.clientY >= centers[i] - 26 && e.clientY <= centers[i] + 26) {
        target = i;
        break;
      }
      if (i === 0 && e.clientY < centers[i]) {
        target = 0;
        break;
      }
      if (i === centers.length - 1 && e.clientY > centers[i]) {
        target = centers.length - 1;
        break;
      }
    }
    if (target !== hoverIndexRef.current) {
      hoverIndexRef.current = target;
      setHoverIndex(target);
    }
  };

  const finishDrag = () => {
    const from = dragIndexRef.current;
    const to = hoverIndexRef.current;
    if (from !== null && to !== null && from !== to) {
      moveItem(from, to);
    }
    dragIndexRef.current = null;
    hoverIndexRef.current = null;
    setDragIndex(null);
    setHoverIndex(null);
    setDragOffsetY(0);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPickerId(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  return (
    <div className="space-y-2.5">
      <ul
        ref={listRef}
        className="space-y-2"
        aria-label="Players in turn order"
      >
        {players.map((player, index) => {
          const colorMeta = QWIRKLE_COLORS[player.color];
          const isPickerOpen = openPickerId === player.id;
          const isDragging = dragIndex === index;
          const isDropTarget =
            dragIndex !== null && hoverIndex === index && dragIndex !== index;
          const isLastWinner = winnerSet.has(player.name.trim().toLowerCase());
          const isCurrentTurn = currentTurnPlayerId === player.id;

          const usedColors = new Set(
            players.filter((p) => p.id !== player.id).map((p) => p.color)
          );
          const usedShapes = new Set(
            players.filter((p) => p.id !== player.id).map((p) => p.shape)
          );

          return (
            <li
              key={player.id}
              data-player-row
              className="relative rounded-2xl border bg-[#1A1A1E] transition-shadow"
              style={{
                borderColor: isDragging
                  ? colorMeta.borderRgba
                  : isDropTarget
                    ? "rgba(244,244,246,0.45)"
                    : isCurrentTurn
                      ? colorMeta.borderRgba
                      : "rgba(255,255,255,0.08)",
                transform: isDragging
                  ? `translateY(${dragOffsetY}px) scale(1.02)`
                  : isDropTarget
                    ? hoverIndex! > dragIndex!
                      ? "translateY(-4px)"
                      : "translateY(4px)"
                    : undefined,
                zIndex: isDragging ? 30 : isPickerOpen ? 20 : 1,
                boxShadow: isDragging
                  ? `0 16px 36px rgba(0,0,0,0.65), 0 0 0 1px ${colorMeta.borderRgba}`
                  : isCurrentTurn
                    ? `0 0 16px ${colorMeta.glowRgba}`
                    : "inset 0 1px 0 rgba(255,255,255,0.04)",
              }}
            >
              <div className={`flex items-center gap-2 ${compact ? "p-2" : "p-2.5"}`}>
                {/* Drag handle (pointer drag + keyboard arrows) */}
                <button
                  type="button"
                  aria-label={`Reorder ${player.name}. Position ${index + 1} of ${players.length}. Use up or down arrow keys to move.`}
                  title="Drag to reorder (or press ↑/↓)"
                  onPointerDown={(e) => handlePointerDown(e, index)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishDrag}
                  onPointerCancel={finishDrag}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      moveItem(index, index - 1);
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      moveItem(index, index + 1);
                    }
                  }}
                  className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-[#8B8B95] hover:bg-white/6 hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-white active:cursor-grabbing"
                >
                  <GripVertical className="h-5 w-5" />
                </button>

                {/* Avatar tile button -> opens color & shape picker */}
                <button
                  type="button"
                  onClick={() =>
                    setOpenPickerId(isPickerOpen ? null : player.id)
                  }
                  aria-label={`Change ${player.name}'s color and shape`}
                  aria-expanded={isPickerOpen}
                  className="key-btn relative flex shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-white"
                >
                  <PlayerTile
                    shape={player.shape}
                    color={player.color}
                    size={compact ? "sm" : "md"}
                    active={isPickerOpen || isCurrentTurn}
                  />
                </button>

                {/* Name input */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={player.name}
                      maxLength={24}
                      aria-label={`Player ${index + 1} name`}
                      onChange={(e) => onUpdate(player.id, { name: e.target.value })}
                      onBlur={(e) => {
                        if (!e.target.value.trim()) {
                          onUpdate(player.id, { name: `Player ${index + 1}` });
                        }
                      }}
                      className="min-h-[40px] w-full min-w-0 rounded-xl border border-transparent bg-transparent px-2 text-base font-bold text-[#F4F4F6] placeholder-[#8B8B95] hover:bg-white/4 focus:border-white/15 focus:bg-[#121214] focus:outline-none"
                    />
                    {isLastWinner && (
                      <Crown
                        aria-label="Last game winner"
                        className="h-4 w-4 shrink-0 text-[#FACC15]"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2 px-2 text-xs text-[#8B8B95]">
                    <span className="tabular-nums font-medium">#{index + 1}</span>
                    {isCurrentTurn && (
                      <span
                        className="font-bold tracking-wide"
                        style={{ color: colorMeta.textHex }}
                      >
                        Current turn
                      </span>
                    )}
                  </div>
                </div>

                {/* Accessible keyboard/tap reorder fallback + delete */}
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveItem(index, index - 1)}
                    aria-label={`Move ${player.name} up`}
                    className="hidden h-9 w-8 items-center justify-center rounded-lg text-[#8B8B95] hover:bg-white/8 hover:text-[#F4F4F6] disabled:opacity-25 sm:inline-flex"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === players.length - 1}
                    onClick={() => moveItem(index, index + 1)}
                    aria-label={`Move ${player.name} down`}
                    className="hidden h-9 w-8 items-center justify-center rounded-lg text-[#8B8B95] hover:bg-white/8 hover:text-[#F4F4F6] disabled:opacity-25 sm:inline-flex"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={players.length <= MIN_PLAYERS}
                    onClick={() => setPendingRemove(player)}
                    aria-label={`Remove ${player.name}`}
                    className="inline-flex h-11 w-10 items-center justify-center rounded-xl text-[#8B8B95] hover:bg-[#F05252]/15 hover:text-[#FF7878] disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Color & Shape Picker Drawer */}
              {isPickerOpen && (
                <div className="animate-fade-in-up border-t border-white/8 bg-[#141417] px-3.5 py-3 rounded-b-2xl space-y-3">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                      Tile Color
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {COLOR_ORDER.map((c: QwirkleColor) => {
                        const meta = QWIRKLE_COLORS[c];
                        const selected = player.color === c;
                        const taken = usedColors.has(c);
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onUpdate(player.id, { color: c })}
                            aria-label={`${meta.label}${taken ? " (in use)" : ""}`}
                            aria-pressed={selected}
                            className="key-btn relative flex h-11 items-center justify-center rounded-xl border transition-all"
                            style={{
                              backgroundColor: meta.hex,
                              borderColor: selected ? "#FFFFFF" : "rgba(0,0,0,0.2)",
                              boxShadow: selected
                                ? `0 0 0 2px #121214, 0 0 0 4px ${meta.hex}`
                                : undefined,
                            }}
                          >
                            {selected && (
                              <Check
                                className="h-5 w-5"
                                style={{ color: meta.onHexText }}
                                strokeWidth={3}
                              />
                            )}
                            {!selected && taken && (
                              <span
                                className="h-2 w-2 rounded-full bg-[#121214]/55"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
                      Tile Shape
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {QWIRKLE_SHAPES.map(({ id, label }) => {
                        const selected = player.shape === id;
                        const taken = usedShapes.has(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onUpdate(player.id, { shape: id as QwirkleShape })}
                            aria-label={`${label}${taken ? " (in use)" : ""}`}
                            aria-pressed={selected}
                            className="key-btn relative flex h-11 items-center justify-center rounded-xl border transition-all"
                            style={{
                              backgroundColor: selected ? colorMeta.softBg : "#1E1E24",
                              borderColor: selected
                                ? colorMeta.borderRgba
                                : "rgba(255,255,255,0.08)",
                            }}
                          >
                            <QwirkleShapeIcon
                              shape={id}
                              color={selected ? colorMeta.hex : "#C4C4CC"}
                              size={24}
                            />
                            {!selected && taken && (
                              <span
                                className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-white/40"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenPickerId(null)}
                    className="key-btn min-h-[42px] w-full rounded-xl border border-white/10 bg-[#222228] text-xs font-bold uppercase tracking-wider text-[#F4F4F6] hover:bg-[#2A2A32]"
                  >
                    Done
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {onAdd && players.length < MAX_PLAYERS && (
        <button
          type="button"
          onClick={onAdd}
          className="key-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/16 bg-[#18181C]/70 text-sm font-semibold text-[#D4D4DA] hover:border-white/28 hover:bg-[#222228]"
        >
          <Plus className="h-4 w-4" />
          Add player ({players.length}/{MAX_PLAYERS})
        </button>
      )}

      <ConfirmDialog
        open={pendingRemove !== null}
        title={`Remove ${pendingRemove?.name ?? "player"}?`}
        description={
          pendingRemove
            ? confirmRemovalMessage
              ? confirmRemovalMessage(pendingRemove)
              : `They will be removed from the turn order. You can undo right after.`
            : ""
        }
        confirmLabel="Remove"
        destructive
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            onRemove(pendingRemove.id);
          }
          setPendingRemove(null);
        }}
      />
    </div>
  );
}
