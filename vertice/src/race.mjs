export const tracks = [
  {
    name: "Costa Azul",
    length: 2580,
    lips: [420, 1280, 2130],
    rise: 20,
    turn: 0.78,
  },
  {
    name: "Cânion Rubro",
    length: 3030,
    lips: [360, 1170, 1910, 2620],
    rise: 24,
    turn: 1,
  },
  {
    name: "Alpes de Cristal",
    length: 3550,
    lips: [470, 1240, 2010, 2730, 3190],
    rise: 28,
    turn: 1.14,
  },
];
export const models = [
  { name: "Fúria", color: 0xf31a12, limit: 59, grip: 1, trait: "Equilíbrio" },
  { name: "Vetor", color: 0x009ce7, limit: 56, grip: 1.28, trait: "Agilidade" },
  {
    name: "Solar",
    color: 0xffae06,
    limit: 62,
    grip: 0.88,
    trait: "Velocidade",
  },
];
export const clamp = (n, l, h) => Math.max(l, Math.min(n, h));
export const G = 16,
  dt = 1 / 120;
export function track(index) {
  const spec = tracks[index];
  const cuts = [-60, ...spec.lips, spec.length + 130];
  const sections = cuts.slice(1).map((end, i) => {
    const start = i ? cuts[i] + 290 : -60;
    return { start, end: end - 80, sign: (index + i) % 2 ? 1 : -1 };
  });
  const data = [];
  let x = 0,
    z = 0;
  for (let s = -80; s <= spec.length + 200; s++) {
    let angle = 0,
      y = 0,
      slope = 0,
      gap = false;
    for (const { start, end, sign } of sections) {
      if (s < start || s > end) continue;
      const t = (s - start) / (end - start);
      angle =
        sign *
        spec.turn *
        Math.sin(t * Math.PI) ** 2 *
        Math.min(1, (end - start) / 350);
      const h = Math.min(14, (end - start) * 0.036);
      y = h * Math.sin(t * Math.PI) ** 2;
      slope = (h * Math.PI * Math.sin(t * 2 * Math.PI)) / (end - start);
    }
    for (const lip of spec.lips) {
      const k = (s - lip + 64) / 64;
      if (k > 0 && k <= 1) {
        y = spec.rise * k * k;
        slope = (2 * spec.rise * k) / 64;
      }
      if (s > lip && s < lip + 78) gap = true;
    }
    data.push({ x, y, z, angle, slope, gap });
    x += Math.sin(angle);
    z -= Math.cos(angle);
  }
  function at(s) {
    const k = clamp(s + 80, 0, data.length - 2),
      i = Math.floor(k),
      a = data[i],
      b = data[i + 1],
      t = k - i;
    const mix = (p) => a[p] + (b[p] - a[p]) * t;
    return {
      x: mix("x"),
      y: a.gap ? 0 : mix("y"),
      z: mix("z"),
      angle: mix("angle"),
      slope: mix("slope"),
      curve: b.angle - a.angle,
      gap: a.gap,
    };
  }
  return { ...spec, index, at };
}
export function flight(v, rise) {
  const slope = rise / 32,
    horizontal = v / Math.hypot(1, slope),
    vertical = horizontal * slope;
  const duration = (vertical + Math.sqrt(vertical ** 2 + 2 * G * rise)) / G;
  return { horizontal, vertical, duration, range: horizontal * duration };
}
export function race(index, model = 0) {
  const road = track(index);
  const cars = Array.from({ length: 6 }, (_, i) => ({
    id: i,
    model: (i + model) % 3,
    s: i ? 6 + Math.floor((i - 1) / 2) * 7 : 0,
    x: i ? (i % 2 ? -3 : 3) : 0,
    v: 0,
    vx: 0,
    y: 0,
    pitch: 0,
    yaw: 0,
    air: null,
    fuel: 58,
    boost: false,
    spin: 0,
    roll: 0,
    points: 0,
    shock: 0,
    finished: 0,
    pass: 0,
    cool: 0,
    goal: i % 2 ? -3 : 3,
    flightCount: 0,
  }));
  for (const c of cars) {
    const at = road.at(c.s);
    c.y = at.y;
    c.pitch = Math.atan(at.slope);
  }
  return { road, cars, p: cars[0], time: 0, notice: "", until: 0 };
}
export const rank = (r) =>
  1 + r.cars.filter((c) => c !== r.p && (c.finished || c.s > r.p.s)).length;
