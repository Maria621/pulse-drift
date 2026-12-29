import { point, cone, palm, pine, desert, span } from "./details.mjs?v=4";
import * as T from "../vendor/three.mjs";
import { batch, group } from "./geometry.mjs?v=4";
export { point } from "./details.mjs?v=4";
export function world(scene, road) {
  const zone = road.index;
  let seed = 317 + zone;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const meshes = [],
    rotors = [];
  const wood = [0x5b5d63, 0x524f50, 0x647281][zone],
    white = 0xfff6e2,
    accent = [0xe94414, 0xffb220, 0x00d4ef][zone];
  for (let start = -60; start < road.length + 100; start += 60) {
    let g = batch(scene);
    const fine = batch(scene);
    for (let s = start; s < start + 60; s += 2) {
      const a = road.at(s),
        b = road.at(s + 2);
      if (a.gap || b.gap || road.lips.includes(s)) continue;
      const stripe = (l, r, h, col, k = 0, h2 = h) =>
        g.quad(
          col,
          point(a, l, h),
          point(a, r, h2),
          point(b, r, h2),
          point(b, l, h),
          k,
        );
      const slope = road.lips.some((p) => s >= p - 64 && s < p);
      stripe(-8, 8, 0, slope ? 0x263045 : wood, 4);
      if (slope && s % 8 === 0)
        for (const side of [-1, 1]) {
          const mid = road.at(s + 1);
          g.quad(
            0x69ffd4,
            point(a, side * 6, 0.035),
            point(mid, side * 6, 0.035),
            point(b, 0, 0.035),
            point(mid, 0, 0.035),
            3,
          );
        }
      for (const side of [-1, 1]) {
        const f = side;
        span(g, road, s, a, b, side);
        if ((s % 36 === 0 || (slope && s % 8 === 0)) && s !== 0)
          cone(fine, a, side);
        if (!slope && Math.cos(s * 0.051) > 0.07) {
          for (const lane of [-4.85, 0, 4.85]) {
            const path = lane + side * 0.81 + Math.sin(s * 0.025) * 0.15;
            const path2 = lane + side * 0.81 + Math.sin((s + 2) * 0.025) * 0.15;
            g.quad(
              [0x505258, 0x474445, 0x596674][zone],
              point(a, path, 0.009),
              point(a, path + 0.195, 0.009),
              point(b, path2 + 0.195, 0.009),
              point(b, path2, 0.009),
              4,
            );
          }
        }

        for (let j = 0; j < 6; j++) {
          const l = (j * Math.PI) / 12,
            r = ((j + 1) * Math.PI) / 12;
          const radius = zone === 0 ? 1.65 : zone === 1 ? 0.65 : 0.95;
          stripe(
            f * (7.8 + radius * Math.sin(l)),
            f * (7.8 + radius * Math.sin(r)),
            radius * (1 - Math.cos(l)),
            zone ? 0x747e83 : 0xc5bdad,
            4,
            radius * (1 - Math.cos(r)),
          );
        }
        stripe(f * 7.1, f * 7.78, 0.028, s % 8 < 4 ? white : accent);
        stripe(f * 6.9, f * 6.98, 0.04, white, 3);
        if (s % 12 < 6 && !slope) stripe(f * 2.5, f * 2.61, 0.024, white);
        const height = [1.65, 0.65, 0.95][zone];
        stripe(
          f * (7.8 + height),
          f * (7.8 + height),
          height,
          0x314254,
          0,
          height + 0.14,
        );
        stripe(
          f * (7.8 + height),
          f * (7.8 + height),
          height + 0.72,
          white,
          0,
          height + 0.84,
        );
        if (s % 6 === 0)
          fine.box(
            white,
            ...point(a, f * (7.8 + height), height + 0.39),
            0.128,
            0.85,
            0.14,
          );
        if (s % 12 === 0 && s % 36 !== 0)
          fine.box(
            slope ? 0x37ffcb : accent,
            ...point(a, side * 7.69, 0.24),
            0.15,
            0.5,
            0.25,
            3,
          );
        if (s % 24 === 0)
          g.cylinder(0x384964, ...point(a, side * 6, -35), 0.62, 1, 70, 8);
      }
      if (s === 0 || s === road.length) {
        for (let j = -15; j < 15; j++)
          for (let i = 0; i < 2; i++)
            g.quad(
              (j + i) % 2 ? white : 0x0e1422,
              point(a, j * 0.5, 0.04, i * 0.5),
              point(a, (j + 1) * 0.5, 0.04, i * 0.5),
              point(a, (j + 1) * 0.5, 0.04, (i + 1) * 0.5),
              point(a, j * 0.5, 0.04, (i + 1) * 0.5),
            );
      }
      if (
        s === road.length ||
        (s % 300 === 0 &&
          !slope &&
          s > 0 &&
          !road.lips.some((l) => s > l && s - l < 290))
      ) {
        for (const side of [-1, 1])
          g.box(0x1a283c, ...point(a, side * 7.94, 4), 0.5, 8, 0.65);
        g.box(0x162135, ...point(a, 0, 7.95), 16.4, 1.32, 0.63, 0, 0, -a.angle);
        for (let j = -6; j <= 6; j++)
          g.box(
            s === road.length ? white : 0x00ffbf,
            ...point(a, j, 7.99, 0.35),
            0.74,
            0.44,
            0.09,
            3,
            0,
            -a.angle,
          );
      }
    }
    // Separate pavement from cliffs: looking down a valley shouldn't require
    // drawing every road marking behind the driver.
    if (g.populated()) meshes.push({ mesh: g.finish(), start, pavement: true });
    for (let i = 0; i < 2; i++) {
      g = batch(scene);
      const side = i * 2 - 1;
      // Uneven rock shelves leave a long open sightline from every launch.
      for (let j = 0; j < 5; j++) {
        const a = road.at(start + rand() * 60),
          overSea = road.lips.some((l) => start > l - 160 && start < l + 280);
        if (overSea && j < 3) continue;
        const off = side * (j < 2 ? 42 + rand() * 14 : 110 + rand() * 110);
        const [x, , z] = point(a, off);
        const size = Math.min(Math.abs(off) * 0.31, 16 + rand() * 35);
        const height =
          zone === 0
            ? j < 2
              ? rand() * 14 - 8
              : rand() * 37
            : zone === 1
              ? rand() * 32 + 9
              : rand() * 69 + 8;
        const y = overSea ? height * 0.46 - 14 : height;
        const tiers =
          zone === 0
            ? [0x385c69, 0x436766, 0x557561, 0x658743, 0x7a9f45]
            : zone === 1
              ? [0x923d22, 0xb24b2c, 0xd47144, 0xb35836, 0xf4995d]
              : [0x41536a, 0x596883, 0x728aa5, 0xc5dfef, 0xf9fcff];
        const shape = Array.from({ length: 20 }, () => 0.79 + rand() * 0.29);
        const count = 20;
        const rim = (layer, k) => {
          const t = (k * Math.PI * 2) / count,
            radius =
              shape[k % count] *
              (1 + 0.055 * Math.cos(layer * 3 + 7 * t)) *
              size *
              (zone === 1
                ? [1.18, 1.12, 0.97, 0.94, 0.83, 0.73][layer]
                : [1.43, 1.22, 0.88, 0.71, 0.47, 0.02][layer]);
          return [
            x + radius * Math.cos(t) + layer * 0.55,
            y -
              ((5 - layer) / 5) ** 1.42 * (62 + y) +
              3 * Math.sin(t * 3 + layer),
            z + radius * Math.sin(t),
          ];
        };
        for (let l = 0; l < 5; l++)
          for (let k = 0; k < count; k++)
            g.quad(
              tiers[l],
              rim(l, k),
              rim(l, k + 1),
              rim(l + 1, k + 1),
              rim(l + 1, k),
              zone === 1 ? 7 : 8,
            );
        for (let k = 0; k < count; k += 2)
          g.quad(
            tiers[4],
            rim(5, k),
            rim(5, k + 1),
            rim(5, k + 2),
            [x + 2.75, y + 1, z],
            zone === 1 ? 7 : 8,
          );
        if (zone === 0 && overSea) {
          // Rock shelves meet the sea in a fringe of pale surf.
          const shore = (k, delta) => {
            const a = (k * 2 * Math.PI) / count;
            const radius = (1.16 + delta) * shape[k % count] * size;
            return [x + radius * Math.cos(a), -33.86, z + radius * Math.sin(a)];
          };
          for (let k = 0; k < count; k++)
            g.quad(
              0x9ee9ed,
              shore(k, -0.16),
              shore(k + 1, -0.16),
              shore(k + 1, 0.012 + 0.05 * Math.sin(8 * (k + 1))),
              shore(k, 0.012 + 0.05 * Math.sin(k * 8)),
              6,
            );
        }
      }
      for (let j = 0; j < 4; j++) {
        const a = road.at(start + j * 15);
        if (
          a.gap ||
          road.lips.some(
            (l) => start + j * 15 > l - 105 && start + j * 15 < l + 296,
          )
        )
          continue;
        const [x, y, z] = point(a, side * (14 + rand() * 2), -1.8);
        if (zone === 0) palm(g, x, y, z, rand);
        else if (zone === 2) pine(g, x, y, z, rand);
        else desert(g, x, y, z, rand);
      }
      // Install reflective chevrons on the outside of fast bends.
      for (let u = start; u < start + 60; u += 12) {
        const a = road.at(u);
        if (a.gap || a.curve * side > -0.003) continue;
        const base = zone === 0 ? 2.38 : 1.63;
        const post = (x, h, z = 0) => point(a, side * 10 + x, base + h, z);
        g.box(0x3c4144, ...post(0, -1.45), 0.096, 3, 0.11);
        g.box(0xffb318, ...post(0, 0), 1.18, 1.39, 0.08, 0, 0, -a.angle);
        for (const sign of [-1, 1])
          g.quad(
            0x111922,
            post(-side * 0.43, 0, 0.05),
            post(side * 0.085, sign * 0.61, 0.05),
            post(side * 0.46, sign * 0.61, 0.05),
            post(-side * 0.046, 0, 0.05),
          );
      }
      // Extend terrain down to the valley floor, opening the view by the bridges.
      const verge = (s, k) => {
        const a = road.at(s);
        const near = Math.min(...road.lips.map((v) => Math.abs(s - v - 95)));
        const drop = Math.max(0, Math.min(1, (192 - near) / 48));
        const noise =
          Math.sin(s * 0.16 + k) + Math.sin(s * 0.072 - k * 2) * 0.72;
        const height =
          [-0.72, 0.42, 1.52, zone === 0 ? 1 : 5, zone === 0 ? -1 : 14, -46][
            k
          ] +
          noise * [0, 0.15, 0.93, 1.62, 3, 0][k];
        return point(
          a,
          side * [9.4, 12.2, 17, 25, 39, 56][k],
          height - drop * 58,
        );
      };
      for (let s = start; s < start + 60; s += 4)
        for (let k = 0; k < 5; k++) {
          const col = [0x6e8838, 0xda9a57, 0xf5f8ff][zone];
          if (
            k === 1 &&
            s % 8 === 0 &&
            !road.lips.some((l) => s > l - 105 && s < l + 295)
          ) {
            const [x, y, z] = verge(s, 2);
            const boulder = [0x676554, 0xbc7145, 0x646978][zone];
            for (let q = 0; q < 3; q++) {
              const size = 0.53 + 1.12 * Math.abs(Math.sin(s + q * 19));
              fine.add(
                new T.IcosahedronGeometry(size, 0).scale(1.33, 0.85, 1.4),
                boulder,
                zone === 1 ? 7 : 8,
                x + side * (q - 1),
                y - 0.55,
                z + q * 1.4,
                0,
                s + q,
              );
            }
            if (zone === 1)
              for (let k = 0; k < 19; k++) {
                const dx = Math.sin(k * 2.4),
                  dz = Math.cos(k * 2.4),
                  width = 0.04 + 0.07 * Math.abs(dx);
                fine.quad(
                  k % 2 ? 0x939041 : 0x515d33,
                  [x - 3 * side, y - 1.2, z],
                  [x - 3 * side + dx * 0.49 - width, y + 0.25, z + dz * 0.52],
                  [x - 3 * side + dx, y + 0.77 + 0.52 * dz, z + dz],
                  [x - 3 * side + dx * 0.49 + width, y + 0.27, z + dz * 0.52],
                );
              }
          }
          g.quad(
            col,
            verge(s, k),
            verge(s + 4, k),
            verge(s + 4, k + 1),
            verge(s, k + 1),
            zone === 1 && k > 2 ? 7 : zone === 2 ? 8 : 9,
          );
        }
      meshes.push({ mesh: g.finish(), start });
    }
    if (fine.populated())
      meshes.push({ mesh: fine.finish(), start, fine: true });
    if (start % 180 === 0) {
      g = batch(scene);
      const a = road.at(start + 20),
        [x, , z] = point(a, start % 360 ? -43 : 43);
      g.cylinder(white, x, -7, z, 0.63, 1.6, 90, 10);
      meshes.push({ mesh: g.finish(), start });
      const rotor = group(scene);
      rotor.position.set(x, 38, z);
      const blades = batch(rotor);
      blades.ball(white, 0, 0, 0, 1.64, 1.64, 1.64);
      for (let k = 0; k < 3; k++) {
        const t = (k * Math.PI * 2) / 3;
        blades.cylinder(
          white,
          -Math.sin(t) * 11,
          Math.cos(t) * 11,
          0,
          0.19,
          1,
          21,
          5,
          0,
          0,
          t,
        );
        blades.cylinder(
          accent,
          -Math.sin(t) * 22,
          Math.cos(t) * 22,
          0,
          0.12,
          0.21,
          2,
          5,
          0,
          0,
          t,
        );
      }
      blades.finish();
      rotors.push({ rotor, start });
    }
  }
  const floor = batch(scene);
  floor.add(
    new T.PlaneGeometry(1160, 1160, 12, 12),
    [0x0088ab, 0xc47b48, 0xa9cadb][zone],
    zone === 0 ? 6 : zone === 1 ? 9 : 8,
    0,
    -34,
    0,
    -Math.PI / 2,
  );
  const water = floor.finish();
  water.renderOrder = 3;
  return (s, time) => {
    const center = road.at(s);
    water.position.set(center.x, 0, center.z);

    for (const o of meshes)
      o.mesh.visible =
        o.start > s - (o.pavement ? 88 : 180) &&
        o.start < s + (o.fine ? 172 : 540);
    for (const o of rotors) {
      o.rotor.visible = o.start > s - 75 && o.start < s + 490;
      o.rotor.rotation.z = time * 0.53 + o.start;
    }
  };
}
