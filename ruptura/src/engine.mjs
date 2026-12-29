export const vehicles = [
  {
    name: "Víbora",
    color: "#ff376e",
    life: 4,
    grip: 4.3,
    boost: 1.65,
    trait: "Equilíbrio · 4 escudos",
  },
  {
    name: "Íon",
    color: "#39e4ff",
    life: 3,
    grip: 5.1,
    boost: 2.25,
    trait: "Ágil · turbo prolongado",
  },
  {
    name: "Titã",
    color: "#ffaf39",
    life: 6,
    grip: 3.8,
    boost: 1.35,
    trait: "Blindado · 6 escudos",
  },
];
export const sectors = ["Costa Solar", "Cânion de Íon", "Serra Boreal"];
export const step = 1 / 90;
export const limit = (x, min, max) => Math.min(max, Math.max(min, x));
export function race(car = 0) {
  return {
    car,
    x: 0,
    v: 0,
    dir: 0,
    d: 0,
    t: 0,
    lives: vehicles[car].life,
    score: 0,
    combo: 0,
    passed: 0,
    charge: 2,
    air: 0,
    boost: 0,
    shield: 0,
    hurt: 0,
    speed: 0,
    zone: 0,
    items: [
      { kind: "car", x: -1, z: 25, speed: 19 },
      { kind: "car", x: 1, z: 34, speed: 18 },
    ],
    next: 95,
    row: 0,
    finish: null,
    mod: null,
    boss: 4,
    clock: 44,
    lock: 0,
    aim: 0,
    laser: 0,
    impact: 0,
    hit: 0,
    gate: 0,
    jumps: 0,
  };
}
export const bossX = (r) => Math.sin(r.t * 1.38) * 0.95;
export const aligned = (r) => Math.abs(bossX(r) - r.x) < 0.53;
export function fire(r) {
  if (r.finish || r.boost || !r.charge) return false;
  r.charge--;
  r.boost = vehicles[r.car].boost;
  r.shield = r.boost;
  if (r.zone === 2 && aligned(r)) {
    r.boss--;
    r.hit = 0.32;
    r.score += 1000;
  }
  return true;
}
export function evolve(r, choice) {
  if (r.finish !== "pit") return;
  if (choice === "repair") r.lives += 2;
  else if (choice === "cell") r.charge += 2;
  else r.mod = "magnet";
  r.finish = null;
  r.zone++;
  r.items = [];
  r.next = r.d + 105;
  r.row = 0;
  r.charge = Math.max(2, r.charge);
  r.shield = 1;
  r.boost = r.air = 0;
}
function spawn(r, rng) {
  while (
    r.next < r.d + 350 &&
    (r.zone === 2 || r.next < (r.zone + 1) * 1150 - 22)
  ) {
    const add = (x, kind, offset = 0) =>
      r.items.push({ x, kind, z: r.next + offset });
    const n = r.row++,
      lane = Math.floor(rng() * 3) - 1;
    if (r.zone === 2) {
      add(lane, "energy");
      if (n % 3 === 1) add(lane === 0 ? 1 : -lane, "repair");
    } else if (n % 5 === 1) {
      add(lane, "ramp");
      add(lane, "wall", 31);
      for (let i = -1; i <= 1; i++)
        if (i !== lane && i !== ((lane + 2) % 3) - 1) add(i, "wall", 31);
    } else {
      add(lane, "car");
      const safe = ((lane + 2) % 3) - 1;
      if (r.zone && n % 3 === 0) add(-safe - lane, "car");
      add(safe, n % 8 === 6 ? "repair" : "energy");
    }
    r.next +=
      r.zone === 2 ? 76 : n % 5 === 1 ? 126 : 82 - r.zone * 12 + rng() * 15;
  }
}
function damage(r, events) {
  if (r.shield || r.air) return;
  r.lives--;
  r.speed *= 0.53;
  r.combo = 0;
  r.hurt = 0.42;
  r.shield = 1.4;
  events.push("hit");
}
export function tick(r, rng = Math.random) {
  const events = [];
  if (r.finish) return events;
  for (const k of ["air", "boost", "shield", "hurt", "hit", "impact"])
    r[k] = Math.max(0, r[k] - step);
  r.t += step;
  const grip = vehicles[r.car].grip;
  r.v += (r.dir * grip - r.v) * step * (r.dir ? 13 : 17);
  r.x = limit(r.x + r.v * step, -1.19, 1.19);
  if (Math.abs(r.x) >= 1.19) r.v = 0;
  r.speed += ((r.boost ? 87 : 48 + 9 * r.zone) - r.speed) * step * 2;
  r.d += r.speed * step;
  spawn(r, rng);
  for (const item of r.items) {
    if (item.speed) item.z += item.speed * step;
    const gap = item.z - r.d,
      dx = Math.abs(item.x - r.x);
    const pickup = item.kind === "energy" || item.kind === "repair";
    if (gap < -3) {
      if (!item.used && item.kind === "car") {
        r.passed++;
        r.combo = Math.min(8, r.combo + 1);
        r.score += r.combo * 50;
        if (dx < 0.83) {
          r.score += 180;
          events.push("near");
        }
      }
      item.used = true;
    }
    if (
      item.used ||
      gap > 3 ||
      dx > (pickup ? (r.mod === "magnet" ? 0.99 : 0.55) : 0.56)
    )
      continue;
    item.used = true;
    if (pickup) {
      if (item.kind === "repair") r.lives = Math.min(9, r.lives + 1);
      else r.charge = Math.min(6, r.charge + 1);
      r.score += 150;
      events.push(item.kind);
    } else if (item.kind === "ramp") {
      r.air = 1.18;
      r.jumps++;
      r.score += 350;
      events.push("jump");
    } else if (r.air || r.boost) {
      r.score += 300;
      r.impact = 0.25;
      events.push("break");
    } else damage(r, events);
  }
  r.items = r.items.filter((i) => !i.used);
  if (r.zone === 2) {
    r.clock -= step;
    r.laser = Math.max(0, r.laser - step);
    r.lock -= step;
    if (r.lock <= 0) {
      if (r.aim) {
        r.laser = 0.26;
        damageIfLocked(r, events);
        r.aim = 0;
        r.lock = r.boss <= 2 ? 0.96 : 1.5;
      } else {
        r.target = r.x;
        r.aim = 1;
        r.lock = r.boss <= 2 ? 0.92 : 1.28;
        events.push("lock");
      }
    }
    if (Math.floor(r.t / 4) !== Math.floor((r.t - step) / 4))
      r.charge = Math.min(6, r.charge + 1);
  }
  if (r.boss === 0) r.finish = "win";
  else if (!r.lives || r.clock <= 0) r.finish = "loss";
  else if (r.zone < 2 && r.d >= (r.zone + 1) * 1150) r.finish = "pit";
  return events;
}
function damageIfLocked(r, events) {
  if (Math.abs(r.target - r.x) < 0.56) damage(r, events);
}
