/**
 * Romantic procedural Web Audio synthesizer for music, wind, footsteps, and chimes.
 * Respects browser autoplay restrictions by initializing on user interaction.
 */
window.RaissaGame = window.RaissaGame || {};

window.RaissaGame.SoundManager = class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.windGain = null;
    this.delayNode = null;

    this.enabled = true;
    this.started = false;
    this.currentAreaId = 1;
    this.musicMode = "world"; // "world" | "sky" | "quiet"
    this.customAudio = null;
    this.musicTimer = null;
    this.stepIndex = 0;
    this.lastFootstepTime = 0;

    // Dreamy F major / D minor progression (warm & tender)
    this.progressions = {
      day: [
        { chord: [174.61, 261.63, 329.63, 440.0], melody: [659.25, 880.0, 783.99, 659.25] }, // Fmaj7
        { chord: [146.83, 220.0, 261.63, 349.23], melody: [587.33, 659.25, 698.46, 880.0] }, // Dm7
        { chord: [233.08, 293.66, 349.23, 440.0], melody: [698.46, 880.0, 1046.5, 880.0] }, // Bbmaj7
        { chord: [196.0, 261.63, 329.63, 440.0], melody: [783.99, 659.25, 587.33, 523.25] }  // C6/G
      ],
      night: [
        { chord: [146.83, 220.0, 261.63, 329.63], melody: [659.25, 783.99, 880.0, 1046.5] }, // Dm9
        { chord: [116.54, 174.61, 220.0, 293.66], melody: [587.33, 698.46, 880.0, 783.99] }, // Bbmaj7
        { chord: [174.61, 220.0, 261.63, 329.63], melody: [880.0, 783.99, 659.25, 587.33] }, // Fmaj7
        { chord: [130.81, 196.0, 246.94, 329.63], melody: [659.25, 587.33, 523.25, 659.25] }  // Cmaj7
      ],
      sky: [
        { chord: [174.61, 261.63, 349.23, 440.0], melody: [880.0, 880.0, 783.99, 698.46] }, // F
        { chord: [146.83, 220.0, 293.66, 349.23], melody: [698.46, 783.99, 880.0, 659.25] }, // Dm
        { chord: [233.08, 293.66, 349.23, 440.0], melody: [698.46, 698.46, 659.25, 587.33] }, // Bb
        { chord: [174.61, 261.63, 329.63, 440.0], melody: [659.25, 698.46, 880.0, 1046.5] }  // Fmaj7
      ]
    };
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.72 : 0;
    this.masterGain.connect(this.ctx.destination);

    // Gentle stereo-ish delay reverb tail for dreamy ambiance
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.36;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.32;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1800;

    this.delayNode.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(this.delayNode);
    delayFilter.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.42;
    this.musicGain.connect(this.masterGain);
    this.musicGain.connect(this.delayNode);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.masterGain);

    this._startWindBed();
    this._startMusicLoop();
    this.started = true;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.customAudio) {
      this.customAudio.muted = !enabled;
    }
    if (!this.ctx && enabled) {
      this.init();
      return;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(enabled ? 0.72 : 0, now, 0.12);
      if (enabled && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  setArea(areaId) {
    this.currentAreaId = areaId;
  }

  _startWindBed() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Soft pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.28;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.8;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.075;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    noise.start();
  }

  _startMusicLoop() {
    if (this.musicTimer) return;
    const beatMs = 820; // ~73 BPM gentle pace

    const tick = () => {
      if (this.ctx && this.enabled && this.ctx.state === "running" && this.musicMode !== "quiet") {
        let prog = this.currentAreaId >= 4 ? this.progressions.night : this.progressions.day;
        if (this.musicMode === "sky") {
          prog = this.progressions.sky;
        }
        const barIdx = Math.floor(this.stepIndex / 4) % prog.length;
        const beatInBar = this.stepIndex % 4;
        const bar = prog[barIdx];

        // Soft felt piano chord on beat 0 (and gentle harmonic echo on beat 2)
        if (beatInBar === 0) {
          bar.chord.forEach((freq, idx) => {
            this._playPianoNote(freq, this.ctx.currentTime + idx * 0.045, 2.8, 0.09);
          });
        } else if (beatInBar === 2) {
          this._playPianoNote(bar.chord[2], this.ctx.currentTime, 1.8, 0.045);
          this._playPianoNote(bar.chord[3], this.ctx.currentTime + 0.05, 1.8, 0.04);
        }

        // Delicate music-box melody note
        const melodyFreq = bar.melody[beatInBar];
        if (melodyFreq && (beatInBar !== 3 || Math.random() > 0.25)) {
          this._playMusicBoxNote(melodyFreq, this.ctx.currentTime + 0.02, 1.5, 0.055);
        }

        this.stepIndex++;
      }
      this.musicTimer = setTimeout(tick, beatMs);
    };

    tick();
  }

  _playPianoNote(freq, startTime, duration, volume) {
    if (!this.ctx || !this.musicGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, startTime);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, startTime);
    filter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.18;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }

  _playMusicBoxNote(freq, startTime, duration, volume) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);

    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(freq * 3, startTime);
    harmGain.gain.setValueAtTime(volume * 0.25, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.25);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(this.musicGain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + duration + 0.04);
    harmonic.stop(startTime + 0.3);
  }

  playFootstep() {
    if (!this.ctx || !this.enabled || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (now - this.lastFootstepTime < 0.26) return;
    this.lastFootstepTime = now;

    // Soft grassy/petal step tap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    const pitch = 115 + Math.random() * 25;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playLetterChime() {
    if (!this.ctx || !this.enabled) return;
    if (this.ctx.state === "suspended") this.ctx.resume();

    const notes = [659.25, 783.99, 987.77, 1318.51]; // E5 G5 B5 E6
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      this._playBell(freq, now + idx * 0.08, 1.4, 0.11);
    });
  }

  playNearbySparkle() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    this._playBell(1046.5, now, 0.65, 0.05);
    this._playBell(1318.51, now + 0.07, 0.75, 0.045);
  }

  playFinalMagic() {
    if (!this.ctx || !this.enabled) return;
    if (this.ctx.state === "suspended") this.ctx.resume();

    // Shimmering Fmaj9 harp/celesta cascade
    const notes = [
      349.23, 440.0, 523.25, 659.25, 783.99,
      880.0, 1046.5, 1318.51, 1567.98
    ];
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      this._playBell(freq, now + idx * 0.09, 2.5, 0.11);
    });
    // Warm supporting chord
    [174.61, 261.63, 329.63].forEach((freq) => {
      this._playPianoNote(freq, now + 0.05, 4.2, 0.12);
    });
  }

  playHugWarmth() {
    if (!this.ctx || !this.enabled) return;
    if (this.ctx.state === "suspended") this.ctx.resume();
    const now = this.ctx.currentTime;
    [349.23, 440.0, 523.25, 659.25, 880.0].forEach((freq, i) => {
      this._playBell(freq, now + i * 0.08, 1.8, 0.09);
    });
    [174.61, 261.63, 349.23].forEach((freq) => {
      this._playPianoNote(freq, now, 3.0, 0.1);
    });
  }

  playCutsceneSadChord() {
    if (!this.ctx || !this.enabled) return;
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.musicMode = "quiet";
    const now = this.ctx.currentTime;
    [146.83, 220.0, 261.63, 329.63].forEach((freq, i) => {
      this._playPianoNote(freq, now + i * 0.12, 4.5, 0.095);
    });
  }

  playSkySong() {
    const customUrl = window.RaissaGame && window.RaissaGame.CUSTOM_SONG_URL;
    if (customUrl) {
      this.musicMode = "quiet";
      try {
        if (this.customAudio) {
          this.customAudio.pause();
        }
        this.customAudio = new Audio(customUrl);
        this.customAudio.loop = true;
        this.customAudio.volume = 0.75;
        this.customAudio.muted = !this.enabled;
        this.customAudio.play().catch(() => {
          this.musicMode = "sky";
          this.stepIndex = 0;
        });
        return;
      } catch (e) {
        // Fallback to synthesized sky serenade
      }
    }
    this.musicMode = "sky";
    this.stepIndex = 0;
  }

  resetToWorldMusic() {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.currentTime = 0;
      this.customAudio = null;
    }
    this.musicMode = "world";
    this.stepIndex = 0;
  }

  _playBell(freq, startTime, duration, volume) {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(volume * 0.15, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(this.sfxGain);
    overGain.connect(this.delayNode);
    gain.connect(this.sfxGain);
    gain.connect(this.delayNode);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + 0.4);
  }
};
