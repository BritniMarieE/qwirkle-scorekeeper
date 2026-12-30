"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { parseImportedBackup } from "@/lib/storage";
import type { PersistedState } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { useGame } from "./GameProvider";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { state, toggleMute, importBackup, resetAllData, showToast } = useGame();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importCandidate, setImportCandidate] = useState<PersistedState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `qwirkle-scorekeeper-backup-${date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseImportedBackup(text);
      if (!result.ok || !result.state) {
        setImportError(result.error ?? "Invalid backup file.");
      } else {
        setImportCandidate(result.state);
      }
    } catch {
      setImportError("Could not read selected file.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-md rounded-t-3xl border border-white/12 bg-[#1A1A1E] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2
            id="settings-modal-title"
            className="text-lg font-bold tracking-tight text-[#F4F4F6]"
          >
            Settings & Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/10 hover:text-[#F4F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {/* Sound toggle */}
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
              <div>
                <div className="text-sm font-semibold text-[#F4F4F6]">
                  Sound Effects
                </div>
                <div className="text-xs text-[#A1A1AA]">
                  {state.settings.muted
                    ? "Muted (synthesized tones off)"
                    : "On (WebAudio fanfare & subtle clicks)"}
                </div>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                state.settings.muted
                  ? "bg-white/10 text-[#A1A1AA]"
                  : "bg-[#22C55E]/20 text-[#4ADE80]"
              }`}
            >
              {state.settings.muted ? "OFF" : "ON"}
            </span>
          </button>

          {/* Backup summary */}
          <div className="rounded-2xl border border-white/8 bg-[#141417] p-3.5 text-xs text-[#A1A1AA]">
            Saved on this device:{" "}
            <span className="font-semibold text-[#F4F4F6] tabular-nums">
              {state.pastGames.length}
            </span>{" "}
            past {state.pastGames.length === 1 ? "game" : "games"}
            {state.activeGame ? " · 1 game in progress" : ""}. Data is versioned
            locally so updates keep your history safe.
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="key-btn flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#222228] px-3 text-sm font-semibold text-[#F4F4F6] hover:bg-[#2A2A32]"
            >
              <Download className="h-4 w-4 text-[#60A5FA]" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="key-btn flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#222228] px-3 text-sm font-semibold text-[#F4F4F6] hover:bg-[#2A2A32]"
            >
              <Upload className="h-4 w-4 text-[#FB923C]" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {importError && (
            <div className="rounded-xl border border-[#F05252]/40 bg-[#F05252]/12 px-3 py-2 text-xs font-medium text-[#FF7878]">
              {importError}
            </div>
          )}

          <button
            type="button"
            onClick={() => setConfirmResetAll(true)}
            className="key-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#F05252]/25 bg-[#F05252]/10 px-4 text-sm font-semibold text-[#FF7878] hover:bg-[#F05252]/18"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Saved Data
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="key-btn mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F4F6] text-sm font-bold text-[#121214] hover:bg-white"
        >
          <RotateCcw className="h-4 w-4 hidden" />
          Done
        </button>
      </div>

      <ConfirmDialog
        open={importCandidate !== null}
        title="Restore backup?"
        description={`This will replace current data with ${
          importCandidate?.pastGames.length ?? 0
        } past games and ${
          importCandidate?.activeGame ? "1 active game" : "no active game"
        }.`}
        confirmLabel="Restore Backup"
        onCancel={() => setImportCandidate(null)}
        onConfirm={() => {
          if (importCandidate) {
            importBackup(importCandidate);
            setImportCandidate(null);
            onClose();
          }
        }}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title="Clear all saved data?"
        description="This permanently deletes all past games, stats, custom player settings, and any active game on this device. Consider exporting a JSON backup first."
        confirmLabel="Clear Everything"
        destructive
        onCancel={() => setConfirmResetAll(false)}
        onConfirm={() => {
          resetAllData();
          setConfirmResetAll(false);
          onClose();
        }}
      />
    </div>
  );
}
