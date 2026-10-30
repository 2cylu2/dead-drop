export type Cue = 'save' | 'lock' | 'move' | 'trap' | 'capture' | 'escape';
type Bus = 'music' | 'cue';
type Options = {
  context?: () => AudioContext;
  repeat?: (tick: () => void) => () => void;
  onPlaying?: (playing: boolean) => void;
  onError?: () => void;
};
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
// Original, slow minor-seventh/ninth progression. No recorded or remote assets.
const SCORE = [[50, 57, 60, 64], [43, 53, 58, 62], [45, 55, 60, 64], [50, 57, 60, 65]];
const CUES: Record<Cue, number[]> = {
  save: [440], lock: [330, 440], move: [220, 277],
  trap: [392, 494, 587], capture: [330, 415, 494, 659], escape: [294, 247, 196],
};

export class NoirAudio {
  enabled = true;
  music = true;
  volume = .3;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private cueBus: GainNode | null = null;
  private cancelMusic: (() => void) | null = null;
  private voices = new Map<OscillatorNode, { gain: GainNode; bus: Bus }>();
  private visible = true;
  private disposed = false;
  private playing = false;
  private chord = 0;
  private nextChord = 0;
  constructor(privateOptions: Options = {}) { this.options = privateOptions; }
  private options: Options;

  private notify(value: boolean) {
    if (this.playing === value) return;
    this.playing = value;
    this.options.onPlaying?.(value);
  }
  private ensureContext() {
    if (this.context) return this.context;
    const context = (this.options.context ?? (() => new AudioContext()))();
    this.context = context;
    this.master = context.createGain(); this.master.gain.value = 0;
    this.musicBus = context.createGain(); this.musicBus.gain.value = .22;
    this.cueBus = context.createGain(); this.cueBus.gain.value = .12;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 1100; filter.Q.value = .3;
    this.musicBus.connect(filter); filter.connect(this.master);
    this.cueBus.connect(this.master); this.master.connect(context.destination);
    context.onstatechange = () => {
      if (this.disposed) return;
      if (context.state === 'running') this.activate();
      else { this.stopMusic(); this.stopVoices(); this.notify(false); }
    };
    return context;
  }
  // resume() may stay pending under autoplay policy. A later user gesture retries
  // the same context; it never creates a second score or ignores a mute request.
  start() {
    if (this.disposed || !this.enabled || !this.visible || this.volume === 0) return;
    try {
      const context = this.ensureContext();
      if (context.state === 'running') this.activate();
      else void context.resume().then(() => this.activate()).catch((error: unknown) => {
        if (!this.disposed && !(error instanceof Error && error.name === 'NotAllowedError')) this.options.onError?.();
      });
    } catch { this.options.onError?.(); }
  }
  private activate() {
    if (this.disposed || !this.enabled || !this.visible || this.volume === 0 || this.context?.state !== 'running') return;
    this.master!.gain.setTargetAtTime(this.volume, this.context.currentTime, .05);
    this.notify(true);
    if (this.music && !this.cancelMusic) {
      this.nextChord = this.context.currentTime + .04;
      if (!this.scheduleMusic()) return;
      const repeat = this.options.repeat ?? ((tick: () => void) => {
        const timer = setInterval(tick, 500); return () => clearInterval(timer);
      });
      this.cancelMusic = repeat(() => this.scheduleMusic());
    }
  }
  private voice(hz: number, start: number, duration: number, peak: number, attack: number, bus: Bus, type: OscillatorType = 'sine') {
    const context = this.context!;
    const oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = type; oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, start + duration * .72);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    oscillator.connect(gain); gain.connect(bus === 'music' ? this.musicBus! : this.cueBus!);
    this.voices.set(oscillator, { gain, bus });
    oscillator.onended = () => {
      oscillator.disconnect(); gain.disconnect(); this.voices.delete(oscillator);
    };
    oscillator.start(start); oscillator.stop(start + duration + .02);
  }
  private scheduleMusic() {
    if (!this.context || !this.enabled || !this.music || !this.visible || this.context.state !== 'running') return false;
    try {
      const now = this.context.currentTime;
      if (this.nextChord < now) this.nextChord = now + .04;
      while (this.nextChord < now + 1.25) {
        const notes = SCORE[this.chord++ % SCORE.length], at = this.nextChord;
        notes.forEach(note => this.voice(frequency(note), at, 8.4, .065, 1.8, 'music', 'triangle'));
        this.voice(frequency(notes[0] - 12), at, 4.8, .1, .12, 'music');
        this.voice(frequency(notes[0] - 12), at + 4, 3.6, .065, .15, 'music');
        this.voice(frequency(notes[3] + 12), at + 2.5, 2.2, .024, .02, 'music');
        this.voice(frequency(notes[2] + 12), at + 6, 2, .018, .02, 'music');
        this.nextChord += 8;
      }
      return true;
    } catch { this.stopMusic(); this.options.onError?.(); return false; }
  }
  play(cue: Cue) {
    if (this.disposed || !this.enabled || !this.visible || !this.context || this.context.state !== 'running' || this.volume === 0) return;
    try { CUES[cue].forEach((hz, i) => this.voice(hz, this.context!.currentTime + i * .085, .21, .9, .012, 'cue')); }
    catch { this.options.onError?.(); }
  }
  private stopVoices(bus?: Bus) {
    for (const [oscillator, voice] of this.voices) {
      if (bus && voice.bus !== bus) continue;
      try { oscillator.stop(); } catch { /* Already ended. */ }
      oscillator.disconnect(); voice.gain.disconnect(); this.voices.delete(oscillator);
    }
  }
  private stopMusic() {
    this.cancelMusic?.(); this.cancelMusic = null;
    this.stopVoices('music');
  }
  private pause() {
    this.stopMusic(); this.stopVoices();
    if (this.context && this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime);
      this.master.gain.setValueAtTime(0, this.context.currentTime);
      void this.context.suspend().catch(() => {});
    }
    this.notify(false);
  }
  setEnabled(value: boolean) { this.enabled = value; if (!value) this.pause(); }
  setMusic(value: boolean) {
    this.music = value;
    if (!value) this.stopMusic(); else if (this.playing) this.activate();
  }
  setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, .03);
    if (this.volume === 0) this.pause();
  }
  setVisible(value: boolean) { this.visible = value; if (!value) this.pause(); else this.start(); }
  dispose() {
    this.disposed = true; this.pause();
    if (this.context) { this.context.onstatechange = null; void this.context.close().catch(() => {}); }
  }
}
