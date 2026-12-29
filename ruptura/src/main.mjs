import {
  evolve,
  vehicles,
  sectors,
  race,
  fire,
  tick,
  step,
  aligned,
  limit,
} from "./engine.mjs";
import { renderer } from "./art.mjs";
import { activate, soundtrack, effect } from "./audio.mjs";
const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  draw = renderer(canvas),
  dialog = document.querySelector("dialog");
let mode = "menu",
  r = race(),
  car = 0,
  best = 0,
  until = 0,
  last = 0,
  debt = 0,
  drag = null;
const held = new Set();
try {
  best = +localStorage.getItem("ruptura.best") || 0;
} catch {}
function state(next) {
  mode = next;
  held.clear();
  drag = null;
  r.dir = 0;
  debt = 0;
  $("controls").hidden = $("pause").hidden = next !== "play";
  $("menu").hidden = next !== "menu";
  $("hud").hidden = next === "menu";
  dialog.close();
}
function pick(delta) {
  car = (car + delta + vehicles.length) % vehicles.length;
  r = race(car);
  $("car").textContent = vehicles[car].name;
  $("trait").textContent = vehicles[car].trait;
  $("record").textContent = best ? "RECORDE  " + best : "";
}
function home() {
  state("menu");
  pick(0);
}
function tell(msg) {
  $("message").textContent = msg;
  until = r.t + 1.15;
}
function start() {
  activate();
  r = race(car);
  state("play");
  tell("Dirija com ← → ou arraste");
}
function modal(tag, title, body, actions) {
  state("modal");
  $("tag").textContent = tag;
  dialog.querySelector("h2").textContent = title;
  $("details").textContent = body;
  $("actions").replaceChildren();
  for (const [label, fn] of actions) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    if (!$("actions").children.length) b.className = "primary";
    $("actions").append(b);
  }
  dialog.showModal();
}
function pause() {
  if (mode === "play")
    modal(
      sectors[r.zone],
      "Pausa",
      "Use A/D, setas ou arraste na pista. Espaço ativa o turbo. Rampas verdes saltam barreiras.",
      [
        ["Continuar", () => state("play")],
        ["Reiniciar", start],
        ["Garagem", home],
      ],
    );
}
function finish() {
  if (r.finish === "pit") {
    const boss = r.zone === 1;
    const choose = (choice) => () => {
      evolve(r, choice);
      state("play");
      tell(boss ? "Alinhe e use o turbo!" : "Desvie dos bloqueios");
    };
    modal(
      "SETOR 0" + (r.zone + 1) + "  /  CONCLUÍDO",
      boss ? "A sentinela" : "Escolha uma melhoria",
      boss
        ? "Fique embaixo do drone e ative o turbo quando o alvo ficar azul. Acerte 4 vezes em 44 s. Saia da faixa vermelha antes do disparo."
        : "No túnel há mais bloqueios. Passe nas rampas verdes ou use o turbo para atravessá-los.",
      [
        ["+2 escudos", choose("repair")],
        ["+2 turbos", choose("cell")],
        ...(r.mod ? [] : [["Ímã de itens", choose("magnet")]]),
      ],
    );
    return;
  }
  const win = r.finish === "win";
  best = Math.max(best, r.score);
  try {
    localStorage.setItem("ruptura.best", best);
  } catch {}
  modal(
    win ? "MISSÃO CUMPRIDA" : "FUGA INTERROMPIDA",
    win ? "Cidade livre!" : r.clock <= 0 ? "Tempo esgotado" : "Carro destruído",
    r.score +
      " pontos · " +
      r.jumps +
      " saltos · " +
      r.passed +
      " ultrapassagens\nRecorde " +
      best,
    [
      ["Jogar de novo", start],
      ["Garagem", home],
    ],
  );
}
function boost() {
  if (mode !== "play") return;
  if (fire(r)) {
    effect("boost");
    tell(
      r.hit
        ? "Impacto! +1.000"
        : r.zone === 2
          ? "Turbo defensivo"
          : "Turbo blindado",
    );
  } else if (!r.charge) tell("Colete um raio azul");
}
$("prev").onclick = () => pick(-1);
$("next").onclick = () => pick(1);
$("start").onclick = start;
$("pause").onclick = pause;
$("help").onclick = () =>
  modal(
    "ARCADE  /  RUPTURA",
    "Como jogar",
    "Segure ← → ou A e D para dirigir. No celular, segure as setas ou arraste o carro.\n\nRaios dão turbo. Cruzes verdes reparam o carro. Use Espaço ou Turbo para romper barreiras. Pegue rampas para saltar.\n\nNa última fase, alinhe o carro com o drone e use o turbo para disparar.",
    [["Voltar", home]],
  );
