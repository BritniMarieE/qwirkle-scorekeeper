import {
  COLOR_ORDER,
  DEFAULT_PLAYERS,
  EMPTY_PENDING,
  SHAPE_ORDER,
  STORAGE_KEY,
  STORAGE_VERSION,
} from "./constants";
import type {
  ActiveGame,
  PastGame,
  PastGamePlayerResult,
  PersistedState,
  Player,
  PlayerStats,
  QwirkleColor,
  QwirkleShape,
  Turn,
} from "./types";

export function makeId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createInitialState(): PersistedState {
  return {
    version: STORAGE_VERSION,
    setupPlayers: DEFAULT_PLAYERS.map((p) => ({ ...p })),
    activeGame: null,
    pastGames: [],
    lastWinnerNames: [],
    settings: {
      muted: false,
    },
  };
}

function isValidColor(value: unknown): value is QwirkleColor {
  return typeof value === "string" && (COLOR_ORDER as string[]).includes(value);
}

function isValidShape(value: unknown): value is QwirkleShape {
  return typeof value === "string" && (SHAPE_ORDER as string[]).includes(value);
}

function sanitizePlayer(raw: unknown, idx: number): Player | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  if (!name) return null;
  return {
    id: typeof obj.id === "string" && obj.id ? obj.id : makeId("player"),
    name: name.slice(0, 24),
    color: isValidColor(obj.color) ? obj.color : COLOR_ORDER[idx % COLOR_ORDER.length],
    shape: isValidShape(obj.shape) ? obj.shape : SHAPE_ORDER[idx % SHAPE_ORDER.length],
  };
}

function migrateAndSanitize(raw: unknown): PersistedState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== "object") return fallback;

  const data = raw as Record<string, unknown>;
  // Future migrations can branch on `version` here without losing saved games.
  const version = typeof data.version === "number" ? data.version : 0;

  let setupPlayers = fallback.setupPlayers;
  if (Array.isArray(data.setupPlayers)) {
    const cleaned = data.setupPlayers
      .map((p, i) => sanitizePlayer(p, i))
      .filter((p): p is Player => p !== null);
    if (cleaned.length >= 2) {
      setupPlayers = cleaned.slice(0, 6);
    }
  }

  let activeGame: ActiveGame | null = null;
  if (data.activeGame && typeof data.activeGame === "object") {
    const g = data.activeGame as Record<string, unknown>;
    const players = Array.isArray(g.players)
      ? g.players
          .map((p, i) => sanitizePlayer(p, i))
          .filter((p): p is Player => p !== null)
      : [];
    if (players.length >= 2) {
      const currentTurnPlayerId =
        typeof g.currentTurnPlayerId === "string" &&
        players.some((p) => p.id === g.currentTurnPlayerId)
          ? g.currentTurnPlayerId
          : players[0].id;

      const pendingRaw =
        g.pending && typeof g.pending === "object"
          ? (g.pending as Record<string, unknown>)
          : {};

      const pending = {
        keypadDigits:
          typeof pendingRaw.keypadDigits === "string"
            ? pendingRaw.keypadDigits.replace(/\D/g, "").slice(0, 3)
            : "",
        qwirkleCount:
          typeof pendingRaw.qwirkleCount === "number" && pendingRaw.qwirkleCount > 0
            ? Math.floor(pendingRaw.qwirkleCount)
            : 0,
        lines: Array.isArray(pendingRaw.lines)
          ? pendingRaw.lines.filter(
              (n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0
            )
          : [],
        lineModeOpen: Boolean(pendingRaw.lineModeOpen),
        history: Array.isArray(pendingRaw.history)
          ? pendingRaw.history
          : EMPTY_PENDING.history,
      };

      activeGame = {
        id: typeof g.id === "string" ? g.id : makeId("game"),
        players,
        currentTurnPlayerId,
        round: typeof g.round === "number" && g.round >= 1 ? Math.floor(g.round) : 1,
        turnsTakenInRound: Array.isArray(g.turnsTakenInRound)
          ? g.turnsTakenInRound.filter((id): id is string => typeof id === "string")
          : [],
        turns: Array.isArray(g.turns) ? (g.turns as Turn[]) : [],
        pending,
        startedAt:
          typeof g.startedAt === "string" ? g.startedAt : new Date().toISOString(),
        status: g.status === "finished" ? "finished" : "active",
        finishedGameId:
          typeof g.finishedGameId === "string" ? g.finishedGameId : undefined,
      };
    }
  }

  const pastGames = Array.isArray(data.pastGames)
    ? (data.pastGames as PastGame[]).filter(
        (g) => g && typeof g === "object" && typeof g.id === "string" && Array.isArray(g.players)
      )
    : [];

  const lastWinnerNames = Array.isArray(data.lastWinnerNames)
    ? data.lastWinnerNames.filter((n): n is string => typeof n === "string")
    : pastGames[0]?.winnerNames ?? [];

  const settingsRaw =
    data.settings && typeof data.settings === "object"
      ? (data.settings as Record<string, unknown>)
      : {};

  void version;
  return {
    version: STORAGE_VERSION,
    setupPlayers,
    activeGame,
    pastGames,
    lastWinnerNames,
    settings: {
      muted: Boolean(settingsRaw.muted),
    },
  };
}

