import * as T from "../vendor/three.mjs";
import { batch, group } from "./geometry.mjs";
const metal = 0x86949f,
  black = 0x131523,
  carbon = 0x252631,
  glass = 0x081224;
const round = Math.PI / 2;
export function car(parent, type, paint, detail = true) {
  const body = group(parent);
  const { add, ball, box, quad, cylinder, finish } = batch(body);
  // Longitudinal stations define half-width, beltline and deck height.
  const stations = [
    [-2.28, 0.77, 0.33, 0.42],
    [-2.15, 0.94, 0.48, 0.54],
    [-1.78, 1.01, 0.68, 0.61],
    [-1.39, 1.04, 0.79, 0.66],
    [-1.04, 1.01, 0.76, 0.7],
    [-0.67, 0.95, 0.71, 0.73],
    [0, 0.94, 0.69, 0.76],
    [0.57, 1, 0.77, 0.78],
    [1.06, 1.058, 0.88, 0.8],
    [1.43, 1.075, 0.91, 0.8],
    [1.78, 1.05, 0.86, 0.84],
    [2.05, 1, 0.83, 0.86],
    [2.18, 0.916, 0.78, 0.8],
  ];
  function loft(rows, col, kind) {
    const pos = [],
      indices = [],
      n = rows[0].length;
    rows.forEach((row, i) =>
      row.forEach((point, j) => {
        pos.push(...point);
        const k = i * n + j;
        if (i && j) indices.push(k - n - 1, k - 1, k, k, k - n, k - n - 1);
      }),
    );
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g, col, kind);
  }
  for (const side of [-1, 1]) {
    loft(
      stations.map(([z, w, h, y]) => [
        [0, y, z],
        [side * w * 0.53, y - 0.018, z],
        [side * w * 0.78, h + 0.014, z],
        [side * w * 0.95, h, z],
        [side * w, h - 0.11, z],
        [side * w * 0.985, 0.32, z],
        [side * w * 0.88, 0.166, z],
      ]),
      paint,
      1,
    );
    const roof = [
      [-1.16, 0.78, 0.695],
      [-0.39, 0.68, 1.134],
      [-0.19, 0.66, 1.192],
      [0.37, 0.66, 1.2],
      [0.61, 0.655, 1.15],
      [1.43, 0.64, 0.891],
      [1.72, 0.58, 0.857],
    ];
    loft(
      roof.map(([z, w, h]) => [
        [0, h + 0.048, z],
        [side * w * 0.84, h + 0.02, z],
        [side * w, h - 0.018, z],
        [side * 0.86, 0.72, z],
      ]),
      glass,
      2,
    );
    loft(
      roof.map(([z, w, h]) => [
        [side * w * 0.91, h + 0.023, z],
        [side * w, h + 0.012, z],
        [side * (w + 0.027), h - 0.02, z],
      ]),
      paint,
      1,
    );
    loft(
      roof.slice(1, 5).map(([z, w, h]) => [
        [0, h + 0.065, z],
        [side * w * 0.8, h + 0.036, z],
        [side * w, h + 0.016, z],
      ]),
      type === 2 ? black : paint,
      1,
    );
    box(black, side * 0.965, 0.165, 0, 0.11, 0.115, 2.36, 2);
    box(paint, side * 1.006, 0.223, 0, 0.047, 0.035, 2.1, 1);
    box(
      black,
      side * 0.946,
      0.836,
      -0.61,
      0.27,
      0.044,
      0.105,
      2,
      0,
      0,
      side * 0.3,
    );
    ball(paint, side * 1.073, 0.89, -0.61, 0.149, 0.073, 0.11, 1);
    ball(metal, side * 1.073, 0.894, -0.52, 0.111, 0.043, 0.018, 2);
    quad(
      black,
      [side * 0.955, 0.33, -0.1],
      [side * 1.055, 0.66, 0.96],
      [side * 1.068, 0.34, 0.91],
      [side * 1.01, 0.255, 0.4],
      2,
    );
    for (const z of [-1.4, 1.39]) {
      cylinder(
        0x101015,
        side * 0.956,
        0.355,
        z,
        0.36,
        0.36,
        0.29,
        detail ? 28 : 12,
        0,
        0,
        round,
      );
      cylinder(
        metal,
        side * 1.105,
        0.355,
        z,
        0.266,
        0.266,
        0.025,
        18,
        1,
        0,
        round,
      );
      cylinder(
        black,
        side * 1.12,
        0.355,
        z,
        0.244,
        0.244,
        0.02,
        18,
        2,
        0,
        round,
      );
      if (detail)
        for (let j = 0; j < 7; j++) {
          const a = (j * 2 * Math.PI) / 7;
          box(
            metal,
            side * 1.134,
            0.355 + Math.cos(a) * 0.119,
            z + Math.sin(a) * 0.119,
            0.02,
            0.244,
            0.034,
            1,
            a + 0.27,
          );
        }
      cylinder(
        paint,
        side * 1.15,
        0.355,
        z,
        0.055,
        0.055,
        0.028,
        8,
        1,
        0,
        round,
      );
    }
    for (let i = 0; i < 6; i++)
      box(
        black,
        side * 0.72,
        0.88 - i * 0.006,
        1.15 + i * 0.111,
        0.145,
        0.02,
        0.059,
        2,
        -0.06,
        -side * 0.25,
      );
    box(black, side * 0.78, 0.445, -2.06, 0.37, 0.105, 0.24, 2, 0, side * 0.22);
    box(
      0xbaffff,
      side * 0.767,
      0.515,
      -2.106,
      0.34,
      0.034,
      0.16,
      3,
      0,
      side * 0.22,
    );
  }
  box(black, 0, 0.189, 0, 1.82, 0.21, 4.22);
  box(carbon, 0, 0.392, -2.185, 1.62, 0.175, 0.161, 2);
  box(black, 0, 0.141, -2.18, 1.93, 0.066, 0.25);
  box(paint, 0, 0.487, 2.079, 1.838, 0.59, 0.203, 1);
  for (const side of [-1, 1]) {
    ball(paint, side * 0.899, 0.51, 2.031, 0.105, 0.29, 0.159, 1);
    box(
      black,
      side * 0.918,
      0.234,
      2.023,
      0.098,
      0.121,
      0.329,
      2,
      -0.15,
      -side * 0.16,
    );
  }
  box(black, 0, 0.658, 2.185, 1.825, 0.235, 0.053, 2);
  box(carbon, 0, 0.242, 2.156, 1.846, 0.195, 0.14, 2);
  box(black, 0, 0.147, 2.195, 1.74, 0.062, 0.24);
  box(0x07080e, 0, 0.659, 2.216, 0.81, 0.177, 0.018);
  for (let i = -4; i <= 4; i++)
    box(carbon, i * 0.156, 0.147, 2.219, 0.034, 0.191, 0.213, 0, -0.28);
  box(0xeef1ff, 0, 0.415, 2.208, 0.426, 0.126, 0.03, 1);
  box(0x141c39, 0, 0.415, 2.227, 0.38, 0.099, 0.015, 2);
  for (let i = -3; i <= 3; i++)
    box(0xf5f7ff, i * 0.043, 0.415, 2.238, 0.02, 0.058, 0.01, 3, 0, 0, -0.23);
  for (let j = 0; j < 4; j++)
    box(carbon, 0, 0.59 + j * 0.044, 2.235, 0.778, 0.009, 0.013, 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const x = side * (0.553 + i * 0.204);
      if (!type) {
        cylinder(0x680113, x, 0.656, 2.225, 0.098, 0.098, 0.036, 18, 0, round);
        add(
          new T.TorusGeometry(0.078, 0.017, 6, detail ? 24 : 12),
          0xff1730,
          3,
          x,
          0.656,
          2.255,
        );
        add(
          new T.TorusGeometry(0.077, 0.005, 4, 16),
          0xffac69,
          3,
          x,
          0.656,
          2.272,
        );
      } else {
        box(
          0xfa1225,
          side * 0.618,
          0.611 + i * 0.081,
          2.229,
          0.54,
          0.043,
          0.025,
          3,
          0,
          0,
          side * (type === 1 ? 0.14 : -0.065),
        );
        box(
          0xff9471,
          side * 0.615,
          0.616 + i * 0.081,
          2.245,
          0.502,
          0.01,
          0.014,
          3,
          0,
          0,
          side * (type === 1 ? 0.14 : -0.065),
        );
      }
      cylinder(metal, x, 0.282, 2.24, 0.079, 0.079, 0.172, 16, 1, round);
      cylinder(0x080711, x, 0.282, 2.334, 0.061, 0.061, 0.019, 16, 0, round);
    }
    box(black, side * 0.737, 0.412, 2.207, 0.353, 0.061, 0.027, 2);
    box(0xff3447, side * 0.737, 0.414, 2.225, 0.264, 0.019, 0.021, 3);
    if (type)
      box(carbon, side * 0.52, 0.949, 1.958, 0.053, 0.324, 0.102, 2, 0.32);
    if (type === 2)
      box(paint, side * 0.122, 1.262, 0.087, 0.068, 0.015, 0.547, 1);
    if (detail) {
      // Engine cover, paired intake banks and transverse brace.
      for (let j = 0; j < 6; j++) {
        const z = 1.5 - j * 0.126,
          y = 0.93 + j * 0.041;
        box(carbon, side * 0.414, y, z, 0.214, 0.028, 0.063, 1, 0.33);
        box(0x67778c, side * 0.416, y + 0.022, z, 0.145, 0.009, 0.018, 1, 0.33);
        box(
          type === 2 ? 0xffb124 : 0xac1015,
          side * 0.197,
          y + 0.018,
          z,
          0.138,
          0.038,
          0.088,
          1,
          0.33,
        );
      }
      box(
        0x9aaaba,
        side * 0.078,
        1.058,
        1.167,
        0.022,
        0.02,
        0.806,
        1,
        0.33,
        side * 0.12,
      );
      box(black, side * 0.412, 1.205, 0.715, 0.26, 0.04, 0.039, 2);
      box(0xff1a10, side * 0.147, 0.876, 1.82, 0.292, 0.012, 0.029, 3);
    }
  }
  if (type) {
    box(black, 0, 1.117, 2.03, 2.18, 0.054, 0.27, 2, 0.04);
    for (const side of [-1, 1])
      box(paint, side * 1.074, 1.117, 2.036, 0.041, 0.145, 0.325, 1, -0.11);
  } else box(carbon, 0, 0.837, 2.13, 1.805, 0.048, 0.147, 1, 0.11);
  finish();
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
      round,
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
      round,
    );
  }
  j.finish();
  jets.visible = false;
  return { body, jets };
}
