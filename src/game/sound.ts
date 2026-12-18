// Synthesized Web Audio sound effects — zero external files, instant offline playback on iPhone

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
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.015);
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
  filter.Q.setValueAtTime(1.2, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(startTime);
}

export function playLineLockTick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 640, ctx.currentTime, 0.045, 0.05, 'sine');
}

export function playCardPickSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 520, ctx.currentTime, 0.06, 0.07, 'triangle');
}

export function playCardSwapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playNoiseBurst(ctx, now, 0.06, 0.06, 1700);
  playTone(ctx, 587.33, now + 0.01, 0.08, 0.08, 'triangle');
  playTone(ctx, 783.99, now + 0.055, 0.1, 0.08, 'triangle');
}

export function playCatchSnapSound(stepIdx: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Ascending pentatonic snap as each matching card gets caught into the stack
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const freq = scale[Math.min(stepIdx, scale.length - 1)];
  playNoiseBurst(ctx, now, 0.045, 0.05, 1900 + stepIdx * 200);
  playTone(ctx, freq, now, 0.09, 0.085, 'triangle');
}

export function playSwipeSound(tier: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Crisp card sweep whoosh
  playNoiseBurst(ctx, now, 0.14, 0.09, 1400);

  if (tier === 0) {
    // High card flush-out: muted soft thud
    playTone(ctx, 190, now + 0.02, 0.14, 0.09, 'sine');
    return;
  }

  if (tier === 1) {
    // One pair
    playTone(ctx, 440, now + 0.02, 0.14, 0.09, 'triangle');
    playTone(ctx, 554.37, now + 0.07, 0.16, 0.08, 'triangle');
    return;
  }

  if (tier === 2) {
    // Two pair
    playTone(ctx, 493.88, now + 0.02, 0.14, 0.09, 'triangle');
    playTone(ctx, 622.25, now + 0.07, 0.16, 0.09, 'triangle');
    playTone(ctx, 739.99, now + 0.12, 0.2, 0.08, 'triangle');
    return;
  }

  if (tier <= 5) {
    // Trips / Straight / Flush — lively royal triad + sparkle top
    const notes =
      tier === 3
        ? [523.25, 659.25, 783.99, 1046.5]
        : [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, idx) => {
      playTone(ctx, n, now + 0.02 + idx * 0.055, 0.28, 0.11, 'triangle');
    });
    return;
  }

  // Full House / 4-of-a-Kind / Straight Flush / Royal Flush / 5-of-a-Kind — FULL ROYAL TRUMPET JACKPOT!
  const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  fanfare.forEach((n, idx) => {
    playTone(ctx, n, now + 0.02 + idx * 0.065, 0.44, 0.12, 'triangle');
    playTone(ctx, n * 0.5, now + 0.02 + idx * 0.065, 0.38, 0.07, 'sawtooth');
  });
  // Cascading gold coin clinks!
  const coinPings = [2093, 2637, 2349, 3136];
  coinPings.forEach((freq, idx) => {
    playTone(ctx, freq, now + 0.24 + idx * 0.07, 0.16, 0.055, 'sine');
  });
}

export function playLevelUpSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((n, i) => {
    playTone(ctx, n, now + i * 0.065, 0.38, 0.1, 'triangle');
  });
}

export function playReshuffleSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < 4; i++) {
    playNoiseBurst(ctx, now + i * 0.045, 0.04, 0.055, 1800 + i * 250);
  }
}

export function playBustSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [392, 349.23, 311.13, 261.63];
  notes.forEach((n, i) => {
    playTone(ctx, n, now + i * 0.11, 0.28, 0.09, 'sawtooth');
  });
}
