import { gapLength } from "./race.mjs?v=4";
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
export function palm(g, x, y, z, rng) {
  const tilt = (rng() - 0.5) * 2,
    scale = 0.8 + rng() * 0.44;
  for (let i = 0; i < 5; i++)
    g.cylinder(
      i % 2 ? 0x85583e : 0x926549,
      x + (tilt * i) / 5,
      y + scale * (i * 2 + 1),
      z,
      0.18 + 0.034 * (4 - i),
      0.22 + 0.034 * (4 - i),
      2.17 * scale,
      6,
      0,
      -tilt / (10 * scale),
    );
  for (let k = 0; k < 12; k++) {
    const angle = k * 2.4,
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    const L = scale * (2.7 + rng() * 2.4),
      rise = (k % 3) * 0.91 - 1.1;
    const leaf = (t, w) => [
      x + tilt + dx * t * L - dz * w,
      y + scale * 10 + Math.sin(t * pi) * 1.21 + t * rise - 0.43 * Math.abs(w),
      z + dz * t * L + dx * w,
    ];
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        end = (j + 1) / 6,
        w = Math.sin((t + 0.05) * pi) * 0.53;
      for (const sign of [-1, 1])
        g.quad(
          [0x214725, 0x58802e, 0x416b21, 0x749332][(k + (j % 2)) % 4],
          leaf(t, 0),
          leaf(end, 0),
          leaf(end + 0.065, sign * w * 0.65),
          leaf(t + 0.115, sign * w),
        );
    }
  }
}
export function pine(g, x, y, z, rng) {
  const h = 8 + rng() * 8;
  g.cylinder(0x51392c, x, y + h * 0.36, z, 0.19, 0.35, h * 0.76, 7);
  for (let k = 0; k < 6; k++) {
    const w = (1 - k * 0.131) * h * 0.217;
    for (let j = 0; j < 11; j++) {
      const a = (j / 11 + k * 0.13) * Math.PI * 2;
      const branch = (t, d, v) => [
        x + w * Math.cos(a + t) * d,
        y + h * (0.29 + k * 0.12 + v),
        z + w * Math.sin(a + t) * d,
      ];
      g.quad(
        k > 4 || j % 4 === 0
          ? 0xd2e0ed
          : [0x193836, 0x24483c, 0x284937, 0x325d50, 0x274639][k],
        branch(0, 0, 0.18),
        branch(-0.34, 0.72, 0.012),
        branch(0, 0.86 + rng() * 0.39, -0.014 - rng() * 0.075),
        branch(0.32, 0.63, 0.028),
      );
      g.quad(
        k > 2 ? 0xe8f3fe : 0xaec5d8,
        branch(0, 0.095, 0.174),
        branch(-0.24, 0.65, 0.033),
        branch(-0.08, 0.81, 0.002),
        branch(0.26, 0.56, 0.061),
      );
    }
  }
}
export function desert(g, x, y, z, rng) {
  for (let j = 0; j < 6; j++) {
    const a = rng() * pi * 2,
      h = 1 + rng() * 2;
    g.cylinder(
      j % 2 ? 0x9a693c : 0xae8554,
      x + Math.cos(a) * 1.5,
      y + 2,
      z + Math.sin(a) * 1.5,
      h * 0.45,
      h,
      h,
      6,
      9,
    );
  }
  for (let j = 0; j < 23; j++) {
    const t = j * 2.4,
      u = Math.cos(t),
      v = Math.sin(t);
    g.quad(
      j % 2 ? 0x727032 : 0xa49554,
      [x - u * 0.18, y + 2, z - v * 0.18],
      [x - v * 0.5, y + 3, z + u * 0.5],
      [x - v * 1.8, y + 3.2 + rng(), z + u * 1.8],
      [x + u * 0.18, y + 2, z + v * 0.18],
    );
  }
}
export function point(a, x = 0, h = 0, z = 0) {
  return [
    a.x + Math.cos(a.angle) * x - Math.sin(a.angle) * z,
    a.y + h,
    a.z + Math.sin(a.angle) * x + Math.cos(a.angle) * z,
  ];
}
