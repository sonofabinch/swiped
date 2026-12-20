// Synthesized MN8 glass-table sci-fi sound effects for Swipe Sudoku

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getCtx();
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playSelectTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 1080, ctx.currentTime, 0.03, 0.035, 'sine');
}

export function playPlaceSound(tier: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const scale = [523.25, 587.33, 659.25, 739.99, 783.99, 880, 987.77, 1046.5, 1174.66];
  const freq = scale[(tier - 1) % scale.length];
  playTone(ctx, freq, now, 0.11, 0.075, 'sine');
  playTone(ctx, freq * 1.5, now + 0.015, 0.07, 0.03, 'triangle');
}

export function playConflictBuzz(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 210, now, 0.13, 0.08, 'sawtooth');
  playTone(ctx, 175, now + 0.06, 0.14, 0.07, 'sawtooth');
}

export function playUnitClearChime(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [659.25, 880, 1174.66, 1318.51].forEach((f, i) => {
    playTone(ctx, f, now + i * 0.05, 0.22, 0.075, 'triangle');
  });
}

export function playVictoryFanfare(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
    playTone(ctx, f, now + i * 0.065, 0.42, 0.095, 'triangle');
    playTone(ctx, f * 0.5, now + i * 0.065, 0.36, 0.05, 'sine');
  });
}
