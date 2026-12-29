let wind;
let audio,
  engine,
  volume,
  filter,
  enabled = true;
export function activate(on) {
  enabled = on;
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    wind = airNoise(audio);
    engine = audio.createOscillator();
    engine.type = "sawtooth";
    filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    volume = audio.createGain();
    volume.gain.value = 0;
    engine.connect(filter).connect(volume).connect(audio.destination);
    engine.start();
  }
  if (on) audio.resume();
  else audio.suspend();
}
export function motor(p) {
  if (!audio) return;
  const t = audio.currentTime;
  wind(p, t);
  volume.gain.setTargetAtTime(
    !p ? 0 : p.air ? 0.014 : p.boost ? 0.065 : 0.035,
    t,
    0.05,
  );
  if (!p) return;
  const rpm = clampedRPM(p.v);
  engine.frequency.setTargetAtTime(
    p.air ? 80 : 43 + rpm * 73 + p.v * 0.75,
    t,
    0.076,
  );
  filter.frequency.setTargetAtTime(
    p.air ? 152 : p.boost ? 870 : 288 + p.v * 4,
    t,
    0.07,
  );
}
function clampedRPM(v) {
  const gear = Math.min(5, Math.floor(v / 12));
  return Math.min(1, (v - gear * 12) / 12);
}
export function effect(type) {
  if (!enabled || !audio) return;
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  tone.frequency.value = type === "land" ? 132 : 420;
  tone.frequency.exponentialRampToValueAtTime(
    type === "land" ? 33 : 930,
    t + 0.23,
  );
  gain.gain.setValueAtTime(0.1, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(t + 0.37);
}
function airNoise(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const breeze = ctx.createBufferSource(),
    low = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  breeze.buffer = buf;
  breeze.loop = true;
  low.type = "lowpass";
  low.Q.value = 0.35;
  gain.gain.value = 0;
  breeze.connect(low).connect(gain).connect(ctx.destination);
  breeze.start();
  return (p, t) => {
    const speed = p ? p.v / 75 : 0;
    gain.gain.setTargetAtTime(speed * speed * (p?.air ? 0.32 : 0.13), t, 0.14);
    low.frequency.setTargetAtTime(
      240 + speed * 760 + (p?.boost ? 410 : 0),
      t,
      0.12,
    );
  };
}
