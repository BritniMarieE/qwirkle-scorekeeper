export type QwirkleColor =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "purple";

export type QwirkleShape =
  | "circle"
  | "diamond"
  | "square"
  | "clover"
  | "star4"
  | "starburst";

export interface Player {
  id: string;
  name: string;
  color: QwirkleColor;
  shape: QwirkleShape;
}

export type TurnKind = "score" | "swap" | "end_bonus";

export interface Turn {
  id: string;
  playerId: string;
  playerName: string; // snapshot for history resilience if player removed later
  playerColor: QwirkleColor;
  playerShape: QwirkleShape;
  points: number;
  kind: TurnKind;
  qwirkleCount: number; // 0, 1, 2, 3...
  lines?: number[]; // e.g. [4, 3] if + LINE was used
  round: number;
  createdAt: string;
  edited?: boolean;
}

export interface PendingEntry {
  keypadDigits: string; // digits entered via calculator keypad, e.g. "8" or "14"
  qwirkleCount: number; // number of stacked Qwirkles (+12 each)
  lines: number[]; // staged multi-line lengths from + LINE
  lineModeOpen: boolean;
  // History stack of pending actions so UNDO works naturally step-by-step before submit
  history: Array<
    | { type: "qwirkle" }
    | { type: "line"; value: number }
    | { type: "digit"; prevDigits: string }
  >;
}

export interface ActiveGame {
  id: string;
  players: Player[];
  currentTurnPlayerId: string;
  round: number;
  turnsTakenInRound: string[]; // player IDs who took a turn in current round
  turns: Turn[];
  pending: PendingEntry;
  startedAt: string;
  status: "active" | "finished";
  finishedGameId?: string;
}

export interface PastGamePlayerResult {
  playerId: string;
  name: string;
  color: QwirkleColor;
  shape: QwirkleShape;
  score: number;
  rank: number;
  qwirkles: number;
  bestTurn: number;
  turnsPlayed: number;
  swaps: number;
  isWinner: boolean;
}

export interface PastGame {
  id: string;
  playedAt: string;
  finishedAt: string;
  rounds: number;
  players: PastGamePlayerResult[];
  turns: Turn[];
  winnerNames: string[];
  winnerIds: string[];
  totalQwirkles: number;
  highestTurn: { playerName: string; playerColor: QwirkleColor; points: number; qwirkleCount: number } | null;
  avgPointsPerTurn: number;
  manual?: boolean;
}

export interface AppSettings {
  muted: boolean;
}

export interface PersistedState {
  version: number;
  setupPlayers: Player[];
  activeGame: ActiveGame | null;
  pastGames: PastGame[];
  lastWinnerNames: string[];
  settings: AppSettings;
}

export interface PlayerStats {
  name: string;
  color: QwirkleColor;
  shape: QwirkleShape;
  gamesPlayed: number;
  wins: number;
  winStreak: number;
  avgScore: number;
  bestGameScore: number;
  bestSingleTurn: number;
  totalQwirkles: number;
}
