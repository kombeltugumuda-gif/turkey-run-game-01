// Synthesised sound: every effect and the music loop are built with WebAudio, so the
// game ships no audio files and plays offline. Created lazily on the first user gesture.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A cheerful autumn jig, one note per step; the loop is the game's own tune.
  const MELODY = [
    523, 0, 659, 784, 659, 523, 440, 523,
    587, 0, 659, 587, 523, 440, 392, 0,
    523, 0, 659, 784, 880, 784, 659, 587,
    659, 587, 523, 440, 392, 440, 523, 0,
  ];
  const BASS = [131, 0, 0, 0, 165, 0, 0, 0, 175, 0, 0, 0, 196, 0, 165, 0];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  function gobbleBlip(when, freq) {
    tone(freq, 0.09, 'square', 0.16, when, freq * 0.6);
  }

  return {
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    click() {
      if (!ensure()) return;
      tone(660, 0.07, 'triangle', 0.2);
    },
    jump() {
      if (!ensure()) return;
      noise(0.18, 0.25, 900);
      tone(300, 0.16, 'sine', 0.14, 0, 620);
    },
    land() {
      if (!ensure()) return;
      noise(0.08, 0.18, 300);
    },
    dash() {
      if (!ensure()) return;
      noise(0.25, 0.3, 1600);
      tone(500, 0.2, 'sawtooth', 0.1, 0, 1100);
    },
    collect() {
      if (!ensure()) return;
      tone(880, 0.09, 'triangle', 0.22);
      tone(1318, 0.12, 'triangle', 0.2, 0.07);
    },
    feather() {
      if (!ensure()) return;
      [880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.12, 'triangle', 0.18, i * 0.06));
    },
    pie() {
      if (!ensure()) return;
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, i * 0.08));
    },
    hit() {
      if (!ensure()) return;
      tone(160, 0.3, 'sawtooth', 0.3, 0, 60);
      noise(0.2, 0.3, 400);
      gobbleBlip(0.05, 320);
      gobbleBlip(0.14, 240);
    },
    gobble() {
      if (!ensure()) return;
      gobbleBlip(0, 420);
      gobbleBlip(0.09, 360);
      gobbleBlip(0.18, 300);
      gobbleBlip(0.27, 380);
      gobbleBlip(0.36, 260);
    },
    knifeWhistle() {
      if (!ensure()) return;
      tone(1400, 0.35, 'sine', 0.12, 0, 700);
    },
    knifeThrow() {
      if (!ensure()) return;
      noise(0.12, 0.2, 2400);
    },
    stageJingle() {
      if (!ensure()) return;
      [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, i * 0.09));
    },
    escaped() {
      if (!ensure()) return;
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 0.11));
      gobbleBlip(0.1, 420);
      gobbleBlip(0.2, 360);
      gobbleBlip(0.3, 300);
    },
    caught() {
      if (!ensure()) return;
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.14, i * 0.3));
      gobbleBlip(0.2, 300);
      gobbleBlip(0.35, 220);
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicStep = 0;
      musicTimer = window.setInterval(() => {
        if (!ctx || muted) return;
        const note = MELODY[musicStep % MELODY.length];
        const bass = BASS[musicStep % BASS.length];
        if (note) {
          const t = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = note;
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.5, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(gain);
          gain.connect(musicGain);
          osc.start(t);
          osc.stop(t + 0.24);
        }
        if (bass) {
          const t = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = bass;
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.6, t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          osc.connect(gain);
          gain.connect(musicGain);
          osc.start(t);
          osc.stop(t + 0.32);
        }
        musicStep += 1;
      }, 210);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
