// Procedural Web Audio API lofi music synthesizer using Chris Wilson's lookahead scheduler
// (25ms timer tick, 120ms lookahead) — zero external audio files.

import { getRadioStation, midiToFreq, RadioStation } from './radio';

const SCHEDULE_INTERVAL_MS = 25;
const LOOKAHEAD_SEC = 0.12;

export class LofiRadioSynth {
  private ctx: AudioContext | null = null;
  private busGain: GainNode | null = null;
  private crackleGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private masterFilter: BiquadFilterNode | null = null;

  private stationIndex = 0;
  private playing = false;
  private volume = 0.55;
  private muted = false;

  private timerId: number | null = null;
  private nextNoteTime = 0;
  private step = 0; // 16th-note step within 4-bar (64-step) loop
  private phraseOffset = 0;

  public attach(ctx: AudioContext, destination: AudioNode, noiseBuf: AudioBuffer): void {
    this.ctx = ctx;
    this.noiseBuf = noiseBuf;

    // Warm tape low-pass bus so every station feels cozy & velvety
    this.masterFilter = ctx.createBiquadFilter();
    this.masterFilter.type = 'lowpass';
    this.masterFilter.frequency.value = 2600;
    this.masterFilter.Q.value = 0.6;

    this.busGain = ctx.createGain();
    this.busGain.gain.value = this.targetGain();

    this.masterFilter.connect(this.busGain);
    this.busGain.connect(destination);

    // Subtle dusty vinyl crackle bed
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = noiseBuf;
    crackleSrc.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 3200;
    hp.Q.value = 1.4;

    this.crackleGain = ctx.createGain();
    this.crackleGain.gain.value = 0;

    crackleSrc.connect(hp);
    hp.connect(this.crackleGain);
    this.crackleGain.connect(this.busGain);
    crackleSrc.start();

    this.applyStationFilter();
    if (this.playing) {
      this.startScheduler();
    }
  }

  public setState(stationIndex: number, playing: boolean, volume: number, muted: boolean): void {
    const stationChanged = stationIndex !== this.stationIndex;
    this.stationIndex = stationIndex;
    this.playing = playing;
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;

    if (stationChanged) {
      this.step = 0;
      this.phraseOffset = (this.phraseOffset + 1) % 3;
      this.applyStationFilter();
    }

    this.updateGains();

    if (this.ctx && this.playing) {
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
  }

  private targetGain(): number {
    if (!this.playing || this.muted) return 0;
    return this.volume * 0.42;
  }

  private applyStationFilter(): void {
    if (!this.ctx || !this.masterFilter) return;
    const st = getRadioStation(this.stationIndex);
    const cutoff = st.leadStyle === 'bell' ? 3600 : st.leadStyle === 'pluck' ? 2450 : 2150;
    this.masterFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.12);
  }

  private updateGains(): void {
    if (!this.ctx || !this.busGain || !this.crackleGain) return;
    const now = this.ctx.currentTime;
    const st = getRadioStation(this.stationIndex);
    this.busGain.gain.setTargetAtTime(this.targetGain(), now, 0.08);
    this.crackleGain.gain.setTargetAtTime(
      this.playing && !this.muted ? st.crackle : 0,
      now,
      0.15,
    );
  }

