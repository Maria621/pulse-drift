let context;
let enabled = true;
let beat = 0;

export function activate(on = enabled) {
  enabled = on;
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (on) context.resume();
  else context.suspend();
}

function tone(hz, duration, wave, volume) {
  if (!enabled || !context) return;
  const t = context.currentTime;
  const osc = context.createOscillator();
  const envelope = context.createGain();
  osc.type = wave;
  osc.frequency.value = hz;
  envelope.gain.setValueAtTime(volume, t);
  envelope.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(envelope).connect(context.destination);
  osc.start(t);
  osc.stop(t + duration);
}

export function soundtrack(time) {
  const index = Math.floor(time * 7);
  if (beat === index) return;
  beat = index;
  const bass = [55, 65.41, 49, 73.42][Math.floor(index / 16) % 4];
  if (index % 2 === 0) tone(bass, 0.26, "triangle", 0.11);
  tone(bass * [4, 6, 8, 12, 6, 8, 4, 9][index % 8], 0.18, "sine", 0.035);
}

export function effect(event) {
  if (event === "hit") tone(66, 0.5, "sawtooth", 0.12);
  else tone(event === "energy" ? 988 : 523, 0.38, "triangle", 0.16);
}
