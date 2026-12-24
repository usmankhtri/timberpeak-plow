// Procedural Web Audio API sound synthesizer — zero external audio files.
// Includes deep turbo-diesel rumble, layered snow crunch/scrape, pneumatic hydraulics, and wind howl.

import { LofiRadioSynth } from './lofiSynth';

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineLfo: OscillatorNode | null = null;
  private engineLfoGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private scrapeGain: GainNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private crunchGain: GainNode | null = null;
  private crunchFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private readonly radio = new LofiRadioSynth();
  private radioStationIndex = 0;
  private radioPlaying = true;
  private radioVolume = 0.55;
  private masterVolume = 0.75;
  private sfxVolume = 0.85;
  private tabHidden = false;
  private muted = false;
  private plinkCooldown = 0;
  private lastWarnSecond = -1;

  public isMuted(): boolean {
    return this.muted;
  }

  private getTargetMasterGain(): number {
    return this.muted || this.tabHidden ? 0 : 0.48 * this.masterVolume;
  }

  public setVolumes(master: number, sfx: number): void {
    this.masterVolume = Math.max(0, Math.min(1, master));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getTargetMasterGain(), this.ctx.currentTime, 0.04);
    }
    this.radio.setState(this.radioStationIndex, this.radioPlaying, this.radioVolume, this.muted || this.tabHidden);
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getTargetMasterGain(), this.ctx.currentTime, 0.04);
    }
    this.radio.setState(this.radioStationIndex, this.radioPlaying, this.radioVolume, this.muted || this.tabHidden);
  }

  public setTabHidden(hidden: boolean): void {
    this.tabHidden = hidden;
    if (this.masterGain && this.ctx) {
      const gain = this.masterGain.gain;
      gain.cancelScheduledValues(this.ctx.currentTime);
      if (hidden) gain.setValueAtTime(0, this.ctx.currentTime);
      else gain.setTargetAtTime(this.getTargetMasterGain(), this.ctx.currentTime, 0.05);
    }
    this.radio.setState(this.radioStationIndex, this.radioPlaying, this.radioVolume, this.muted || hidden);
  }

  public setRadioState(stationIndex: number, playing: boolean, volume: number): void {
    this.radioStationIndex = stationIndex;
    this.radioPlaying = playing;
    this.radioVolume = volume;
    this.radio.setState(stationIndex, playing, volume, this.muted || this.tabHidden);
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getTargetMasterGain();
      this.masterGain.connect(this.ctx.destination);

      // Deep turbo-diesel V8 rumble (sawtooth + sub-octave sine + lowpass + cylinder chug LFO)
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 165;
      this.engineFilter.Q.value = 1.6;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 44;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 22;

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.9;

      this.engineLfo = this.ctx.createOscillator();
      this.engineLfo.type = 'sine';
      this.engineLfo.frequency.value = 8.5;
      this.engineLfoGain = this.ctx.createGain();
      this.engineLfoGain.gain.value = 3.2;

      this.engineLfo.connect(this.engineLfoGain);
      this.engineLfoGain.connect(this.engineOsc.frequency);
      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(subGain);
      subGain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSubOsc.start();
      this.engineLfo.start();

      // Shared white noise buffer for crisp snow crunch, scrape, drift, hydraulics & wind howl
      const sampleRate = this.ctx.sampleRate;
      const noiseBuf = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = noiseBuf;

      // High-mid crystalline snow scrape under steel blade
      const scrapeSrc = this.ctx.createBufferSource();
      scrapeSrc.buffer = noiseBuf;
      scrapeSrc.loop = true;
      this.scrapeFilter = this.ctx.createBiquadFilter();
      this.scrapeFilter.type = 'bandpass';
      this.scrapeFilter.frequency.value = 1200;
      this.scrapeFilter.Q.value = 0.95;
      this.scrapeGain = this.ctx.createGain();
      this.scrapeGain.gain.value = 0;
      scrapeSrc.connect(this.scrapeFilter);
      this.scrapeFilter.connect(this.scrapeGain);
      this.scrapeGain.connect(this.masterGain);
      scrapeSrc.start();

      // Low-mid soft tire snow crunch & mound push thrum
      const crunchSrc = this.ctx.createBufferSource();
      crunchSrc.buffer = noiseBuf;
      crunchSrc.loop = true;
      this.crunchFilter = this.ctx.createBiquadFilter();
      this.crunchFilter.type = 'bandpass';
      this.crunchFilter.frequency.value = 340;
      this.crunchFilter.Q.value = 1.1;
      this.crunchGain = this.ctx.createGain();
      this.crunchGain.gain.value = 0;
      crunchSrc.connect(this.crunchFilter);
      this.crunchFilter.connect(this.crunchGain);
      this.crunchGain.connect(this.masterGain);
      crunchSrc.start();

      // Drift tire slush hiss
      const driftSrc = this.ctx.createBufferSource();
      driftSrc.buffer = noiseBuf;
      driftSrc.loop = true;
      const driftFilter = this.ctx.createBiquadFilter();
      driftFilter.type = 'highpass';
      driftFilter.frequency.value = 1800;
      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;
      driftSrc.connect(driftFilter);
      driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.masterGain);
      driftSrc.start();

      // Soft alpine wind howl layer for squalls, blizzards & storm surges
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 420;
      this.windFilter.Q.value = 2.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Attach cozy procedural lofi radio synthesizer to shared AudioContext
      this.radio.attach(this.ctx, this.masterGain, noiseBuf);
      this.radio.setState(this.radioStationIndex, this.radioPlaying, this.radioVolume, this.muted || this.tabHidden);
    } catch {
      this.ctx = null;
    }
  }

  public updateContinuous(
    active: boolean,
    speed: number,
    snowVolume: number,
    isDrifting: boolean,
    dt: number,
    isBoosting = false,
    moundDrag = 0,
    windIntensity = 0.12,
  ): void {
    if (this.plinkCooldown > 0) this.plinkCooldown -= dt;
    if (
      !this.ctx ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineLfo ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.scrapeGain ||
      !this.crunchGain ||
      !this.driftGain ||
      !this.windGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.scrapeGain.gain.setTargetAtTime(0, now, 0.06);
      this.crunchGain.gain.setTargetAtTime(0, now, 0.06);
      this.driftGain.gain.setTargetAtTime(0, now, 0.06);
      this.windGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }
    const speedNorm = Math.min(1, speed / 20);
    const loadFactor = Math.min(1, moundDrag * 2.2 + (snowVolume > 0.05 ? 0.35 : 0));
    const boostPitch = isBoosting ? 24 : 0;
    const sv = this.sfxVolume;

    const baseFreq = 38 + speedNorm * 58 + boostPitch + loadFactor * 10;
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.engineLfo.frequency.setTargetAtTime(7.5 + speedNorm * 14, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(
      140 + speedNorm * 240 + loadFactor * 110 + (isBoosting ? 140 : 0),
      now,
      0.08,
    );
    this.engineGain.gain.setTargetAtTime(
      (0.065 + speedNorm * 0.095 + loadFactor * 0.03 + (isBoosting ? 0.04 : 0)) * sv,
      now,
      0.08,
    );

    const scrapeLevel = Math.min(0.24, snowVolume * 0.052 + moundDrag * 0.18) * sv;
    this.scrapeGain.gain.setTargetAtTime(scrapeLevel, now, 0.05);
    if (this.scrapeFilter) {
      this.scrapeFilter.frequency.setTargetAtTime(980 + speedNorm * 1150, now, 0.08);
    }

    const crunchLevel = Math.min(0.22, (speedNorm * 0.05 + snowVolume * 0.038 + moundDrag * 0.24)) * sv;
    this.crunchGain.gain.setTargetAtTime(speed > 0.35 ? crunchLevel : 0, now, 0.05);
    if (this.crunchFilter) {
      this.crunchFilter.frequency.setTargetAtTime(260 + speedNorm * 280 + moundDrag * 140, now, 0.08);
    }

    this.driftGain.gain.setTargetAtTime(isDrifting ? 0.095 * sv : 0, now, 0.06);

    const wClamp = Math.max(0, Math.min(1, windIntensity));
    this.windGain.gain.setTargetAtTime((0.012 + wClamp * 0.065) * sv, now, 0.18);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(320 + wClamp * 380 + Math.sin(now * 0.65) * 85, now, 0.25);
    }
  }

  public playHydraulicHiss(goingUp: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return;
    const now = this.ctx.currentTime;
    const sv = this.sfxVolume;

    // Soft pneumatic valve hiss
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(goingUp ? 1900 : 1450, now);
    filt.frequency.exponentialRampToValueAtTime(goingUp ? 2800 : 880, now + 0.18);
    filt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * sv, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.24);

    // Subtle mechanical ram clunk
    this.tone(goingUp ? 132 : 96, 'triangle', 0.09, 0.14, now + (goingUp ? 0.14 : 0.02));
  }

  public playStormAlert(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(392.0, 'triangle', 0.16, 0.16, now);
    this.tone(523.25, 'triangle', 0.22, 0.18, now + 0.14);
  }

  public playStormCleared(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 'triangle', 0.24, 0.22, now + i * 0.075);
    });
  }

  public playSnowPlink(comboMultiplier: number): void {
    if (!this.ctx || !this.masterGain || this.muted || this.plinkCooldown > 0) return;
    this.plinkCooldown = 0.085;
    const now = this.ctx.currentTime;
    const baseIdx = Math.min(PENTATONIC.length - 1, Math.max(0, comboMultiplier - 1));
    const jitter = Math.random() < 0.35 ? 1 : 0;
    const freq = PENTATONIC[Math.min(PENTATONIC.length - 1, baseIdx + jitter)] * (0.98 + Math.random() * 0.04);
    this.tone(freq, 'triangle', 0.09, 0.14, now);
  }

  public playGoldDrift(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(659.25, 'sine', 0.14, 0.22, now);
    this.tone(880.0, 'sine', 0.16, 0.24, now + 0.06);
    this.tone(1174.66, 'triangle', 0.28, 0.25, now + 0.12);
  }

  public playComboUp(multiplier: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const root = 440 + multiplier * 80;
    this.tone(root, 'triangle', 0.12, 0.18, now);
    this.tone(root * 1.25, 'triangle', 0.18, 0.2, now + 0.07);
  }

  public playCashBank(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(987.77, 'sine', 0.1, 0.18, now);
    this.tone(1318.51, 'sine', 0.24, 0.2, now + 0.07);
  }

  public playBonk(strength: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 + strength * 45, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    g.gain.setValueAtTime(Math.max(0.001, 0.24 * Math.max(0.4, strength) * this.sfxVolume), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playUpgrade(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(523.25, 'triangle', 0.09, 0.2, now);
    this.tone(659.25, 'triangle', 0.1, 0.2, now + 0.06);
    this.tone(1046.5, 'sine', 0.28, 0.26, now + 0.12);
  }

  public playSellBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(587.33, 'sine', 0.1, 0.2, now);
    this.tone(880.0, 'sine', 0.12, 0.22, now + 0.05);
    this.tone(1174.66, 'triangle', 0.2, 0.24, now + 0.1);
    this.tone(1567.98, 'sine', 0.3, 0.2, now + 0.16);
  }

  public playSiloDrop(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(329.63, 'triangle', 0.12, 0.2, now);
    this.tone(440.0, 'triangle', 0.16, 0.2, now + 0.06);
  }

  public playLevelUp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 'triangle', 0.26, 0.22, now + i * 0.08);
    });
  }

  public playHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Playful dual-tone snowplow air horn
    this.tone(246.94, 'sawtooth', 0.24, 0.09, now);
    this.tone(311.13, 'sawtooth', 0.24, 0.09, now);
    this.tone(246.94, 'triangle', 0.22, 0.07, now + 0.27);
    this.tone(311.13, 'triangle', 0.22, 0.07, now + 0.27);
  }

  public playNpcHonk(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(587.33, 'triangle', 0.08, 0.08, now);
    this.tone(659.25, 'triangle', 0.09, 0.08, now + 0.11);
  }

  public playTickWarning(secondsLeft: number): void {
    const sec = Math.ceil(secondsLeft);
    if (sec === this.lastWarnSecond || sec > 10 || sec <= 0) return;
    this.lastWarnSecond = sec;
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(1760, 'sine', 0.12, 0.09, now);
    this.tone(2217, 'sine', 0.08, 0.06, now + 0.02);
  }

  public resetWarnings(): void {
    this.lastWarnSecond = -1;
  }

  public playShiftComplete(victory: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = victory ? [523.25, 659.25, 783.99, 1046.5] : [440, 392, 349.23];
    notes.forEach((f, i) => {
      this.tone(f, 'triangle', 0.28, 0.22, now + i * 0.11);
    });
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    gainLevel: number,
    startTime: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(Math.max(0.001, gainLevel * this.sfxVolume), startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  public dispose(): void {
    this.radio.dispose();
    try {
      this.ctx?.close();
    } catch {
      // ignore close errors
    }
    this.ctx = null;
  }
}
