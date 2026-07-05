import type { SoundOverrides } from "../types";

// DTMF dual-tone frequencies (Hz).
const DTMF: Record<string, [number, number]> = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477],
  "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477],
  "*": [941, 1209], "0": [941, 1336], "#": [941, 1477],
};

/**
 * Generates the softphone's sounds with the Web Audio API — no bundled assets.
 * Ringback/ringtone can be replaced with your own audio via `SoundOverrides`.
 * SSR-safe: nothing touches the DOM/AudioContext until a method is called.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private ringTimer: ReturnType<typeof setInterval> | null = null;
  private ringEl: HTMLAudioElement | null = null;

  constructor(private overrides: SoundOverrides = {}) {}

  private context(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    if (!this.ctx) this.ctx = new Ctor();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** Short dual-tone burst for a pressed key (or the consumer's own audio). */
  playDtmf(digit: string): void {
    const override = this.overrides.dtmf;
    if (override === false) return;
    if (typeof override === "function") {
      const url = override(digit);
      if (url) return this.playUrl(url);
    }
    const pair = DTMF[digit];
    const ctx = this.context();
    if (!pair || !ctx) return;
    this.tone(ctx, pair, 0.14, 0.18);
  }

  private playUrl(url: string): void {
    if (typeof Audio === "undefined") return;
    void new Audio(url).play().catch(() => {});
  }

  /** Repeating outbound ringback (played while the remote end rings). */
  startRingback(): void {
    if (this.overrides.ringback) return this.startAudioLoop(this.overrides.ringback);
    // North-American style: 440+480 Hz, 2s on / 4s off.
    this.startToneLoop([440, 480], 2, 6);
  }

  /** Repeating inbound ringtone (played for an incoming call). */
  startRingtone(): void {
    if (this.overrides.ringtone) return this.startAudioLoop(this.overrides.ringtone);
    this.startToneLoop([480, 620], 1, 3);
  }

  stopRinging(): void {
    if (this.ringTimer) {
      clearInterval(this.ringTimer);
      this.ringTimer = null;
    }
    if (this.ringEl) {
      this.ringEl.pause();
      this.ringEl.currentTime = 0;
      this.ringEl = null;
    }
  }

  dispose(): void {
    this.stopRinging();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  // ── internals ─────────────────────────────────────────────────────────────

  private tone(
    ctx: AudioContext,
    freqs: [number, number],
    durationS: number,
    gain: number,
  ): void {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(gain, now + 0.01);
    master.gain.setValueAtTime(gain, now + durationS - 0.03);
    master.gain.linearRampToValueAtTime(0, now + durationS);
    master.connect(ctx.destination);
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(f, now);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + durationS);
    }
  }

  private startToneLoop(
    freqs: [number, number],
    onS: number,
    periodS: number,
  ): void {
    this.stopRinging();
    const play = () => {
      const ctx = this.context();
      if (ctx) this.tone(ctx, freqs, onS, 0.12);
    };
    play();
    this.ringTimer = setInterval(play, periodS * 1000);
  }

  private startAudioLoop(url: string): void {
    if (typeof Audio === "undefined") return;
    this.stopRinging();
    const el = new Audio(url);
    el.loop = true;
    void el.play().catch(() => {});
    this.ringEl = el;
  }
}
