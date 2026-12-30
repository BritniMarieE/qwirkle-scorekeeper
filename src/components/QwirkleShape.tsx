import type { CSSProperties } from "react";
import { QWIRKLE_COLORS } from "@/lib/constants";
import type { QwirkleColor, QwirkleShape } from "@/lib/types";

interface QwirkleShapeIconProps {
  shape: QwirkleShape;
  color: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders one of the 6 classic Qwirkle wooden tile shapes as crisp SVG.
 * Uses a 100x100 viewBox for consistent visual weight across all 6 shapes.
 */
export function QwirkleShapeIcon({
  shape,
  color,
  size = 24,
  className,
  style,
}: QwirkleShapeIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {shape === "circle" && <circle cx="50" cy="50" r="37" fill={color} />}
      {shape === "square" && (
        <rect x="17" y="17" width="66" height="66" rx="8" fill={color} />
      )}
      {shape === "diamond" && (
        <polygon points="50,8 92,50 50,92 8,50" fill={color} />
      )}
      {shape === "clover" && (
        <g fill={color}>
          <circle cx="50" cy="28" r="20" />
          <circle cx="72" cy="50" r="20" />
          <circle cx="50" cy="72" r="20" />
          <circle cx="28" cy="50" r="20" />
          <circle cx="50" cy="50" r="17" />
        </g>
      )}
      {shape === "star4" && (
        <path
          d="M50 8 C56 32, 68 44, 92 50 C68 56, 56 68, 50 92 C44 68, 32 56, 8 50 C32 44, 44 32, 50 8 Z"
          fill={color}
          transform="rotate(45 50 50)"
        />
      )}
      {shape === "starburst" && (
        <polygon
          points="50,6 59.5,27.5 81.1,18.9 72.5,40.5 94,50 72.5,59.5 81.1,81.1 59.5,72.5 50,94 40.5,72.5 18.9,81.1 27.5,59.5 6,50 27.5,40.5 18.9,18.9 40.5,27.5"
          fill={color}
        />
      )}
    </svg>
  );
}

interface PlayerTileProps {
  shape: QwirkleShape;
  color: QwirkleColor;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  active?: boolean;
  className?: string;
}

const TILE_SIZES = {
  xs: { box: "w-6 h-6 rounded-md", icon: 15 },
  sm: { box: "w-8 h-8 rounded-lg", icon: 20 },
  md: { box: "w-10 h-10 rounded-xl", icon: 25 },
  lg: { box: "w-12 h-12 rounded-xl", icon: 30 },
  xl: { box: "w-16 h-16 rounded-2xl", icon: 42 },
} as const;

/**
 * Matte black wooden Qwirkle tile badge framing a player's colored shape SVG.
 */
export function PlayerTile({
  shape,
  color,
  size = "md",
  active = false,
  className = "",
}: PlayerTileProps) {
  const meta = QWIRKLE_COLORS[color];
  const dims = TILE_SIZES[size];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border bg-[#121214] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_6px_rgba(0,0,0,0.45)] transition-all duration-300 ${dims.box} ${className}`}
      style={{
        borderColor: active ? meta.borderRgba : "rgba(255,255,255,0.1)",
        boxShadow: active
          ? `inset 0 1px 0 rgba(255,255,255,0.1), 0 0 14px ${meta.glowRgba}, 0 2px 8px rgba(0,0,0,0.5)`
          : "inset 0 1px 0 rgba(255,255,255,0.08), 0 2px 6px rgba(0,0,0,0.45)",
      }}
    >
      <QwirkleShapeIcon shape={shape} color={meta.hex} size={dims.icon} />
    </span>
  );
}
