// ============================================================
// GamifyGate Audio Engine
// All sounds synthesised via the Web Audio API — no assets needed.
// Every exported function is safe to call server-side (no-op when
// window.AudioContext is unavailable).
// ============================================================

let _ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!_ctx) {
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      _ctx = new Ctor();
    } catch {
      return null;
    }
  }
  // Safari requires a resume after a user gesture has happened
  if (_ctx.state === "suspended") {
    _ctx.resume().catch(() => null);
  }
  return _ctx;
}

/**
 * Some browsers (notably Safari & iOS) block AudioContext until a user gesture.
 * Call this from any click/keydown handler to "unlock" audio for the session.
 */
export function unlockAudio(): void {
  const ctx = getCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => null);
  }
}

/** Helper: schedule a gain envelope (attack → sustain → release). */
function envelope(
  gain: GainNode,
  ctx: AudioContext,
  at: number,
  attack: number,
  sustain: number,
  release: number,
  peak = 0.4,
) {
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + attack + sustain);
  gain.gain.linearRampToValueAtTime(0, at + attack + sustain + release);
}

// ============================================================
// 1. Points beep — short, bright blip
// ============================================================
export function playPointsSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  osc.type = "square";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06);

  envelope(gain, ctx, now, 0.005, 0.04, 0.06, 0.18);

  osc.start(now);
  osc.stop(now + 0.11);
}

// ============================================================
// 2. Level-complete jingle — ascending 4-note fanfare
// ============================================================
export function playLevelCompleteSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  const noteDuration = 0.13;
  const gap = 0.04;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const at = ctx.currentTime + i * (noteDuration + gap);
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, at);

    const isLast = i === notes.length - 1;
    envelope(gain, ctx, at, 0.01, noteDuration * (isLast ? 2 : 0.7), 0.12, 0.3);

    osc.start(at);
    osc.stop(at + noteDuration + 0.25);
  });
}

// ============================================================
// 3. Game-over descending tone — sad falling sweep
// ============================================================
export function playGameOverSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.7);

  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
  gain.gain.setValueAtTime(0.25, now + 0.05);
  gain.gain.linearRampToValueAtTime(0, now + 0.9);

  osc.start(now);
  osc.stop(now + 0.95);
}

// ============================================================
// 4. Badge earned — celebratory chime burst
// ============================================================
export function playBadgeSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  // Glittery shimmer: rapid arpeggiated sine notes
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5→E5→G5→C6→E6
  const shimmerCount = 10;

  for (let k = 0; k < shimmerCount; k++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const freq = chord[k % chord.length];
    const at = ctx.currentTime + k * 0.055;

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, at);

    const peak = Math.max(0.05, 0.22 - k * 0.015);
    envelope(gain, ctx, at, 0.005, 0.04, 0.12, peak);

    osc.start(at);
    osc.stop(at + 0.2);
  }

  // Low resonant thump under the shimmer
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.connect(subGain);
  subGain.connect(ctx.destination);

  const now = ctx.currentTime;
  sub.type = "sine";
  sub.frequency.setValueAtTime(130, now);
  sub.frequency.exponentialRampToValueAtTime(65, now + 0.4);

  subGain.gain.setValueAtTime(0, now);
  subGain.gain.linearRampToValueAtTime(0.3, now + 0.02);
  subGain.gain.linearRampToValueAtTime(0, now + 0.45);

  sub.start(now);
  sub.stop(now + 0.5);
}
