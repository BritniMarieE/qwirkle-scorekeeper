"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Crown,
  Flame,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { COLOR_ORDER, QWIRKLE_COLORS, SHAPE_ORDER } from "@/lib/constants";
import { computePlayerStats, makeId } from "@/lib/storage";
import type { PastGame, PastGamePlayerResult } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { useGame } from "./GameProvider";
import { PlayerTile, QwirkleShapeIcon } from "./QwirkleShape";
import { SettingsModal } from "./SettingsModal";

export function StatsView() {
  const { hydrated, state, deletePastGame, addManualPastGame } = useGame();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);

  const playerStats = useMemo(
    () => computePlayerStats(state.pastGames),
    [state.pastGames]
  );

  // Manual past game form state (date populated when modal opens)
  const [manualDate, setManualDate] = useState("");
  const [manualEntries, setManualEntries] = useState(() =>
    state.setupPlayers.map((p) => ({
      name: p.name,
      color: p.color,
      shape: p.shape,
      score: "",
      qwirkles: "0",
    }))
  );

  const openManualModal = () => {
    setManualDate(new Date().toISOString().slice(0, 10));
    setManualEntries(
      state.setupPlayers.map((p) => ({
        name: p.name,
        color: p.color,
        shape: p.shape,
        score: "",
        qwirkles: "0",
      }))
    );
    setManualOpen(true);
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = manualEntries
      .map((entry) => ({
        ...entry,
        name: entry.name.trim(),
        numScore: parseInt(entry.score, 10),
        numQwirkles: Math.max(0, parseInt(entry.qwirkles, 10) || 0),
      }))
      .filter((entry) => entry.name && Number.isFinite(entry.numScore) && entry.numScore >= 0);

    if (valid.length < 2) return;

    const sortedScores = valid.map((v) => v.numScore).sort((a, b) => b - a);
    const topScore = sortedScores[0];

    const players: PastGamePlayerResult[] = valid
      .map((v) => ({
        playerId: makeId("manual-p"),
        name: v.name,
        color: v.color,
        shape: v.shape,
        score: v.numScore,
        rank: sortedScores.indexOf(v.numScore) + 1,
        qwirkles: v.numQwirkles,
        bestTurn: 0,
        turnsPlayed: 0,
        swaps: 0,
        isWinner: v.numScore === topScore,
      }))
      .sort((a, b) => a.rank - b.rank || b.score - a.score);

    const winners = players.filter((p) => p.isWinner);
    const isoDate = new Date(`${manualDate}T20:00:00`).toISOString();

    const record: PastGame = {
      id: makeId("past-manual"),
      playedAt: isoDate,
      finishedAt: isoDate,
      rounds: 0,
      players,
      turns: [],
      winnerNames: winners.map((w) => w.name),
      winnerIds: winners.map((w) => w.playerId),
      totalQwirkles: players.reduce((s, p) => s + p.qwirkles, 0),
      highestTurn: null,
      avgPointsPerTurn: 0,
      manual: true,
    };

    addManualPastGame(record);
    setManualOpen(false);
  };

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  };

  if (!hydrated) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#121214]">
        <div className="h-8 w-8 animate-pulse rounded-xl bg-white/10" />
      </main>
    );
  }

  return (
    <main className="matte-grain min-h-dvh w-full overflow-x-hidden px-4 pb-12 pt-5 sm:py-8">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        {/* Header */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label="Back to game"
              className="key-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1E] text-[#F4F4F6] hover:bg-[#222228]"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#F4F4F6] leading-none">
                Stats & History
              </h1>
              <p className="mt-1 text-xs font-medium text-[#A1A1AA] tabular-nums">
                {state.pastGames.length}{" "}
                {state.pastGames.length === 1 ? "completed game" : "completed games"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openManualModal}
              className="key-btn flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-[#1A1A1E] px-3 text-xs font-bold text-[#D4D4DA] hover:bg-[#222228]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              Log Past
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings and backup"
              className="key-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1E] text-[#D4D4DA] hover:bg-[#222228]"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Empty state */}
        {state.pastGames.length === 0 ? (
          <section className="flex flex-col items-center rounded-3xl border border-white/10 bg-[#16161A]/95 px-6 py-12 text-center">
            <div className="mb-4 flex items-center gap-2.5">
              {SHAPE_ORDER.slice(0, 4).map((shape, idx) => (
                <div
                  key={shape}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/8 bg-[#121214]"
                >
                  <QwirkleShapeIcon
                    shape={shape}
                    color={QWIRKLE_COLORS[COLOR_ORDER[idx]].hex}
                    size={22}
                  />
                </div>
              ))}
            </div>
            <h2 className="text-lg font-bold text-[#F4F4F6]">
              No completed games yet
            </h2>
            <p className="mt-2 max-w-xs text-sm text-[#A1A1AA]">
              Finish a game to start building real win streaks, averages, high
              scores, and Qwirkle totals for everyone at the table.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/"
                className="key-btn inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-[#F4F4F6] px-6 text-sm font-extrabold text-[#121214] hover:bg-white"
              >
                Start a Game
              </Link>
              <button
                type="button"
                onClick={openManualModal}
                className="key-btn inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#222228] px-4 text-sm font-semibold text-[#F4F4F6] hover:bg-[#2B2B33]"
              >
                <Plus className="h-4 w-4" />
                Log a Past Result
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Per-player Stats */}
            <section aria-labelledby="player-stats-heading" className="space-y-3">
              <h2
                id="player-stats-heading"
                className="flex items-center gap-2 px-1 text-sm font-extrabold uppercase tracking-wider text-[#A1A1AA]"
              >
                <Trophy className="h-4 w-4 text-[#FACC15]" />
                Player Leaderboard
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {playerStats.map((ps) => {
                  const meta = QWIRKLE_COLORS[ps.color];
                  return (
                    <article
                      key={ps.name.toLowerCase()}
                      className="rounded-3xl border border-white/10 bg-[#18181C] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PlayerTile shape={ps.shape} color={ps.color} size="md" active />
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-[#F4F4F6] break-words">
                              {ps.name}
                            </h3>
                            <p className="text-xs text-[#A1A1AA] tabular-nums">
                              {ps.gamesPlayed}{" "}
                              {ps.gamesPlayed === 1 ? "game" : "games"} ·{" "}
                              <span style={{ color: meta.textHex }} className="font-bold">
                                {ps.wins} {ps.wins === 1 ? "win" : "wins"}
                              </span>
                            </p>
                          </div>
                        </div>

                        {ps.winStreak > 0 && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F97316]/35 bg-[#F97316]/14 px-2.5 py-1 text-xs font-extrabold text-[#FB923C] tabular-nums">
                            <Flame className="h-3.5 w-3.5" />
                            {ps.winStreak} streak
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 grid grid-cols-4 gap-2 text-center">
                        <div className="rounded-xl bg-[#121214] px-1.5 py-2">
                          <div className="text-sm font-extrabold text-[#F4F4F6] tabular-nums">
                            {ps.avgScore}
                          </div>
                          <div className="text-[10px] font-medium text-[#8B8B95]">
                            Avg
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#121214] px-1.5 py-2">
                          <div className="text-sm font-extrabold text-[#F4F4F6] tabular-nums">
                            {ps.bestGameScore}
                          </div>
                          <div className="text-[10px] font-medium text-[#8B8B95]">
                            Best Game
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#121214] px-1.5 py-2">
                          <div className="text-sm font-extrabold text-[#F4F4F6] tabular-nums">
                            {ps.bestSingleTurn > 0 ? ps.bestSingleTurn : "—"}
                          </div>
                          <div className="text-[10px] font-medium text-[#8B8B95]">
                            Best Turn
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#121214] px-1.5 py-2">
                          <div className="text-sm font-extrabold text-[#FACC15] tabular-nums">
                            {ps.totalQwirkles}
                          </div>
                          <div className="text-[10px] font-medium text-[#8B8B95]">
                            Qwirkles
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Past Games List */}
            <section aria-labelledby="past-games-heading" className="space-y-3">
              <h2
                id="past-games-heading"
                className="flex items-center gap-2 px-1 text-sm font-extrabold uppercase tracking-wider text-[#A1A1AA]"
              >
                <Calendar className="h-4 w-4 text-[#60A5FA]" />
                Past Games
              </h2>

              <ul className="space-y-2.5">
                {state.pastGames.map((game) => (
                  <li
                    key={game.id}
                    className="rounded-3xl border border-white/10 bg-[#18181C] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#A1A1AA]">
                            {formatDate(game.finishedAt)}
                          </span>
                          {game.rounds > 0 && (
                            <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-bold text-[#A1A1AA] tabular-nums">
                              {game.rounds} {game.rounds === 1 ? "round" : "rounds"}
                            </span>
                          )}
                          {game.totalQwirkles > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAB308]/14 px-2 py-0.5 text-[10px] font-bold text-[#FACC15] tabular-nums">
                              <Sparkles className="h-2.5 w-2.5" />
                              {game.totalQwirkles} Q
                            </span>
                          )}
                          {game.manual && (
                            <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] font-semibold text-[#8B8B95]">
                              Manual entry
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#F4F4F6]">
                          <Crown className="h-4 w-4 text-[#FACC15]" />
                          <span>
                            {game.winnerNames.join(" & ")} won
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(game.id)}
                        aria-label={`Delete game from ${formatDate(game.finishedAt)}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[#8B8B95] hover:bg-[#F05252]/15 hover:text-[#FF7878]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {game.players.map((p) => {
                        const meta = QWIRKLE_COLORS[p.color];
                        return (
                          <div
                            key={p.playerId}
                            className="flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5"
                            style={{
                              backgroundColor: p.isWinner ? meta.softBg : "#121214",
                              borderColor: p.isWinner
                                ? meta.borderRgba
                                : "rgba(255,255,255,0.06)",
                            }}
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <QwirkleShapeIcon
                                shape={p.shape}
                                color={meta.hex}
                                size={13}
                              />
                              <span className="text-xs font-semibold text-[#F4F4F6] break-words">
                                {p.name}
                              </span>
                            </div>
                            <span
                              className="text-sm font-extrabold tabular-nums"
                              style={{ color: p.isWinner ? meta.textHex : "#D4D4DA" }}
                            >
                              {p.score}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>

      {/* Delete Past Game Confirm */}
      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete past game?"
        description="Stats and win streaks will recalculate immediately. You can tap Undo right after."
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId) deletePastGame(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />

      {/* Manual Past Game Import Modal */}
      {manualOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-game-title"
          onClick={() => setManualOpen(false)}
        >
          <form
            onSubmit={handleSaveManual}
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in-up w-full max-w-md rounded-t-3xl border border-white/12 bg-[#1A1A1E] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h2
                id="manual-game-title"
                className="text-lg font-bold text-[#F4F4F6]"
              >
                Log a Past Result
              </h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                aria-label="Close modal"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Game Date
                </span>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-white/10 bg-[#121214] px-3 text-sm font-semibold text-[#F4F4F6]"
                />
              </label>

              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_72px_68px] gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-[#8B8B95]">
                  <span>Player</span>
                  <span>Score</span>
                  <span>Qwirkles</span>
                </div>
                {manualEntries.map((entry, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-[1fr_72px_68px] items-center gap-2"
                  >
                    <input
                      type="text"
                      value={entry.name}
                      onChange={(e) =>
                        setManualEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, name: e.target.value } : row
                          )
                        )
                      }
                      className="min-h-[42px] rounded-xl border border-white/10 bg-[#121214] px-2.5 text-sm font-bold text-[#F4F4F6]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={999}
                      placeholder="0"
                      value={entry.score}
                      onChange={(e) =>
                        setManualEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, score: e.target.value } : row
                          )
                        )
                      }
                      className="min-h-[42px] rounded-xl border border-white/10 bg-[#121214] px-2 text-center text-sm font-bold text-[#F4F4F6] tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={entry.qwirkles}
                      onChange={(e) =>
                        setManualEntries((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, qwirkles: e.target.value } : row
                          )
                        )
                      }
                      className="min-h-[42px] rounded-xl border border-white/10 bg-[#121214] px-2 text-center text-sm font-bold text-[#FACC15] tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="key-btn min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-[#222228] text-sm font-semibold text-[#F4F4F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="key-btn min-h-[48px] flex-1 rounded-2xl bg-[#F4F4F6] text-sm font-extrabold text-[#121214]"
              >
                Save Result
              </button>
            </div>
          </form>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </main>
  );
}
