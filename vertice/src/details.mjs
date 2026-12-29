import { gapLength } from "./race.mjs?v=6";
const pi = Math.PI;
export function cone(g, a, side) {
  const orange = 0xfa4712;
  g.box(
    0x26232b,
    ...point(a, side * 7.58, 0.047),
    0.53,
    0.093,
    0.53,
    0,
    0,
    -a.angle,
  );
  for (const [y, r, R, h, col] of [
    [0.211, 0.14, 0.213, 0.286, orange],
    [0.43, 0.093, 0.14, 0.152, 0xfff6e6],
    [0.58, 0.051, 0.093, 0.15, orange],
  ])
    g.cylinder(col, ...point(a, side * 7.58, y), r, R, h, 10);
}
export function span(g, road, s, a, b, side) {
  const p = (k, at) => point(at, side * 7.6, k);
  g.quad(0x343d4a, p(-1.25, a), p(-0.05, a), p(-0.05, b), p(-1.25, b));
  g.quad(0x909eaa, p(-0.76, a), p(-0.66, a), p(-0.66, b), p(-0.76, b));
  const landing = road.lips.find(
    (l) => s >= l + gapLength && s < l + gapLength + 168,
  );
  if (landing == null) return;
  const u = s - landing - gapLength;
  // Suspension cable and paired towers set a readable scale beneath the flight path.
  const height = (t) => 1.6 + 20 * Math.pow(Math.abs((t % 84) - 42) / 42, 2);
  const post = (at, y, dx = 0) => point(at, side * 13 + dx, y);
  for (const dx of [-0.16, 0.16])
    g.quad(
      0x363744,
      post(a, height(u), dx),
      post(a, height(u) + 0.21, dx),
      post(b, height(u + 2) + 0.21, dx),
      post(b, height(u + 2), dx),
    );
  if (u % 6 === 0)
    g.cylinder(0x546278, ...post(a, height(u) / 2), 0.059, 0.059, height(u), 5);
  if (u % 84 === 0) {
    g.box(0xb33723, ...post(a, -5), 1.55, 56, 1.8);
    g.box(0xfc9b55, ...post(a, 22.3), 1.64, 0.24, 1.89, 3);
    g.box(0x414d55, ...point(a, side * 10.4, -1), 6, 1.5, 2.3);
  }
}
export function point(a, x = 0, h = 0, z = 0) {
  return [
    a.x + Math.cos(a.angle) * x - Math.sin(a.angle) * z,
    a.y + h,
    a.z + Math.sin(a.angle) * x + Math.cos(a.angle) * z,
  ];
}

// Place markings on the sampled road, including on the crest of a bend.
export function chicane(g, road, { s, side }) {
  const a = road.at(s),
    pos = (x, y, z) => point(a, x, y - z * a.slope, z);
  const box = (c, x, y, z, w, h, d, k = 0) =>
    g.box(c, ...pos(x, y, z), w, h, d, k, Math.atan(a.slope), -a.angle);
  const lo = side === 1 ? -7.8 : side === -1 ? -0.25 : -2,
    hi = side === 1 ? 0.25 : side === -1 ? 7.8 : 2;
  const dark = 0x161920,
    orange = 0xff4206;
  const middle = (lo + hi) / 2,
    w = hi - lo;
  box(dark, middle, 0.14, 0, w, 0.28, 1.02);
  box(orange, middle, 0.6, 0, w, 0.83, 0.58);
  box(dark, middle, 0.61, 0.31, w, 0.67, 0.06);
  for (let i = 0; i < Math.floor(w); i++) {
    const dir = side || Math.sign(i + 0.5 - w / 2);
    const p = (x, y) => pos(lo + i + 0.5 + dir * x, y, 0.35);
    for (const k of [-1, 1])
      g.quad(
        i % 2 ? 0xffffef : 0xff6702,
        p(-0.4, 0.61 + k * 0.32),
        p(0.04, 0.61 + k * 0.32),
        p(0.41, 0.61),
        p(-0.03, 0.61),
        3,
      );
  }
  for (const x of [lo + 0.2, hi - 0.2]) {
    box(dark, x, 1.09, 0, 0.32, 0.15, 0.28);
    box(0xffad13, x, 1.24, 0, 0.23, 0.22, 0.21, 3);
  }
  for (const dir of side ? [side] : [-1, 1]) {
    const p = (x, z) => point(road.at(s + z), dir * 4.3 + x, 0.052);
    g.quad(0x093b44, p(-1.46, -7), p(1.46, -7), p(1.46, 1), p(-1.46, 1));
    for (let t = -6.8; t < 0; t += 2.4)
      for (const k of [-1, 1]) {
        const q = (x, z) => point(road.at(s + t + z), dir * 4.3 + x, 0.083);
        g.quad(
          0x36ffb5,
          q(0, 1.25),
          q(k * 1.37, 0),
          q(k * 1.37, 0.87),
          q(0, 2.12),
          3,
        );
      }
  }
}

// Open-sided galleries on the approaches. Ribs follow the local road frame.
export function gallery(g, road, s, accent) {
  const a = road.at(s),
    b = road.at(s + 10);
  const beam = (x, y, w, h, color) =>
    g.box(color, ...point(a, x, y), w, h, 0.47, 0, 0, -a.angle);
  const steel = 0x3b4653;
  for (const k of [-1, 1]) {
    const p = (x, y, t = a) => point(t, k * x, y);
    beam(k * 8.86, 3.6, 0.5, 7.3, steel);
    beam(k * 8.86, 1.16, 0.75, 2.32, 0x82848a);
    beam(k * 8.86, 2.46, 0.64, 0.32, accent);
    for (const z of [-0.18, 0.18]) {
      const q = (x, y) => point(a, x * k, y, z);
      g.quad(steel, q(8.62, 3.9), q(8.62, 4.6), q(6.22, 7), q(5.52, 7));
    }
    g.quad(
      0x8798a5,
      p(8.8, 7.37),
      p(5.5, 7.37),
      p(5.5, 7.37, b),
      p(8.8, 7.37, b),
    );
    g.quad(steel, p(8.8, 7.37), p(8.8, 6.77), p(8.8, 6.77, b), p(8.8, 7.37, b));
    g.quad(
      0xffe7c1,
      p(5.55, 7.19),
      p(5.76, 7.19),
      p(5.76, 7.19, b),
      p(5.55, 7.19, b),
      3,
    );
    g.quad(
      steel,
      p(8.83, 6.79),
      p(8.83, 6.39),
      p(8.83, 2.43, b),
      p(8.83, 2.83, b),
    );
  }
  beam(0, 7.14, 18.4, 0.48, steel);
  beam(0, 7.4, 18.6, 0.087, 0xd4dade);
  for (let j = -3; j <= 3; j++) beam(j * 2, 6.86, 1.59, 0.13, accent);
}
