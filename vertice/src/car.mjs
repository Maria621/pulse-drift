import * as T from "../vendor/three.mjs";
import { batch, group } from "./geometry.mjs?v=3";
const alloy = 0xc1c8cf,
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
  disk(0x111217, 0.358, 0.254, 0);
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
  disk(0x090b11, 0.273, 0.025, 0.127);
  disk(0x5b6468, 0.211, 0.014, 0.143);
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
  const count = [5, 8, 5][type];
  for (let j = 0; j < count; j++) {
    const a = (j * 2 * pi) / count;
    for (const shift of detail ? [-1, 1] : [1]) {
      const t = a + shift * 0.085;
      g.box(
        type === 2 ? 0xacaeb2 : 0x808994,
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
  return { pivot, rim };
}
export function car(parent, type, paint, detail = true) {
  const body = group(parent),
    g = batch(body),
    wheels = [];
  const { box, cylinder, ball, add, quad } = g;
  const muscle = type === 2,
    gt = type === 1;
  const H = muscle ? 0.795 : gt ? 0.638 : 0.601;
  const roof = muscle ? 1.325 : gt ? 1.14 : 1.21;
  const deck = muscle ? 0.97 : gt ? 0.86 : 0.84;
  const nose = muscle ? 0.955 : 0.825;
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
      [0.48, 0.993, muscle ? 0.894 : 0.75, muscle ? 0.9 : 0.76],
      [0.98, 1.045, deck + 0.023, deck - 0.052],
      [1.4, 1.077, deck + 0.082, deck - 0.038],
      [1.8, 1.058, deck + 0.036, deck + 0.005],
      [2.09, 1.006, deck, deck + 0.014],
      [2.224, 0.935, deck - 0.047, deck - 0.014],
    ],
    detail ? 5 : 2,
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
    detail ? 5 : 2,
  );
  const top = cabin.filter(
    ([z]) => z > (muscle ? -0.18 : -0.405) && z < (muscle ? 0.812 : 0.57),
  );
  for (const side of [-1, 1]) {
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
        [S * (0.97 + arch * 0.06), cut + 0.025, z],
        [S * (0.956 + arch * 0.07), cut, z],
      ];
      return curve(points, detail ? 3 : 1);
    });
    skin(g, outer, paint);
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
      const front = -2.391 + 0.252 * q ** 5;
      return [
        [w, H - 0.038 + 0.08 * q ** 3, front + 0.107],
        [w * 1.025, H - 0.088 + 0.074 * q ** 3, front],
        [w * 1.053, H - 0.205, front - 0.009],
        [w * 1.062, 0.274, front - 0.028],
        [w * 1.08, 0.157, front + 0.007],
      ];
    });
    skin(g, mask, paint);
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
    // Recessed front intakes, light buckets and projector lenses.
    if (muscle)
      for (const i of [0, 1]) {
        const x = side * ((muscle ? 0.597 : 0.613) + i * 0.174);
        cylinder(
          dark,
          x,
          H - 0.144,
          -2.409,
          0.094,
          0.094,
          0.056,
          16,
          1,
          pi / 2,
        );
        add(
          new T.TorusGeometry(muscle ? 0.069 : 0.056, 0.012, 5, 18),
          0xecffff,
          3,
          x,
          H - 0.144,
          -2.443,
          0,
          0,
          0,
        );
        ball(0x3c6388, x, H - 0.144, -2.435, 0.044, 0.045, 0.009, 2);
      }
    box(0xffe4ad, side * 0.725, 0.228, -2.393, 0.135, 0.029, 0.035, 3);
    if (!muscle) {
      const lamps = mask.slice(8);
      skin(
        g,
        lamps.map((r, i) => [
          [r[1][0], H - 0.049 + i * 0.012, r[1][2] - 0.058],
          [r[1][0], H - 0.159 + i * 0.021, r[1][2] - 0.063],
        ]),
        glass,
        2,
      );
      skin(
        g,
        lamps.map((r, i) => [
          [r[1][0], H - 0.098 + i * 0.012, r[1][2] - 0.07],
          [r[1][0], H - 0.122 + i * 0.012, r[1][2] - 0.073],
        ]),
        0xb8fcff,
        3,
      );
    }
    box(dark, side * 0.663, 0.265, -2.373, 0.34, 0.141, 0.059, 0);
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
    if (!type) {
      for (const x of [0.537, 0.747]) {
        const z = 2.307 - 0.166 * (x / 0.97) ** 6;
        cylinder(
          0x430410,
          side * x,
          lensY,
          z,
          0.103,
          0.103,
          0.057,
          22,
          1,
          pi / 2,
        );
        for (const [r, w, col] of [
          [0.08, 0.018, red],
          [0.09, 0.004, 0xffac81],
          [0.053, 0.006, 0xee1227],
        ])
          add(
            new T.TorusGeometry(r, w, 5, detail ? 24 : 12),
            col,
            3,
            side * x,
            lensY,
            z + 0.035,
          );
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const row = tail.slice(3, 14).map((v, j) => {
          const y =
            lensY + (i ? 1 : -1) * 0.063 + (gt ? (j / 10) ** 3 * 0.037 : 0);
          return [
            [v[1][0], y, v[1][2] + 0.054],
            [v[1][0], y + 0.026, v[1][2] + 0.054],
          ];
        });
        skin(g, row, red, 3);
      }
      if (muscle)
        for (const x of [0.22, 0.492, 0.832])
          box(
            red,
            side * x,
            lensY + 0.012,
            2.312 - 0.166 * (x / 0.97) ** 6,
            0.025,
            0.14,
            0.02,
            3,
          );
    }
    for (const dx of [0, 0.167]) {
      const x = side * (0.593 + dx);
      cylinder(0x939da3, x, 0.265, 2.303, 0.084, 0.084, 0.152, 18, 1, pi / 2);
      cylinder(0x070708, x, 0.265, 2.385, 0.068, 0.068, 0.014, 18, 0, pi / 2);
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
  box(paint, 0, H * 0.55, -2.22, nose * 1.93, H * 0.71, 0.211, 1);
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
  box(trim, 0, 0.132, -2.266, 1.877, 0.052, 0.25, 1);
  for (let j = 0; j < 5; j++)
    box(0x24272b, 0, H - 0.209 + j * 0.034, -2.437, 0.96, 0.009, 0.017, 1);
  box(trim, 0, 0.212, 2.24, 1.797, 0.191, 0.139, 1);
  box(0x0d1016, 0, 0.129, 2.207, 1.81, 0.046, 0.273);
  for (let j = -3; j <= 3; j++)
    box(trim, j * 0.145, 0.173, 2.309, 0.026, 0.163, 0.21, 1, -0.23);
  box(alloy, 0, 0.427, 2.317, 0.43, 0.123, 0.018, 1);
  box(0x121729, 0, 0.427, 2.331, 0.398, 0.099, 0.017);
  for (let j = -3; j <= 3; j++)
    box(0xe6f0ff, j * 0.041, 0.427, 2.344, 0.02, 0.052, 0.008, 3, 0, 0, -0.24);
  for (let j = 0; j < 4; j++)
    box(trim, 0, deck - 0.219 + j * 0.041, 2.306, 0.745, 0.012, 0.015, 1);
  box(alloy, 0, deck - 0.152, 2.323, 0.087, 0.087, 0.021, 1, 0, 0, 0.785);
  box(dark, 0, deck - 0.152, 2.337, 0.056, 0.056, 0.016, 1, 0, 0, 0.785);
  if (gt) box(0x11171e, 0, 1.203, 2.04, 2.158, 0.044, 0.28, 1, 0.058);
  else
    box(
      muscle ? dark : trim,
      0,
      deck + 0.024,
      2.138,
      1.886,
      0.041,
      0.163,
      1,
      0.11,
    );
  g.finish();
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
  return { body, jets, wheels };
}
