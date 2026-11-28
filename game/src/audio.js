// KEYSTONE — sound made from oscillators, not files. The audio context is created on
// the first click or key so browsers allow it; every effect is a short shaped burst:
// a mine thud, a place click, a collapse rumble, a hurt stab and the win chime. Every
// action has its own voice, and the creak is the one that says "this block is leaving".
export function createAudio() {
  let ac = null;
  let master = null;
  let noise = null;

  function context() {
    if (!ac) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = 0.5;
      master.connect(ac.destination);
      const len = Math.floor(ac.sampleRate * 0.6);
      noise = ac.createBuffer(1, len, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(freq, dur, type = 'sine', gain = 0.2, slide = 0) {
    const a = context();
    if (!a) return;
    const osc = a.createOscillator();
    const g = a.createGain();
    const t = a.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function burst(dur, gain = 0.25, cutoff = 900, q = 1) {
    const a = context();
    if (!a || !noise) return;
    const src = a.createBufferSource();
    src.buffer = noise;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = q;
    const g = a.createGain();
    const t = a.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  return {
    unlock() {
      context();
    },
    mine(hard) {
      burst(0.09, hard ? 0.3 : 0.18, hard ? 520 : 780, 2);
      tone(hard ? 84 : 120, 0.07, 'triangle', 0.1, -30);
    },
    breakBlock() {
      burst(0.16, 0.26, 620, 1.4);
      tone(70, 0.14, 'sine', 0.14, -24);
    },
    place() {
      tone(320, 0.06, 'square', 0.07, 60);
      burst(0.05, 0.12, 1500, 3);
    },
    // stage 0 is the first warning crack, stage 1 the last creak before the fall.
    creak(stage = 0) {
      const base = stage ? 150 : 210;
      tone(base, stage ? 0.34 : 0.2, 'sawtooth', stage ? 0.1 : 0.06, -60);
      burst(stage ? 0.3 : 0.18, stage ? 0.16 : 0.1, stage ? 900 : 1500, 6);
    },
    collapse() {
      burst(0.85, 0.4, 320, 0.8);
      tone(52, 0.8, 'sawtooth', 0.1, -26);
      tone(38, 1.1, 'sine', 0.12, -12);
    },
    hurt() {
      tone(200, 0.2, 'sawtooth', 0.16, -140);
      burst(0.16, 0.2, 500, 1);
    },
    crystal() {
      tone(880, 0.18, 'sine', 0.14, 220);
      setTimeout(() => tone(1320, 0.26, 'sine', 0.12, 120), 90);
    },
    jump() {
      tone(240, 0.09, 'triangle', 0.05, 90);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => setTimeout(() => tone(f, 0.55, 'sine', 0.16, 0), i * 110));
      setTimeout(() => burst(0.5, 0.15, 2400, 2), 220);
    },
    lose() {
      tone(220, 0.5, 'sine', 0.14, -150);
      setTimeout(() => tone(110, 0.8, 'triangle', 0.12, -60), 160);
    },
  };
}
