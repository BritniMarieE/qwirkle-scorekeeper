"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  BarChart3,
  Crown,
  Delete,
  Flag,
  Layers,
  Menu,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  END_GAME_BONUS,
  QWIRKLE_BONUS,
  QWIRKLE_COLORS,
  formatQwirkleLabel,
  getPendingTotal,
  hasPendingInput,
} from "@/lib/constants";
import type { Turn } from "@/lib/types";
import { EditTurnModal } from "./EditTurnModal";
import { EndGameModal } from "./EndGameModal";
import { useGame } from "./GameProvider";
import { MenuDrawer } from "./MenuDrawer";
import { PlayerTile, QwirkleShapeIcon } from "./QwirkleShape";

const LINE_LENGTHS = [1, 2, 3, 4, 5, 6];

export function ActiveGame() {
  const {
    state,
    scores,
    activePlayer,
    nextPlayer,
    toggleMute,
    setActiveTurn,
    pressDigit,
    pressBackspace,
    pressClearPending,
    addPendingQwirkle,
    removePendingQwirkle,
    toggleLineMode,
    addPendingLine,
    removePendingLineAt,
    submitPendingScore,
    submitSwapTurn,
    undoLastAction,
    editTurn,
    deleteTurn,
    finishGame,
  } = useGame();

  const [menuOpen, setMenuOpen] = useState(false);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [editingTurn, setEditingTurn] = useState<Turn | null>(null);

  const game = state.activeGame;
  const pending = game?.pending;
  const pendingTotal = pending ? getPendingTotal(pending) : 0;
  const isPending = pending ? hasPendingInput(pending) : false;

  const winnerNameSet = useMemo(
    () => new Set(state.lastWinnerNames.map((n) => n.trim().toLowerCase())),
    [state.lastWinnerNames]
  );

  // Determine current leader(s) for star badge
  const leaderScore = useMemo(() => {
    if (!game) return 0;
    return game.players.reduce(
      (max, p) => Math.max(max, scores[p.id] ?? 0),
      0
    );
  }, [game, scores]);

  // Physical keyboard support (desktop accessibility without native mobile keyboard)
  useEffect(() => {
    if (!game || game.status !== "active" || menuOpen || endModalOpen || editingTurn) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undoLastAction();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        pressBackspace();
      } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
        if (hasPendingInput(game.pending)) {
          e.preventDefault();
          pressClearPending();
        }
      } else if (e.key === "Enter") {
        if (getPendingTotal(game.pending) > 0) {
          e.preventDefault();
          submitPendingScore();
        }
      } else if (e.key.toLowerCase() === "q") {
        e.preventDefault();
        addPendingQwirkle();
      } else if (e.key.toLowerCase() === "s") {
        if (!hasPendingInput(game.pending)) {
          e.preventDefault();
          submitSwapTurn();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    game,
    menuOpen,
    endModalOpen,
    editingTurn,
    pressDigit,
    pressBackspace,
    pressClearPending,
    submitPendingScore,
    addPendingQwirkle,
    submitSwapTurn,
    undoLastAction,
  ]);

  if (!game || !activePlayer || !pending) return null;

  const activeMeta = QWIRKLE_COLORS[activePlayer.color];
  const reversedTurns = [...game.turns].reverse();
  const canUndo = isPending || game.turns.length > 0;
  const activeCurrentScore = scores[activePlayer.id] ?? 0;

  // Responsive scoreboard grid columns: 2 columns at 360px guarantees names never truncate!
  const playerCount = game.players.length;
  const gridColsClass =
    playerCount === 2
      ? "grid-cols-2"
      : playerCount === 3
        ? "grid-cols-3"
        : playerCount === 4
          ? "grid-cols-2 sm:grid-cols-4"
          : "grid-cols-2 sm:grid-cols-3";

  const formatTurnDescription = (turn: Turn) => {
    if (turn.kind === "swap") return "Swap tiles";
    if (turn.kind === "end_bonus") return "Last tile bonus";
    if (turn.qwirkleCount > 0) {
      const qLabel = formatQwirkleLabel(turn.qwirkleCount);
      const bonusPart = turn.qwirkleCount * QWIRKLE_BONUS;
      return turn.points > bonusPart ? `${qLabel} + bonus play` : qLabel;
    }
    return "Scored";
  };

  return (
    <div className="matte-grain relative flex h-dvh w-full flex-col overflow-hidden bg-[#121214]">
      {/* Subtle crossfading ambient screen glow in the active player's color */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-700 ease-out"
        style={{
          background: `radial-gradient(ellipse 100% 60% at 50% 0%, ${activeMeta.glowRgba}, transparent 68%), radial-gradient(ellipse 85% 45% at 50% 100%, ${activeMeta.glowRgba}, transparent 72%)`,
        }}
      />

      {/* COMPACT HEADER */}
      <header className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-b border-white/8 bg-[#121214]/75 px-3 py-1.5 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1A1A1E]">
            <QwirkleShapeIcon
              shape="starburst"
              color={activeMeta.hex}
              size={18}
            />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F4F4F6] tabular-nums">
                Round {game.round}
              </span>
              {nextPlayer && nextPlayer.id !== activePlayer.id && (
                <span className="text-[11px] font-medium text-[#A1A1AA] truncate">
                  · Next: {nextPlayer.name}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-[#8B8B95]">
              <span>Qwirkle Scorekeeper</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={state.settings.muted ? "Unmute sound" : "Mute sound"}
            className="key-btn flex h-11 w-11 items-center justify-center rounded-xl text-[#D4D4DA] hover:bg-white/8"
          >
            {state.settings.muted ? (
              <VolumeX className="h-[18px] w-[18px] text-[#A1A1AA]" />
            ) : (
              <Volume2 className="h-[18px] w-[18px]" />
            )}
          </button>
          <Link
            href="/stats"
            aria-label="Open stats"
            className="key-btn flex h-11 w-11 items-center justify-center rounded-xl text-[#D4D4DA] hover:bg-white/8"
          >
            <BarChart3 className="h-[18px] w-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open game menu"
            className="key-btn flex h-11 w-11 items-center justify-center rounded-xl text-[#D4D4DA] hover:bg-white/8"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* ZONE 1: TOP SCOREBOARD (Always visible) */}
      <section
        aria-label="Scoreboard"
        className="relative z-10 shrink-0 px-2.5 pt-2 pb-1.5"
      >
        <div className={`mx-auto grid w-full max-w-2xl gap-1.5 ${gridColsClass}`}>
          {game.players.map((player) => {
            const meta = QWIRKLE_COLORS[player.color];
            const isActive = player.id === activePlayer.id;
            const total = scores[player.id] ?? 0;
            const isLastWinner = winnerNameSet.has(
              player.name.trim().toLowerCase()
            );
            const isLeader = leaderScore > 0 && total === leaderScore;

            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setActiveTurn(player.id)}
                aria-pressed={isActive}
                aria-label={`${player.name}: ${total} points${
                  isActive ? ", active turn" : ". Tap to switch turn to this player."
                }`}
                className="key-btn relative flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-300"
                style={{
                  backgroundColor: isActive ? meta.softBg : "#18181CE6",
                  borderColor: isActive
                    ? meta.borderRgba
                    : "rgba(255,255,255,0.08)",
                  boxShadow: isActive
                    ? `0 0 18px ${meta.glowRgba}, inset 0 1px 0 rgba(255,255,255,0.1)`
                    : "inset 0 1px 0 rgba(255,255,255,0.04)",
                }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <PlayerTile
                    shape={player.shape}
                    color={player.color}
                    size={playerCount >= 5 ? "xs" : "sm"}
                    active={isActive}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1 leading-tight">
                      <span className="text-[13px] font-bold text-[#F4F4F6] break-words sm:text-sm">
                        {player.name}
                      </span>
                      {isLastWinner && (
                        <Crown
                          aria-label="Last game winner"
                          className="h-3.5 w-3.5 shrink-0 text-[#FACC15]"
                        />
                      )}
                      {isLeader && (
                        <Star
                          aria-label="Current leader"
                          className="h-3.5 w-3.5 shrink-0 fill-[#FACC15] text-[#FACC15]"
                        />
                      )}
                    </div>
                    {/* Fixed height status slot prevents layout shift on turn switch */}
                    <div className="h-[14px] leading-[14px]">
                      {isActive ? (
                        <span
                          className="text-[9.5px] font-extrabold uppercase tracking-wider"
                          style={{ color: meta.textHex }}
                        >
                          Active Turn
                        </span>
                      ) : (
                        <span className="text-[9.5px] font-medium text-[#8B8B95]">
                          Tap to select
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  key={`${player.id}-${total}`}
                  className="shrink-0 text-2xl font-extrabold leading-none tracking-tight text-[#F4F4F6] tabular-nums animate-score-bump sm:text-[26px]"
                >
                  {total}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ZONE 2: MIDDLE TURN LOG (Scrollable) */}
      <section
        aria-label="Turn history"
        className="relative z-10 min-h-0 flex-1 overflow-hidden px-2.5 py-1"
      >
        <div className="mx-auto flex h-full w-full max-w-2xl flex-col rounded-2xl border border-white/8 bg-[#151519]/85 backdrop-blur-sm">
          <div className="flex shrink-0 items-center justify-between border-b border-white/6 px-3 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
              Turn Log
            </span>
            <span className="text-[11px] font-semibold text-[#8B8B95] tabular-nums">
              {game.turns.length} {game.turns.length === 1 ? "turn" : "turns"}
            </span>
          </div>

          <div className="thin-scroll flex-1 overflow-y-auto px-2 py-1.5">
            {reversedTurns.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-3 text-center">
                <div className="flex items-center gap-1.5 opacity-80">
                  <QwirkleShapeIcon
                    shape={activePlayer.shape}
                    color={activeMeta.hex}
                    size={20}
                  />
                  <QwirkleShapeIcon
                    shape="diamond"
                    color={QWIRKLE_COLORS.yellow.hex}
                    size={16}
                  />
                  <QwirkleShapeIcon
                    shape="clover"
                    color={QWIRKLE_COLORS.red.hex}
                    size={16}
                  />
                </div>
                <p className="text-xs font-medium text-[#A1A1AA]">
                  Ready for Round 1! Tap the keypad or{" "}
                  <span className="font-bold text-[#FACC15]">QWIRKLE!</span> to
                  log{" "}
                  <span className="font-bold text-[#F4F4F6]">
                    {activePlayer.name}&apos;s
                  </span>{" "}
                  first turn.
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {reversedTurns.map((turn, idx) => {
                  const meta = QWIRKLE_COLORS[turn.playerColor];
                  const isNewest = idx === 0;
                  return (
                    <li
                      key={turn.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2 py-1.5 transition-colors ${
                        isNewest
                          ? "border-white/10 bg-[#1D1D23]"
                          : "border-transparent bg-transparent hover:bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#121214]"
                          style={{ border: `1px solid ${meta.borderRgba}` }}
                        >
                          <QwirkleShapeIcon
                            shape={turn.playerShape}
                            color={meta.hex}
                            size={12}
                          />
                        </span>
                        <div className="min-w-0 text-xs leading-snug">
                          <span className="font-bold text-[#F4F4F6]">
                            {turn.playerName}:
                          </span>{" "}
                          <span
                            className={
                              turn.qwirkleCount > 0
                                ? "font-extrabold rainbow-text"
                                : turn.kind === "swap"
                                  ? "text-[#A1A1AA]"
                                  : "text-[#D4D4DA]"
                            }
                          >
                            {formatTurnDescription(turn)}
                          </span>{" "}
                          <span
                            className="font-bold tabular-nums"
                            style={{
                              color:
                                turn.kind === "swap" ? "#A1A1AA" : meta.textHex,
                            }}
                          >
                            ({turn.kind === "swap" ? "0" : `+${turn.points}`} pts)
                          </span>
                          {turn.lines && turn.lines.length > 0 && (
                            <span className="ml-1.5 inline-block rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-semibold text-[#A1A1AA] tabular-nums">
                              {turn.lines.join("+")}
                            </span>
                          )}
                          <span className="ml-1.5 text-[10px] text-[#8B8B95] tabular-nums">
                            R{turn.round}
                            {turn.edited ? " · edited" : ""}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingTurn(turn)}
                          aria-label={`Edit ${turn.playerName}'s turn of ${turn.points} points`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8B8B95] hover:bg-white/10 hover:text-[#F4F4F6]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTurn(turn.id)}
                          aria-label={`Undo ${turn.playerName}'s turn of ${turn.points} points`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8B8B95] hover:bg-[#F05252]/15 hover:text-[#FF7878]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ZONE 3: BOTTOM SCORE ENTRY */}
      <section
        aria-label="Score entry"
        className="relative z-10 shrink-0 border-t border-white/10 bg-[#16161A]/95 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
          {/* Live pending preview bar */}
          <div
            className="flex min-h-[46px] flex-wrap items-center justify-between gap-2 rounded-2xl border bg-[#121214] px-3 py-1.5 transition-colors duration-300"
            style={{
              borderColor: isPending
                ? activeMeta.borderRgba
                : "rgba(255,255,255,0.08)",
            }}
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <QwirkleShapeIcon
                shape={activePlayer.shape}
                color={activeMeta.hex}
                size={18}
              />
              <span className="text-xs font-bold text-[#F4F4F6]">
                {activePlayer.name}
              </span>

              {pending.qwirkleCount > 0 && (
                <button
                  type="button"
                  onClick={removePendingQwirkle}
                  aria-label="Remove a Qwirkle from pending points"
                  className="key-btn inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#EAB308]/45 bg-[#EAB308]/16 px-2 text-[11px] font-bold text-[#FACC15] hover:bg-[#EAB308]/25"
                >
                  <X className="h-3 w-3" />
                  Remove Qwirkle ({pending.qwirkleCount})
                </button>
              )}

              {pending.lines.map((len, idx) => (
                <button
                  key={`${idx}-${len}`}
                  type="button"
                  onClick={() => removePendingLineAt(idx)}
                  aria-label={`Remove line of ${len} points`}
                  className="key-btn inline-flex min-h-[26px] items-center gap-0.5 rounded-full border border-white/14 bg-white/8 px-2 text-[11px] font-bold text-[#D4D4DA] hover:bg-white/15 tabular-nums"
                >
                  +{len}
                  <X className="h-2.5 w-2.5 text-[#A1A1AA]" />
                </button>
              ))}

              {pending.keypadDigits && (
                <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] font-bold text-[#D4D4DA] tabular-nums">
                  +{parseInt(pending.keypadDigits, 10) || 0}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-baseline gap-2">
              <span
                className="text-2xl font-extrabold leading-none tracking-tight tabular-nums"
                style={{
                  color: pendingTotal > 0 ? activeMeta.textHex : "#8B8B95",
                }}
              >
                {pendingTotal > 0 ? `+${pendingTotal}` : "0"}
              </span>
              {pendingTotal > 0 && (
                <span className="text-xs font-bold text-[#A1A1AA] tabular-nums">
                  → {activeCurrentScore + pendingTotal}
                </span>
              )}
            </div>
          </div>

          {/* Quick Actions row */}
          <div className="grid grid-cols-5 gap-1.5">
            <button
              type="button"
              onClick={addPendingQwirkle}
              className="key-btn col-span-2 flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#EAB308]/50 bg-[#EAB308]/16 px-2 text-xs font-extrabold text-[#FACC15] hover:bg-[#EAB308]/24 sm:text-[13px]"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>+12 QWIRKLE!</span>
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={submitSwapTurn}
              className="key-btn flex min-h-[46px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#222228] px-1 text-[10px] font-bold text-[#D4D4DA] hover:bg-[#2B2B33] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 mb-0.5" />
              <span>SWAP</span>
            </button>

            <button
              type="button"
              aria-pressed={pending.lineModeOpen}
              onClick={toggleLineMode}
              className={`key-btn flex min-h-[46px] flex-col items-center justify-center rounded-xl border px-1 text-[10px] font-bold ${
                pending.lineModeOpen
                  ? "border-[#60A5FA]/65 bg-[#3B82F6]/20 text-[#93C5FD]"
                  : "border-white/10 bg-[#222228] text-[#D4D4DA] hover:bg-[#2B2B33]"
              }`}
            >
              <Layers className="h-3.5 w-3.5 mb-0.5" />
              <span>+ LINE</span>
            </button>

            <button
              type="button"
              disabled={!canUndo}
              onClick={undoLastAction}
              aria-label={isPending ? "Undo last pending entry" : "Undo last submitted turn"}
              className="key-btn flex min-h-[46px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#222228] px-1 text-[10px] font-bold text-[#D4D4DA] hover:bg-[#2B2B33] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5 mb-0.5" />
              <span>UNDO</span>
            </button>
          </div>

          {/* Optional Multi-Line Summing Strip (+ LINE) */}
          {pending.lineModeOpen && (
            <div className="animate-fade-in-up rounded-2xl border border-[#3B82F6]/35 bg-[#121214] p-2">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-[#93C5FD]">
                  Tap line lengths to sum (e.g. 4 then 3)
                </span>
                <button
                  type="button"
                  onClick={toggleLineMode}
                  className="text-[11px] font-bold text-[#A1A1AA] hover:text-[#F4F4F6]"
                >
                  Done
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {LINE_LENGTHS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => addPendingLine(n)}
                    className="key-btn flex h-11 items-center justify-center rounded-xl border border-[#3B82F6]/35 bg-[#3B82F6]/15 text-base font-extrabold text-[#93C5FD] hover:bg-[#3B82F6]/25 tabular-nums"
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Oversized Calculator Keypad (never triggers native keyboard) */}
          <div className="grid grid-cols-3 gap-1.5">
            {["7", "8", "9", "4", "5", "6", "1", "2", "3"].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pressDigit(digit)}
                className="key-btn flex h-[48px] items-center justify-center rounded-2xl border border-white/8 bg-[#202026] text-2xl font-bold text-[#F4F4F6] hover:bg-[#2A2A32] tabular-nums sm:h-[52px]"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={pressClearPending}
              disabled={!isPending}
              aria-label="Clear pending points"
              className="key-btn flex h-[48px] items-center justify-center rounded-2xl border border-white/8 bg-[#202026] text-lg font-extrabold text-[#A1A1AA] hover:bg-[#2A2A32] hover:text-[#F4F4F6] disabled:opacity-35 sm:h-[52px]"
            >
              C
            </button>

            <button
              type="button"
              onClick={() => pressDigit("0")}
              className="key-btn flex h-[48px] items-center justify-center rounded-2xl border border-white/8 bg-[#202026] text-2xl font-bold text-[#F4F4F6] hover:bg-[#2A2A32] tabular-nums sm:h-[52px]"
            >
              0
            </button>

            <button
              type="button"
              onClick={pressBackspace}
              disabled={!isPending}
              aria-label="Backspace"
              className="key-btn flex h-[48px] items-center justify-center rounded-2xl border border-white/8 bg-[#202026] text-[#D4D4DA] hover:bg-[#2A2A32] disabled:opacity-35 sm:h-[52px]"
            >
              <Delete className="h-6 w-6" />
            </button>
          </div>

          {/* Primary Submit Row: + ADD SCORE & +6 END GAME */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={isPending}
              onClick={() => setEndModalOpen(true)}
              className="key-btn flex min-h-[52px] items-center justify-center gap-1 rounded-2xl border border-[#22C55E]/35 bg-[#22C55E]/14 px-2 text-xs font-extrabold text-[#4ADE80] hover:bg-[#22C55E]/22 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Flag className="h-4 w-4 shrink-0" />
              <span>+{END_GAME_BONUS} END</span>
            </button>

            <button
              type="button"
              disabled={pendingTotal <= 0}
              onClick={submitPendingScore}
              className="key-btn col-span-2 flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border px-4 text-base font-extrabold tracking-tight disabled:cursor-not-allowed"
              style={
                pendingTotal > 0
                  ? {
                      backgroundColor: activeMeta.hex,
                      borderColor: activeMeta.hex,
                      color: activeMeta.onHexText,
                      boxShadow: `0 6px 20px ${activeMeta.glowRgba}, inset 0 1px 0 rgba(255,255,255,0.28)`,
                    }
                  : {
                      backgroundColor: "#222228",
                      borderColor: "rgba(255,255,255,0.08)",
                      color: "#8B8B95",
                      boxShadow: "none",
                    }
              }
            >
              <Plus className="h-5 w-5" strokeWidth={3} />
              <span className="tabular-nums">
                {pendingTotal > 0 ? `ADD ${pendingTotal} PTS` : "ADD SCORE"}
              </span>
            </button>
          </div>
        </div>
      </section>

      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <EndGameModal
        open={endModalOpen}
        players={game.players}
        scores={scores}
        defaultPlayerId={activePlayer.id}
        onClose={() => setEndModalOpen(false)}
        onFinish={finishGame}
      />
      <EditTurnModal
        turn={editingTurn}
        onClose={() => setEditingTurn(null)}
        onSave={editTurn}
      />
    </div>
  );
}
