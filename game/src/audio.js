// Every sound TIDEFALL makes, built from oscillators and noise at the moment it plays: no audio
// files, nothing to download. A quiet ocean runs underneath, the whole mix is muffled when your
// head is under water, and the context is only created on the first real gesture, as browsers
// require.
//
// Sounds: dig, place, splash, tide (the horn), pearl (a chime), coral (a soft bloom), drown, win.

const MASTER = 0.55;
const DRY = 18000;
const WET = 620;

export function createAudio() {
  let ctx = null;
  let master = null;
  let filter = null;
  let noiseBuffer = null;
  let ambience = null;
  let muted = false;

  function build() {
    if (ctx) return true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx();
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = DRY;
    filter.Q.value = 0.4;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER;
    master.connect(filter);
    filter.connect(ctx.destination);

    // Two seconds of white noise, reused by every burst and by the sea itself.
    const length = Math.floor(ctx.sampleRate * 2);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      // Pink-ish: a little of yesterday's sample keeps it from hissing.
      last = last * 0.72 + (Math.random() * 2 - 1) * 0.28;
      data[i] = last;
    }
    return true;
  }

  function now() {
    return ctx.currentTime;
  }

  function noise(duration, gainValue) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    source.playbackRate.value = 0.8 + Math.random() * 0.4;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(master);
    const t = now();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.start(t, Math.random() * 1.5);
    source.stop(t + duration + 0.05);
    return gain;
  }

  function tone(freq, duration, gainValue, type = 'sine', slideTo = null, delay = 0) {
    const osc = ctx.createOscillator();
    osc.type = type;
    const gain = ctx.createGain();
    const t = now() + delay;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
    return gain;
  }

  const sounds = {
    dig() {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(880, now());
      band.frequency.exponentialRampToValueAtTime(260, now() + 0.12);
      band.Q.value = 0.9;
      band.connect(master);
      const grain = ctx.createBufferSource();
      grain.buffer = noiseBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.5, now());
      gain.gain.exponentialRampToValueAtTime(0.0001, now() + 0.13);
      grain.connect(gain);
      gain.connect(band);
      grain.start(now(), Math.random());
      grain.stop(now() + 0.15);
      tone(150, 0.09, 0.22, 'sine', 90);
    },
    place() {
      noise(0.1, 0.22);
      tone(210, 0.11, 0.26, 'triangle', 120);
      tone(430, 0.05, 0.08, 'square', 320);
    },
    splash() {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 0.7;
      band.frequency.setValueAtTime(1900, now());
      band.frequency.exponentialRampToValueAtTime(520, now() + 0.45);
      band.connect(master);
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now());
      gain.gain.exponentialRampToValueAtTime(0.3, now() + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now() + 0.5);
      source.connect(gain);
      gain.connect(band);
      source.start(now(), Math.random());
      source.stop(now() + 0.55);
      // Bubbles coming up behind the spray.
      for (let i = 0; i < 3; i += 1) {
        tone(420 + Math.random() * 620, 0.05, 0.05, 'sine', 900 + Math.random() * 500, 0.05 + i * 0.06);
      }
    },
    tide() {
      // A horn under the horizon: two low voices and a swell of water behind them.
      tone(58, 1.5, 0.3, 'triangle', 46);
      tone(87, 1.3, 0.16, 'sine', 70, 0.04);
      tone(29, 1.7, 0.34, 'sine', 24, 0.02);
      noise(1.5, 0.12);
    },
    pearl() {
      // A bell you could hear across the water.
      const partials = [
        [1046.5, 1.5, 0.2],
        [1568.0, 1.1, 0.12],
        [2093.0, 0.8, 0.07],
        [3136.0, 0.5, 0.035],
      ];
      for (const [freq, life, level] of partials) {
        tone(freq, life, level, 'sine');
        tone(freq * 1.004, life * 0.8, level * 0.4, 'triangle');
      }
      noise(0.5, 0.08);
    },
    coral() {
      tone(300, 0.28, 0.1, 'triangle', 560);
      tone(452, 0.24, 0.05, 'sine', 780, 0.03);
      noise(0.22, 0.07);
    },
    drown() {
      // Water where the air was: a muffled roar, then one long low note going under.
      const band = ctx.createBiquadFilter();
      band.type = 'lowpass';
      band.frequency.setValueAtTime(900, now());
      band.frequency.exponentialRampToValueAtTime(140, now() + 1.1);
      band.connect(master);
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now());
      gain.gain.exponentialRampToValueAtTime(0.3, now() + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now() + 1.4);
      source.connect(gain);
      gain.connect(band);
      source.start(now(), Math.random());
      source.stop(now() + 1.5);
      tone(120, 1.3, 0.2, 'sine', 52);
    },
    win() {
      const notes = [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91];
      notes.forEach((freq, i) => {
        const delay = i * 0.16;
        tone(freq, 2.4 - i * 0.16, 0.16, 'sine', null, delay);
        tone(freq * 2, 1.2, 0.05, 'triangle', null, delay);
      });
      tone(146.83, 2.6, 0.12, 'sine', null, 0);
      noise(2.2, 0.06);
    },
  };

  function startAmbience() {
    if (ambience || !ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    source.playbackRate.value = 0.5;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    source.connect(band);
    band.connect(gain);
    gain.connect(master);

    // Slow breathing on both the level and the tone, so it never sounds like a hiss.
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.11;
    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.032;
    swell.connect(swellGain);
    swellGain.connect(gain.gain);
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.047;
    const driftGain = ctx.createGain();
    driftGain.gain.value = 160;
    drift.connect(driftGain);
    driftGain.connect(band.frequency);

    source.start();
    swell.start();
    drift.start();
    ambience = { source, swell, drift, gain };
  }

  return {
    /** Called from a click or a key press: browsers only let sound start after one. */
    unlock() {
      if (!build()) return;
      if (ctx.state === 'suspended') ctx.resume();
      startAmbience();
    },
    play(name) {
      if (!build() || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      const sound = sounds[name];
      if (!sound) return;
      try {
        sound();
      } catch {
        // A voice that cannot start is not worth crashing the frame for.
      }
    },
    setUnderwater(on) {
      if (!ctx) return;
      filter.frequency.setTargetAtTime(on ? WET : DRY, ctx.currentTime, 0.12);
    },
    get muted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.03);
      if (!muted) {
        build();
        if (ctx && ctx.state === 'suspended') ctx.resume();
        startAmbience();
      }
      return muted;
    },
  };
}
