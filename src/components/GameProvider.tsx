"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { soundEngine } from "@/lib/audio";
import {
  COLOR_ORDER,
  DEFAULT_PLAYERS,
  EMPTY_PENDING,
  END_GAME_BONUS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  QWIRKLE_BONUS,
  SHAPE_ORDER,
  getPendingTotal,
} from "@/lib/constants";
import {
  buildPastGameRecord,
  computeScores,
  createInitialState,
  loadState,
  makeId,
  saveState,
} from "@/lib/storage";
import type {
  ActiveGame,
  PastGame,
  PersistedState,
  Player,
  QwirkleColor,
  QwirkleShape,
  Turn,
} from "@/lib/types";
import { ConfettiOverlay, type CelebrationEvent } from "./ConfettiCanvas";
import { Toast, type ToastMessage } from "./Toast";

interface GameContextValue {
  hydrated: boolean;
  state: PersistedState;
  scores: Record<string, number>;
  activePlayer: Player | null;
  nextPlayer: Player | null;
  finishedGameRecord: PastGame | null;

  // Settings / backup
  toggleMute: () => void;
  importBackup: (next: PersistedState) => void;
  resetAllData: () => void;

  // Setup screen player actions
  addSetupPlayer: (name?: string) => void;
  updateSetupPlayer: (id: string, patch: Partial<Omit<Player, "id">>) => void;
  removeSetupPlayer: (id: string) => void;
  reorderSetupPlayers: (nextOrder: Player[]) => void;

  // Game lifecycle
  startNewGame: (playersOverride?: Player[]) => void;
  rematch: () => void;
  exitToSetup: () => void;
  resetCurrentGame: () => void;

  // Mid-game player management (preserves currentTurnPlayerId!)
  addGamePlayer: (name: string, color?: QwirkleColor, shape?: QwirkleShape) => void;
  updateGamePlayer: (id: string, patch: Partial<Omit<Player, "id">>) => void;
  removeGamePlayer: (id: string) => void;
  reorderGamePlayers: (nextOrder: Player[]) => void;
  setActiveTurn: (playerId: string) => void;

  // Pending score entry
  pressDigit: (digit: string) => void;
  pressBackspace: () => void;
  pressClearPending: () => void;
  addPendingQwirkle: () => void;
  removePendingQwirkle: () => void;
  toggleLineMode: () => void;
  addPendingLine: (length: number) => void;
  removePendingLineAt: (index: number) => void;

  // Submitting / editing / undoing turns
  submitPendingScore: () => void;
  submitSwapTurn: () => void;
  undoLastAction: () => void;
  editTurn: (
    turnId: string,
    patch: { points: number; qwirkleCount: number; kind: Turn["kind"] }
  ) => void;
  deleteTurn: (turnId: string) => void;

  // End game
  finishGame: (lastTilePlayerId: string | null, includeBonus: boolean) => void;
  undoFinishGame: () => void;

  // Past games (Stats page)
  deletePastGame: (id: string) => void;
  addManualPastGame: (game: PastGame) => void;

