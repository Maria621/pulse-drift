import { gapLength } from "./race.mjs?v=5";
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
