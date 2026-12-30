"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Crown,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";
import { COLOR_ORDER, QWIRKLE_COLORS, SHAPE_ORDER } from "@/lib/constants";
import { DraggablePlayerList } from "./DraggablePlayerList";
import { useGame } from "./GameProvider";
import { QwirkleShapeIcon } from "./QwirkleShape";
import { SettingsModal } from "./SettingsModal";

export function SetupScreen() {
  const {
    state,
    addSetupPlayer,
    updateSetupPlayer,
    removeSetupPlayer,
    reorderSetupPlayers,
    startNewGame,
    toggleMute,
  } = useGame();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const lastWinnerLabel =
    state.lastWinnerNames.length > 0
      ? state.lastWinnerNames.join(" & ")
      : null;

  return (
    <main className="matte-grain relative min-h-dvh w-full overflow-x-hidden px-4 pb-10 pt-5 sm:py-8">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-[#1A1A1E] shadow-lg">
              <QwirkleShapeIcon
                shape="starburst"
                color={QWIRKLE_COLORS.orange.hex}
                size={24}
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#F4F4F6] leading-none">
                Qwirkle Scorekeeper
              </h1>
              <p className="mt-1 text-xs font-medium text-[#A1A1AA]">
                Evening table edition
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={state.settings.muted ? "Unmute sound effects" : "Mute sound effects"}
              className="key-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1E] text-[#D4D4DA] hover:bg-[#222228]"
            >
              {state.settings.muted ? (
                <VolumeX className="h-5 w-5 text-[#A1A1AA]" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>
            <Link
              href="/stats"
              aria-label="View stats and past games"
              className="key-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#1A1A1E] text-[#D4D4DA] hover:bg-[#222228]"
            >
              <BarChart3 className="h-5 w-5" />
            </Link>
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

        {/* Decorative row of all 6 wooden Qwirkle shapes */}
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-3 py-1"
        >
          {SHAPE_ORDER.map((shape, idx) => (
            <div
              key={shape}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/8 bg-[#18181C] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_4px_10px_rgba(0,0,0,0.45)]"
            >
              <QwirkleShapeIcon
                shape={shape}
                color={QWIRKLE_COLORS[COLOR_ORDER[idx]].hex}
                size={24}
              />
            </div>
          ))}
        </div>

        {/* Last winner banner if any completed game exists */}
        {lastWinnerLabel && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#EAB308]/30 bg-[#EAB308]/10 px-4 py-2.5 text-sm font-semibold text-[#FACC15]">
            <Crown className="h-4 w-4 shrink-0" />
            <span>
              Reigning {state.lastWinnerNames.length > 1 ? "champs" : "champ"}:{" "}
              <span className="text-[#F4F4F6]">{lastWinnerLabel}</span>
            </span>
          </div>
        )}

        {/* Players setup card */}
        <section
          aria-labelledby="players-heading"
          className="rounded-3xl border border-white/10 bg-[#16161A]/95 p-4 shadow-[0_16px_44px_rgba(0,0,0,0.5)]"
        >
          <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
            <div>
              <h2
                id="players-heading"
                className="text-base font-bold text-[#F4F4F6]"
              >
                Players & Turn Order
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Drag handles to reorder · tap tile to pick color & shape
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-white/10 bg-[#222228] px-2.5 py-0.5 text-xs font-bold text-[#D4D4DA] tabular-nums">
              {state.setupPlayers.length} / 6
            </span>
          </div>

          <DraggablePlayerList
            players={state.setupPlayers}
            lastWinnerNames={state.lastWinnerNames}
            onReorder={reorderSetupPlayers}
            onUpdate={updateSetupPlayer}
            onRemove={removeSetupPlayer}
            onAdd={() => addSetupPlayer()}
          />
        </section>

        {/* Start Game CTA */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => startNewGame()}
            className="key-btn flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#F4F4F6] px-6 text-base font-extrabold tracking-tight text-[#121214] shadow-[0_8px_24px_rgba(255,255,255,0.12)] hover:bg-white"
          >
            <Play className="h-5 w-5 fill-current" />
            Start Game
          </button>

          <Link
            href="/stats"
            className="key-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#1A1A1E] px-4 text-sm font-semibold text-[#D4D4DA] hover:bg-[#222228]"
          >
            <BarChart3 className="h-4 w-4 text-[#A1A1AA]" />
            {state.pastGames.length > 0
              ? `Stats & History (${state.pastGames.length} ${
                  state.pastGames.length === 1 ? "game" : "games"
                })`
              : "Stats & Past Games"}
          </Link>
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </main>
  );
}
