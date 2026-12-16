import { AmbientSoundId } from '@pixel-focus/shared';

export const AMBIENT_SOUND_LABELS: ReadonlyArray<{
  id: Exclude<AmbientSoundId, 'off'>;
  label: string;
}> = [
  { id: 'fireplace', label: 'Костёр' },
  { id: 'rain', label: 'Дождь' },
  { id: 'wind', label: 'Ветер' },
  { id: 'brown_noise', label: 'Шум' },
];

type ActiveSoundKind = Exclude<AmbientSoundId, 'off'>;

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
        data[i] = white * 0.45;
      } else if (mode === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
      } else {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
      }
    }
  }

  return buffer;
}

/**
 * Pure Web Audio procedural ambient soundscape synthesizer.
 * Uses zero external audio files and disposes AudioContext completely when stopped.
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private nodes: AudioNode[] = [];
  private timers: number[] = [];
  private activeKind: ActiveSoundKind | null = null;
  private currentVolume = 0.35;

  isPlaying(): boolean {
    return this.activeKind !== null && this.ctx !== null;
  }

  setVolume(volume: number): void {
    const safe = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.35));
    this.currentVolume = safe;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(safe * 0.8, this.ctx.currentTime, 0.08);
    }
  }

  start(kind: AmbientSoundId, volume: number): void {
    if (kind === 'off') {
      this.stop();
      return;
    }

    const safeVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.35));
    if (this.activeKind === kind && this.ctx) {
      this.setVolume(safeVolume);
      return;
    }

    this.stopImmediate();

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
    this.activeKind = kind;
    this.currentVolume = safeVolume;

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

  stop(): void {
    if (!this.ctx) {
      this.activeKind = null;
      return;
    }
    this.clearTimers();
    const ctx = this.ctx;
    const gain = this.masterGain;
    if (gain) {
      try {
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      } catch {
        // Ignore teardown errors
      }
    }
    this.stopImmediate();
  }

  private stopImmediate(): void {
    this.clearTimers();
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
      window.clearInterval(id);
    }
    this.timers = [];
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
    gain.gain.value = 0.75;

    src.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    src.start();

    this.sources.push(src);
    this.nodes.push(lp, gain);
  }

  private buildRain(ctx: AudioContext, dest: GainNode): void {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 4, 'pink');
    src.loop = true;

    const midBand = ctx.createBiquadFilter();
    midBand.type = 'bandpass';
    midBand.frequency.value = 980;
    midBand.Q.value = 0.55;

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'lowpass';
    highShelf.frequency.value = 3600;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.65;

    src.connect(midBand);
    midBand.connect(highShelf);
    highShelf.connect(bedGain);
    bedGain.connect(dest);
    src.start();

    this.sources.push(src);
    this.nodes.push(midBand, highShelf, bedGain);

    const dropTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.activeKind !== 'rain') return;
      if (Math.random() > 0.65) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const dropGain = this.ctx.createGain();
      osc.type = 'sine';
      const baseFreq = 900 + Math.random() * 1400;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.045);

      dropGain.gain.setValueAtTime(0.0001, now);
      dropGain.gain.linearRampToValueAtTime(0.035, now + 0.008);
      dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

      osc.connect(dropGain);
      dropGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    }, 180);

    this.timers.push(dropTimer);
  }

  private buildFireplace(ctx: AudioContext, dest: GainNode): void {
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = createNoiseBuffer(ctx, 4, 'brown');
    rumbleSrc.loop = true;

    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 135;

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.85;

    rumbleSrc.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(dest);
    rumbleSrc.start();

    this.sources.push(rumbleSrc);
    this.nodes.push(rumbleLp, rumbleGain);

    const crackleBuffer = createNoiseBuffer(ctx, 0.08, 'white');
    const crackleTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.activeKind !== 'fireplace') return;
      if (Math.random() > 0.52) return;
      const now = this.ctx.currentTime;
      const pop = this.ctx.createBufferSource();
      pop.buffer = crackleBuffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1700 + Math.random() * 2400;
      bp.Q.value = 3.2;

      const popGain = this.ctx.createGain();
      const peak = 0.09 + Math.random() * 0.14;
      popGain.gain.setValueAtTime(0.0001, now);
      popGain.gain.linearRampToValueAtTime(peak, now + 0.004);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      pop.connect(bp);
      bp.connect(popGain);
      popGain.connect(this.masterGain);
      pop.start(now);
      pop.stop(now + 0.055);
    }, 140);

    this.timers.push(crackleTimer);
  }

  private buildWind(ctx: AudioContext, dest: GainNode): void {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 4, 'pink');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.8;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 190;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.65;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start();
    lfo.start();

    this.sources.push(src, lfo);
    this.nodes.push(filter, lfoGain, gain);
  }
}