  // Feedback
  showToast: (text: string, action?: { label: string; onAction: () => void }) => void;
  triggerWinCelebration: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function pickUnusedColor(players: Player[]): QwirkleColor {
  const used = new Set(players.map((p) => p.color));
  return COLOR_ORDER.find((c) => !used.has(c)) ?? COLOR_ORDER[players.length % COLOR_ORDER.length];
}

function pickUnusedShape(players: Player[]): QwirkleShape {
  const used = new Set(players.map((p) => p.shape));
  return SHAPE_ORDER.find((s) => !used.has(s)) ?? SHAPE_ORDER[players.length % SHAPE_ORDER.length];
}

function computeRoundState(
  players: Player[],
  turnsTakenInRound: string[],
  justPlayedPlayerId: string,
  currentRound: number
): { round: number; turnsTakenInRound: string[] } {
  const validIds = new Set(players.map((p) => p.id));
  const taken = new Set(turnsTakenInRound.filter((id) => validIds.has(id)));
  taken.add(justPlayedPlayerId);
  if (players.length > 0 && players.every((p) => taken.has(p.id))) {
    return { round: currentRound + 1, turnsTakenInRound: [] };
  }
  return { round: currentRound, turnsTakenInRound: Array.from(taken) };
}

function getNextPlayerInOrder(players: Player[], currentId: string): Player | null {
  if (players.length === 0) return null;
  const idx = players.findIndex((p) => p.id === currentId);
  if (idx === -1) return players[0];
  return players[(idx + 1) % players.length];
}

/** Recomputes round numbers & turnsTakenInRound deterministically from turns array */
function recomputeTurnRounds(players: Player[], turns: Turn[]) {
  const validIds = new Set(players.map((p) => p.id));
  let round = 1;
  let taken = new Set<string>();
  const updatedTurns = turns.map((t) => {
    const turnRound = round;
    if (t.kind !== "end_bonus" && validIds.has(t.playerId)) {
      taken.add(t.playerId);
      if (players.length > 0 && players.every((p) => taken.has(p.id))) {
        round += 1;
        taken = new Set<string>();
      }
    }
    return t.round === turnRound ? t : { ...t, round: turnRound };
  });
  return {
    turns: updatedTurns,
    round,
    turnsTakenInRound: Array.from(taken),
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const stateRef = useRef<PersistedState>(state);
  const [hydrated, setHydrated] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const eventIdRef = useRef(1);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Hydrate once on mount from localStorage
  useEffect(() => {
    const loaded = loadState();
    stateRef.current = loaded;
    soundEngine.setMuted(loaded.settings.muted);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loaded);
    setHydrated(true);
  }, []);

  // Persist every change after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveState(state);
    soundEngine.setMuted(state.settings.muted);
  }, [state, hydrated]);

  const showToast = useCallback(
    (text: string, action?: { label: string; onAction: () => void }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = eventIdRef.current++;
      setToast({
        id,
        text,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, action ? 4800 : 2800);
    },
    []
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const clearCelebration = useCallback((id: number) => {
    setCelebration((prev) => (prev?.id === id ? null : prev));
  }, []);

  const triggerWinCelebration = useCallback(() => {
    setCelebration({
      id: eventIdRef.current++,
      kind: "win",
      multiplier: 1,
    });
  }, []);

  // Settings
  const toggleMute = useCallback(() => {
    const muted = !stateRef.current.settings.muted;
    soundEngine.setMuted(muted);
    if (!muted) soundEngine.playTap();
    setState((prev) => ({ ...prev, settings: { ...prev.settings, muted } }));
  }, []);

  const importBackup = useCallback(
    (next: PersistedState) => {
      stateRef.current = next;
      setState(next);
      showToast("Backup restored successfully");
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = createInitialState();
    stateRef.current = fresh;
    setState(fresh);
    showToast("All saved data cleared");
  }, [showToast]);

  // Setup players
  const addSetupPlayer = useCallback((name?: string) => {
    if (stateRef.current.setupPlayers.length >= MAX_PLAYERS) return;
    soundEngine.playTap();
    setState((prev) => {
      if (prev.setupPlayers.length >= MAX_PLAYERS) return prev;
      const newPlayer: Player = {
        id: makeId("player"),
        name: (name?.trim() || `Player ${prev.setupPlayers.length + 1}`).slice(0, 24),
        color: pickUnusedColor(prev.setupPlayers),
        shape: pickUnusedShape(prev.setupPlayers),
      };
      return { ...prev, setupPlayers: [...prev.setupPlayers, newPlayer] };
    });
  }, []);

  const updateSetupPlayer = useCallback(
    (id: string, patch: Partial<Omit<Player, "id">>) => {
      setState((prev) => ({
        ...prev,
        setupPlayers: prev.setupPlayers.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
    },
    []
  );

  const removeSetupPlayer = useCallback(
    (id: string) => {
      const current = stateRef.current.setupPlayers;
      if (current.length <= MIN_PLAYERS) return;
      const removed = current.find((p) => p.id === id);
      const removedIdx = current.findIndex((p) => p.id === id);
      if (!removed) return;
      setState((prev) => ({
        ...prev,
        setupPlayers: prev.setupPlayers.filter((p) => p.id !== id),
      }));
      showToast(`Removed ${removed.name}`, {
        label: "Undo",
        onAction: () => {
          setState((curr) => {
            if (curr.setupPlayers.length >= MAX_PLAYERS) return curr;
            if (curr.setupPlayers.some((p) => p.id === removed.id)) return curr;
            const copy = [...curr.setupPlayers];
            copy.splice(Math.min(removedIdx, copy.length), 0, removed);
            return { ...curr, setupPlayers: copy };
          });
        },
      });
    },
    [showToast]
  );

  const reorderSetupPlayers = useCallback((nextOrder: Player[]) => {
    setState((prev) => ({ ...prev, setupPlayers: nextOrder }));
  }, []);

  // Game lifecycle
  const startNewGame = useCallback((playersOverride?: Player[]) => {
    setState((prev) => {
      const source = (playersOverride ?? prev.setupPlayers).map((p, idx) => ({
        ...p,
        name: p.name.trim() || DEFAULT_PLAYERS[idx]?.name || `Player ${idx + 1}`,
      }));
      if (source.length < MIN_PLAYERS) return prev;
      soundEngine.playAddScore();
      const game: ActiveGame = {
        id: makeId("game"),
        players: source,
        currentTurnPlayerId: source[0].id,
        round: 1,
        turnsTakenInRound: [],
        turns: [],
        pending: { ...EMPTY_PENDING },
        startedAt: new Date().toISOString(),
        status: "active",
      };
      return { ...prev, setupPlayers: source, activeGame: game };
    });
  }, []);

  const rematch = useCallback(() => {
    setState((prev) => {
      const source = prev.activeGame?.players ?? prev.setupPlayers;
      if (source.length < MIN_PLAYERS) return prev;
      soundEngine.playAddScore();
      const game: ActiveGame = {
        id: makeId("game"),
        players: source.map((p) => ({ ...p })),
        currentTurnPlayerId: source[0].id,
        round: 1,
        turnsTakenInRound: [],
        turns: [],
        pending: { ...EMPTY_PENDING },
        startedAt: new Date().toISOString(),
        status: "active",
      };
      return { ...prev, setupPlayers: source.map((p) => ({ ...p })), activeGame: game };
    });
    showToast("Rematch started!");
  }, [showToast]);

  const exitToSetup = useCallback(() => {
    setState((prev) => ({
      ...prev,
      setupPlayers: prev.activeGame
        ? prev.activeGame.players.map((p) => ({ ...p }))
        : prev.setupPlayers,
      activeGame: null,
    }));
  }, []);

  const resetCurrentGame = useCallback(() => {
    setState((prev) => {
      if (!prev.activeGame) return prev;
      const previousGame = prev.activeGame;
      const players = previousGame.players;
      soundEngine.playUndo();
      showToast("Game reset", {
        label: "Undo",
        onAction: () => {
          setState((curr) => ({ ...curr, activeGame: previousGame }));
        },
      });
      return {
        ...prev,
        activeGame: {
          id: makeId("game"),
          players,
          currentTurnPlayerId: players[0].id,
          round: 1,
          turnsTakenInRound: [],
          turns: [],
          pending: { ...EMPTY_PENDING },
          startedAt: new Date().toISOString(),
          status: "active",
        },
      };
    });
  }, [showToast]);

  // Mid-game player management
  const addGamePlayer = useCallback(
    (name: string, color?: QwirkleColor, shape?: QwirkleShape) => {
      const trimmed = name.trim().slice(0, 24);
      if (!trimmed) return;
      setState((prev) => {
        const g = prev.activeGame;
        if (!g || g.players.length >= MAX_PLAYERS) return prev;
        const newPlayer: Player = {
          id: makeId("player"),
          name: trimmed,
          color: color ?? pickUnusedColor(g.players),
          shape: shape ?? pickUnusedShape(g.players),
        };
        const nextPlayers = [...g.players, newPlayer];
        soundEngine.playTap();
        return {
          ...prev,
          setupPlayers: nextPlayers.map((p) => ({ ...p })),
          activeGame: {
            ...g,
            players: nextPlayers,
          },
        };
      });
    },
    []
  );

  const updateGamePlayer = useCallback(
    (id: string, patch: Partial<Omit<Player, "id">>) => {
      setState((prev) => {
        const g = prev.activeGame;
        if (!g) return prev;
        const nextPlayers = g.players.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        );
        return {
          ...prev,
          setupPlayers: nextPlayers.map((p) => ({ ...p })),
          activeGame: {
            ...g,
            players: nextPlayers,
            turns: g.turns.map((t) =>
              t.playerId === id
                ? {
                    ...t,
                    playerName: patch.name ?? t.playerName,
                    playerColor: patch.color ?? t.playerColor,
                    playerShape: patch.shape ?? t.playerShape,
                  }
                : t
            ),
          },
        };
      });
    },
    []
  );

  const removeGamePlayer = useCallback(
    (id: string) => {
      setState((prev) => {
        const g = prev.activeGame;
        if (!g || g.players.length <= MIN_PLAYERS) return prev;
        const removed = g.players.find((p) => p.id === id);
        if (!removed) return prev;
        const idx = g.players.findIndex((p) => p.id === id);
        const nextPlayers = g.players.filter((p) => p.id !== id);
        const nextCurrentId =
          g.currentTurnPlayerId === id
            ? nextPlayers[idx % nextPlayers.length].id
            : g.currentTurnPlayerId;
        const nextTaken = g.turnsTakenInRound.filter((pid) => pid !== id);
        soundEngine.playUndo();
        showToast(`Removed ${removed.name}`, {
          label: "Undo",
          onAction: () => {
            setState((curr) => ({ ...curr, activeGame: g }));
          },
        });
        return {
          ...prev,
          setupPlayers: nextPlayers.map((p) => ({ ...p })),
          activeGame: {
            ...g,
            players: nextPlayers,
            currentTurnPlayerId: nextCurrentId,
            turnsTakenInRound: nextTaken,
            pending: g.currentTurnPlayerId === id ? { ...EMPTY_PENDING } : g.pending,
          },
        };
      });
    },
    [showToast]
  );

  const reorderGamePlayers = useCallback((nextOrder: Player[]) => {
    setState((prev) => {
      const g = prev.activeGame;
      if (!g) return prev;
      // Preserve currentTurnPlayerId so current turn stays with the exact same person!
      return {
        ...prev,
        setupPlayers: nextOrder.map((p) => ({ ...p })),
        activeGame: {
          ...g,
          players: nextOrder,
        },
      };
    });
  }, []);

  const setActiveTurn = useCallback(
    (playerId: string) => {
      setState((prev) => {
        const g = prev.activeGame;
        if (!g || g.status !== "active") return prev;
        if (g.currentTurnPlayerId === playerId) return prev;
        const target = g.players.find((p) => p.id === playerId);
        if (!target) return prev;
        soundEngine.playTurnSwitch();
        showToast(`Turn set to ${target.name}`);
        return {
          ...prev,
          activeGame: {
            ...g,
            currentTurnPlayerId: playerId,
          },
        };
      });
    },
    [showToast]
  );

  // Pending entry controls
  const pressDigit = useCallback((digit: string) => {
    if (!/^[0-9]$/.test(digit)) return;
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      const cur = g.pending.keypadDigits;
      // Prevent leading zeros like "00" or >3 digits
      if (cur.length >= 3) return prev;
      const nextDigits = cur === "0" ? digit : cur === "" && digit === "0" ? "0" : cur + digit;
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: {
            ...g.pending,
            keypadDigits: nextDigits,
            history: [...g.pending.history, { type: "digit", prevDigits: cur }],
          },
        },
      };
    });
  }, []);

  const pressBackspace = useCallback(() => {
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      if (g.pending.keypadDigits.length > 0) {
        const nextDigits = g.pending.keypadDigits.slice(0, -1);
        return {
          ...prev,
          activeGame: {
            ...g,
            pending: {
              ...g.pending,
              keypadDigits: nextDigits,
              history: g.pending.history.slice(0, -1),
            },
          },
        };
      }
      if (g.pending.lines.length > 0) {
        return {
          ...prev,
          activeGame: {
            ...g,
            pending: {
              ...g.pending,
              lines: g.pending.lines.slice(0, -1),
            },
          },
        };
      }
      if (g.pending.qwirkleCount > 0) {
        return {
          ...prev,
          activeGame: {
            ...g,
            pending: {
              ...g.pending,
              qwirkleCount: g.pending.qwirkleCount - 1,
            },
          },
        };
      }
      return prev;
    });
  }, []);

  const pressClearPending = useCallback(() => {
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: { ...EMPTY_PENDING },
        },
      };
    });
  }, []);

  const addPendingQwirkle = useCallback(() => {
    const g = stateRef.current.activeGame;
    if (!g || g.status !== "active") return;
    const player = g.players.find((p) => p.id === g.currentTurnPlayerId);
    if (!player) return;
    const nextCount = g.pending.qwirkleCount + 1;
    soundEngine.playQwirkle(nextCount);
    setCelebration({
      id: eventIdRef.current++,
      kind: "qwirkle",
      multiplier: nextCount,
      playerName: player.name,
      playerColor: player.color,
      playerShape: player.shape,
    });
    setState((prev) => {
      const curr = prev.activeGame;
      if (!curr || curr.status !== "active") return prev;
      return {
        ...prev,
        activeGame: {
          ...curr,
          pending: {
            ...curr.pending,
            qwirkleCount: curr.pending.qwirkleCount + 1,
            history: [...curr.pending.history, { type: "qwirkle" }],
          },
        },
      };
    });
  }, []);

  const removePendingQwirkle = useCallback(() => {
    soundEngine.playUndo();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.pending.qwirkleCount <= 0) return prev;
      const nextHistory = [...g.pending.history];
      for (let i = nextHistory.length - 1; i >= 0; i--) {
        if (nextHistory[i].type === "qwirkle") {
          nextHistory.splice(i, 1);
          break;
        }
      }
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: {
            ...g.pending,
            qwirkleCount: g.pending.qwirkleCount - 1,
            history: nextHistory,
          },
        },
      };
    });
  }, []);

  const toggleLineMode = useCallback(() => {
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: {
            ...g.pending,
            lineModeOpen: !g.pending.lineModeOpen,
          },
        },
      };
    });
  }, []);

  const addPendingLine = useCallback((length: number) => {
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: {
            ...g.pending,
            lines: [...g.pending.lines, length],
            history: [...g.pending.history, { type: "line", value: length }],
          },
        },
      };
    });
  }, []);

  const removePendingLineAt = useCallback((index: number) => {
    soundEngine.playTap();
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      return {
        ...prev,
        activeGame: {
          ...g,
          pending: {
            ...g.pending,
            lines: g.pending.lines.filter((_, i) => i !== index),
          },
        },
      };
    });
  }, []);

  // Turn submission & editing
  const submitPendingScore = useCallback(() => {
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      const total = getPendingTotal(g.pending);
      if (total <= 0) return prev;
      const player = g.players.find((p) => p.id === g.currentTurnPlayerId);
      if (!player) return prev;

      const lines =
        g.pending.lines.length > 0 ? [...g.pending.lines] : undefined;

      const turn: Turn = {
        id: makeId("turn"),
        playerId: player.id,
        playerName: player.name,
        playerColor: player.color,
        playerShape: player.shape,
        points: total,
        kind: "score",
        qwirkleCount: g.pending.qwirkleCount,
        lines,
        round: g.round,
        createdAt: new Date().toISOString(),
      };

      const { round, turnsTakenInRound } = computeRoundState(
        g.players,
        g.turnsTakenInRound,
        player.id,
        g.round
      );
      const nextPlayer = getNextPlayerInOrder(g.players, player.id) ?? player;
      soundEngine.playAddScore();

      return {
        ...prev,
        activeGame: {
          ...g,
          turns: [...g.turns, turn],
          round,
          turnsTakenInRound,
          currentTurnPlayerId: nextPlayer.id,
          pending: { ...EMPTY_PENDING },
        },
      };
    });
  }, []);

  const submitSwapTurn = useCallback(() => {
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "active") return prev;
      const player = g.players.find((p) => p.id === g.currentTurnPlayerId);
      if (!player) return prev;

      const turn: Turn = {
        id: makeId("turn"),
        playerId: player.id,
        playerName: player.name,
        playerColor: player.color,
        playerShape: player.shape,
        points: 0,
        kind: "swap",
        qwirkleCount: 0,
        round: g.round,
        createdAt: new Date().toISOString(),
      };

      const { round, turnsTakenInRound } = computeRoundState(
        g.players,
        g.turnsTakenInRound,
        player.id,
        g.round
      );
      const nextPlayer = getNextPlayerInOrder(g.players, player.id) ?? player;
      soundEngine.playSwap();

      return {
        ...prev,
        activeGame: {
          ...g,
          turns: [...g.turns, turn],
          round,
          turnsTakenInRound,
          currentTurnPlayerId: nextPlayer.id,
          pending: { ...EMPTY_PENDING },
        },
      };
    });
  }, []);

  const undoLastAction = useCallback(() => {
    const g = stateRef.current.activeGame;
    if (!g || g.status !== "active") return;
    const p = g.pending;
    if (p.qwirkleCount > 0 || p.lines.length > 0 || p.keypadDigits.length > 0) {
      soundEngine.playUndo();
      setState((prev) => {
        const curr = prev.activeGame;
        if (!curr || curr.status !== "active") return prev;
        const cp = curr.pending;
        const history = [...cp.history];
        const last = history.pop();
        if (last?.type === "qwirkle" && cp.qwirkleCount > 0) {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, qwirkleCount: cp.qwirkleCount - 1, history },
            },
          };
        }
        if (last?.type === "line" && cp.lines.length > 0) {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, lines: cp.lines.slice(0, -1), history },
            },
          };
        }
        if (last?.type === "digit") {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, keypadDigits: last.prevDigits, history },
            },
          };
        }
        if (cp.keypadDigits.length > 0) {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, keypadDigits: cp.keypadDigits.slice(0, -1) },
            },
          };
        }
        if (cp.lines.length > 0) {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, lines: cp.lines.slice(0, -1) },
            },
          };
        }
        if (cp.qwirkleCount > 0) {
          return {
            ...prev,
            activeGame: {
              ...curr,
              pending: { ...cp, qwirkleCount: cp.qwirkleCount - 1 },
            },
          };
        }
        return prev;
      });
      return;
    }

    if (g.turns.length === 0) return;
    const lastTurn = g.turns[g.turns.length - 1];
    soundEngine.playUndo();
    showToast(`Undid ${lastTurn.playerName}'s turn (+${lastTurn.points})`);
    setState((prev) => {
      const curr = prev.activeGame;
      if (!curr || curr.status !== "active" || curr.turns.length === 0) return prev;
      const lt = curr.turns[curr.turns.length - 1];
      const remaining = curr.turns.slice(0, -1);
      const recomputed = recomputeTurnRounds(curr.players, remaining);
      const restoredPlayerId = curr.players.some((pl) => pl.id === lt.playerId)
        ? lt.playerId
        : curr.currentTurnPlayerId;
      return {
        ...prev,
        activeGame: {
          ...curr,
          turns: recomputed.turns,
          round: recomputed.round,
          turnsTakenInRound: recomputed.turnsTakenInRound,
          currentTurnPlayerId: restoredPlayerId,
          pending: { ...EMPTY_PENDING },
        },
      };
    });
  }, [showToast]);

  const editTurn = useCallback(
    (
      turnId: string,
      patch: { points: number; qwirkleCount: number; kind: Turn["kind"] }
    ) => {
      const g = stateRef.current.activeGame;
      if (!g) return;
      const target = g.turns.find((t) => t.id === turnId);
      if (!target) return;
      soundEngine.playTap();
      showToast(`Updated ${target.playerName}'s turn`);
      setState((prev) => {
        const curr = prev.activeGame;
        if (!curr) return prev;
        return {
          ...prev,
          activeGame: {
            ...curr,
            turns: curr.turns.map((t) =>
              t.id === turnId
                ? {
                    ...t,
                    points: patch.kind === "swap" ? 0 : Math.max(0, patch.points),
                    qwirkleCount:
                      patch.kind === "swap" ? 0 : Math.max(0, patch.qwirkleCount),
                    kind: patch.kind,
                    edited: true,
                  }
                : t
            ),
          },
        };
      });
    },
    [showToast]
  );

  const deleteTurn = useCallback(
    (turnId: string) => {
      const g = stateRef.current.activeGame;
      if (!g) return;
      const targetIdx = g.turns.findIndex((t) => t.id === turnId);
      if (targetIdx === -1) return;
      const target = g.turns[targetIdx];
      const prevTurns = g.turns;
      soundEngine.playUndo();
      setState((prev) => {
        const curr = prev.activeGame;
        if (!curr) return prev;
        const idx = curr.turns.findIndex((t) => t.id === turnId);
        if (idx === -1) return prev;
        const remaining = curr.turns.filter((t) => t.id !== turnId);
        const recomputed = recomputeTurnRounds(curr.players, remaining);
        const restoreTurnPlayer =
          idx === curr.turns.length - 1 &&
          curr.players.some((pl) => pl.id === curr.turns[idx].playerId)
            ? curr.turns[idx].playerId
            : curr.currentTurnPlayerId;
        return {
          ...prev,
          activeGame: {
            ...curr,
            turns: recomputed.turns,
            round: recomputed.round,
            turnsTakenInRound: recomputed.turnsTakenInRound,
            currentTurnPlayerId: restoreTurnPlayer,
          },
        };
      });
      showToast(`Removed ${target.playerName}'s turn`, {
        label: "Undo",
        onAction: () => {
          setState((curr) => {
            if (!curr.activeGame) return curr;
            const restored = recomputeTurnRounds(curr.activeGame.players, prevTurns);
            return {
              ...curr,
              activeGame: {
                ...curr.activeGame,
                turns: restored.turns,
                round: restored.round,
                turnsTakenInRound: restored.turnsTakenInRound,
              },
            };
          });
        },
      });
    },
    [showToast]
  );

  // Finish game & undo finish
  const finishGame = useCallback(
    (lastTilePlayerId: string | null, includeBonus: boolean) => {
      const g = stateRef.current.activeGame;
      if (!g || g.status === "finished") return;

      const allTurns = [...g.turns];
      if (includeBonus && lastTilePlayerId) {
        const bonusPlayer = g.players.find((p) => p.id === lastTilePlayerId);
        if (bonusPlayer) {
          allTurns.push({
            id: makeId("turn"),
            playerId: bonusPlayer.id,
            playerName: bonusPlayer.name,
            playerColor: bonusPlayer.color,
            playerShape: bonusPlayer.shape,
            points: END_GAME_BONUS,
            kind: "end_bonus",
            qwirkleCount: 0,
            round: g.round,
            createdAt: new Date().toISOString(),
          });
        }
      }

      const record = buildPastGameRecord(g, allTurns, g.round);
      soundEngine.playGameWin();
      setCelebration({
        id: eventIdRef.current++,
        kind: "win",
        multiplier: 1,
      });

      setState((prev) => {
        const curr = prev.activeGame;
        if (!curr || curr.status === "finished") return prev;
        return {
          ...prev,
          pastGames: [record, ...prev.pastGames],
          lastWinnerNames: record.winnerNames,
          activeGame: {
            ...curr,
            turns: allTurns,
            pending: { ...EMPTY_PENDING },
            status: "finished",
            finishedGameId: record.id,
          },
        };
      });
    },
    []
  );

  const undoFinishGame = useCallback(() => {
    setState((prev) => {
      const g = prev.activeGame;
      if (!g || g.status !== "finished") return prev;
      const nextPast = g.finishedGameId
        ? prev.pastGames.filter((pg) => pg.id !== g.finishedGameId)
        : prev.pastGames;
      const nextTurns = g.turns.filter((t) => t.kind !== "end_bonus");
      soundEngine.playUndo();
      return {
        ...prev,
        pastGames: nextPast,
        lastWinnerNames: nextPast[0]?.winnerNames ?? [],
        activeGame: {
          ...g,
          turns: nextTurns,
          status: "active",
          finishedGameId: undefined,
        },
      };
    });
  }, []);

  // Past games
  const deletePastGame = useCallback(
    (id: string) => {
      setState((prev) => {
        const idx = prev.pastGames.findIndex((g) => g.id === id);
        if (idx === -1) return prev;
        const removed = prev.pastGames[idx];
        const nextPast = prev.pastGames.filter((g) => g.id !== id);
        soundEngine.playUndo();
        showToast("Deleted past game", {
          label: "Undo",
          onAction: () => {
            setState((curr) => {
              if (curr.pastGames.some((g) => g.id === removed.id)) return curr;
              const copy = [...curr.pastGames];
              copy.splice(Math.min(idx, copy.length), 0, removed);
              return {
                ...curr,
                pastGames: copy,
                lastWinnerNames: copy[0]?.winnerNames ?? [],
              };
            });
          },
        });
        return {
          ...prev,
          pastGames: nextPast,
          lastWinnerNames: nextPast[0]?.winnerNames ?? [],
        };
      });
    },
    [showToast]
  );

  const addManualPastGame = useCallback(
    (game: PastGame) => {
      setState((prev) => {
        const nextPast = [game, ...prev.pastGames].sort(
          (a, b) =>
            new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime()
        );
        soundEngine.playAddScore();
        showToast("Past game added to history");
        return {
          ...prev,
          pastGames: nextPast,
          lastWinnerNames: nextPast[0]?.winnerNames ?? [],
        };
      });
    },
    [showToast]
  );

  const scores = useMemo(() => {
    if (!state.activeGame) return {};
    return computeScores(state.activeGame.players, state.activeGame.turns);
  }, [state.activeGame]);

  const activePlayer = useMemo(() => {
    const g = state.activeGame;
    if (!g) return null;
    return g.players.find((p) => p.id === g.currentTurnPlayerId) ?? g.players[0] ?? null;
  }, [state.activeGame]);

  const nextPlayer = useMemo(() => {
    const g = state.activeGame;
    if (!g || !activePlayer) return null;
    return getNextPlayerInOrder(g.players, activePlayer.id);
  }, [state.activeGame, activePlayer]);

  const finishedGameRecord = useMemo(() => {
    const g = state.activeGame;
    if (!g || g.status !== "finished" || !g.finishedGameId) return null;
    return state.pastGames.find((pg) => pg.id === g.finishedGameId) ?? null;
  }, [state.activeGame, state.pastGames]);

  // Also ensure unused QWIRKLE_BONUS lint stays clean if needed
  void QWIRKLE_BONUS;

  const value: GameContextValue = {
    hydrated,
    state,
    scores,
    activePlayer,
    nextPlayer,
    finishedGameRecord,
    toggleMute,
    importBackup,
    resetAllData,
    addSetupPlayer,
    updateSetupPlayer,
    removeSetupPlayer,
    reorderSetupPlayers,
    startNewGame,
    rematch,
    exitToSetup,
    resetCurrentGame,
    addGamePlayer,
    updateGamePlayer,
    removeGamePlayer,
    reorderGamePlayers,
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
    undoFinishGame,
    deletePastGame,
    addManualPastGame,
    showToast,
    triggerWinCelebration,
  };

  return (
    <GameContext.Provider value={value}>
      {children}
      <ConfettiOverlay celebration={celebration} onClear={clearCelebration} />
      <Toast toast={toast} onDismiss={dismissToast} />
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used inside GameProvider");
  }
  return ctx;
}
