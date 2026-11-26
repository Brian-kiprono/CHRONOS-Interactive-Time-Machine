class ChronosSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private enabled = false;
  private currentFreq = 73.4;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 260;
      this.droneFilter.Q.value = 1.4;
      this.droneFilter.connect(this.masterGain);

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscA.type = 'sine';
      this.droneOscA.frequency.value = this.currentFreq;

      this.droneOscB = this.ctx.createOscillator();
      this.droneOscB.type = 'triangle';
      this.droneOscB.frequency.value = this.currentFreq * 1.5;

      const oscAGain = this.ctx.createGain();
      oscAGain.gain.value = 0.22;
      const oscBGain = this.ctx.createGain();
      oscBGain.gain.value = 0.08;

      this.droneOscA.connect(oscAGain);
      this.droneOscB.connect(oscBGain);
      oscAGain.connect(this.droneFilter);
      oscBGain.connect(this.droneFilter);

      this.droneOscA.start();
      this.droneOscB.start();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return true;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      if (!this.ensureContext() || !this.ctx || !this.masterGain) {
        this.enabled = false;
        return false;
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.32, now, 0.35);
      this.playChime(523.25, 0.25);
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.15);
    }
    return this.enabled;
  }

  public setEraTone(baseHz: number): void {
    this.currentFreq = baseHz;
    if (!this.ctx || !this.droneOscA || !this.droneOscB) return;
    const now = this.ctx.currentTime;
    this.droneOscA.frequency.setTargetAtTime(baseHz, now, 0.8);
    this.droneOscB.frequency.setTargetAtTime(baseHz * 1.5, now, 0.8);
  }

  public playWarpTransition(targetHz: number): void {
    this.setEraTone(targetHz);
    if (!this.enabled || !this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const sweepOsc = this.ctx.createOscillator();
    const sweepGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(targetHz * 0.75, now);
    sweepOsc.frequency.exponentialRampToValueAtTime(targetHz * 4.0, now + 0.65);
    sweepOsc.frequency.exponentialRampToValueAtTime(targetHz * 2.0, now + 1.55);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.65);
    filter.frequency.exponentialRampToValueAtTime(340, now + 1.6);
    filter.Q.value = 3.2;

    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(0.24, now + 0.55);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

    sweepOsc.connect(filter);
    filter.connect(sweepGain);
    sweepGain.connect(this.masterGain);

    sweepOsc.start(now);
    sweepOsc.stop(now + 1.7);

    // Arrival harmonic bell
    this.playChime(targetHz * 4, 0.14, 0.75);
  }

  public playArtifactInspect(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.playChime(587.33, 0.16, 0);
    this.playChime(880.0, 0.1, 0.08);
  }

  public playTick(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  private playChime(freq: number, peakGain: number, delay = 0): void {
    if (!this.ctx || !this.masterGain) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + 1.15);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new ChronosSoundEngine();
