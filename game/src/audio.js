// Every sound in Lantern Shoal is synthesised here: no audio files.
// A soft lake ambience (filtered noise), plips, splashes, reel clicks,
// and a little five-note catch chime that climbs with rarity.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// Gentle lapping water: looped noise through a slow-breathing lowpass.
function startAmbience() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, { type = "sine", gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashNoise(dur, gain, freq) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  const t0 = ctx.currentTime;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export const sfx = {
  castWhoosh() {
    splashNoise(0.35, 0.10, 900);
    tone(520, 0.3, { type: "triangle", gain: 0.05, slideTo: 180 });
  },
  plip() {
    tone(840, 0.16, { gain: 0.16, slideTo: 300 });
    splashNoise(0.18, 0.08, 1400);
  },
  nibble() {
    tone(620, 0.09, { gain: 0.07, slideTo: 480 });
  },
  bite() {
    tone(1180, 0.14, { type: "triangle", gain: 0.2, slideTo: 1500 });
    tone(1180, 0.14, { type: "triangle", gain: 0.16, slideTo: 1500, delay: 0.13 });
    splashNoise(0.25, 0.14, 1100);
  },
  hookSet() {
    tone(300, 0.2, { type: "triangle", gain: 0.18, slideTo: 720 });
  },
  reelClick() {
    tone(1900, 0.03, { type: "square", gain: 0.03 });
  },
  strain() {
    tone(140, 0.22, { type: "sawtooth", gain: 0.045, slideTo: 190 });
  },
  snap() {
    tone(1500, 0.1, { type: "square", gain: 0.12, slideTo: 240 });
    splashNoise(0.4, 0.16, 700);
  },
  escape() {
    tone(500, 0.4, { gain: 0.1, slideTo: 220 });
    splashNoise(0.3, 0.1, 900);
  },
  coin() {
    tone(1560, 0.12, { type: "triangle", gain: 0.12 });
    tone(2090, 0.2, { type: "triangle", gain: 0.1, delay: 0.07 });
  },
  // The catch chime climbs a pentatonic ladder; rarer fish ring higher
  // and longer, and the legendary gets a little flourish on top.
  catch(rarity) {
    const ladder = [523, 587, 659, 784, 880, 1046, 1175, 1318];
    const notes = 3 + rarity;
    for (let i = 0; i < notes; i++) {
      tone(ladder[Math.min(i + rarity, ladder.length - 1)], 0.34, {
        type: "triangle",
        gain: 0.16,
        delay: i * 0.09,
      });
    }
    splashNoise(0.5, 0.18, 800);
    if (rarity >= 4) {
      tone(1568, 0.7, { type: "triangle", gain: 0.14, delay: notes * 0.09 });
      tone(2093, 0.9, { gain: 0.1, delay: notes * 0.09 + 0.12 });
    }
  },
  buy() {
    tone(880, 0.12, { type: "triangle", gain: 0.14 });
    tone(1320, 0.22, { type: "triangle", gain: 0.12, delay: 0.08 });
  },
  denied() {
    tone(220, 0.18, { type: "triangle", gain: 0.12, slideTo: 180 });
  },
  dayEnd(won) {
    const seq = won ? [523, 659, 784, 1046] : [392, 349, 311, 262];
    seq.forEach((f, i) => tone(f, 0.5, { type: "triangle", gain: 0.15, delay: i * 0.16 }));
  },
};
