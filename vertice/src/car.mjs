import { panels } from "./surfaces.mjs?v=6";
import * as T from "../vendor/three.mjs";
import { batch, group } from "./geometry.mjs?v=6";
const alloy = 0xe4e8eb,
  dark = 0x0d1119,
  trim = 0x232731,
  glass = 0x08152b,
  red = 0xff1023,
  pi = Math.PI;

// Interpolate section curves without faceting the specular highlights.
function curve(points, div) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)],
      b = points[i],
      c = points[i + 1],
      d = points[Math.min(i + 2, points.length - 1)];
    for (let j = 0; j < div; j++) {
      const u = j / div;
      out.push(
        b.map(
          (v, k) =>
            v +
            0.5 *
              u *
              (c[k] -
                a[k] +
                u *
                  (2 * a[k] -
                    5 * v +
                    4 * c[k] -
                    d[k] +
                    u * (3 * (v - c[k]) + d[k] - a[k]))),
        ),
      );
    }
  }
  return [...out, points.at(-1)];
}
function skin(mesh, rows, col, surface = 1) {
  const position = [],
    ids = [],
    n = rows[0].length;
  for (const row of rows)
    for (const [j, v] of row.entries()) {
      const k = position.length / 3;
      if (k >= n && j) ids.push(k - n - 1, k - 1, k, k, k - n, k - n - 1);
      position.push(...v);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geo.setIndex(ids);
  geo.computeVertexNormals();
  mesh.add(geo, col, surface);
}
function wheel(body, x, z, type, detail) {
  const pivot = group(body),
    rim = group(pivot),
    g = batch(rim);
  pivot.position.set(x, 0.367, z);
  const side = Math.sign(x),
    n = detail ? 32 : 14;
  const disk = (color, r, w, offset, s = 0) =>
    g.cylinder(color, side * offset, 0, 0, r, r, w, n, s, 0, pi / 2);
  const tire = batch(pivot);
  tire.cylinder(0x111217, 0, 0, 0, 0.358, 0.358, 0.254, n, 0, 0, pi / 2);
  tire.finish();
  if (detail)
    g.add(
      new T.TorusGeometry(0.312, 0.054, 6, n),
      0x18191c,
      0,
      side * 0.087,
      0,
      0,
      0,
      pi / 2,
    );
  if (!detail) disk(alloy, 0.272, 0.008, 0.13, 1);
  disk(0x090b11, detail ? 0.273 : 0.242, 0.025, 0.127);
  disk(0x5b6468, 0.211, 0.014, 0.143);
  if (detail)
    g.add(
      new T.TorusGeometry(0.255, 0.015, 5, n),
      alloy,
      1,
      side * 0.15,
      0,
      0,
      0,
      pi / 2,
    );
  if (detail) {
    // Machined lip, sidewall beads and vented rotors.
    for (const [radius, width, col] of [
      [0.342, 0.004, 0x37383d],
      [0.309, 0.006, 0x303239],
      [0.24, 0.005, 0x80848a],
    ])
      g.add(
        new T.TorusGeometry(radius, width, 4, n),
        col,
        0,
        side * 0.143,
        0,
        0,
        0,
        pi / 2,
      );
    for (let k = 0; k < 14; k++) {
      const t = (pi * k) / 7;
      g.cylinder(
        dark,
        side * 0.152,
        0.18 * Math.cos(t),
        0.18 * Math.sin(t),
        0.011,
        0.011,
        0.005,
        5,
        0,
        0,
        pi / 2,
      );
    }
    const brake = batch(pivot);
    brake.box(
      0xf63510,
      side * 0.144,
      0.004,
      z > 0 ? 0.176 : -0.176,
      0.024,
      0.195,
      0.077,
      1,
      0.17,
    );
    brake.finish();
  }
  const count = [5, 8, 5][type];
  for (let j = 0; j < count; j++) {
    const a = (j * 2 * pi) / count;
    for (const shift of detail ? [-1, 1] : [1]) {
      const t = a + shift * 0.085;
      g.box(
        type === 2 ? 0xd0cfd0 : 0xc4cbd6,
        side * 0.155,
        0.145 * Math.cos(t),
        0.145 * Math.sin(t),
        0.03,
        0.228,
        detail ? 0.027 : 0.054,
        1,
        t + shift * 0.14,
      );
    }
    if (detail)
      g.cylinder(
        alloy,
        side * 0.181,
        0.05 * Math.cos(a),
        0.05 * Math.sin(a),
        0.008,
        0.008,
        0.02,
        6,
        1,
        0,
        pi / 2,
      );
  }
  disk(dark, 0.072, 0.03, 0.161, 1);
  disk(0xffb01e, 0.031, 0.021, 0.18, 1);
  g.finish();
  return { pivot, rim, side };
}
export function car(parent, type, paint, detail = true) {
  const body = group(parent),
    g = batch(body),
    wheels = [];
  const { box, cylinder, ball, add, quad } = g;
  const lenses = panels(body);
  const muscle = type === 2,
    gt = type === 1;
  const H = muscle ? 0.82 : gt ? 0.674 : 0.62;
  const roof = muscle ? 1.36 : gt ? 1.175 : 1.207;
  const deck = muscle ? 1.018 : gt ? 0.902 : 0.865;
  const nose = muscle ? 0.944 : gt ? 0.893 : 0.844;
  // z, half track width, shoulder, centerline
  const frames = curve(
    [
      [-2.33, nose - 0.06, H - 0.122, H - 0.046],
      [-2.25, nose + 0.018, H - 0.048, H],
      [-2.06, 0.986, H + 0.025, H + 0.036],
      [-1.74, 1.043, muscle ? 0.865 : 0.773, H + 0.084],
      [-1.39, 1.057, muscle ? 0.89 : 0.837, H + 0.122],
      [-1.04, 1.015, muscle ? 0.885 : 0.772, H + 0.153],
      [-0.76, 0.969, muscle ? 0.878 : 0.72, muscle ? 0.9 : 0.748],
      [
        -0.14,
        muscle ? 0.996 : 0.945,
        muscle ? 0.87 : 0.716,
        muscle ? 0.88 : 0.754,
      ],
      [
        0.38,
        muscle ? 0.992 : 0.952,
        muscle ? 0.894 : 0.75,
        muscle ? 0.9 : 0.76,
      ],
      [
        0.72,
        muscle ? 1.032 : 1.018,
        muscle ? 0.952 : deck - 0.015,
        deck - 0.092,
      ],
      [0.98, 1.045, deck + 0.023, deck - 0.052],
      [1.4, 1.077, deck + 0.082, deck - 0.038],
      [1.8, 1.058, deck + 0.036, deck + 0.005],
      [2.09, 1.006, deck, deck + 0.014],
      [2.224, 0.935, deck - 0.047, deck - 0.014],
    ],
    detail ? 4 : 2,
  );
  const cabin = curve(
    [
      [muscle ? -0.89 : -1.18, 0.78, muscle ? 0.877 : 0.683],
      [muscle ? -0.22 : -0.485, 0.714, roof - 0.128],
      [muscle ? -0.046 : -0.302, 0.679, roof - 0.041],
      [0.048, 0.681, roof - 0.02],
      [muscle ? 0.676 : 0.426, 0.682, roof - 0.035],
      [muscle ? 0.856 : 0.64, 0.687, roof - 0.085],
      [muscle ? 1.43 : 1.46, 0.706, deck + 0.028],
      [1.64, 0.677, deck - 0.022],
    ],
    detail ? 4 : 2,
  );
  const top = cabin.filter(
    ([z]) => z > (muscle ? -0.18 : -0.405) && z < (muscle ? 0.812 : 0.57),
  );
  const far = detail ? null : batch(body);
  for (const side of [-1, 1]) {
    if (far) {
      skin(
        far,
        frames
          .filter((_, i) => i % 2 === 0)
          .map(([z, w, h, y]) => [
            [0, y, z],
            [side * w * 0.86, h, z],
            [side * w, h - 0.082, z],
            [side * w * 0.993, 0.19, z],
          ]),
        paint,
      );
      skin(
        far,
        cabin
          .filter((_, i) => i % 2 === 0)
          .map(([z, w, h]) => [
            [0, h + 0.03, z],
            [side * w, h, z],
            [side * 0.868, muscle ? 0.86 : 0.711, z],
          ]),
        glass,
        2,
      );
      skin(
        far,
        top.map(([z, w, h]) => [
          [0, h + 0.055, z],
          [side * w, h + 0.015, z],
        ]),
        paint,
      );
      far.box(trim, side * 1, 0.173, 0, 0.11, 0.111, 2);
      for (const z of [-1.39, 1.39]) {
        far.cylinder(
          dark,
          side * 0.955,
          0.364,
          z,
          0.365,
          0.365,
          0.26,
          10,
          0,
          0,
          pi / 2,
        );
        far.cylinder(
          0x788086,
          side * 1.09,
          0.364,
          z,
          0.23,
          0.23,
          0.015,
          10,
          1,
          0,
          pi / 2,
        );
      }
      if (muscle)
        far.box(dark, side * 0.15, roof + 0.066, 0.274, 0.212, 0.016, 0.807);
      if (gt) far.box(dark, side * 0.52, 1.02, 1.974, 0.054, 0.415, 0.09);
    }
    const outer = frames.map(([z, w, h, y]) => {
      const t = Math.abs(z) - 1.39;
      const cut =
        Math.abs(t) < 0.414 ? 0.356 + Math.sqrt(0.414 ** 2 - t * t) : 0.159;
      const arch = Math.max(0, 1 - Math.abs(t) / 0.53);
      const S = side * w;
      const points = [
        [0, y, z],
        [S * 0.42, y - 0.006, z],
        [S * 0.64, y - 0.019, z],
        [S * 0.805, h + 0.009, z],
        [S * 0.914, h + 0.013, z],
        [S * 0.98, h - 0.024, z],
        [S, h - 0.065, z],
        [S * 1.005, Math.max(cut, h - 0.112), z],
        [S * (1.021 + arch * 0.01), Math.max(cut, h - 0.165), z],
        [S * (0.97 + arch * 0.05), Math.max(cut, h - 0.275), z],
        [S * (0.962 + arch * 0.075), Math.max(cut, h - 0.39), z],
        [S * (0.989 + arch * 0.046), cut + 0.078, z],
        [S * (0.956 + arch * 0.07), cut, z],
      ];
      return curve(points, detail ? 2 : 1);
    });
    skin(g, outer, paint);
    // Follow the compound curves of the door instead of planar decals.
    if (detail) {
      const panel = outer.filter((row) => Math.abs(row[0][2]) < 0.82);
      const offset = ([x, y, z], dy, dz) => [x + side * 0.006, y + dy, z + dz];
      for (const row of [panel[0], panel.at(-1)]) {
        skin(
          g,
          row
            .slice(12, 24)
            .map((p) => [offset(p, 0, -0.005), offset(p, 0, 0.005)]),
          trim,
          0,
        );
      }
      skin(
        g,
        panel.map((row) => [offset(row[22], 0, 0), offset(row[22], 0.012, 0)]),
        dark,
        0,
      );
      const handle = panel.reduce((best, row) =>
        Math.abs(row[0][2] - 0.39) < Math.abs(best[0][2] - 0.39) ? row : best,
      )[16];
      ball(dark, ...offset(handle, 0.01, 0), 0.024, 0.029, 0.108, 0, 10);
      box(alloy, ...offset(handle, 0.017, 0), 0.051, 0.02, 0.174, 1);
      // Clear projector lens, stepped reflector and polished outer bezel.
      if (muscle) {
        const x = side * 0.71;
        cylinder(dark, x, 0.272, -2.409, 0.093, 0.096, 0.082, 18, 0, pi / 2);
        for (const [radius, z, c, k] of [
          [0.087, -2.443, dark, 0],
          [0.072, -2.452, alloy, 1],
          [0.058, -2.461, 0x482009, 2],
          [0.043, -2.469, 0xff9c3a, 3],
        ]) {
          cylinder(c, x, 0.272, z, radius, radius, 0.015, 18, k, pi / 2);
        }
        ball(0xffefbd, x, 0.272, -2.478, 0.023, 0.023, 0.013, 3, 8);
      }
    }
    // Sculpt the hood along the body sections. A fine panel seam follows the ridge.
    const bonnet = frames.filter(([z]) => z <= (muscle ? -0.89 : -1.04));
    const line = bonnet.map(([z, w, h, y], i) => {
      const u = i / (bonnet.length - 1),
        lift = Math.sin(pi * u);
      const x = w * side * ((gt ? 0.24 : 0.33) + u * 0.205);
      return [
        [x - side * 0.095, y + 0.009, z],
        [x, y + 0.012 + lift * (muscle ? 0.044 : 0.025), z],
        [x + side * 0.051, y + 0.006, z],
      ];
    });
    skin(g, line, paint);
    if (detail) {
      skin(
        g,
        line.map((r) => [
          r[2],
          [r[2][0] + side * 0.009, r[2][1] - 0.001, r[2][2]],
        ]),
        0x341e1b,
        0,
      );
      const panel = frames.filter(([z]) => z >= -0.72 && z <= 0.7);
      skin(
        g,
        panel.map(([z, w, h]) => [
          [side * w * 1.004, h - 0.064, z],
          [side * w * 1.009, h - 0.113, z],
          [side * w * 0.998, h - 0.138, z],
        ]),
        paint,
      );
      skin(
        g,
        panel.map(([z, w, h]) => [
          [side * w * 1.01, h - 0.113, z],
          [side * w * 1.01, h - 0.12, z],
        ]),
        0x301f23,
        0,
      );
      const rocker = frames.filter(([z]) => Math.abs(z) < 0.966);
      skin(
        g,
        rocker.map(([z, w, h]) => [
          [side * w * 0.974, 0.316 + 0.063 * z, z],
          [side * w * 1.007, 0.244 + 0.034 * z, z],
          [side * 1.037, 0.212, z],
          [side * 1.042, 0.185, z],
        ]),
        paint,
      );
      const fin = frames.filter(([z]) => z >= 1.6 && z <= 2.1);
      skin(
        g,
        fin.map(([z, w, h]) => [
          [side * w * 0.78, h + 0.012, z],
          [side * w * 0.84, h + 0.041, z],
          [side * w * 0.92, h + 0.015, z],
        ]),
        paint,
      );
    }
    skin(
      g,
      cabin.map(([z, w, h]) =>
        curve(
          [
            [0, h + 0.036, z],
            [side * w * 0.69, h + 0.029, z],
            [side * w, h, z],
            [side * 0.865, muscle ? 0.868 : 0.712, z],
          ],
          detail ? 3 : 1,
        ),
      ),
      glass,
      2,
    );
    skin(
      g,
      top.map(([z, w, h]) => [
        [0, h + 0.056, z],
        [side * w * 0.69, h + 0.048, z],
        [side * w, h + 0.013, z],
      ]),
      gt ? trim : paint,
    );
    skin(
      g,
      cabin.map(([z, w, h]) => [
        [side * w * 0.928, h + 0.029, z],
        [side * w, h + 0.023, z],
        [side * (w + 0.03), h - 0.017, z],
      ]),
      paint,
    );
    const rear = cabin.filter(([z]) => z > 0.525);
    skin(
      g,
      rear.map(([z, w, h]) => [
        [side * w * 0.965, h + 0.016, z],
        [side * (w + 0.046), h + 0.006, z],
        [side * (0.755 + z * 0.062), muscle ? 0.876 : 0.763, z],
      ]),
      paint,
    );
    if (muscle) {
      const stripe = ([z, w, h]) => [
        [side * 0.045, h, z],
        [side * 0.246, h - 0.001, z],
      ];
      skin(
        g,
        top.map(([z, w, h]) => stripe([z, w, h + 0.062])),
        dark,
      );
      for (const part of [
        frames.filter((a) => a[0] < -0.84),
        frames.filter((a) => a[0] > 1.5),
      ])
        skin(
          g,
          part.map(([z, w, h, y]) => stripe([z, w, y + 0.009])),
          dark,
        );
      for (let i = 0; i < 5; i++)
        box(
          trim,
          side * 0.31,
          1.22 - i * 0.056,
          0.932 + i * 0.108,
          0.621,
          0.022,
          0.065,
          2,
          0.48,
        );
    } else {
      for (let i = 0; i < 6; i++) {
        const z = 0.758 + i * 0.132,
          y = deck + 0.045 + ((1.46 - z) * (roof - deck - 0.1)) / 0.82;
        box(dark, side * 0.323, y, z, 0.593, 0.023, 0.064, 1, 0.3);
        box(alloy, side * 0.333, y + 0.016, z, 0.492, 0.007, 0.008, 1, 0.3);
      }
    }
    const sill = muscle ? 0.867 : 0.708;
    // Window seals and the B-pillar follow the angle of the side glass.
    skin(
      g,
      [0.345, 0.421].map((z) => [
        [side * 0.691, roof - 0.032, z],
        [side * 0.743, roof - 0.124, z + 0.038],
        [side * 0.876, sill + 0.006, z + 0.112],
      ]),
      dark,
      0,
    );
    box(trim, side * 0.991, 0.161, 0, 0.119, 0.095, 2.076, 1);
    box(paint, side * 1.031, 0.214, 0, 0.039, 0.033, 1.99, 1);
    box(
      trim,
      side * 0.941,
      sill + 0.109,
      -0.554,
      0.257,
      0.048,
      0.111,
      2,
      0,
      0,
      side * 0.31,
    );
    ball(paint, side * 1.073, sill + 0.165, -0.562, 0.146, 0.068, 0.119, 1);
    ball(alloy, side * 1.073, sill + 0.162, -0.467, 0.114, 0.044, 0.017, 2);
    box(
      dark,
      side * 0.995,
      sill - 0.103,
      0.295,
      0.028,
      0.028,
      0.168,
      1,
      0,
      side * 0.1,
    );
    if (!muscle)
      quad(
        dark,
        [side * 0.964, 0.295, -0.17],
        [side * 1.066, 0.68, 0.956],
        [side * 1.08, 0.345, 0.888],
        [side * 1.026, 0.247, 0.311],
        2,
      );
    if (detail) {
      const belt = cabin.filter(([z]) => z > -0.85 && z < 0.98);
      skin(
        g,
        belt.map(([z, w, h]) => [
          [side * 0.863, sill + 0.026, z],
          [side * 0.883, sill + 0.014, z],
        ]),
        trim,
      );
      skin(
        g,
        belt.map(([z, w, h]) => [
          [side * 0.883, sill + 0.014, z],
          [side * 0.895, sill + 0.009, z],
        ]),
        alloy,
      );
      if (!muscle)
        for (let k = 0; k < 3; k++)
          box(
            0x4c5259,
            side * (1.028 + 0.013 * k),
            0.35 + 0.038 * k,
            0.516 + 0.1 * k,
            0.017,
            0.021,
            0.46,
            1,
            -0.23,
            side * 0.096,
          );
    }
    for (const z of [-1.39, 1.39]) {
      wheels.push(wheel(body, side * 0.944, z, type, detail));
      const arch = [];
      for (let j = 0; j <= 20; j++) {
        const a = pi * ((j / 20) * 1.2 - 0.1);
        arch.push(
          [0.398, 0.424, 0.445].map((r, i) => [
            side * (i === 1 ? 1.096 : 1.052),
            0.359 + r * Math.sin(a),
            z + r * Math.cos(a),
          ]),
        );
      }
      skin(g, arch, paint);
    }
    const mask = Array.from({ length: 16 }, (_, j) => {
      const q = j / 15,
        w = side * q * nose;
      const front = -2.391 + (muscle ? 0.155 : 0.258) * q ** 4;
      return [
        [w, H - 0.038 + 0.08 * q ** 3, front + 0.107],
        [w * 1.025, H - 0.088 + 0.074 * q ** 3, front],
        [w * 1.053, H - 0.205, front - 0.009],
        [w * 1.062, 0.274, front - 0.028],
        [w * 1.08, 0.157, front + 0.007],
      ];
    });
    skin(g, mask, paint);
    if (gt) {
      const scoop = frames.filter(([z]) => z < -1.33 && z > -1.98);
      skin(
        g,
        scoop.map(([z, w, h, y], i) => [
          [side * 0.118, y + 0.012, z],
          [side * 0.28, y + 0.012, z],
          [side * 0.32, y + 0.013, z],
        ]),
        dark,
      );
      for (let j = 0; j < 4; j++)
        box(
          0x34414e,
          side * 0.217,
          H + 0.096 + j * 0.007,
          -1.765 + j * 0.06,
          0.185,
          0.024,
          0.03,
          1,
          -0.19,
        );
    }
    const flank = frames.filter(([z]) => z <= -1.86);
    skin(
      g,
      flank.map(([z, w, h]) => {
        return [
          [side * w, h - 0.059, z],
          [side * (w + 0.011), h - 0.127, z],
          [side * w, 0.219, z],
          [side * (w - 0.015), 0.164, z],
        ];
      }),
      paint,
    );
    const flankEdge = mask.at(-1);
    skin(
      g,
      [
        flankEdge,
        [
          [side * nose, H - 0.008, -2.235],
          [side * (nose + 0.01), H - 0.036, -2.234],
          [side * (nose + 0.02), H - 0.172, -2.24],
          [side * (nose + 0.03), 0.275, -2.23],
          [side * (nose + 0.025), 0.157, -2.234],
        ],
      ],
      paint,
    );
    // Deep side air ducts follow the contour of the bumper.
    const duct = mask.slice(9, 15);
    skin(
      g,
      duct.map((r, i) => [
        [r[2][0], 0.355 - 0.004 * i, r[2][2] - 0.048],
        [r[3][0], 0.264, r[3][2] - 0.037],
        [r[4][0], 0.188 + 0.004 * i, r[4][2] - 0.062],
      ]),
      dark,
      0,
    );
    for (let k = 0; k < 3; k++)
      skin(
        g,
        duct.map((r, i) => [
          [r[3][0], 0.225 + k * 0.04, r[3][2] - 0.047],
          [r[3][0], 0.234 + k * 0.04, r[3][2] - 0.048],
        ]),
        0x465260,
      );
    skin(
      g,
      mask.slice(7).map((r, i) => [
        [r[4][0], 0.123, r[4][2] - 0.082],
        [r[4][0], 0.14 + 0.003 * i, r[4][2] - 0.073],
      ]),
      paint,
    );
    skin(
      g,
      mask.slice(0, 15).map((r, i) => [
        [r[1][0], H - 0.064 + i * 0.0025, r[1][2] - 0.033],
        [r[2][0], H - 0.209, r[2][2] - 0.035],
      ]),
      dark,
      2,
    );
    skin(
      g,
      mask.map((r) => [
        [r[4][0], 0.162, r[4][2] - 0.083],
        [r[4][0], 0.124, r[4][2] - 0.091],
      ]),
      trim,
    );
    // The lens surface bends around the fenders. Machined lips sit proud of it.
    const lamp = (t, h) => [
      side * t * nose * 1.039,
      H -
        0.044 +
        (muscle ? 0.018 : 0.087) * t * t -
        h * (muscle ? 0.234 : 0.165) * (1 - 0.16 * t ** 6),
      -2.465 + (muscle ? 0.154 : 0.245) * t ** 4 + 0.013 * h,
    ];
    const surround = Array.from({ length: 17 }, (_, j) => j / 16);
    for (let k = 0; k < 16; k++) {
      const a = k / 16,
        b = (k + 1) / 16;
      lenses.quad(
        lamp(a, 0),
        lamp(b, 0),
        lamp(b, 1),
        lamp(a, 1),
        0.5 + side * a * 0.481,
        muscle ? 0.012 : 0.304,
        0.5 + side * b * 0.481,
        muscle ? 0.142 : 0.397,
        1.13,
      );
    }
    for (const h of [0, 1]) {
      skin(
        g,
        surround.map((t) => {
          const [x, y, z] = lamp(t, h);
          const sign = h ? -1 : 1;
          return [
            [x, y, z - 0.002],
            [x, y + 0.011 * sign, z - 0.008],
            [x, y + 0.026 * sign, z + 0.054],
            [x, y + 0.024 * sign, z + 0.111],
          ];
        }),
        paint,
      );
    }
    if (muscle && detail) {
      const [x, y, z] = lamp(0.802, 0.49);
      add(
        new T.TorusGeometry(0.087, 0.006, 6, 30),
        alloy,
        1,
        x,
        y,
        z - 0.012,
        0,
        -side * 0.33,
      );
    }
    // Curved rear valance inset between flared fenders.
    const tail = Array.from({ length: 15 }, (_, i) => {
      const x = i / 14,
        t = 2.257 - 0.166 * x ** 6;
      return [
        [side * x * 0.943, deck - 0.016, t - 0.058],
        [side * x * 0.97, deck - 0.059, t],
        [side * x * 0.982, 0.483, t + 0.014],
        [side * x * 0.966, 0.393, t + 0.046],
        [side * x * 0.94, 0.184, t],
      ];
    });
    skin(g, tail, paint);
    const lensY = deck - 0.154;
    skin(
      g,
      tail.map((row, i) => [
        [row[1][0], lensY + 0.111, row[1][2] + 0.027],
        [row[1][0], lensY - 0.106, row[1][2] + 0.037],
      ]),
      dark,
      2,
    );
    const rearPoint = (t, h) => [
      side * t * 0.976,
      lensY + 0.116 - 0.225 * h + (muscle ? 0 : 0.066 * t ** 4),
      2.324 - 0.168 * t ** 6 + 0.012 * h,
    ];
    for (let k = 0; k < 16; k++) {
      const u = k / 16,
        v = (k + 1) / 16;
      lenses.quad(
        rearPoint(u, 0),
        rearPoint(v, 0),
        rearPoint(v, 1),
        rearPoint(u, 1),
        0.5 + side * u * 0.49,
        muscle ? 0.807 : 0.549,
        0.5 + side * v * 0.49,
        muscle ? 0.973 : 0.644,
        1.14,
      );
    }
    for (const h of [0, 1])
      skin(
        g,
        surround.map((t) => {
          const [x, y, z] = rearPoint(t, h);
          const sign = h ? -1 : 1;
          return [
            [x, y, z],
            [x, y + 0.014 * sign, z + 0.006],
            [x, y + 0.023 * sign, z - 0.04],
            [x, y + 0.028 * sign, z - 0.088],
          ];
        }),
        h ? trim : paint,
      );
    // Wrap bumper around recessed outlets rather than leaving free-standing pipes.
    const skirt = Array.from({ length: 17 }, (_, i) => {
      const u = i / 16,
        x = side * (0.385 + 0.616 * u),
        z = 2.336 - 0.16 * u ** 4;
      return [
        [x, 0.491, z - 0.062],
        [x, 0.452, z],
        [x, 0.402, z + 0.022],
        [x, 0.34, z + 0.013],
        [x, 0.166, z - 0.054],
      ];
    });
    skin(g, skirt, paint);
    skin(
      g,
      skirt.slice(1, 14).map((row) => [
        [row[1][0], 0.374, row[1][2] + 0.037],
        [row[1][0], 0.166, row[1][2] + 0.036],
      ]),
      dark,
    );
    for (const dx of [0, 0.167]) {
      const x = side * (0.593 + dx);
      cylinder(
        0x939da3,
        x,
        0.265,
        2.318,
        0.084,
        0.084,
        0.152,
        detail ? 18 : 9,
        1,
        pi / 2,
      );
      cylinder(
        0x070708,
        x,
        0.265,
        2.398,
        0.068,
        0.068,
        0.014,
        detail ? 18 : 9,
        0,
        pi / 2,
      );
    }
    box(
      dark,
      side * 0.69,
      0.396,
      2.321,
      0.384,
      0.056,
      0.024,
      1,
      0,
      side * -0.14,
    );
    box(
      red,
      side * 0.701,
      0.407,
      2.339,
      0.249,
      0.022,
      0.021,
      3,
      0,
      side * -0.14,
    );
    if (gt) {
      box(trim, side * 0.556, 1.004, 1.974, 0.045, 0.41, 0.114, 1, 0.23);
      box(paint, side * 1.069, 1.195, 2.032, 0.042, 0.17, 0.366, 1, -0.119);
    }
  }
  box(dark, 0, 0.194, 0, 1.714, 0.188, 4.38);

  box(0x0c0d13, 0, H - 0.141, -2.327, nose * 1.94, 0.189, 0.045, 1);
  box(
    dark,
    0,
    muscle ? 0.273 : 0.238,
    -2.418,
    1.005,
    muscle ? 0.188 : 0.127,
    0.078,
  );
  for (let j = -6; j <= 6; j++)
    box(
      trim,
      j * 0.072,
      muscle ? 0.273 : 0.238,
      -2.459,
      0.013,
      muscle ? 0.15 : 0.099,
      0.009,
      1,
    );
  if (muscle) {
    box(trim, 0, 0.957, -1.302, 0.558, 0.079, 0.443, 1, 0.1);
    box(dark, 0, 0.977, -1.532, 0.491, 0.054, 0.054);
    box(alloy, 0, 0.443, -2.442, 0.625, 0.009, 0.015, 1);
  }
  box(trim, 0, 0.132, -2.266, 1.52, 0.052, 0.25, 1);
  box(trim, 0, 0.212, 2.24, 1.797, 0.191, 0.139, 1);
  box(0x0d1016, 0, 0.129, 2.207, 1.81, 0.046, 0.273);
  for (let j = -3; j <= 3; j++)
    box(trim, j * 0.145, 0.173, 2.309, 0.026, 0.163, 0.21, 1, -0.23);
  box(alloy, 0, 0.427, 2.317, 0.43, 0.123, 0.018, 1);
  box(0x121729, 0, 0.427, 2.331, 0.398, 0.099, 0.017);
  if (detail) {
    // Raised PULSE plate, legible close to the chase camera.
    const glyphs = [
      "111101111100100",
      "101101101101111",
      "100100100100111",
      "111100111001111",
      "111100110100111",
    ];
    glyphs.forEach((bits, c) =>
      [...bits].forEach((on, i) => {
        if (on === "1")
          box(
            0xf1f6ff,
            (c - 2) * 0.073 + ((i % 3) - 1) * 0.015,
            0.453 - Math.floor(i / 3) * 0.013,
            2.345,
            0.016,
            0.014,
            0.005,
            3,
          );
      }),
    );
    for (const side of [-1, 1]) {
      box(0xd32527, side * 0.316, 0.321, 2.327, 0.139, 0.021, 0.022, 3);
      for (let k = 0; k < 3; k++)
        box(
          trim,
          side * (0.547 + k * 0.117),
          deck - 0.287,
          2.314,
          0.081,
          0.021,
          0.025,
          1,
        );
    }
  } else box(0xb0bdc8, 0, 0.427, 2.344, 0.312, 0.027, 0.008);
  // Swept airfoil, raised tips and a narrow stop light in the trailing edge.
  const span = gt ? 1.076 : 0.959;
  const level = gt ? 1.201 : deck + 0.034;
  const foil = Array.from({ length: detail ? 33 : 13 }, (_, i) => {
    const u = (2 * i) / (detail ? 32 : 12) - 1;
    const x = u * span,
      z = (gt ? 2.05 : 2.144) - 0.133 * u ** 4;
    const y = level + (gt ? 0.036 : 0.069) * u ** 4;
    const chord = (gt ? 0.31 : 0.223) * (1 - 0.23 * u * u);
    return [
      [x, y - 0.016, z + chord * 0.5],
      [x, y - 0.034, z - chord * 0.42],
      [x, y - 0.009, z - chord * 0.53],
      [x, y + 0.018, z - chord * 0.32],
      [x, y + 0.023, z + chord * 0.17],
      [x, y + 0.046, z + chord * 0.55],
      [x, y - 0.016, z + chord * 0.5],
    ];
  });
  skin(g, foil, dark, 1);
  for (const end of [foil[0], foil.at(-1)])
    for (let i = 1; i < 5; i++) quad(trim, end[0], end[i], end[i + 1], end[0]);
  box(red, 0, level + 0.006, gt ? 2.222 : 2.269, 0.508, 0.024, 0.012, 3);
  let distant;
  if (far) {
    far.box(paint, 0, deck * 0.6, 2.17, 1.864, deck * 0.79, 0.171, 1);
    far.box(paint, 0, H * 0.622, -2.235, nose * 2, H * 0.74, 0.16, 1);
    far.box(dark, 0, 0.223, 2.273, 1.78, 0.232, 0.088);
    if (gt) far.box(trim, 0, 1.2, 2.04, 2.12, 0.055, 0.28, 1);
    else far.box(trim, 0, deck + 0.02, 2.14, 1.89, 0.041, 0.16, 1);
    distant = far.finish();
    distant.visible = false;
  }
  const hull = g.finish();
  const lights = lenses.finish();
  const jets = group(body),
    j = batch(jets);
  for (const side of [-1, 1]) {
    j.cylinder(
      0x00cfff,
      side * 0.626,
      0.277,
      2.73,
      0,
      0.127,
      0.83,
      10,
      3,
      pi / 2,
    );
    j.cylinder(
      0xadffff,
      side * 0.626,
      0.277,
      2.56,
      0,
      0.136,
      0.45,
      8,
      3,
      pi / 2,
    );
  }
  j.finish();
  jets.visible = false;
  return { body, jets, wheels, hull, lights, distant };
}
