import {
  AmbientSoundId,
  BuiltInAmbientSoundId,
  extractCustomSoundId,
} from '@pixel-focus/shared';

export const AMBIENT_SOUND_LABELS: ReadonlyArray<{
  id: Exclude<BuiltInAmbientSoundId, 'off'>;
  label: string;
}> = [
  { id: 'fireplace', label: 'Костёр' },
  { id: 'rain', label: 'Дождь' },
  { id: 'wind', label: 'Ветер' },
  { id: 'brown_noise', label: 'Шум' },
];

export interface LoadedCustomSound {
  bytes: Uint8Array;
  mimeType: string;
}

export type CustomSoundLoader = (soundId: string) => Promise<LoadedCustomSound | null>;

/**
 * Plays a gentle two-tone bell chime once when a focus round or break completes.
 */
export function playPhaseCompleteChime(kind: 'focus' | 'break', volume = 0.5): void {
  const AudioCtx =
    typeof window !== 'undefined'
      ? (window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext)
      : undefined;
  if (!AudioCtx) {
    return;
  }

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return;
  }

  const safeVol = Math.max(0.08, Math.min(0.85, Number.isFinite(volume) ? volume : 0.5));
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }

  const now = ctx.currentTime;
  const tones = kind === 'focus' ? [523.25, 783.99] : [783.99, 659.25];

  tones.forEach((freq, idx) => {
    const startAt = now + idx * 0.19;
    const dur = idx === 0 ? 0.48 : 0.72;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, startAt);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol * 0.24, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.0001, startAt);
    harmGain.gain.linearRampToValueAtTime(safeVol * 0.05, startAt + 0.015);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur * 0.55);

    osc.connect(gain);
    harmonic.connect(harmGain);
    gain.connect(ctx.destination);
    harmGain.connect(ctx.destination);

    osc.start(startAt);
    harmonic.start(startAt);
    osc.stop(startAt + dur + 0.04);
    harmonic.stop(startAt + dur + 0.04);
  });

  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 1250);
  }
}

/**
 * Plays a gentle soft sine cue for eyes-closed physiological sigh transitions.
 */
export function playBreathCueTone(
  phase: 'inhale1' | 'inhale2' | 'exhale',
  volume = 0.4,
): void {
  const AudioCtx =
    typeof window !== 'undefined'
      ? (window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext)
      : undefined;
  if (!AudioCtx) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return;
  }

  const safeVol = Math.max(0.05, Math.min(0.65, Number.isFinite(volume) ? volume : 0.4));
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }

  const freq = phase === 'inhale1' ? 261.63 : phase === 'inhale2' ? 329.63 : 220.0;
  const dur = phase === 'exhale' ? 0.42 : 0.24;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(safeVol * 0.14, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.03);

  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 650);
  }
}

/**
 * Plays a soft chime when the 20-20-20 eye reset countdown finishes.
 */
export function playEyeResetChime(volume = 0.45): void {
  const AudioCtx =
    typeof window !== 'undefined'
      ? (window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext)
      : undefined;
  if (!AudioCtx) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return;
  }

  const safeVol = Math.max(0.06, Math.min(0.75, Number.isFinite(volume) ? volume : 0.45));
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }

  const now = ctx.currentTime;
  [587.33, 880.0].forEach((freq, idx) => {
    const startAt = now + idx * 0.15;
    const dur = idx === 0 ? 0.35 : 0.55;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol * 0.18, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.03);
  });

  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 950);
  }
}

function createNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  mode: 'white' | 'pink' | 'brown',
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lastOut = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (mode === 'white') {
        data[i] = white * 0.42;
      } else if (mode === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.13;
      } else {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
      }
    }
  }

  return buffer;
}

