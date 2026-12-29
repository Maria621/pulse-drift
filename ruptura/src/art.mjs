const pink = "#ff2589";
const aqua = "#40faff";

function polygon(c, fill, ...points) {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}

function gradient(c, height, colors) {
  const g = c.createLinearGradient(0, 0, 0, height);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// Build the skyline once per sector. A seeded stream keeps the windows stable.
function skyline(w, h, zone) {
  const sky = document.createElement("canvas");
  sky.width = w;
  sky.height = Math.ceil(h);
  const c = sky.getContext("2d");
  let seed = 121;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const colors = [
    ["#070321", "#311365", "#a12797", "#ff785f"],
    ["#050829", "#12337a", "#0559aa", "#34e3ed"],
    ["#100024", "#500477", "#dc176c", "#fc464e"],
  ][zone];
  c.fillStyle = gradient(c, h, colors);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 360; i++) {
    c.fillStyle = "rgba(255,255,255," + rand() + ")";
    c.fillRect(rand() * w, rand() * h * 0.8, rand() * 2, 1.5);
  }

  const radius = Math.min(w * 0.3, h * 0.43);
  c.save();
  c.translate(w / 2, h * 0.87);
  const halo = c.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius * 2);
  halo.addColorStop(0, "#ffbb4788");
  halo.addColorStop(1, "#ff538000");
  c.fillStyle = halo;
  c.fillRect(-2 * radius, -2 * radius, 4 * radius, 4 * radius);
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.clip();
  c.translate(0, -radius);
  c.fillStyle = gradient(
    c,
    radius * 1.3,
    zone === 1 ? ["white", aqua] : ["#fffc9e", "#ff872c", pink],
  );
  c.fillRect(-radius, 0, 2 * radius, 0.43 * radius);
  for (let i = 0; i < 11; i++) {
    c.fillRect(
      -radius,
      (0.44 + 0.09 * i) * radius,
      radius * 2,
      (0.08 - 0.005 * i) * radius,
    );
  }
  c.restore();

  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w; ) {
      const width = (12 + rand() * 36) * (1 + layer * 0.35);
      const edge = Math.min(1, Math.abs(x + width / 2 - w / 2) / (w * 0.45));
      const height = h * (0.04 + (0.14 + rand() * 0.69) * edge ** 1.6);
      const y = h - height;
      c.fillStyle = ["#7b388f", "#35175f", "#120e36"][layer];
      c.fillRect(x, y, width, height);
      c.fillRect(
        x + width * 0.2,
        y - height * 0.09,
        width * 0.54,
        height * 0.1,
      );
      const neon = rand() > 0.5 ? aqua : pink;
      if (rand() < 0.45) {
        c.fillRect(x + width / 2, y - height * 0.28, 2, height * 0.3);
        c.fillStyle = pink;
        c.fillRect(x + width / 2, y - height * 0.28, 3, 3);
      }
      c.fillStyle = neon;
      c.fillRect(x + width - 3, y + 2, 2, height * rand());
      for (let j = y + 6; j < h; j += 8) {
        for (let k = x + 4; k < x + width - 6; k += 7) {
          if (rand() > 0.48) continue;
          c.fillStyle = rand() < 0.6 ? "#9966ff" : neon;
          c.fillRect(k, j, 3, 2);
        }
      }
      x += width + rand() * 8;
    }
  }
  return sky;
}

