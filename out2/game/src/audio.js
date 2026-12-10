// Every sound is made here with the Web Audio API, no sound files: a dull thunk for the hoe,
// a hiss for the can, a pluck for sowing, a snip for the sickle, a two-note chime for coin and
// a low swell for the tide at night. Audio starts on the first key or click, as browsers ask.

let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx !== null) return ctx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, length, type, volume, slideTo) {
  const ac = ensure();
  if (ac === null || muted) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + length);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + length);
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + length + 0.02);
}

function noise(length, volume, lowpass) {
  const ac = ensure();
  if (ac === null || muted) return;
  const now = ac.currentTime;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * length), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(master);
  src.start(now);
}

export const sfx = {
  unlock() {
    const ac = ensure();
    if (ac && ac.state === 'suspended') ac.resume();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted: () => muted,
  dirt() {
    tone(110, 0.12, 'triangle', 0.5, 60);
    noise(0.1, 0.4, 900);
  },
  thud() {
    tone(90, 0.08, 'square', 0.2, 70);
  },
  splash() {
    noise(0.35, 0.35, 2600);
  },
  fill() {
    noise(0.5, 0.25, 1200);
    tone(330, 0.3, 'sine', 0.12, 520);
  },
  sow() {
    tone(660, 0.06, 'triangle', 0.25, 880);
  },
  cut() {
    noise(0.07, 0.4, 5000);
    tone(520, 0.12, 'triangle', 0.2, 300);
  },
  shear() {
    noise(0.05, 0.4, 6000);
    noise(0.05, 0.3, 6000);
  },
  coin() {
    tone(988, 0.12, 'square', 0.12);
    setTimeout(() => tone(1319, 0.25, 'square', 0.12), 90);
  },
  error() {
    tone(180, 0.15, 'sawtooth', 0.12, 140);
  },
  tide() {
    noise(1.4, 0.3, 500);
  },
};