export function loadState(): PersistedState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return migrateAndSanitize(parsed);
  } catch {
    return createInitialState();
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  try {
    const payload: PersistedState = {
      ...state,
      version: STORAGE_VERSION,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function parseImportedBackup(jsonText: string): {
  ok: boolean;
  state?: PersistedState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "File does not contain valid backup JSON." };
    }
    const obj = parsed as Record<string, unknown>;
    if (
      !("pastGames" in obj) &&
      !("activeGame" in obj) &&
      !("setupPlayers" in obj)
    ) {
      return {
        ok: false,
        error: "This JSON file does not look like a Qwirkle Scorekeeper backup.",
      };
    }
    return { ok: true, state: migrateAndSanitize(parsed) };
  } catch {
    return { ok: false, error: "Could not parse JSON file." };
  }
}

export function computeScores(players: Player[], turns: Turn[]): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const p of players) {
    scores[p.id] = 0;
  }
  for (const t of turns) {
    scores[t.playerId] = (scores[t.playerId] ?? 0) + t.points;
  }
  return scores;
}

export function buildPastGameRecord(
  game: ActiveGame,
  allTurns: Turn[],
  finalRound: number
): PastGame {
  const scores = computeScores(game.players, allTurns);

  // Determine ranks with ties sharing rank
  const sortedScores = game.players
    .map((p) => scores[p.id] ?? 0)
    .sort((a, b) => b - a);
  const topScore = sortedScores[0] ?? 0;

  const playerResults: PastGamePlayerResult[] = game.players
    .map((p) => {
      const pTurns = allTurns.filter((t) => t.playerId === p.id);
      const score = scores[p.id] ?? 0;
      const rank = sortedScores.indexOf(score) + 1;
      const qwirkles = pTurns.reduce((sum, t) => sum + (t.qwirkleCount || 0), 0);
      const bestTurn = pTurns.reduce((max, t) => (t.points > max ? t.points : max), 0);
      const swaps = pTurns.filter((t) => t.kind === "swap").length;
      return {
        playerId: p.id,
        name: p.name,
        color: p.color,
        shape: p.shape,
        score,
        rank,
        qwirkles,
        bestTurn,
        turnsPlayed: pTurns.filter((t) => t.kind !== "end_bonus").length,
        swaps,
        isWinner: score === topScore,
      };
    })
    .sort((a, b) => a.rank - b.rank || b.score - a.score);

  const winners = playerResults.filter((r) => r.isWinner);
  const regularTurns = allTurns.filter((t) => t.kind !== "end_bonus");
  const totalPointsWithoutBonus = regularTurns.reduce((s, t) => s + t.points, 0);
  const totalQwirkles = allTurns.reduce((s, t) => s + (t.qwirkleCount || 0), 0);

  let highestTurn: PastGame["highestTurn"] = null;
  for (const t of allTurns) {
    if (t.points > 0 && (!highestTurn || t.points > highestTurn.points)) {
      highestTurn = {
        playerName: t.playerName,
        playerColor: t.playerColor,
        points: t.points,
        qwirkleCount: t.qwirkleCount || 0,
      };
    }
  }

  return {
    id: makeId("past"),
    playedAt: game.startedAt,
    finishedAt: new Date().toISOString(),
    rounds: finalRound,
    players: playerResults,
    turns: allTurns,
    winnerNames: winners.map((w) => w.name),
    winnerIds: winners.map((w) => w.playerId),
    totalQwirkles,
    highestTurn,
    avgPointsPerTurn:
      regularTurns.length > 0
        ? Math.round((totalPointsWithoutBonus / regularTurns.length) * 10) / 10
        : 0,
  };
}

export function computePlayerStats(pastGames: PastGame[]): PlayerStats[] {
  // Sort oldest -> newest to compute current win streak accurately
  const chronological = [...pastGames].sort(
    (a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime()
  );

  const map = new Map<
    string,
    {
      name: string;
      color: QwirkleColor;
      shape: QwirkleShape;
      gamesPlayed: number;
      wins: number;
      winStreak: number;
      totalScore: number;
      bestGameScore: number;
      bestSingleTurn: number;
      totalQwirkles: number;
    }
  >();

  for (const game of chronological) {
    for (const p of game.players) {
      const key = p.name.trim().toLowerCase();
      const existing = map.get(key) ?? {
        name: p.name,
        color: p.color,
        shape: p.shape,
        gamesPlayed: 0,
        wins: 0,
        winStreak: 0,
        totalScore: 0,
        bestGameScore: 0,
        bestSingleTurn: 0,
        totalQwirkles: 0,
      };

      existing.name = p.name;
      existing.color = p.color;
      existing.shape = p.shape;
      existing.gamesPlayed += 1;
      existing.totalScore += p.score;
      existing.bestGameScore = Math.max(existing.bestGameScore, p.score);
      existing.bestSingleTurn = Math.max(existing.bestSingleTurn, p.bestTurn || 0);
      existing.totalQwirkles += p.qwirkles || 0;

      if (p.isWinner) {
        existing.wins += 1;
        existing.winStreak += 1;
      } else {
        existing.winStreak = 0;
      }

      map.set(key, existing);
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      name: entry.name,
      color: entry.color,
      shape: entry.shape,
      gamesPlayed: entry.gamesPlayed,
      wins: entry.wins,
      winStreak: entry.winStreak,
      avgScore:
        entry.gamesPlayed > 0
          ? Math.round((entry.totalScore / entry.gamesPlayed) * 10) / 10
          : 0,
      bestGameScore: entry.bestGameScore,
      bestSingleTurn: entry.bestSingleTurn,
      totalQwirkles: entry.totalQwirkles,
    }))
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.avgScore - a.avgScore ||
        b.gamesPlayed - a.gamesPlayed
    );
}