/**
 * Pure Web Audio procedural ambient soundscape + seamless custom track player.
 * Releases AudioContext, timers, HTMLAudioElement, and Blob URLs completely when stopped.
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private nodes: AudioNode[] = [];
  private timers: number[] = [];
  private customAudio: HTMLAudioElement | null = null;
  private customBlobUrl: string | null = null;
  private activeKind: AmbientSoundId | null = null;
  private currentVolume = 0.35;
  private playGeneration = 0;

  isPlaying(): boolean {
    return (
      this.activeKind !== null &&
      this.activeKind !== 'off' &&
      (this.ctx !== null || this.customAudio !== null)
    );
  }

  setVolume(volume: number): void {
    const safe = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.35));
    this.currentVolume = safe;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(safe * 0.8, this.ctx.currentTime, 0.08);
    }
    if (this.customAudio) {
      this.customAudio.volume = safe;
    }
  }

  start(
    kind: AmbientSoundId,
    volume: number,
    customLoader?: CustomSoundLoader,
  ): void {
    if (kind === 'off') {
      this.stop();
      return;
    }

    const safeVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.35));
    if (this.activeKind === kind && (this.ctx || this.customAudio)) {
      this.setVolume(safeVolume);
      return;
    }

    this.stopImmediate();
    const generation = ++this.playGeneration;
    this.activeKind = kind;
    this.currentVolume = safeVolume;

    const customId = extractCustomSoundId(kind);
    if (customId) {
      if (customLoader) {
        void this.startCustomTrack(customId, safeVolume, generation, customLoader);
      }
      return;
    }

    const AudioCtx =
      typeof window !== 'undefined'
        ? (window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext)
        : undefined;
    if (!AudioCtx) {
      return;
    }

    let ctx: AudioContext;
    try {
      ctx = new AudioCtx();
    } catch {
      return;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.setTargetAtTime(safeVolume * 0.8, ctx.currentTime, 0.16);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    switch (kind) {
      case 'brown_noise':
        this.buildBrownNoise(ctx, masterGain);
        break;
      case 'rain':
        this.buildRain(ctx, masterGain);
        break;
      case 'fireplace':
        this.buildFireplace(ctx, masterGain);
        break;
      case 'wind':
        this.buildWind(ctx, masterGain);
        break;
    }
  }

  private async startCustomTrack(
    soundId: string,
    volume: number,
    generation: number,
    customLoader: CustomSoundLoader,
  ): Promise<void> {
    try {
      const loaded = await customLoader(soundId);
      if (!loaded || generation !== this.playGeneration || this.activeKind !== `custom:${soundId}`) {
        return;
      }

      const copy = new Uint8Array(loaded.bytes.byteLength);
      copy.set(loaded.bytes);
      const blob = new Blob([copy], { type: loaded.mimeType || 'audio/mpeg' });
      const blobUrl = URL.createObjectURL(blob);

      if (generation !== this.playGeneration || this.activeKind !== `custom:${soundId}`) {
        URL.revokeObjectURL(blobUrl);
        return;
      }

      const audio = new Audio(blobUrl);
      audio.loop = true;
      audio.volume = volume;
      this.customBlobUrl = blobUrl;
      this.customAudio = audio;
      await audio.play().catch(() => undefined);
    } catch {
      // Ignore audio playback load failures gracefully
    }
  }

  stop(): void {
    this.playGeneration += 1;
    if (!this.ctx && !this.customAudio) {
      this.activeKind = null;
      return;
    }
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      } catch {
        // Ignore teardown errors
      }
    }
    this.stopImmediate();
  }

  private stopImmediate(): void {
    this.clearTimers();

    if (this.customAudio) {
      try {
        this.customAudio.pause();
        this.customAudio.src = '';
      } catch {
        // Ignore
      }
      this.customAudio = null;
    }
    if (this.customBlobUrl) {
      try {
        URL.revokeObjectURL(this.customBlobUrl);
      } catch {
        // Ignore
      }
      this.customBlobUrl = null;
    }

    for (const src of this.sources) {
      try {
        src.stop();
      } catch {
        // Ignore
      }
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
    }
    for (const node of this.nodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
    }
    const ctxToClose = this.ctx;
    this.sources = [];
    this.nodes = [];
    this.masterGain = null;
    this.ctx = null;
    this.activeKind = null;
    if (ctxToClose) {
      void ctxToClose.close().catch(() => undefined);
    }
  }

  private clearTimers(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }

  private scheduleRecursive(delayMs: () => number, fn: () => void): void {
    const step = () => {
      const timerId = window.setTimeout(() => {
        if (!this.ctx || !this.masterGain) return;
        fn();
        step();
      }, delayMs());
      this.timers.push(timerId);
    };
    step();
  }

  private buildBrownNoise(ctx: AudioContext, dest: GainNode): void {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 4, 'brown');
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    lp.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.78;

    src.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    src.start();

    this.sources.push(src);
    this.nodes.push(lp, gain);
  }

  private buildRain(ctx: AudioContext, dest: GainNode): void {
    // Warm pink + brown rainbed with zero harsh high-frequency hiss
    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = createNoiseBuffer(ctx, 5, 'pink');
    pinkSrc.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 180;
    hp.Q.value = 0.5;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowshelf';
    warmth.frequency.value = 360;
    warmth.gain.value = 4;

    const gentleLp = ctx.createBiquadFilter();
    gentleLp.type = 'lowpass';
    gentleLp.frequency.value = 1950;
    gentleLp.Q.value = 0.55;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.62;

    pinkSrc.connect(hp);
    hp.connect(warmth);
    warmth.connect(gentleLp);
    gentleLp.connect(bedGain);
    bedGain.connect(dest);
    pinkSrc.start();

    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = createNoiseBuffer(ctx, 5, 'brown');
    brownSrc.loop = true;
    const brownLp = ctx.createBiquadFilter();
    brownLp.type = 'lowpass';
    brownLp.frequency.value = 420;
    const brownGain = ctx.createGain();
    brownGain.gain.value = 0.42;

    brownSrc.connect(brownLp);
    brownLp.connect(brownGain);
    brownGain.connect(dest);
    brownSrc.start();

    this.sources.push(pinkSrc, brownSrc);
    this.nodes.push(hp, warmth, gentleLp, bedGain, brownLp, brownGain);

    // Soft damped droplet resonances
    this.scheduleRecursive(
      () => 160 + Math.random() * 340,
      () => {
        if (!this.ctx || !this.masterGain || this.activeKind !== 'rain') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const dropGain = this.ctx.createGain();

        osc.type = 'sine';
        const baseFreq = 520 + Math.random() * 680;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.038);

        lp.type = 'lowpass';
        lp.frequency.value = 1600;

        const peak = 0.015 + Math.random() * 0.02;
        dropGain.gain.setValueAtTime(0.0001, now);
        dropGain.gain.linearRampToValueAtTime(peak, now + 0.006);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

        osc.connect(lp);
        lp.connect(dropGain);
        dropGain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.065);
      },
    );
  }

  private buildFireplace(ctx: AudioContext, dest: GainNode): void {
    // Deep warm hearth rumble with subtle slow flame swell
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = createNoiseBuffer(ctx, 5, 'brown');
    rumbleSrc.loop = true;

    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 145;
    rumbleLp.Q.value = 0.65;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.78;

    const flameLfo = ctx.createOscillator();
    flameLfo.type = 'sine';
    flameLfo.frequency.value = 0.16;
    const flameMod = ctx.createGain();
    flameMod.gain.value = 0.16;
    flameLfo.connect(flameMod);
    flameMod.connect(rumbleGain.gain);

    rumbleSrc.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(dest);
    rumbleSrc.start();
    flameLfo.start();

    this.sources.push(rumbleSrc, flameLfo);
    this.nodes.push(rumbleLp, rumbleGain, flameMod);

    const crackleBuffer = createNoiseBuffer(ctx, 0.07, 'pink');
    // Irregular sparse wood crackles & soft ember pops
    this.scheduleRecursive(
      () => 110 + Math.random() * 340,
      () => {
        if (!this.ctx || !this.masterGain || this.activeKind !== 'fireplace') return;
        const now = this.ctx.currentTime;
        const pop = this.ctx.createBufferSource();
        pop.buffer = crackleBuffer;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 950 + Math.random() * 1950;
        bp.Q.value = 2.4;

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3400;

        const popGain = this.ctx.createGain();
        const peak = 0.055 + Math.random() * 0.11;
        const dur = 0.022 + Math.random() * 0.032;
        popGain.gain.setValueAtTime(0.0001, now);
        popGain.gain.linearRampToValueAtTime(peak, now + 0.003);
        popGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        pop.connect(bp);
        bp.connect(lp);
        lp.connect(popGain);
        popGain.connect(this.masterGain);
        pop.start(now);
        pop.stop(now + dur + 0.01);
      },
    );
  }

  private buildWind(ctx: AudioContext, dest: GainNode): void {
    // Smooth dual-LFO resonant air sweep without whistling artifacts
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 6, 'pink');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.95;

    const smoothLp = ctx.createBiquadFilter();
    smoothLp.type = 'lowpass';
    smoothLp.frequency.value = 950;
    smoothLp.Q.value = 0.5;

    const lfoSlow = ctx.createOscillator();
    lfoSlow.type = 'sine';
    lfoSlow.frequency.value = 0.07;
    const lfoSlowGain = ctx.createGain();
    lfoSlowGain.gain.value = 145;
    lfoSlow.connect(lfoSlowGain);
    lfoSlowGain.connect(filter.frequency);

    const lfoDrift = ctx.createOscillator();
    lfoDrift.type = 'sine';
    lfoDrift.frequency.value = 0.115;
    const lfoDriftGain = ctx.createGain();
    lfoDriftGain.gain.value = 75;
    lfoDrift.connect(lfoDriftGain);
    lfoDriftGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.72;

    src.connect(filter);
    filter.connect(smoothLp);
    smoothLp.connect(gain);
    gain.connect(dest);

    src.start();
    lfoSlow.start();
    lfoDrift.start();

    this.sources.push(src, lfoSlow, lfoDrift);
    this.nodes.push(filter, smoothLp, lfoSlowGain, lfoDriftGain, gain);
  }
}
