"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Home,
  RotateCcw,
  Settings,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ConfirmDialog } from "./ConfirmDialog";
import { DraggablePlayerList } from "./DraggablePlayerList";
import { useGame } from "./GameProvider";
import { SettingsModal } from "./SettingsModal";

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MenuDrawer({ open, onClose }: MenuDrawerProps) {
  const {
    state,
    toggleMute,
    addGamePlayer,
    updateGamePlayer,
    removeGamePlayer,
    reorderGamePlayers,
    resetCurrentGame,
    exitToSetup,
  } = useGame();

  const [tab, setTab] = useState<"menu" | "players">("menu");
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTab("menu");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !state.activeGame) return null;

  const game = state.activeGame;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game menu"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-3xl border border-white/12 bg-[#1A1A1E] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("menu")}
              className={`min-h-[38px] rounded-xl px-3 text-sm font-bold transition-colors ${
                tab === "menu"
                  ? "bg-white/12 text-[#F4F4F6]"
                  : "text-[#A1A1AA] hover:text-[#F4F4F6]"
              }`}
            >
              Game Menu
            </button>
            <button
              type="button"
              onClick={() => setTab("players")}
              className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-sm font-bold transition-colors ${
                tab === "players"
                  ? "bg-white/12 text-[#F4F4F6]"
                  : "text-[#A1A1AA] hover:text-[#F4F4F6]"
              }`}
            >
              <Users className="h-4 w-4" />
              Players ({game.players.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/10 hover:text-[#F4F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="thin-scroll flex-1 overflow-y-auto p-4">
          {tab === "menu" ? (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setTab("players")}
                className="key-btn flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#222228] px-4 text-left hover:bg-[#2A2A32]"
              >
                <Users className="h-5 w-5 text-[#60A5FA]" />
                <div>
                  <div className="text-sm font-bold text-[#F4F4F6]">
                    Edit Players & Turn Order
                  </div>
                  <div className="text-xs text-[#A1A1AA]">
                    Add, remove, customize, or drag to reorder mid-game
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="key-btn flex min-h-[54px] w-full items-center justify-between rounded-2xl border border-white/10 bg-[#222228] px-4 text-left hover:bg-[#2A2A32]"
              >
                <div className="flex items-center gap-3">
                  {state.settings.muted ? (
                    <VolumeX className="h-5 w-5 text-[#A1A1AA]" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[#4ADE80]" />
                  )}
                  <span className="text-sm font-bold text-[#F4F4F6]">
                    {state.settings.muted ? "Unmute Sound" : "Mute Sound"}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#A1A1AA]">
                  {state.settings.muted ? "OFF" : "ON"}
                </span>
              </button>

              <Link
                href="/stats"
                onClick={onClose}
                className="key-btn flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#222228] px-4 text-left hover:bg-[#2A2A32]"
              >
                <BarChart3 className="h-5 w-5 text-[#FACC15]" />
                <div>
                  <div className="text-sm font-bold text-[#F4F4F6]">
                    Stats & Past Games
                  </div>
                  <div className="text-xs text-[#A1A1AA]">
                    All-time leaderboards and history
                  </div>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="key-btn flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#222228] px-4 text-left hover:bg-[#2A2A32]"
              >
                <Settings className="h-5 w-5 text-[#C084FC]" />
                <div>
                  <div className="text-sm font-bold text-[#F4F4F6]">
                    Backup & Settings
                  </div>
                  <div className="text-xs text-[#A1A1AA]">
                    Export or import JSON backup
                  </div>
                </div>
              </button>

              <div className="pt-2 border-t border-white/8 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="key-btn flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#F97316]/30 bg-[#F97316]/12 px-4 text-sm font-bold text-[#FB923C] hover:bg-[#F97316]/20"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Scores (Restart Game)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(true)}
                  className="key-btn flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#141417] px-4 text-sm font-semibold text-[#D4D4DA] hover:bg-[#222228]"
                >
                  <Home className="h-4 w-4" />
                  New Game / Start Screen
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#A1A1AA] px-1">
                Reordering keeps the active turn with{" "}
                <span className="font-bold text-[#F4F4F6]">
                  {game.players.find((p) => p.id === game.currentTurnPlayerId)?.name}
                </span>
                .
              </p>
              <DraggablePlayerList
                compact
                players={game.players}
                lastWinnerNames={state.lastWinnerNames}
                currentTurnPlayerId={game.currentTurnPlayerId}
                onReorder={reorderGamePlayers}
                onUpdate={updateGamePlayer}
                onRemove={removeGamePlayer}
                onAdd={() => addGamePlayer(`Player ${game.players.length + 1}`)}
                confirmRemovalMessage={(p) =>
                  `Remove ${p.name} from the current game? Their logged turns remain in the history and you can undo right after.`
                }
              />
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset this game?"
        description="All turns and scores for the current game will be cleared back to 0. You can tap Undo right after if needed."
        confirmLabel="Reset Game"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetCurrentGame();
          setConfirmReset(false);
          onClose();
        }}
      />

      <ConfirmDialog
        open={confirmExit}
        title="Return to start screen?"
        description="This closes the current unfinished game without saving it to past games."
        confirmLabel="Leave Game"
        destructive
        onCancel={() => setConfirmExit(false)}
        onConfirm={() => {
          exitToSetup();
          setConfirmExit(false);
          onClose();
        }}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