$("sound").onclick = () => {
  const on = $("sound").getAttribute("aria-pressed") !== "true";
  $("sound").setAttribute("aria-pressed", String(on));
  activate(on);
};
dialog.oncancel = (e) => {
  e.preventDefault();
  if (!r.finish) dialog.querySelector("button").click();
};
window.addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey) return;
  if (mode === "menu" && e.key.startsWith("Arrow"))
    pick(e.key === "ArrowLeft" ? -1 : 1);
  if (mode !== "play") return;
  if (e.code === "Space") {
    e.preventDefault();
    boost();
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    e.preventDefault();
    pause();
  }
  if (["KeyA", "ArrowLeft", "KeyD", "ArrowRight"].includes(e.code))
    held.add(e.code);
});
window.addEventListener("keyup", (e) => held.delete(e.code));
for (const key of ["left", "right"]) {
  const el = $(key);
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    held.add(key);
  };
  el.onlostpointercapture = () => held.delete(key);
  el.onclick = (e) => {
    if (!e.detail) {
      held.add(key);
      setTimeout(() => held.delete(key), 170);
    }
  };
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = e.clientX;
};
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) drag = e.clientX;
};
canvas.onlostpointercapture = () => (drag = null);
$("boost").onclick = boost;
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "play") {
    const down = (...keys) => Number(keys.some((k) => held.has(k)));
    r.dir =
      drag === null
        ? down("right", "KeyD", "ArrowRight") -
          down("left", "KeyA", "ArrowLeft")
        : limit(
            ((drag - innerWidth / 2) /
              Math.min(innerWidth * 0.295, innerHeight * 0.385) -
              r.x) *
              4,
            -1,
            1,
          );
    debt += elapsed;
    while (debt >= step && !r.finish) {
      for (const event of tick(r)) {
        effect(event);
        tell(
          {
            hit: "Impacto  −1 escudo",
            energy: "+1 turbo",
            near: "Por um fio! +180",
            repair: "+1 escudo",
            break: "Bloqueio rompido",
            jump: "Salto! +350",
            lock: "Saia da área vermelha!",
          }[event],
        );
      }
      debt -= step;
    }
    soundtrack(r.t);
    const boss = r.zone === 2;
    $("points").textContent =
      String(r.score).padStart(6, "0") + (r.combo > 1 ? " ×" + r.combo : "");
    $("lives").textContent = "♥".repeat(r.lives);
    $("sector").textContent = boss
      ? "Sentinela  " + r.boss + "/4  ·  " + Math.ceil(r.clock) + "s"
      : sectors[r.zone] + "  ·  " + Math.floor(r.d - r.zone * 1150) + " m";
    document.querySelector("progress").value = boss
      ? r.boss / 4
      : r.d / 1150 - r.zone;
    $("speed").textContent = Math.round(r.speed * 3.6) + " km/h";
    $("boost").textContent = r.boost
      ? r.boost.toFixed(1) + " s"
      : (boss && aligned(r) ? "ATIRAR" : "TURBO") + " ×" + r.charge;
    $("boost").disabled = !!r.boost;
    if (r.t > until)
      $("message").textContent =
        boss && aligned(r) && !r.boost
          ? "ALVO NA MIRA"
          : r.aim
            ? "Saia da faixa!"
            : "";
    if (r.finish) finish();
  }
  draw(
    r,
    mode === "menu" || !$("menu").hidden || (!r.t && mode === "modal"),
    mode === "menu" ? now / 1000 : r.t,
  );
  requestAnimationFrame(frame);
}
home();
requestAnimationFrame(frame);