function energy(c, x, y, size) {
  c.save();
  c.translate(x, y - size * 0.3);
  c.scale(size / 100, size / 100);
  c.shadowBlur = size / 4;
  c.shadowColor = aqua;
  polygon(c, aqua, 0, -35, 29, -16, 29, 16, 0, 35, -29, 16, -29, -16);
  polygon(c, "#112961", 0, -30, 25, -14, 25, 14, 0, 30, -25, 14, -25, -14);
  polygon(c, "white", 9, -23, -15, 3, -3, 3, -9, 23, 15, -4, 4, -4);
  c.restore();
}
import { vehicles, bossX, aligned } from "./engine.mjs";
function poly(c, color, points) {
  polygon(c, color, ...points.flat());
}
function line(c, a, b, width, color) {
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function racer(c, x, y, w, paint, angle, turbo, time, edition = 0) {
  c.save();
  c.translate(x, y);
  c.scale(w / 220, w / 220);
  const yaw = Math.abs(angle);
  if (angle < 0) c.scale(-1, 1);
  const P = (u, h, d = 0) => {
    const f = 1 / (1 + 0.0016 * d);
    return [(u * Math.cos(yaw) + d * Math.sin(yaw)) * f, -h * f - d * 0.21];
  };
  const panel = (color, ...corners) =>
    poly(
      c,
      color,
      corners.map((p) => P(...p)),
    );
  const beam = (color, size, ...pts) => {
    for (let i = 1; i < pts.length; i++)
      line(c, P(...pts[i - 1]), P(...pts[i]), size, color);
  };
  const dark = "#08091b",
    navy = "#242141";
  c.fillStyle = "#060514b0";
  c.beginPath();
  c.ellipse(65 * yaw, -4, 113 + 68 * yaw, 18, 0, 0, Math.PI * 2);
  c.fill();
  c.shadowColor = paint;
  c.shadowBlur = w * 0.14;
  beam(paint, 4, [-91, 2], [91, 2], [91, 2, 177]);
  c.shadowBlur = 0;
  panel(
    paint,
    [95, 18],
    [104, 48],
    [101, 53, 124],
    [88, 42, 217],
    [90, 14, 200],
  );
  panel("#2b123b", [96, 14], [100, 43], [101, 45, 115], [98, 22, 190]);
  panel(paint, [101, 19, 32], [105, 44, 65], [101, 26, 142], [98, 16, 135]);
  beam(aqua, 2, [101, 14], [101, 14, 190]);
  for (const d of [164, 27]) {
    const [cx, cy] = P(102, 22, d),
      rad = d > 100 ? 19 : 23;
    for (const [col, r] of [
      [dark, rad],
      ["#505a82", rad * 0.73],
      ["#151429", rad * 0.57],
      [paint, rad * 0.27],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(cx, cy, r * Math.sin(yaw) + 0.4, r, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  panel(paint, [-100, 48], [100, 48], [89, 47, 211], [-89, 47, 211]);
  panel(navy, [-76, 51, 32], [-54, 78, 87], [53, 78, 87], [76, 51, 32]);
  panel("#151533", [76, 51, 32], [53, 78, 87], [49, 78, 126], [82, 50, 175]);
  panel(paint, [-55, 78, 87], [55, 78, 87], [49, 78, 126], [-49, 78, 126]);
  beam("#ffcbec", 2, [-54, 79, 87], [53, 79, 87], [50, 79, 126], [83, 50, 175]);
  for (let i = 0; i < 5; i++) {
    const a = 69 - i * 4,
      h = 54 + i * 5,
      z = 39 + i * 10;
    beam(i === 4 ? "#827dfc" : "#514caa", 2, [-a, h, z], [a, h, z]);
  }
  for (const s of [-1, 1]) {
    panel(
      paint,
      [s * 73, 48, 16],
      [s * 113, 60, 72],
      [s * 121, 59, 76],
      [s * 109, 51, 65],
    );
    panel(dark, [s * 68, 0], [s * 98, 0], [s * 100, 35], [s * 66, 37]);
    panel(
      paint,
      [s * 87, 48],
      [s * 101, 51, 58],
      [s * 73, 55, 54],
      [s * 55, 49],
    );
  }
  panel(
    paint,
    [-104, 49],
    [-92, 56],
    [92, 56],
    [104, 49],
    [100, 12],
    [76, 8],
    [-76, 8],
    [-100, 12],
  );
  panel(dark, [-99, 45], [99, 45], [92, 24], [53, 19], [-53, 19], [-92, 24]);
  panel(navy, [-91, 17], [91, 17], [79, 5], [-79, 5]);
  beam("#fff1cd", 1.5, [-101, 49], [-80, 54], [82, 54], [102, 49]);
  for (const s of [-1, 1]) {
    c.shadowColor = "#ff0048";
    c.shadowBlur = w * 0.057;
    const path = [
      [s * 92, 41],
      [s * 80, 32],
      [s * 37, 32],
      [s * 29, 40],
      [s * 92, 41],
    ];
    beam("#ff1349", 5, ...path);
    beam("#ffe9c0", 1.5, ...path);
    c.shadowBlur = 0;
    panel("#a9b4d1", [s * 41, 18], [s * 72, 18], [s * 64, 7], [s * 37, 7]);
    beam("#0a0a22", 6, [s * 42, 12], [s * 65, 12]);
    if (turbo) {
      const len = 35 + Math.sin(time * 63 + s) * 14;
      c.shadowColor = aqua;
      c.shadowBlur = w * 0.1;
      panel(aqua, [s * 39, 13], [s * 68, 13], [s * 53, -len]);
      panel("white", [s * 43, 13], [s * 62, 13], [s * 54, -len * 0.6]);
      c.shadowBlur = 0;
    }
    if (edition !== 1)
      beam(dark, 6, [s * 59, 53], [s * 63, edition === 2 ? 75 : 66]);
  }
  if (edition !== 1) {
    const top = edition === 2 ? 75 : 66;
    beam(dark, 8, [-100, top], [100, top]);
    beam(paint, 2, [-102, top + 4], [102, top + 4]);
  }
  for (let i = -2; i <= 2; i++) beam("#050817", 3, [i * 11, 14], [i * 13, 4]);
  c.fillStyle = "#ffebb6";
  c.fillRect(-19, -37, 38, 12);
  c.fillStyle = dark;
  c.font = "bold 9px monospace";
  c.textAlign = "center";
  c.fillText("PULSE", 0, -28);
  c.restore();
}
function sentinel(c, x, y, w, hit, aim, time) {
  c.save();
  c.translate(x, y + Math.sin(time * 4) * 4);
  c.scale(w / 200, w / 200);
  for (const dir of [-1, 1]) {
    c.save();
    c.scale(dir, 1);
    polygon(
      c,
      hit ? "white" : "#372a60",
      0,
      0,
      45,
      -14,
      110,
      -40,
      86,
      6,
      50,
      14,
      12,
      30,
    );
    polygon(c, "#10122b", 20, 8, 88, -4, 79, 23, 41, 36);
    polygon(c, "#b1baf7", 15, 0, 46, -15, 106, -38, 65, -6);
    c.shadowBlur = 12;
    c.shadowColor = pink;
    polygon(c, "#ff3168", 45, 14, 82, 3, 72, 15, 50, 23);
    c.restore();
  }
  for (const [radius, col] of [
    [34, "#15112d"],
    [28, aim ? aqua : pink],
    [23, "#282653"],
    [13, "white"],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(0, 9, radius, 0, 7);
    c.fill();
  }
  c.restore();
}
export function renderer(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  let w, h, sky, zone;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    const scale = Math.min(1.65, devicePixelRatio);
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    sky = null;
  }
  resize();
  window.addEventListener("resize", resize);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (r, menu, time) => {
    const portrait = w <= h;
    const d = menu ? time * 16 : r.d,
      road = h * (portrait ? 0.47 : 0.435),
      depth = h * (portrait ? 0.29 : 0.35);
    const scale = Math.min(w * 0.295, h * 0.385);
    if (!sky || zone !== r.zone) {
      zone = r.zone;
      sky = skyline(w, Math.ceil(road), zone);
    }
    c.save();
    if (!calm && r.hurt) c.translate(Math.sin(87 * time) * r.hurt * 10, 0);
    c.drawImage(sky, 0, 0);
    c.fillStyle = "#0e0924";
    c.fillRect(0, road - 1, w, h);
    const bend = Math.sin(d / 144) * scale * (menu ? 0.18 : 0.8);
    const X = (t, x = 0) => w / 2 + scale * x * t + bend * (1 - t) ** 2;
    const Y = (t) => road + depth * t;
    const band = (a, b, l, k, color) =>
      polygon(
        c,
        color,
        X(a, l),
        Y(a),
        X(a, k),
        Y(a),
        X(b, k),
        Y(b),
        X(b, l),
        Y(b),
      );
    for (let i = -16; i < 17; i++) band(0, 2, i, i + 0.009, "#6c318c");
    for (let i = 25; i >= -1; i--) {
      const t = 44 / (44 + i * 12 - (d % 12));
      c.fillStyle = "#502267";
      c.fillRect(0, Y(t), w, 2 * t);
    }
    for (let i = 0; i < 75; i++) {
      const t = i / 40,
        u = (i + 1) / 40;
      band(t, u, -1.54, 1.54, i < 4 ? "#49325c" : "#181833");
      for (const s of [-1, 1]) {
        band(t, u, s * 1.21, s * 1.5, "#252147");
        band(t, u, s * 1.49, s * 1.54, zone === 1 ? aqua : pink);
        band(t, u, s * 1.54, s * 1.56, "#ffe8ff");
        band(t, u, s * 1.6, s * 1.67, "#6232aa");
        band(t, u, s * 0.49, s * 0.501, "#48456f");
      }
    }
    for (let i = 30; i >= -2; i--) {
      const z = 14 * i - (d % 14);
      if (z < -23) continue;
      const t = 44 / (44 + z);
      for (const s of [-1, 1]) {
        band(t, 44 / (50 + z), s * 0.48, s * 0.52, "#b2b2ec");
        const x = X(t, s * 1.71),
          y = Y(t),
          len = scale * t * 0.98;
        line(c, [x, y], [x, y - len], Math.max(1, t * 10), "#181535");
        line(
          c,
          [x, y],
          [x, y - len],
          Math.max(0.5, t * 4),
          zone === 2 ? pink : aqua,
        );
        line(
          c,
          [x, y - len],
          [x - s * len * 0.35, y - len * 1.08],
          4 * t,
          zone === 1 ? "#696eff" : aqua,
        );
        if (zone === 1) {
          line(
            c,
            [x - s * len * 0.35, y - len * 1.08],
            [X(t), y - len * 1.34],
            t * 9,
            "#40319a",
          );
          line(
            c,
            [x - s * len * 0.35, y - len * 1.08],
            [X(t), y - len * 1.34],
            t * 2,
            "#a8ffff",
          );
        }
      }
    }
    if (menu) {
      const x = w * (portrait ? 0.49 : 0.68),
        y = h * (portrait ? 0.597 : 0.75);
      racer(
        c,
        x,
        y,
        Math.min(w * (portrait ? 0.67 : 0.395), h * 0.66),
        vehicles[r.car].color,
        0.54 + Math.sin(time * 0.45) * 0.09,
        false,
        time,
        r.car,
      );
    } else {
      if (zone === 2) {
        if (r.aim || r.laser) {
          band(
            0.25,
            1.5,
            r.target - 0.56,
            r.target + 0.56,
            r.laser ? "#ff245ab0" : "#ff295449",
          );
          for (const side of [-0.56, 0.56])
            band(
              0.25,
              1.5,
              r.target + side,
              r.target + side + 0.019,
              "#ff6279",
            );
        }
        const x = X(0.59, bossX(r));
        sentinel(
          c,
          x,
          road - depth * 0.026,
          scale * 0.88,
          r.hit,
          aligned(r),
          time,
        );
        if (r.hit) line(c, [X(1, r.x), Y(0.98)], [x, road], 6, aqua);
        if (r.laser) line(c, [x, road], [X(1, r.target), Y(1)], 7, "#fff497");
      }
      for (const o of r.items.slice().sort((a, b) => b.z - a.z)) {
        const t = 44 / (44 + o.z - d),
          x = X(t, o.x),
          y = Y(t),
          size = scale * t;
        if (o.kind === "energy") energy(c, x, y, size * 0.77);
        if (o.kind === "repair") {
          c.fillStyle = "#00ffa0";
          c.fillRect(x - size * 0.2, y - size * 0.31, size * 0.4, size * 0.12);
          c.fillRect(x - size * 0.06, y - size * 0.45, size * 0.12, size * 0.4);
        }
        if (o.kind === "car")
          racer(
            c,
            x,
            y,
            size * 0.73,
            o.x === 0 ? "#918aff" : "#ffa851",
            -0.11 * o.x,
            false,
            time,
            1,
          );
        if (o.kind === "wall") {
          c.fillStyle = "#ca184d";
          c.fillRect(
            x - size * 0.48,
            y - size * 0.28,
            size * 0.96,
            size * 0.28,
          );
          for (let j = -2; j < 3; j++)
            line(
              c,
              [x + size * j * 0.175, y - 2],
              [x + size * (j * 0.175 + 0.1), y - size * 0.27],
              size * 0.055,
              "#ffdfc9",
            );
        }
        if (o.kind === "ramp") {
          polygon(
            c,
            "#11d9ac",
            x - size * 0.48,
            y,
            x + size * 0.48,
            y,
            x + size * 0.38,
            y - size * 0.34,
            x - size * 0.38,
            y - size * 0.34,
          );
          for (let i = 0; i < 2; i++)
            for (const s of [-1, 1])
              line(
                c,
                [x, y - size * (0.18 + i * 0.12)],
                [x + s * 0.24 * size, y - size * (0.09 + i * 0.12)],
                size * 0.045,
                "#f4ffad",
              );
        }
      }
      const jump = Math.sin((Math.PI * r.air) / 1.18);
      if (r.air) {
        c.fillStyle = "#08062795";
        c.beginPath();
        c.ellipse(X(1, r.x), Y(1), scale * 0.43, scale * 0.08, 0, 0, 7);
        c.fill();
      }
      if (r.boost && !calm)
        for (let i = 0; i < 40; i++) {
          const t = (time * 2.4 + i * 0.251) % 1,
            angle = i * 2.4;
          line(
            c,
            [w / 2 + w * Math.cos(angle) * t, road + h * Math.sin(angle) * t],
            [
              w / 2 + w * Math.cos(angle) * (t + 0.12),
              road + h * Math.sin(angle) * (t + 0.12),
            ],
            2,
            "#9ffaff66",
          );
        }
      if (r.hurt) c.globalAlpha = 0.62;
      racer(
        c,
        X(1, r.x),
        Y(1) - jump * depth * 0.68,
        scale * 0.82 * (1 + 0.12 * jump),
        vehicles[r.car].color,
        r.v * 0.077,
        r.boost,
        time,
        r.car,
      );
      c.globalAlpha = 1;
      if (r.impact || r.hurt) {
        const k = 1 - Math.max(r.impact / 0.25, r.hurt / 0.42);
        for (let i = 0; i < 28; i++) {
          const x = X(1, r.x) + Math.cos(i * 3.7) * scale * k,
            y = Y(1) - Math.sin(i * 5.32) * scale * k;
          line(c, [x, y], [x + 9, y + 7], 3, "#ffb72d");
        }
      }
    }
    c.restore();
  };
}
