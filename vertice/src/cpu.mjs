import { atlas, uniforms } from "./geometry.mjs?v=5";
import { Matrix4, Frustum } from "../vendor/three.mjs";
// Reduced-resolution depth buffer for browsers without WebGL 2.
export function software(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h, frame, zbuf, surfaces;
  const matrix = new Matrix4(),
    vp = new Matrix4();
  function resize(width, height) {
    const k = Math.min(1, Math.sqrt(360000 / (width * height)));
    w = canvas.width = Math.round(width * k);
    h = canvas.height = Math.round(height * k);
    frame = ctx.createImageData(w, h);
    zbuf = new Float32Array(w * h);
    surfaces = new Uint8Array(w * h);
  }
  const verts = new Float32Array(18);
  let eye;
  const coat = new Float32Array(9);
  function reflect(i, p, n, m, kind) {
    const x = n[i] * m[0] + n[i + 1] * m[4] + n[i + 2] * m[8],
      y = n[i] * m[1] + n[i + 1] * m[5] + n[i + 2] * m[9],
      z = n[i] * m[2] + n[i + 1] * m[6] + n[i + 2] * m[10];
    let vx = eye.x - (m[0] * p[i] + m[4] * p[i + 1] + m[8] * p[i + 2] + m[12]);
    let vy = eye.y - (m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13]);
    let vz = eye.z - (m[2] * p[i] + m[6] * p[i + 1] + m[10] * p[i + 2] + m[14]);
    const len = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
    vx /= len;
    vy /= len;
    vz /= len;
    const dot = x * vx + y * vy + z * vz,
      rx = 2 * dot * x - vx,
      ry = 2 * dot * y - vy,
      rz = 2 * dot * z - vz;
    let shine = Math.max(0, -0.45 * rx + 0.85 * ry + 0.26 * rz);
    shine *= shine;
    shine *= shine;
    shine *= shine;
    shine *= shine;
    shine *= shine;
    const sun = Math.max(0, (-0.45 * x + 0.85 * y + 0.26 * z) * Math.sign(dot));
    const fresnel = 1 - Math.min(1, Math.abs(dot)),
      rim = fresnel * fresnel * fresnel;
    const sky = Math.max(0, Math.min(1, (ry + 0.075) * 10));
    const band = Math.max(0, 1 - Math.abs(ry - 0.27 + 0.08 * rx) * 14);
    const environment = atlas.sky;
    const xUV = (384 + 120 * Math.atan2(rx, rz)) | 0;
    const yUV =
      (uniforms.biome.value * 256 +
        Math.max(4, Math.min(251, 192 - ry * 187))) |
      0;
    const offset = 4 * (yUV * 768 + xUV);
    const luminance = environment ? environment[offset + 1] * 0.00392 : 0.6;
    const base =
      kind === 1
        ? 0.43 + 0.77 * sun + 0.14 * Math.max(0, y * Math.sign(dot))
        : 0.58;
    highlights[i] = base;
    highlights[i + 1] =
      255 *
      (shine * 0.95 +
        band * 0.17 +
        (kind === 2 ? 0.37 + 0.38 * rim : 0.135 + 0.54 * rim) *
          (0.12 + sky * luminance));
    highlights[i + 2] =
      sky *
      (kind === 2 ? 0.66 : 0.26) *
      (environment ? environment[offset + 2] - environment[offset] : 70);
  }
  let sheet;
  const uv = new Float32Array(6);
  function triangle(r, g, b, kind) {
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
    // Intersect long, oblique triangles with the scan line before filling.
    const long = x1 - x0 > 20;
    const ax = (u - x) / (v - y),
      bx = (l - u) / (m - v),
      cx = (x - l) / (y - m);
    for (let j = y0; j <= y1; j++) {
      let lo = x0,
        hi = x1;
      if (long && j !== v && j !== y && j !== m) {
        const ab = j < y !== j < v,
          bc = j < v !== j < m;
        const one = ab ? x + ax * (j - y) : l + cx * (j - m);
        const two = bc ? u + bx * (j - v) : l + cx * (j - m);
        lo = Math.max(lo, Math.ceil(Math.min(one, two)));
        hi = Math.min(hi, Math.max(one, two));
      }
      let a = ((lo - x) * (m - y) - (j - y) * (l - x)) / det,
        beta = ((j - y) * (u - x) - (lo - x) * (v - y)) / det;
      for (let i = lo; i <= hi; i++, a += du, beta += dv) {
        if (a < 0 || beta < 0 || a + beta > 1) continue;
        const dist = d + a * (e - d) + beta * (f - d),
          idx = i + j * w;
        if (dist <= zbuf[idx]) continue;
        if (kind === 10) {
          const first = (1 - a - beta) * d,
            second = a * e,
            third = beta * f;
          const tx =
            (((uv[0] * first + uv[2] * second + uv[4] * third) * 1023) / dist) |
            0;
          const ty =
            (((uv[1] * first + uv[3] * second + uv[5] * third) * 1023) / dist) |
            0;
          const pixel = (ty * 1024 + tx) * 4;
          if (sheet[pixel + 3] < 108) continue;
          const k = idx * 4;
          zbuf[idx] = dist;
          surfaces[idx] = 0;
          p[k] = sheet[pixel] * r + g * 196;
          p[k + 1] = sheet[pixel + 1] * r + g * 218;
          p[k + 2] = sheet[pixel + 2] * r + g * 244;
          p[k + 3] = 255;
          continue;
        }
        zbuf[idx] = dist;
        surfaces[idx] = kind;
        const k = idx * 4;
        if (kind === 1 || kind === 2) {
          const first = 1 - a - beta;
          const value = coat[0] * first + a * coat[3] + beta * coat[6];
          const shine = coat[1] * first + a * coat[4] + beta * coat[7];
          const sky = coat[2] * first + a * coat[5] + beta * coat[8];
          p[k] = r * value + shine;
          p[k + 1] = g * value + shine + sky * 0.49;
          p[k + 2] = b * value + shine + sky;
          p[k + 3] = 255;
          continue;
        }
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

  const frustum = new Frustum();
  let projected = new Float32Array(0),
    clipSpace = new Float32Array(0),
    masks = new Uint8Array(0),
    highlights = new Float32Array(0);
  // Indexed vertices are transformed and shaded once per mesh.
  function draw(mesh) {
    if (!mesh.isMesh || !frustum.intersectsObject(mesh)) return;
    const a = mesh.geometry.attributes,
      p = a.position.array,
      t = a.tint?.array,
      n = a.normal.array,
      s = a.surface?.array,
      indices = mesh.geometry.index.array;
    sheet = mesh.material.userData.pixels?.value;
    if (!s && !sheet) return;
    const mat = matrix.multiplyMatrices(vp, mesh.matrixWorld).elements,
      m = mesh.matrixWorld.elements;
    if (p.length > clipSpace.length) {
      projected = new Float32Array(p.length);
      clipSpace = new Float32Array(p.length);
      masks = new Uint8Array(p.length);
      highlights = new Float32Array(p.length);
    }
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      const d = (clipSpace[i + 2] =
        mat[3] * x + mat[7] * y + mat[11] * z + mat[15]);
      const u = (clipSpace[i] = mat[0] * x + mat[4] * y + mat[8] * z + mat[12]);
      const v = (clipSpace[i + 1] =
        mat[1] * x + mat[5] * y + mat[9] * z + mat[13]);
      masks[i] =
        (u > d ? 1 : 0) |
        (u < -d ? 2 : 0) |
        (v > d ? 4 : 0) |
        (v < -d ? 8 : 0) |
        (d < 0.14 ? 16 : 0) |
        (d > 490 ? 32 : 0);
      if (d > 0.14) {
        const inv = 1 / d;
        projected[i] = (0.5 + 0.5 * u * inv) * w;
        projected[i + 1] = (0.5 - 0.5 * v * inv) * h;
        projected[i + 2] = inv;
      }
      highlights[i] = -1;
    }
    for (let k = 0; k < indices.length; k += 3) {
      const i = 3 * indices[k],
        j = 3 * indices[k + 1],
        l = 3 * indices[k + 2];
      if (masks[i] & masks[j] & masks[l]) continue;
      const behind = (masks[i] | masks[j] | masks[l]) & 16;
      let count = 9;
      if (behind) {
        for (let c = 0; c < 3; c++) {
          raw[c] = clipSpace[i + c];
          raw[3 + c] = clipSpace[j + c];
          raw[6 + c] = clipSpace[l + c];
        }
        count = clip();
      } else {
        verts[0] = projected[i];
        verts[3] = projected[j];
        verts[6] = projected[l];
        verts[1] = projected[i + 1];
        verts[4] = projected[j + 1];
        verts[7] = projected[l + 1];
        verts[2] = projected[i + 2];
        verts[5] = projected[j + 2];
        verts[8] = projected[l + 2];
        if (
          (verts[0] | 0) === (verts[3] | 0) &&
          (verts[0] | 0) === (verts[6] | 0)
        )
          continue;
        if (
          (verts[1] | 0) === (verts[4] | 0) &&
          (verts[1] | 0) === (verts[7] | 0)
        )
          continue;
      }
      const far = clipSpace[i + 2] + clipSpace[j + 2] + clipSpace[l + 2];
      if (!s) {
        if (behind) continue;
        const tex = a.uv.array;
        for (let c = 0; c < 2; c++) {
          uv[c] = tex[(i / 3) * 2 + c];
          uv[2 + c] = tex[(j / 3) * 2 + c];
          uv[4 + c] = tex[(l / 3) * 2 + c];
        }
        const fog = Math.min(0.94, Math.max(0, (far - 180) / 1250));
        triangle(a.brightness.array[i / 3] * (1 - fog), fog, 0, 10);
        continue;
      }
      const nx = n[i] * m[0] + n[i + 1] * m[4] + n[i + 2] * m[8],
        ny = n[i] * m[1] + n[i + 1] * m[5] + n[i + 2] * m[9],
        nz = n[i] * m[2] + n[i + 1] * m[6] + n[i + 2] * m[10];
      const kind = s[i / 3],
        fog = Math.min(0.95, Math.max(0, (far - 180) / 1250));
      const light =
        kind === 3
          ? 1.22
          : kind === 5 || kind === 1 || kind === 2
            ? 1
            : 0.58 + 0.59 * Math.abs(-0.45 * nx + 0.88 * ny + 0.28 * nz);
      if (kind === 1 || kind === 2) {
        if (highlights[i] < 0) reflect(i, p, n, m, kind);
        if (highlights[j] < 0) reflect(j, p, n, m, kind);
        if (highlights[l] < 0) reflect(l, p, n, m, kind);
        for (let c = 0; c < 3; c++) {
          coat[c] = highlights[i + c];
          coat[3 + c] = highlights[j + c];
          coat[6 + c] = highlights[l + c];
        }
      }
      const scale = 255 * (1 - fog);
      for (let j = 6; j < count; j += 3) {
        if (behind) {
          const src = clipped;
          project(src, 0, 0);
          project(src, j - 3, 3);
          project(src, j, 6);
        }
        triangle(
          t[i] * light * scale + fog * 195,
          t[i + 1] * light * scale + fog * 223,
          t[i + 2] * light * scale + fog * 252,
          kind,
        );
      }
    }
  }
  // Reconstruct world coordinates from the visible depth samples only.
  function texturePass(camera) {
    const tex = atlas.pixels;
    if (!tex) return;
    const inv = camera.projectionMatrixInverse.elements,
      m = camera.matrixWorld.elements,
      pixels = frame.data;
    for (let y = 0; y < h; y++) {
      const b = (1 - (y * 2) / h) * inv[5];
      const bx = b * m[4] - m[8],
        by = b * m[5] - m[9],
        bz = b * m[6] - m[10];
      for (let x = 0; x < w; x++) {
        const idx = y * w + x,
          kind = surfaces[idx];
        if (kind !== 4 && kind < 6) continue;
        const t = 1 / zbuf[idx],
          a = ((2 * x) / w - 1) * inv[0];
        const px = m[12] + (a * m[0] + bx) * t,
          pz = m[14] + (a * m[2] + bz) * t;
        if (kind === 6) {
          const waveIndex =
            ((((pz * 6) | 0) & 511) * 1024 + (((px * 3) | 0) & 511)) * 4;
          const wave = tex[waveIndex + 1];
          const foam = wave > 142 ? (wave - 142) * 0.62 : 0;
          const v = idx * 4;
          pixels[v] += foam;
          pixels[v + 1] += wave * 0.32 + foam;
          pixels[v + 2] += wave * 0.24 + foam;
          continue;
        }
        const u =
          kind === 4
            ? px * 0.215
            : kind === 9
              ? px * 0.047
              : (px * 0.83 + pz * 0.68) * 0.047;
        const v =
          kind === 4
            ? pz * 0.215
            : kind === 9
              ? pz * 0.047
              : (m[13] + (a * m[1] + by) * t + 0.15 * pz) * 0.047;
        const tx =
          (kind === 7 || kind === 9 ? 512 : 0) +
          6 +
          Math.floor(Math.abs(u - 2 * Math.floor(u / 2) - 1) * 499);
        const ty =
          (kind >= 8 ? 512 : 0) +
          6 +
          Math.floor(Math.abs(v - 2 * Math.floor(v / 2) - 1) * 499);
        const offset = (ty * 1024 + tx) * 4;
        const filtered =
          t > (kind === 4 ? 18 : 72)
            ? atlas.mip[(ty >> 2) * 256 + (tx >> 2)]
            : tex[offset + 1];
        const light =
          kind === 4 ? 0.71 + filtered * 0.0026 : 0.45 + filtered * 0.0039;
        for (let c = 0; c < 3; c++) pixels[idx * 4 + c] *= light;
      }
    }
  }
  return {
    resize,
    render(scene, camera) {
      eye = camera.position;
      frame.data.fill(0);
      zbuf.fill(0);
      surfaces.fill(0);
      scene.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp);
      scene.traverseVisible(draw);
      texturePass(camera);
      ctx.putImageData(frame, 0, 0);
    },
  };
}
