// Synthesized heist sound effects via Web Audio API — zero external assets, instant offline iPhone audio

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
  type: OscillatorType = 'triangle'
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

function playNoiseBurst(
  ctx: AudioContext,
  startTime: number,
  duration: number,
  gainPeak: number,
  filterFreq: number
): void {
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, startTime);
  filter.Q.setValueAtTime(1.4, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(startTime);
}

export function playTumblerTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 760, ctx.currentTime, 0.035, 0.045, 'sine');
}

export function playTilePickSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 560, ctx.currentTime, 0.055, 0.065, 'triangle');
}

export function playTileSwapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoiseBurst(ctx, now, 0.055, 0.055, 2000);
  playTone(ctx, 622.25, now + 0.01, 0.075, 0.08, 'triangle');
  playTone(ctx, 830.61, now + 0.05, 0.095, 0.08, 'triangle');
}

export function playCatchClinkSound(stepIdx: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const scale = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  const freq = scale[Math.min(stepIdx, scale.length - 1)];
  playNoiseBurst(ctx, now, 0.04, 0.045, 2400 + stepIdx * 240);
  playTone(ctx, freq, now, 0.095, 0.08, 'sine');
}

export function playHaulSound(tier: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoiseBurst(ctx, now, 0.13, 0.08, 1600);

  if (tier === 0) {
    playTone(ctx, 185, now + 0.02, 0.14, 0.085, 'sine');
    return;
  }
  if (tier === 1) {
    playTone(ctx, 493.88, now + 0.02, 0.14, 0.085, 'triangle');
    playTone(ctx, 622.25, now + 0.07, 0.16, 0.08, 'triangle');
    return;
  }
  if (tier === 2) {
    playTone(ctx, 523.25, now + 0.02, 0.14, 0.09, 'triangle');
    playTone(ctx, 659.25, now + 0.07, 0.16, 0.09, 'triangle');
    playTone(ctx, 783.99, now + 0.12, 0.2, 0.08, 'triangle');
    return;
  }
  if (tier <= 5) {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      playTone(ctx, n, now + 0.02 + idx * 0.055, 0.26, 0.1, 'triangle');
    });
    return;
  }
  // Mega Heist Jackpot Fanfare + Vault Coin Clinks
  const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  fanfare.forEach((n, idx) => {
    playTone(ctx, n, now + 0.02 + idx * 0.06, 0.42, 0.11, 'triangle');
    playTone(ctx, n * 0.5, now + 0.02 + idx * 0.06, 0.36, 0.065, 'sawtooth');
  });
  [2217, 2793, 2489, 3322].forEach((freq, idx) => {
    playTone(ctx, freq, now + 0.22 + idx * 0.065, 0.15, 0.055, 'sine');
  });
}

export function playFloorClearSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
    playTone(ctx, n, now + i * 0.065, 0.36, 0.1, 'triangle');
  });
}

export function playRestockSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 4; i++) {
    playNoiseBurst(ctx, now + i * 0.045, 0.04, 0.055, 1900 + i * 260);
  }
}

export function playBustedSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Classic playful caper siren/caught drop
  [440, 392, 349.23, 277.18].forEach((n, i) => {
    playTone(ctx, n, now + i * 0.11, 0.28, 0.09, 'sawtooth');
  });
}
