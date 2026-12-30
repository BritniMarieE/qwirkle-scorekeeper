"use client";

import { ActiveGame } from "@/components/ActiveGame";
import { useGame } from "@/components/GameProvider";
import { PodiumView } from "@/components/PodiumView";
import { QwirkleShapeIcon } from "@/components/QwirkleShape";
import { SetupScreen } from "@/components/SetupScreen";
import { QWIRKLE_COLORS } from "@/lib/constants";

export default function HomePage() {
  const { hydrated, state } = useGame();

  // Matte charcoal loading state matching theme (zero white flash)
  if (!hydrated) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#121214] text-[#A1A1AA]">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl border border-white/10 bg-[#1A1A1E]">
          <QwirkleShapeIcon
            shape="starburst"
            color={QWIRKLE_COLORS.orange.hex}
            size={30}
          />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#8B8B95]">
          Qwirkle Scorekeeper
        </span>
      </main>
    );
  }

  if (!state.activeGame) {
    return <SetupScreen />;
  }

  if (state.activeGame.status === "finished") {
    return <PodiumView />;
  }

  return <ActiveGame />;
}
