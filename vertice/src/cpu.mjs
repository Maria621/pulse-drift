import { Matrix4 } from "../vendor/three.mjs";
// Reduced-resolution depth buffer for browsers without WebGL 2.
export function software(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h, frame, zbuf;
  const matrix = new Matrix4(),
    vp = new Matrix4();
  function resize(width, height) {
    const k = Math.min(1, Math.sqrt(360000 / (width * height)));
    w = canvas.width = Math.round(width * k);
    h = canvas.height = Math.round(height * k);
    frame = ctx.createImageData(w, h);
    zbuf = new Float32Array(w * h);
  }
  const verts = new Float32Array(18);
  function triangle(r, g, b) {
    const x = verts[0],
      y = verts[1],
      d = verts[2],
      u = verts[3],
      v = verts[4],
      e = verts[5],
      l = verts[6],
      m = verts[7],
      f = verts[8];
    const x0 = Math.max(0, Math.ceil(Math.min(x, u, l))),
      x1 = Math.min(w - 1, Math.max(x, u, l));
    const y0 = Math.max(0, Math.ceil(Math.min(y, v, m))),
      y1 = Math.min(h - 1, Math.max(y, v, m));
    if (x0 > x1 || y0 > y1) return;
    const det = (u - x) * (m - y) - (l - x) * (v - y);
    if (Math.abs(det) < 0.04) return;
    const du = (m - y) / det,
      dv = (y - v) / det,
      p = frame.data;
    for (let j = y0; j <= y1; j++) {
      let a = ((x0 - x) * (m - y) - (j - y) * (l - x)) / det,
        beta = ((j - y) * (u - x) - (x0 - x) * (v - y)) / det;
      for (let i = x0; i <= x1; i++, a += du, beta += dv) {
        if (a < 0 || beta < 0 || a + beta > 1) continue;
        const dist = d + a * (e - d) + beta * (f - d),
          idx = i + j * w;
        if (dist <= zbuf[idx]) continue;
        zbuf[idx] = dist;
        const k = idx * 4;
        p[k] = r;
        p[k + 1] = g;
        p[k + 2] = b;
        p[k + 3] = 255;
      }
    }
  }
  // Clip in homogeneous space before dividing by depth.
  const raw = new Float32Array(9),
    clipped = new Float32Array(12);
  function project(from, k, j) {
    const inv = 1 / from[k + 2];
    verts[j] = (0.5 + 0.5 * from[k] * inv) * w;
    verts[j + 1] = (0.5 - 0.5 * from[k + 1] * inv) * h;
    verts[j + 2] = inv;
  }
  function clip() {
    let count = 0;
    for (let i = 0; i < 9; i += 3) {
      const j = (i + 6) % 9,
        di = raw[i + 2],
        dj = raw[j + 2];
      if (di > 0.14 !== dj > 0.14) {
        const u = (0.14 - dj) / (di - dj);
        for (let n = 0; n < 3; n++)
          clipped[count++] = raw[j + n] + u * (raw[i + n] - raw[j + n]);
      }
      if (di > 0.14) for (let n = 0; n < 3; n++) clipped[count++] = raw[i + n];
    }
    return count;
  }
  function draw(mesh) {
    if (!mesh.isMesh) return;
    const a = mesh.geometry.attributes,
      p = a.position.array,
      t = a.tint.array,
      n = a.normal.array,
      s = a.surface.array;
    const mat = matrix.multiplyMatrices(vp, mesh.matrixWorld).elements,
      m = mesh.matrixWorld.elements;
    for (let i = 0; i < p.length; i += 9) {
      let far = 0,
        behind = 0,
        mask = 15;
      for (let j = 0; j < 9; j += 3) {
        const x = p[i + j],
          y = p[i + j + 1],
          z = p[i + j + 2];
        const d = (raw[j + 2] =
          mat[3] * x + mat[7] * y + mat[11] * z + mat[15]);
        const u = (raw[j] = mat[0] * x + mat[4] * y + mat[8] * z + mat[12]);
        const v = (raw[j + 1] = mat[1] * x + mat[5] * y + mat[9] * z + mat[13]);
        mask &=
          (u > d ? 1 : 0) |
          (u < -d ? 2 : 0) |
          (v > d ? 4 : 0) |
          (v < -d ? 8 : 0);
        if (d <= 0.14) behind++;
        far += d;
      }
      if (mask || behind === 3 || far > 1450) continue;
      const count = behind ? clip() : 9,
        src = behind ? clipped : raw;
      const nx = n[i] * m[0] + n[i + 1] * m[4] + n[i + 2] * m[8],
        ny = n[i] * m[1] + n[i + 1] * m[5] + n[i + 2] * m[9],
        nz = n[i] * m[2] + n[i + 1] * m[6] + n[i + 2] * m[10];
      const kind = s[i / 3],
        fog = Math.min(0.95, Math.max(0, (far - 180) / 1250));
      const light =
        kind === 3
          ? 1.22
          : kind === 5
            ? 1
            : 0.58 + 0.59 * Math.abs(-0.45 * nx + 0.88 * ny + 0.28 * nz);
      const reflection =
        kind === 1 || kind === 2
          ? Math.max(0, ny) * 0.19 +
            Math.pow(Math.abs(nx * 0.4 + ny * 0.8 + nz * 0.44), 24) * 0.47
          : 0;
      const k = 255 * (1 - fog);
      for (let j = 6; j < count; j += 3) {
        project(src, 0, 0);
        project(src, j - 3, 3);
        project(src, j, 6);
        triangle(
          (t[i] * light + reflection) * k + fog * 195,
          (t[i + 1] * light + reflection) * k + fog * 223,
          (t[i + 2] * light + reflection * 1.15) * k + fog * 252,
        );
      }
    }
  }
  return {
    resize,
    render(scene, camera) {
      frame.data.fill(0);
      zbuf.fill(0);
      scene.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      scene.traverseVisible(draw);
      ctx.putImageData(frame, 0, 0);
    },
  };
}
