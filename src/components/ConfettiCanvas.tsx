"use client";

import { useEffect, useRef } from "react";
import { COLOR_ORDER, QWIRKLE_COLORS, SHAPE_ORDER } from "@/lib/constants";
import type { QwirkleColor, QwirkleShape } from "@/lib/types";
import { PlayerTile } from "./QwirkleShape";

export interface CelebrationEvent {
  id: number;
  kind: "qwirkle" | "win";
  multiplier: number; // 1 = single, 2 = double, 3+ = triple+
  playerName?: string;
  playerColor?: QwirkleColor;
  playerShape?: QwirkleShape;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  color: string;
  shape: QwirkleShape;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  shape: QwirkleShape,
  size: number
) {
  const r = size / 2;
  ctx.beginPath();
  switch (shape) {
    case "circle":
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "square": {
      const s = r * 1.45;
      ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.16);
      ctx.fill();
      break;
    }
    case "diamond":
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fill();
      break;
    case "clover": {
      const offset = r * 0.44;
      const lr = r * 0.45;
      ctx.arc(0, -offset, lr, 0, Math.PI * 2);
      ctx.arc(offset, 0, lr, 0, Math.PI * 2);
      ctx.arc(0, offset, lr, 0, Math.PI * 2);
      ctx.arc(-offset, 0, lr, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "star4": {
      ctx.rotate(Math.PI / 4);
      const outer = r;
      const inner = r * 0.34;
      ctx.moveTo(0, -outer);
      ctx.quadraticCurveTo(inner * 0.7, -inner * 0.7, outer, 0);
      ctx.quadraticCurveTo(inner * 0.7, inner * 0.7, 0, outer);
      ctx.quadraticCurveTo(-inner * 0.7, inner * 0.7, -outer, 0);
      ctx.quadraticCurveTo(-inner * 0.7, -inner * 0.7, 0, -outer);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "starburst": {
      const points = 8;
      for (let i = 0; i < points * 2; i++) {
        const ang = (i * Math.PI) / points - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.48;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
}

export function ConfettiOverlay({
  celebration,
  onClear,
}: {
  celebration: CelebrationEvent | null;
  onClear: (id: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const handler = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!celebration) return;

    const timeoutMs =
      celebration.kind === "win"
        ? 4200
        : celebration.multiplier >= 2
          ? 1850
          : 1450;

    const timer = window.setTimeout(() => {
      onClear(celebration.id);
    }, timeoutMs);

    if (!reducedMotionRef.current) {
      const canvas = canvasRef.current;
      if (canvas) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = w * Math.min(window.devicePixelRatio || 1, 2);
        canvas.height = h * Math.min(window.devicePixelRatio || 1, 2);

        const spawnBurst = (count: number, originX: number, originY: number, speedScale = 1) => {
          for (let i = 0; i < count; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
            const speed = (6 + Math.random() * 10) * speedScale;
            const colorKey = COLOR_ORDER[Math.floor(Math.random() * COLOR_ORDER.length)];
            const shape = SHAPE_ORDER[Math.floor(Math.random() * SHAPE_ORDER.length)];
            particlesRef.current.push({
              x: originX + (Math.random() - 0.5) * 60,
              y: originY + (Math.random() - 0.5) * 20,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - Math.random() * 2.5,
              size: 9 + Math.random() * 11,
              rotation: Math.random() * Math.PI * 2,
              vr: (Math.random() - 0.5) * 0.24,
              color: QWIRKLE_COLORS[colorKey].hex,
              shape,
              alpha: 1,
              life: 0,
              maxLife: 75 + Math.random() * 55,
              gravity: 0.24 + Math.random() * 0.08,
            });
          }
        };

        if (celebration.kind === "win") {
          // Shower from top across screen + two side bursts
          for (let i = 0; i < 90; i++) {
            const colorKey = COLOR_ORDER[Math.floor(Math.random() * COLOR_ORDER.length)];
            const shape = SHAPE_ORDER[Math.floor(Math.random() * SHAPE_ORDER.length)];
            particlesRef.current.push({
              x: Math.random() * w,
              y: -20 - Math.random() * 260,
              vx: (Math.random() - 0.5) * 3.2,
              vy: 2.5 + Math.random() * 4.5,
              size: 9 + Math.random() * 11,
              rotation: Math.random() * Math.PI * 2,
              vr: (Math.random() - 0.5) * 0.16,
              color: QWIRKLE_COLORS[colorKey].hex,
              shape,
              alpha: 1,
              life: 0,
              maxLife: 130 + Math.random() * 75,
              gravity: 0.06,
            });
          }
          spawnBurst(35, w * 0.2, h * 0.38, 1.0);
          spawnBurst(35, w * 0.8, h * 0.38, 1.0);
        } else if (celebration.multiplier >= 2) {
          spawnBurst(55, w * 0.5, h * 0.42, 1.18);
          spawnBurst(30, w * 0.22, h * 0.52, 1.0);
          spawnBurst(30, w * 0.78, h * 0.52, 1.0);
        } else {
          spawnBurst(60, w * 0.5, h * 0.46, 0.96);
        }

        const startLoop = () => {
          if (rafRef.current !== null) return;
          const tick = () => {
            const c = canvasRef.current;
            if (!c) {
              rafRef.current = null;
              return;
            }
            const ctx = c.getContext("2d");
            if (!ctx) {
              rafRef.current = null;
              return;
            }
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = c.width / dpr;
            const height = c.height / dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const next: Particle[] = [];
            for (const p of particlesRef.current) {
              p.life += 1;
              p.vy += p.gravity;
              p.vx *= 0.992;
              p.x += p.vx;
              p.y += p.vy;
              p.rotation += p.vr;

              const progress = p.life / p.maxLife;
              p.alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;

              if (p.life < p.maxLife && p.y < height + 40) {
                ctx.save();
                ctx.globalAlpha = p.alpha;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.fillStyle = p.color;
                drawShape(ctx, p.shape, p.size);
                ctx.restore();
                next.push(p);
              }
            }
            particlesRef.current = next;
            if (next.length > 0) {
              rafRef.current = requestAnimationFrame(tick);
            } else {
              rafRef.current = null;
              ctx.clearRect(0, 0, width, height);
            }
          };
          rafRef.current = requestAnimationFrame(tick);
        };
        startLoop();
      }
    }

    return () => {
      window.clearTimeout(timer);
    };
  }, [celebration, onClear]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const isQwirkle = celebration?.kind === "qwirkle";
  const playerColorMeta = celebration?.playerColor
    ? QWIRKLE_COLORS[celebration.playerColor]
    : null;
  const calloutLabel =
    celebration && celebration.multiplier >= 3
      ? `${celebration.multiplier}× QWIRKLE!`
      : celebration?.multiplier === 2
        ? "DOUBLE QWIRKLE!"
        : "QWIRKLE!";

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />

      {isQwirkle && playerColorMeta && (
        <div
          key={`pulse-${celebration.id}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 animate-glow-pulse"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${playerColorMeta.glowRgba}, transparent 70%)`,
          }}
        />
      )}

      {isQwirkle && celebration.playerName && celebration.playerShape && celebration.playerColor && (
        <div
          key={`callout-${celebration.id}`}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center px-4"
        >
          <div
            className={`flex flex-col items-center gap-2 rounded-3xl border bg-[#121214]/92 px-7 py-5 shadow-2xl backdrop-blur-md ${
              celebration.multiplier >= 2
                ? "animate-qwirkle-pop-double"
                : "animate-qwirkle-pop"
            }`}
            style={{
              borderColor: playerColorMeta?.borderRgba,
              boxShadow: `0 0 42px ${playerColorMeta?.glowRgba}, 0 20px 50px rgba(0,0,0,0.65)`,
            }}
          >
            <PlayerTile
              shape={celebration.playerShape}
              color={celebration.playerColor}
              size={celebration.multiplier >= 2 ? "xl" : "lg"}
              active
            />
            <div
              className={`rainbow-text text-center font-extrabold tracking-tight ${
                celebration.multiplier >= 2 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
              }`}
            >
              {calloutLabel}
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F6]">
              <span>{celebration.playerName}</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums"
                style={{
                  backgroundColor: playerColorMeta?.softBg,
                  color: playerColorMeta?.textHex,
                }}
              >
                +{celebration.multiplier * 12} pending
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