export function rival(r, c) {
  const others = r.cars.filter((o) => o !== c && !o.finished);
  const front = others.find(
    (o) => o.s > c.s && o.s < c.s + 24 && Math.abs(o.x - c.x) < 2.65,
  );
  c.cool -= dt;
  if (c.cool <= 0) {
    const lanes = [-4.8, -1.6, 1.6, 4.8];
    const apex = Math.sign(r.road.at(c.s + 28).curve) * 3;
    const cost = (l) =>
      Math.abs(c.x - l) * 0.38 +
      Math.abs(l - apex) * 0.42 +
      others.reduce(
        (a, o) =>
          a +
          (o.s > c.s - 5 && o.s < c.s + 29 && Math.abs(o.x - l) < 2.35 ? 9 : 0),
        0,
      );
    c.goal = lanes.sort((a, b) => cost(a) - cost(b))[0];
    c.cool = front ? 0.31 : 0.76;
  }
  return {
    steer: clamp(
      (c.goal - c.x) * 0.48 + c.v * c.v * r.road.at(c.s).curve * 0.019,
      -1,
      1,
    ),
    brake: front && front.s - c.s < 7 && c.v > front.v,
    boost: !front && c.fuel > 6 && Math.sin(r.time * 1.31 + c.id * 4) > 0.42,
  };
}
function note(r, text) {
  r.notice = text;
  r.until = r.time + 1.35;
}
export function trick(c, key) {
  if (!c.air || c.air.move || c.air.duration - c.air.t < 1.25) return false;
  c.air.move = key;
  c.air.start = c.air.t;
  return true;
}
function advance(r, c, input) {
  const road = r.road,
    m = models[c.model],
    player = c === r.p;
  const here = road.at(c.s);
  c.shock = Math.max(0, c.shock - dt);
  if (!c.air) {
    const drafting = r.cars.some(
      (o) =>
        o !== c &&
        o.s > c.s &&
        o.s < c.s + 19 &&
        Math.abs(c.x - o.x) < 2.2 &&
        !o.finished,
    );
    c.boost = !!input.boost && c.fuel > 0 && !input.brake;
    const max = player ? m.limit : 51 + c.id * 1.19;
    const target = input.brake
      ? 23
      : max +
        (c.boost ? 14 : 0) +
        (drafting ? 3 : 0) -
        Math.abs(here.curve) * (player ? 135 : 355);
    c.v +=
      clamp((target - c.v) * 1.7, -29, (c.boost ? 24 : 15) - here.slope * 5) *
      dt;
    c.fuel = clamp(c.fuel + dt * (c.boost ? -19 : drafting ? 10 : 1.7), 0, 100);
    const lip = road.lips.find((l) => l >= c.s && l - c.s <= 64);
    if (lip != null) c.v = clamp(c.v, 43, 63);
    c.s += (c.v * dt) / Math.hypot(1, here.slope);
    const next = road.at(c.s);
    c.y = next.y;
    c.pitch = Math.atan(next.slope);
    if (lip != null && c.s >= lip) {
      const f = flight(c.v, road.rise);
      c.air = { ...f, lip, t: 0, move: null };
      c.s = lip;
      c.y = road.rise;
      c.pitch = Math.atan(road.rise / 32);
      c.boost = false;
      if (player) note(r, "Q ou E para uma manobra");
    }
  } else {
    const a = c.air;
    a.t += dt;
    c.s = a.lip + a.horizontal * a.t;
    c.y = road.rise + a.vertical * a.t - (G * a.t * a.t) / 2;
    c.pitch = Math.atan2(a.vertical - G * a.t, a.horizontal) * 0.78;
    if (!player && c.id % 2 && a.t > 0.55) trick(c, "roll");
    if (a.move) {
      const u = clamp((a.t - a.start) / 1.24, 0, 1);
      c[a.move] = 2 * Math.PI * u * u * (3 - 2 * u);
    }
    if (a.t >= a.duration) {
      c.s = a.lip + a.range;
      c.y = c.pitch = c.spin = c.roll = 0;
      c.air = null;
      c.flightCount++;
      c.fuel = Math.min(100, c.fuel + (a.move ? 32 : 10));
      c.points += Math.round(a.range) + (a.move ? 500 : 0);
      if (player)
        note(
          r,
          (a.move
            ? (a.move === "spin" ? "Giro 360°" : "Parafuso") + " · +32 nitro"
            : "Pouso") +
            " · " +
            Math.round(a.range) +
            " m",
        );
    }
  }
  const pull = c.air ? 0 : here.curve * c.v * c.v * 0.019;
  c.vx +=
    ((input.steer * m.grip - pull) * (c.air ? 5 : 11) - c.vx) *
    dt *
    (c.air ? 3 : 7);
  c.x += c.vx * dt;
  c.yaw += (clamp(c.vx * 0.019, -0.25, 0.25) - c.yaw) * dt * 9;
  if (Math.abs(c.x) > 6.65) {
    if (!c.air && !c.shock) {
      c.v *= 0.77;
      c.shock = 0.55;
      if (player) note(r, "Encostou na lateral");
    }
    c.x = Math.sign(c.x) * 6.64;
    c.vx *= -0.22;
  }
  if (c.s >= road.length) c.finished = r.time;
}
export function step(r, input) {
  if (r.p.finished) return;
  r.time += dt;
  for (const c of r.cars)
    if (!c.finished) advance(r, c, c === r.p ? input : rival(r, c));
  for (const c of r.cars)
    for (const o of r.cars) {
      if (
        o.id <= c.id ||
        c.finished ||
        o.finished ||
        c.air ||
        o.air ||
        Math.abs(c.x - o.x) > 2.04 ||
        Math.abs(c.s - o.s) > 4.34
      )
        continue;
      const rear = c.s < o.s ? c : o,
        front = c === rear ? o : c;
      if (Math.abs(c.s - o.s) > 3.35 && rear.v > front.v) {
        const speed = rear.v;
        rear.v = Math.max(20, front.v - 2);
        front.v = Math.max(front.v, speed - 0.8);
        rear.s = front.s - 4.35;
      } else {
        const push =
          Math.sign(c.x - o.x || 1) * (2.06 - Math.abs(c.x - o.x)) * 0.5;
        c.x += push;
        o.x -= push;
        c.vx += push * 5;
        o.vx -= push * 5;
      }
    }
}
