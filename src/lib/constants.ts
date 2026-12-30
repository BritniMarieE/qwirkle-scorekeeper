import type { PendingEntry, Player, QwirkleColor, QwirkleShape } from "./types";

export const STORAGE_KEY = "qwirkle-scorekeeper:v1";
export const STORAGE_VERSION = 1;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const QWIRKLE_BONUS = 12;
export const END_GAME_BONUS = 6;

export interface QwirkleColorMeta {
  id: QwirkleColor;
  label: string;
  /** Primary vibrant tile color */
  hex: string;
  /** High-contrast text color guaranteed >= 4.5:1 on #121214 / #1A1A1E */
  textHex: string;
  /** Text color when placed directly on a solid `hex` button/badge (>= 4.5:1) */
  onHexText: string;
  /** Soft background tint for subtle active cards / chips */
  softBg: string;
  /** Border glow rgba */
  borderRgba: string;
  /** Screen ambient glow rgba */
  glowRgba: string;
}

export const QWIRKLE_COLORS: Record<QwirkleColor, QwirkleColorMeta> = {
  red: {
    id: "red",
    label: "Red",
    hex: "#F05252",
    textHex: "#FF7878",
    onHexText: "#121214",
    softBg: "rgba(240, 82, 82, 0.14)",
    borderRgba: "rgba(240, 82, 82, 0.65)",
    glowRgba: "rgba(240, 82, 82, 0.16)",
  },
  orange: {
    id: "orange",
    label: "Orange",
    hex: "#F97316",
    textHex: "#FB923C",
    onHexText: "#121214",
    softBg: "rgba(249, 115, 22, 0.14)",
    borderRgba: "rgba(249, 115, 22, 0.65)",
    glowRgba: "rgba(249, 115, 22, 0.15)",
  },
  yellow: {
    id: "yellow",
    label: "Yellow",
    hex: "#EAB308",
    textHex: "#FACC15",
    onHexText: "#121214",
    softBg: "rgba(234, 179, 8, 0.14)",
    borderRgba: "rgba(234, 179, 8, 0.65)",
    glowRgba: "rgba(234, 179, 8, 0.13)",
  },
  green: {
    id: "green",
    label: "Green",
    hex: "#22C55E",
    textHex: "#4ADE80",
    onHexText: "#121214",
    softBg: "rgba(34, 197, 94, 0.14)",
    borderRgba: "rgba(34, 197, 94, 0.65)",
    glowRgba: "rgba(34, 197, 94, 0.14)",
  },
  blue: {
    id: "blue",
    label: "Blue",
    hex: "#3B82F6",
    textHex: "#60A5FA",
    onHexText: "#0B0F19",
    softBg: "rgba(59, 130, 246, 0.15)",
    borderRgba: "rgba(59, 130, 246, 0.70)",
    glowRgba: "rgba(59, 130, 246, 0.17)",
  },
  purple: {
    id: "purple",
    label: "Purple",
    hex: "#A855F7",
    textHex: "#C084FC",
    onHexText: "#121214",
    softBg: "rgba(168, 85, 247, 0.15)",
    borderRgba: "rgba(168, 85, 247, 0.70)",
    glowRgba: "rgba(168, 85, 247, 0.16)",
  },
};

export const COLOR_ORDER: QwirkleColor[] = [
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
];

export const QWIRKLE_SHAPES: Array<{ id: QwirkleShape; label: string }> = [
  { id: "circle", label: "Circle" },
  { id: "diamond", label: "Diamond" },
  { id: "square", label: "Square" },
  { id: "clover", label: "Clover" },
  { id: "star4", label: "4-Point Star" },
  { id: "starburst", label: "Starburst" },
];

export const SHAPE_ORDER: QwirkleShape[] = [
  "circle",
  "diamond",
  "square",
  "clover",
  "star4",
  "starburst",
];

export const DEFAULT_PLAYERS: Player[] = [
  { id: "player-eddie", name: "Eddie", color: "blue", shape: "starburst" },
  { id: "player-olivia", name: "Olivia", color: "purple", shape: "clover" },
  { id: "player-ella", name: "Ella", color: "orange", shape: "star4" },
  { id: "player-britni", name: "Britni", color: "green", shape: "circle" },
];

export const EMPTY_PENDING: PendingEntry = {
  keypadDigits: "",
  qwirkleCount: 0,
  lines: [],
  lineModeOpen: false,
  history: [],
};

export function getPendingTotal(pending: PendingEntry): number {
  const digitsValue = pending.keypadDigits ? parseInt(pending.keypadDigits, 10) : 0;
  const linesValue = pending.lines.reduce((sum, n) => sum + n, 0);
  return pending.qwirkleCount * QWIRKLE_BONUS + linesValue + (Number.isFinite(digitsValue) ? digitsValue : 0);
}

export function hasPendingInput(pending: PendingEntry): boolean {
  return (
    pending.qwirkleCount > 0 ||
    pending.lines.length > 0 ||
    pending.keypadDigits.length > 0
  );
}

export function formatQwirkleLabel(count: number): string {
  if (count <= 0) return "";
  if (count === 1) return "QWIRKLE!";
  if (count === 2) return "Double QWIRKLE!";
  if (count === 3) return "Triple QWIRKLE!";
  return `${count}× QWIRKLE!`;
}
