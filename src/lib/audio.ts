"use client";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    options?: {
      type?: OscillatorType;
      gain?: number;
      endFreq?: number;
    }
  ) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = options?.type ?? "triangle";
    osc.frequency.setValueAtTime(freq, startTime);
    if (options?.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        options.endFreq,
        startTime + duration
      );
    }

    const peak = options?.gain ?? 0.14;
    amp.gain.setValueAtTime(0.0001, startTime);
    amp.gain.linearRampToValueAtTime(peak, startTime + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playTap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 320, now, 0.045, {
      type: "sine",
      gain: 0.06,
      endFreq: 210,
    });
  }

  playTurnSwitch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 520, now, 0.06, { type: "sine", gain: 0.07 });
    this.tone(ctx, 660, now + 0.05, 0.08, { type: "sine", gain: 0.06 });
  }

  playAddScore() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 440, now, 0.11, { type: "triangle", gain: 0.11 });
    this.tone(ctx, 554.37, now + 0.06, 0.14, { type: "triangle", gain: 0.12 });
    this.tone(ctx, 659.25, now + 0.12, 0.2, { type: "sine", gain: 0.1 });
  }

  playSwap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 340, now, 0.12, {
      type: "triangle",
      gain: 0.09,
      endFreq: 250,
    });
    this.tone(ctx, 260, now + 0.09, 0.16, {
      type: "sine",
      gain: 0.07,
      endFreq: 190,
    });
  }

  playUndo() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 490, now, 0.08, { type: "sine", gain: 0.08, endFreq: 380 });
    this.tone(ctx, 340, now + 0.06, 0.12, {
      type: "sine",
      gain: 0.07,
      endFreq: 260,
    });
  }

  playQwirkle(multiplier = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Pitch up for double / triple Qwirkle!
    const pitchBoost =
      multiplier >= 3 ? 1.335 : multiplier === 2 ? 1.189 : 1;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const f = freq * pitchBoost;
      this.tone(ctx, f, now + idx * 0.075, 0.34, {
        type: "triangle",
        gain: 0.14,
      });
      this.tone(ctx, f * 2, now + idx * 0.075 + 0.015, 0.22, {
        type: "sine",
        gain: 0.05,
      });
    });

    if (multiplier >= 2) {
      const sparkleNotes = [1174.66, 1318.51, 1567.98];
      sparkleNotes.forEach((freq, idx) => {
        this.tone(ctx, freq * (multiplier >= 3 ? 1.12 : 1), now + 0.28 + idx * 0.065, 0.38, {
          type: "sine",
          gain: 0.09,
        });
      });
    }
  }

  playGameWin() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const melody = [
      { f: 523.25, t: 0, d: 0.18 },
      { f: 659.25, t: 0.12, d: 0.18 },
      { f: 783.99, t: 0.24, d: 0.18 },
      { f: 1046.5, t: 0.38, d: 0.55 },
      { f: 659.25, t: 0.38, d: 0.55 },
      { f: 783.99, t: 0.38, d: 0.55 },
    ];
    melody.forEach((n) => {
      this.tone(ctx, n.f, now + n.t, n.d, {
        type: "triangle",
        gain: 0.12,
      });
    });

    // Soft celebratory shimmer chord tail
    [1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.tone(ctx, f, now + 0.62 + i * 0.05, 0.65, {
        type: "sine",
        gain: 0.06,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
