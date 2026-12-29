import { newRace, steer, turbo, tick, zones, STEP } from "./race.mjs";
import { renderer } from "./art.mjs";
import { activate, soundtrack, effect } from "./audio.mjs";

const $ = id => document.getElementById(id);
const draw = renderer(document.querySelector("canvas"));
const dialog = document.querySelector("dialog");
const progress = document.querySelector("progress");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let state = "menu";
let race = newRace();
let record = 0;
let messageUntil = 0;
let previous = 0;
let accumulator = 0;
try { record = Number(localStorage.getItem("pulse.best")) || 0; } catch {}

function transition(next) {
  state = next;
  accumulator = 0;
  const menu = next === "menu";
  if (menu) race = newRace();
  $("menu").hidden = !menu;
  $("record").textContent = record ? "RECORDE " + record : "";
  $("controls").hidden = $("pause").hidden = next !== "playing";
  $("hud").hidden = menu;
  if (dialog.open) dialog.close();
}

function modal(mode, title, details, action) {
  transition(mode);
  $("title").textContent = title;
  $("details").textContent = details;
  $("resume").textContent = action;
  $("home").hidden = mode === "help";
  dialog.showModal();
}

function tell(text) {
  $("message").textContent = text;
  messageUntil = race.time + 1;
}

function start() {
  activate();
  race = newRace();
  transition("playing");
  tell("Desvie dos carros!");
}

function pause() {
  if (state === "playing") modal("paused", "Pausa", "A corrida está pausada.", "Continuar");
}

function finish() {
  record = Math.max(race.score, record);
  try { localStorage.setItem("pulse.best", record); } catch {}
  modal("end", race.result === "win" ? "Chegada!" : "Fim da corrida",
    race.score + " pontos · " + Math.floor(race.distance) + " m · " +
    race.passed + " ultrapassagens · Recorde " + record, "Jogar de novo");
}

function resume() {
  if (state === "paused") transition("playing");
  else if (state === "end") start();
  else transition("menu");
}

function command(key) {
  if (state !== "playing") return;
  if (key === "left" || key === "right") steer(race, key === "left" ? -1 : 1);
  if (key === "boost" && turbo(race)) {
    effect("boost");
    tell("TURBO • ESCUDO ATIVO");
  }
}

$("help").onclick = () => modal("help", "Como jogar",
  "Complete 4,5 km com três vidas. Use ← e → ou A e D para mudar de faixa. No celular, toque nas setas. Colete raios e pressione Espaço ou Turbo para ficar protegido por 2,4 s. Cada ultrapassagem vale 100 pontos. P ou Esc pausa a corrida.",
  "Entendi");
$("start").onclick = start;
$("home").onclick = () => transition("menu");
$("resume").onclick = resume;
$("pause").onclick = pause;
$("sound").onclick = () => {
  const on = $("sound").getAttribute("aria-pressed") !== "true";
  $("sound").setAttribute("aria-pressed", String(on));
  activate(on);
};
dialog.oncancel = event => {
  event.preventDefault();
  if (state === "end") transition("menu");
  else resume();
};
for (const key of ["left", "right", "boost"]) {
  const button = $(key);
  button.onpointerdown = event => {
    if (event.button === 0) command(key);
  };
  // Keyboard and assistive activation have no preceding pointer event.
  button.onclick = event => {
    if (event.detail === 0) command(key);
  };
}
window.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.code;
  if (state === "playing") {
    const keys = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "boost" };
    if (keys[key]) {
      event.preventDefault();
      command(keys[key]);
    }
    if (key === "KeyP" || key === "Escape") {
      event.preventDefault();
      pause();
    }
  } else if (state === "paused" && key === "KeyP") resume();
  else if (state === "menu" && key === "Enter" && document.activeElement === document.body) start();
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
window.addEventListener("blur", pause);

function hud() {
  $("hud").dataset.lane = race.lane;
  $("points").textContent = String(race.score).padStart(6, "0");
  $("lives").textContent = "♥".repeat(race.lives);
  $("sector").textContent = zones[race.zone] + " • " + Math.floor(race.distance) + " / 4500 m";
  progress.value = race.distance;
  $("speed").textContent = Math.round(race.speed * 3.6) + " km/h";
  $("boost").textContent = race.boost > 0 ? "⚡ " + race.boost.toFixed(1) + " s" : "⚡ TURBO ×" + race.charge;
  $("boost").disabled = !race.charge || race.boost > 0;
  if (race.time > messageUntil) $("message").textContent = "";
}

function frame(now) {
  const elapsed = Math.min(.1, (now - previous) / 1000);
  previous = now;
  if (state === "playing") {
    accumulator += elapsed;
    while (accumulator >= STEP && !race.result) {
      for (const event of tick(race)) {
        effect(event);
        tell({ energy: "+200 ENERGIA", break: "+300 TURBO", hit: "−1 VIDA" }[event]);
      }
      accumulator -= STEP;
    }
    soundtrack(race.time);
    hud();
    if (race.result) finish();
  }
  draw(race, state === "menu" || state === "help", reducedMotion.matches ? 0 : now / 1000);
  requestAnimationFrame(frame);
}
transition("menu");
requestAnimationFrame(frame);
