import { ready } from "./assets.mjs?v=6";
import {
  paint,
  race,
  rank,
  step,
  trick,
  tracks,
  models,
  dt,
  clamp,
} from "./race.mjs?v=6";
import { view } from "./view.mjs?v=6.1";
import { activate, effect, motor } from "./audio.mjs?v=6";
const $ = (id) => document.getElementById(id);
const dlg = document.querySelector("dialog");
const render = view(document.querySelector("canvas"));
let stage = 1,
  model = 2,
  r,
  mode = "garage",
  last = 0,
  debt = 0,
  sound = true,
  reset = true,
  countdown = 0;
const held = new Set();
const clock = (t) =>
  Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
function change(next) {
  motor(null);
  mode = next;
  last = performance.now();
  held.clear();
  debt = 0;
  $("garage").hidden = mode !== "garage";
  $("hud").hidden = $("pause").hidden = mode !== "play";
  dlg.close();
  for (const id of ["left", "right", "boost", "brake"])
    $(id).classList.remove("active");
}
function best(t) {
  const key = "vertice.apex.time." + stage;
  try {
    let value = Number(localStorage.getItem(key));
    if (t && (!value || t < value)) {
      value = t;
      localStorage.setItem(key, t);
    }
    return value ? "Recorde · " + clock(value) : "";
  } catch {
    return "";
  }
}
function garage() {
  change("garage");
  r = race(stage, model);
  reset = true;
  const m = models[model];
  $("model").textContent = m.name;
  $("stats").textContent =
    m.trait + " · " + Math.round(m.limit * 3.6) + " km/h";
  $("track").textContent = r.road.name;
  $("length").textContent =
    (r.road.length / 1000).toFixed(2).replace(".", ",") +
    " km · " +
    r.road.lips.length +
    " saltos · " +
    r.road.gates.length +
    " desvios";
  $("best").textContent = best();
}
function start() {
  activate(sound);
  r = race(stage, model);
  change("play");
  reset = true;
  countdown = 2.5;
}
function modal(title, body, buttons) {
  change("modal");
  dlg.querySelector("h2").textContent = title;
  dlg.querySelector("p").textContent = body;
  $("actions").replaceChildren();
  for (const [name, fn] of buttons) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = fn;
    if (!$("actions").children.length) b.className = "primary";
    $("actions").append(b);
  }
  dlg.showModal();
}
function pause() {
  if (mode === "play")
    modal(
      "Corrida pausada",
      "Desvie das barreiras. Cruze as setas verdes em sequência para ganhar nitro. Setas ou A/D para virar. S freia, Espaço ativa o nitro. No ar, use Q ou E para fazer uma manobra.",
      [
        ["Continuar", () => change("play")],
        ["Reiniciar", start],
        ["Garagem", garage],
      ],
    );
}
function finish() {
  const place = rank(r);
  modal(
    place === 1 ? "Vitória!" : place + "º lugar",
    r.road.name +
      " · " +
      clock(r.time) +
      "\n" +
      r.p.clean +
      " de " +
      r.road.gates.length +
      " passagens limpas\n" +
      r.p.flightCount +
      " saltos · " +
      r.p.points +
      " pontos aéreos\n" +
      "Maior salto · " +
      Math.round(r.p.longest) +
      " m\nAltura máxima sobre a pista · " +
      Math.round(r.p.highest) +
      " m\n" +
      best(r.time),
    [
      [
        "Próxima pista",
        () => {
          stage = (stage + 1) % tracks.length;
          start();
        },
      ],
      ["Tentar novamente", start],
      ["Garagem", garage],
    ],
  );
}
$("prev").onclick = () => {
  model = (model + 2) % 3;
  garage();
};
$("next").onclick = () => {
  model = (model + 1) % 3;
  garage();
};
$("before").onclick = () => {
  stage = (stage + 2) % 3;
  garage();
};
$("after").onclick = () => {
  stage = (stage + 1) % 3;
  garage();
};
$("sound").onclick = () => {
  sound = !sound;
  activate(sound);
  $("sound").textContent = sound ? "♫" : "×";
};
$("help").onclick = () =>
  modal(
    "Como pilotar",
    "O carro acelera sozinho. Use A/D ou as setas para virar e S para frear. Pegue o vácuo atrás dos rivais para recarregar o nitro e segure Espaço para ultrapassar.\n\nDesvie das barreiras laranja. Passe sobre as setas verdes em sequência para ganhar até 14 de nitro por passagem. No ar, use Q para girar ou E para fazer um parafuso. Cada manobra completa rende 32 de nitro. O anel verde marca o pouso.\n\nO radar mostra sua posição com uma borda branca. ▲ indica o rival mais próximo à frente e ▼ indica que ele vem atrás.\n\nNo celular, use os controles na tela.",
    [["Voltar", garage]],
  );
