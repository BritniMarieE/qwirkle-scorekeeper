"use client";

import Link from "next/link";
import {
  BarChart3,
  Crown,
  Home,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
  Zap,
} from "lucide-react";
import { QWIRKLE_COLORS } from "@/lib/constants";
import { useGame } from "./GameProvider";
import { PlayerTile } from "./QwirkleShape";

export function PodiumView() {
  const {
    finishedGameRecord,
    rematch,
    exitToSetup,
    undoFinishGame,
    triggerWinCelebration,
  } = useGame();

  if (!finishedGameRecord) return null;

  const ranked = finishedGameRecord.players;
  const winners = ranked.filter((p) => p.isWinner);
  const topThree = ranked.slice(0, 3);

  // Classic podium visual order: 2nd | 1st | 3rd
  const podiumOrder =
    topThree.length === 3
      ? [topThree[1], topThree[0], topThree[2]]
      : topThree.length === 2
        ? [topThree[1], topThree[0]]
        : topThree;

  const winnerColor = winners[0]
    ? QWIRKLE_COLORS[winners[0].color]
    : QWIRKLE_COLORS.yellow;

  return (
    <main className="matte-grain relative min-h-dvh w-full overflow-x-hidden px-4 pb-12 pt-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: `radial-gradient(ellipse 90% 55% at 50% 0%, ${winnerColor.glowRgba}, transparent 68%)`,
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col gap-5">
        {/* Winner Header */}
        <header className="flex flex-col items-center text-center pt-2">
          <button
            type="button"
            onClick={triggerWinCelebration}
            aria-label="Replay confetti celebration"
            className="key-btn mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#EAB308]/40 bg-[#EAB308]/14 text-[#FACC15]"
          >
            <Trophy className="h-6 w-6" />
          </button>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FACC15]">
            Game Complete · {finishedGameRecord.rounds}{" "}
            {finishedGameRecord.rounds === 1 ? "Round" : "Rounds"}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#F4F4F6]">
            {winners.length > 1
              ? `${winners.map((w) => w.name).join(" & ")} Tie!`
              : `${winners[0]?.name ?? "Winner"} Wins!`}
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA] tabular-nums">
            Final score: {winners[0]?.score ?? 0} points
          </p>
        </header>

        {/* Visual Podium */}
        <section
          aria-label="Podium"
          className="flex items-end justify-center gap-2.5 pt-4"
        >
          {podiumOrder.map((p) => {
            const meta = QWIRKLE_COLORS[p.color];
            const isFirst = p.rank === 1;
            const heightClass = isFirst
              ? "min-h-[172px]"
              : p.rank === 2
                ? "min-h-[138px]"
                : "min-h-[118px]";
            return (
              <div
                key={p.playerId}
                className={`flex flex-1 max-w-[140px] flex-col items-center justify-end gap-2`}
              >
                <div className="flex flex-col items-center gap-1">
                  {isFirst && (
                    <Crown className="h-5 w-5 text-[#FACC15] mb-0.5" />
                  )}
                  <PlayerTile
                    shape={p.shape}
                    color={p.color}
                    size={isFirst ? "lg" : "md"}
                    active={isFirst}
                  />
                  <span className="text-center text-sm font-bold text-[#F4F4F6] break-words">
                    {p.name}
                  </span>
                </div>

                <div
                  className={`flex w-full flex-col items-center justify-between rounded-t-2xl border border-b-0 px-2 py-3 ${heightClass}`}
                  style={{
                    backgroundColor: isFirst ? meta.softBg : "#1A1A1E",
                    borderColor: isFirst
                      ? meta.borderRgba
                      : "rgba(255,255,255,0.1)",
                    boxShadow: isFirst
                      ? `0 0 28px ${meta.glowRgba}`
                      : undefined,
                  }}
                >
                  <span
                    className="text-xs font-extrabold uppercase tracking-wider tabular-nums"
                    style={{ color: isFirst ? meta.textHex : "#A1A1AA" }}
                  >
                    #{p.rank}
                  </span>
                  <span className="text-3xl font-extrabold text-[#F4F4F6] tabular-nums">
                    {p.score}
                  </span>
                  <span className="text-[11px] font-semibold text-[#A1A1AA] tabular-nums">
                    {p.qwirkles} Qwirkle{p.qwirkles === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Full Standings Table */}
        <section
          aria-label="Final standings"
          className="rounded-3xl border border-white/10 bg-[#16161A]/95 p-3.5"
        >
          <ul className="divide-y divide-white/6">
            {ranked.map((p) => {
              const meta = QWIRKLE_COLORS[p.color];
              return (
                <li
                  key={p.playerId}
                  className="flex items-center justify-between gap-2 py-2.5 px-1"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-6 text-center text-sm font-extrabold text-[#A1A1AA] tabular-nums">
                      #{p.rank}
                    </span>
                    <PlayerTile shape={p.shape} color={p.color} size="xs" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#F4F4F6] break-words">
                          {p.name}
                        </span>
                        {p.isWinner && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-[#FACC15]" />
                        )}
                      </div>
                      <div className="text-[11px] text-[#8B8B95] tabular-nums">
                        Best turn: {p.bestTurn} · {p.qwirkles} Q · {p.swaps} swap
                        {p.swaps === 1 ? "" : "s"}
                      </div>
                    </div>
                  </div>
                  <span
                    className="text-xl font-extrabold tabular-nums"
                    style={{ color: p.isWinner ? meta.textHex : "#F4F4F6" }}
                  >
                    {p.score}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Game Highlights */}
        <section
          aria-label="Game highlights"
          className="grid grid-cols-3 gap-2"
        >
          <div className="rounded-2xl border border-white/8 bg-[#1A1A1E] p-3 text-center">
            <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#FACC15]" />
            <div className="text-xl font-extrabold text-[#F4F4F6] tabular-nums">
              {finishedGameRecord.totalQwirkles}
            </div>
            <div className="text-[11px] font-medium text-[#A1A1AA]">
              Qwirkles
            </div>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#1A1A1E] p-3 text-center">
            <Zap className="mx-auto mb-1 h-4 w-4 text-[#FB923C]" />
            <div className="text-xl font-extrabold text-[#F4F4F6] tabular-nums">
              {finishedGameRecord.highestTurn?.points ?? 0}
            </div>
            <div className="text-[11px] font-medium text-[#A1A1AA] truncate">
              {finishedGameRecord.highestTurn?.playerName ?? "Best turn"}
            </div>
          </div>

          <div className="rounded-2xl border border-white/8 bg-[#1A1A1E] p-3 text-center">
            <PartyPopper className="mx-auto mb-1 h-4 w-4 text-[#4ADE80]" />
            <div className="text-xl font-extrabold text-[#F4F4F6] tabular-nums">
              {finishedGameRecord.avgPointsPerTurn}
            </div>
            <div className="text-[11px] font-medium text-[#A1A1AA]">
              Avg / turn
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={rematch}
            className="key-btn flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F4F6] px-6 text-base font-extrabold text-[#121214] hover:bg-white"
          >
            <RotateCcw className="h-5 w-5" />
            One-Tap Rematch
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/stats"
              className="key-btn flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#1A1A1E] px-3 text-sm font-semibold text-[#F4F4F6] hover:bg-[#222228]"
            >
              <BarChart3 className="h-4 w-4 text-[#60A5FA]" />
              View Stats
            </Link>
            <button
              type="button"
              onClick={exitToSetup}
              className="key-btn flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#1A1A1E] px-3 text-sm font-semibold text-[#F4F4F6] hover:bg-[#222228]"
            >
              <Home className="h-4 w-4 text-[#A1A1AA]" />
              Setup Screen
            </button>
          </div>

          <button
            type="button"
            onClick={undoFinishGame}
            className="key-btn flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F6]"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Finished by mistake? Return to game
          </button>
        </div>
      </div>
    </main>
  );
}
