class AutoAudio {
  unlock() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }

    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;

    this.ctx = new Context();
    const c = this.ctx;

    this.master = c.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(c.destination);

    this.engineGain = c.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(this.master);

    this.engine = [1, 2.03, 3.01].map((ratio, i) => {
      const oscillator = c.createOscillator();
      const gain = c.createGain();

      oscillator.type = i === 0 ? "triangle" : "sawtooth";
      oscillator.frequency.value = 45 * ratio;

      gain.gain.value = [0.42, 0.12, 0.055][i];

      oscillator.connect(gain);
      gain.connect(this.engineGain);
      oscillator.start();

      return { oscillator, ratio };
    });

    const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.noiseBuffer = buffer;

    const rain = c.createBufferSource();
    rain.buffer = buffer;
    rain.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2800;

    this.rainGain = c.createGain();
    this.rainGain.gain.value = 0;

    rain.connect(filter);
    filter.connect(this.rainGain);
    this.rainGain.connect(this.master);

    rain.start();

    this.traffic = Array.from({ length: 5 }, () => {
      const oscillator = c.createOscillator();
      const gain = c.createGain();
      const pan = c.createStereoPanner();

      oscillator.type = "triangle";
      gain.gain.value = 0;

      oscillator.connect(gain);
      gain.connect(pan);
      pan.connect(this.master);

      oscillator.start();

      return { oscillator, gain, pan };
    });
  }

  update(g) {
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const driving = g.screen === "play";

    this.master.gain.setTargetAtTime(
      g.save.sound ? 0.32 : 0,
      t,
      0.04
    );

    const speed = Math.abs(g.speed);
    const rpm = 42 + speed * 3.1 + (g.boost ? 20 : 0);

    for (const e of this.engine) {
      e.oscillator.frequency.setTargetAtTime(rpm * e.ratio, t, 0.06);
    }

    this.engineGain.gain.setTargetAtTime(
      driving ? 0.25 + speed * 0.015 : 0,
      t,
      0.08
    );

    this.rainGain.gain.setTargetAtTime(
      driving && g.weather === "rain" ? 0.13 : 0,
      t,
      0.2
    );

    const nearest = g.traffic
      .map(v => ({
        v,
        d: Math.hypot(v.x - g.x, v.z - g.z)
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);

    this.traffic.forEach((voice, i) => {
      const entry = nearest[i];

      if (!entry) return;

      const { v, d } = entry;

      const side =
        (v.x - g.x) * Math.cos(g.a) +
        (v.z - g.z) * Math.sin(g.a);

      voice.pan.pan.setTargetAtTime(
        Math.max(-1, Math.min(1, side / 12)),
        t,
        0.1
      );

      voice.gain.gain.setTargetAtTime(
        driving ? 0.19 / (1 + d * 0.27) : 0,
        t,
        0.1
      );

      voice.oscillator.frequency.setTargetAtTime(
        60 + v.speed * 3 + i * 6,
        t,
        0.08
      );
    });
  }

  tone(frequency, duration, volume, type = "sine", delay = 0) {
    if (!this.ctx) return;

    const c = this.ctx;
    const t = c.currentTime + delay;
    const oscillator = c.createOscillator();
    const gain = c.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(t);
    oscillator.stop(t + duration + 0.02);
  }

  noise(duration, volume) {
    if (!this.ctx) return;

    const c = this.ctx;
    const source = c.createBufferSource();
    const gain = c.createGain();

    source.buffer = this.noiseBuffer;

    gain.gain.setValueAtTime(volume, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      c.currentTime + duration
    );

    source.connect(gain);
    gain.connect(this.master);

    source.start();
    source.stop(c.currentTime + duration);
  }

  effect(name) {
    if (!this.ctx) return;

    if (name === "horn") {
      this.tone(395, 0.36, 0.4, "square");
      this.tone(495, 0.34, 0.23, "square");
    }

    if (name === "crash") {
      this.noise(0.32, 0.75);
      this.tone(67, 0.42, 0.6, "triangle");
    }

    if (name === "break") {
      this.noise(0.7, 0.7);
      this.tone(1200, 0.18, 0.18);
    }

    if (name === "pickup") {
      this.tone(720, 0.2, 0.22);
      this.tone(1080, 0.28, 0.2, "sine", 0.08);
    }

    if (name === "checkpoint") {
      this.tone(880, 0.18, 0.18);
    }

    if (name === "finish") {
      this.tone(550, 0.38, 0.25);
      this.tone(825, 0.45, 0.25, "sine", 0.12);
      this.tone(1100, 0.65, 0.2, "sine", 0.24);
    }
  }
}

export const audio = new AutoAudio();