$("start").onclick = start;
$("pause").onclick = pause;
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
dlg.oncancel = (e) => {
  e.preventDefault();
  if (!r.p.finished) $("actions").firstChild.click();
};
const keys = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "boost",
  ArrowDown: "brake",
  KeyS: "brake",
};
function press(id) {
  if (mode !== "play") return;
  if (r.p.air && (id === "brake" || id === "boost"))
    trick(r.p, id === "brake" ? "spin" : "roll");
  held.add(id);
  $(id).classList.add("active");
}
function release(id) {
  held.delete(id);
  $(id).classList.remove("active");
}
for (const id of new Set(Object.values(keys))) {
  const el = $(id);
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    press(id);
  };
  el.onlostpointercapture = () => release(id);
}
window.addEventListener("keydown", (e) => {
  if (e.repeat || mode !== "play") return;
  if (keys[e.code]) {
    e.preventDefault();
    press(keys[e.code]);
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    e.preventDefault();
    pause();
  }
  if (e.code === "KeyQ" || e.code === "KeyE")
    trick(r.p, e.code === "KeyQ" ? "spin" : "roll");
});
window.addEventListener("keyup", (e) => {
  if (keys[e.code]) release(keys[e.code]);
});
const markers = Array.from({ length: 6 }, (_, id) => {
  const dot = document.createElement("i");
  dot.className = id ? "opponent" : "you";
  $("field").append(dot);
  return dot;
});
function radar() {
  const p = r.p;
  let closest = Infinity;
  for (const c of r.cars) {
    const dot = markers[c.id],
      gap = c.s - p.s;
    if (c !== p && !c.finished && Math.abs(gap) < Math.abs(closest))
      closest = gap;
    // Preserve lateral spacing while compressing the long straights.
    dot.style.left = 50 + c.x * 6 + "%";
    dot.style.top = 50 - 46 * Math.tanh(gap / 34) + "%";
    dot.style.backgroundColor = "#" + paint(c).toString(16).padStart(6, "0");
    dot.classList.toggle("done", Boolean(c.finished));
  }
  $("gap").textContent = !Number.isFinite(closest)
    ? "Chegaram"
    : Math.abs(closest) < 2.2
      ? "Ao lado"
      : (closest > 0 ? "▲ " : "▼ ") + Math.round(Math.abs(closest)) + " m";
}
function label(id, value) {
  const el = $(id);
  if (el.textContent !== String(value)) el.textContent = value;
}
function hud() {
  radar();
  const p = r.p,
    a = p.air,
    gate = r.road.gates[p.nextGate],
    lip = r.road.lips.find((s) => s > p.s);
  label("pos", rank(r) + "º / 6");
  $("sector").textContent = r.road.name + "  ·  " + clock(r.time);
  $("bar").value = p.s / r.road.length;
  $("fuel").value = p.fuel;
  label("nitro", "Nitro " + Math.round(p.fuel) + "%");
  label(
    "speed",
    Math.round(
      3.6 * (a ? Math.hypot(a.horizontal, a.vertical - 16 * a.t) : p.v),
    ),
  );
  label(
    "toast",
    countdown > 0
      ? "Largada · " + Math.ceil(countdown)
      : gate &&
          gate.s - p.s < 115 &&
          !a &&
          (gate.s - p.s < 76 || r.until <= r.time)
        ? (gate.side > 0
            ? "Direita →"
            : gate.side < 0
              ? "← Esquerda"
              : "← Escolha o lado →") +
          " · " +
          Math.ceil(gate.s - p.s) +
          " m"
        : r.until > r.time
          ? r.notice
          : r.time < 3
            ? "←  Direção  →　·　Espaço para nitro"
            : lip - p.s < 145
              ? "Rampa em " + Math.ceil(lip - p.s) + " m"
              : p.s > r.road.length - 150
                ? "Chegada em " + Math.ceil(r.road.length - p.s) + " m"
                : "",
  );
  $("flight").hidden = !a;
  if (a)
    $("flight").textContent =
      "↑ " +
      Math.round(p.y) +
      " m de altura · " +
      Math.ceil(a.range - a.t * a.horizontal) +
      " m até pousar";
  label("brake", a ? "Giro" : "Freio");
  label("boost", a ? "Parafuso" : "Nitro");
}
function frame(now) {
  const elapsed = clamp((now - last) / 1000, 0, 1);
  last = now;
  if (mode === "play") {
    const input = {
      steer: Number(held.has("right")) - Number(held.has("left")),
      boost: held.has("boost"),
      brake: held.has("brake"),
    };
    if (countdown > 0) countdown -= elapsed;
    else {
      debt += elapsed;
      const air = r.p.air;
      while (debt >= dt) {
        step(r, input);
        debt -= dt;
      }
      if (!air && r.p.air) effect("energy");
      if (air && !r.p.air) effect("land");
      motor(r.p);
    }
    hud();
    if (r.p.finished) finish();
  }
  if (mode !== "modal")
    render(r, mode === "garage", now / 1000, Math.min(elapsed, 0.12), reset);
  reset = false;
  if ($("start").disabled) {
    $("start").disabled = false;
    $("start").textContent = "INICIAR CORRIDA　▶";
  }
  requestAnimationFrame(frame);
}
garage();
await ready();
requestAnimationFrame(frame);