  private startScheduler(): void {
    if (!this.ctx || this.timerId !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.timerId = window.setInterval(() => this.schedule(), SCHEDULE_INTERVAL_MS);
  }

  private stopScheduler(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private schedule(): void {
    if (!this.ctx || !this.playing || this.ctx.state !== 'running') return;
    const st = getRadioStation(this.stationIndex);
    const sixteenth = 60 / st.bpm / 4;

    while (this.nextNoteTime < this.ctx.currentTime + LOOKAHEAD_SEC) {
      const swingShift = this.step % 2 === 1 ? sixteenth * st.swing : 0;
      this.triggerStep(st, this.step, this.nextNoteTime + swingShift, sixteenth);
      this.nextNoteTime += sixteenth;
      this.step = (this.step + 1) % 64;
    }
  }

  private triggerStep(st: RadioStation, step: number, time: number, sixteenth: number): void {
    const bar = Math.floor(step / 16) % st.chords.length;
    const beatStep = step % 16;

    // 1. Lush warm chord pad on beat 1 (plus gentle re-voicing on beat 3.5 for Rhodes/Pluck)
    if (beatStep === 0) {
      this.playChord(st, st.chords[bar], time, sixteenth * 14.5);
      this.playBass(st.bass[bar], time, sixteenth * 10);
    } else if (beatStep === 10 && st.leadStyle !== 'bell') {
      this.playChord(st, st.chords[bar], time, sixteenth * 5, 0.55);
      this.playBass(st.bass[bar] + 7, time, sixteenth * 4.5, 0.65);
    }

    // 2. Cozy sparse boom-bap / brushed drum groove
    if (st.leadStyle === 'bell') {
      if (beatStep === 0 || beatStep === 8) this.playKick(time, 0.16);
      if (beatStep === 12) this.playSnare(time, 0.04);
      if (beatStep % 4 === 2) this.playHat(time, 0.025);
    } else if (st.leadStyle === 'pluck') {
      if (beatStep === 0 || beatStep === 7 || beatStep === 10) this.playKick(time, 0.28);
      if (beatStep === 4 || beatStep === 12) this.playSnare(time, 0.11);
      if (beatStep % 2 === 0) this.playHat(time, beatStep % 4 === 2 ? 0.045 : 0.028);
    } else {
      if (beatStep === 0 || beatStep === 10) this.playKick(time, 0.22);
      if (beatStep === 4 || beatStep === 12) this.playSnare(time, 0.085);
      if (beatStep % 2 === 0) this.playHat(time, beatStep % 4 === 2 ? 0.036 : 0.02);
    }

    // 3. Delicate melodic motif notes
    const motifHit =
      (beatStep === 2 || beatStep === 6 || beatStep === 11 || beatStep === 14) &&
      ((step * 7 + bar * 3 + this.phraseOffset) % 5 < 3);
    if (motifHit) {
      const pool = st.melodyPool;
      const note = pool[(step * 3 + bar * 2 + this.phraseOffset) % pool.length];
      this.playMelodyNote(st, note, time, sixteenth * 3.8);
    }
  }

  private playChord(
    st: RadioStation,
    notes: ReadonlyArray<number>,
    time: number,
    dur: number,
    vel = 1,
  ): void {
    if (!this.ctx || !this.masterFilter) return;
    const perNote = (st.leadStyle === 'bell' ? 0.045 : 0.055) * vel;
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = st.leadStyle === 'pluck' ? 'triangle' : 'sine';
      const detune = (i - 2) * 3.5;
      osc.frequency.setValueAtTime(midiToFreq(notes[i]), time);
      osc.detune.setValueAtTime(detune, time);

      const start = time + i * 0.018;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(perNote, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      osc.connect(g);
      g.connect(this.masterFilter);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    }
  }

  private playBass(midi: number, time: number, dur: number, vel = 1): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.16 * vel, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playMelodyNote(st: RadioStation, midi: number, time: number, dur: number): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = st.leadStyle === 'bell' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    const peak = st.leadStyle === 'bell' ? 0.075 : 0.06;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + (st.leadStyle === 'pluck' ? 0.012 : 0.025));
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playKick(time: number, gainLevel: number): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    g.gain.setValueAtTime(gainLevel, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
    osc.connect(g);
    g.connect(this.masterFilter);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  private playSnare(time: number, gainLevel: number): void {
    if (!this.ctx || !this.noiseBuf || !this.masterFilter) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterFilter);
    src.start(time);
    src.stop(time + 0.13);
  }

  private playHat(time: number, gainLevel: number): void {
    if (!this.ctx || !this.noiseBuf || !this.masterFilter) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterFilter);
    src.start(time);
    src.stop(time + 0.055);
  }

  public dispose(): void {
    this.stopScheduler();
    this.ctx = null;
    this.busGain = null;
    this.crackleGain = null;
    this.masterFilter = null;
    this.noiseBuf = null;
  }
}
