const pink = "#ff2589";
const aqua = "#40faff";

function polygon(c, fill, ...points) {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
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
const cars = new Image(),
  horizons = new Image();
cars.src = new URL("../assets/cars.webp", import.meta.url);
horizons.src = new URL("../assets/horizons.webp", import.meta.url);
function racer(c, x, y, w, angle, turbo, time, edition) {
  c.save();
  c.translate(x, y);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 0.66 * w);
  shadow.addColorStop(0, "#1a0b0ad9");
  shadow.addColorStop(0.63, "#20151ac9");
  shadow.addColorStop(1, "#24203200");
  c.save();
  c.scale(1, 0.21);
  c.fillStyle = shadow;
  c.fillRect(-w, -w, w * 2, w * 2);
  c.restore();
  c.transform(1, angle * 0.1, -angle * 0.34, 1, 0, 0);
  if (cars.naturalWidth)
    c.drawImage(
      cars,
      edition * 512,
      311,
      512,
      448,
      -w * 0.5,
      -w * 0.692,
      w,
      0.72 * w,
    );
  else {
    c.fillStyle = vehicles[edition].color;
    c.fillRect(-w * 0.45, -w * 0.35, 0.9 * w, 0.35 * w);
  }
  if (turbo)
    for (const side of [-1, 1]) {
      const dx = w * side * 0.28;
      const fire = c.createLinearGradient(0, -w * 0.1, 0, w * 0.4);
      fire.addColorStop(0, "#fff");
      fire.addColorStop(0.24, "#2ffaff");
      fire.addColorStop(1, "#117bff00");
      polygon(
        c,
        fire,
        dx - w * 0.066,
        -w * 0.086,
        dx + w * 0.066,
        -w * 0.086,
        dx + w * 0.11,
        w * (0.36 + 0.07 * Math.cos(time * 63)),
        dx - w * 0.11,
        w * 0.4,
      );
    }
  c.restore();
}
function grain() {
  const tile = document.createElement("canvas");
  tile.width = 512;
  tile.height = 256;
  const ctx = tile.getContext("2d");
  for (let i = 0; i < 11000; i++) {
    ctx.fillStyle = i % 2 ? "#4c282614" : "#ffffff38";
    ctx.fillRect(
      Math.random() * 512,
      Math.random() * 256,
      Math.random() * 26,
      0.3 + Math.random(),
    );
  }
  return tile;
}
const texture = grain();
function course(c, w, h, road, depth, scale, X, Y, d, zone) {
  const shift = Math.sin(d / 170) * w * 0.043;
  const base = zone === 0 ? "#edbe8d" : zone === 1 ? "#555360" : "#a0bfce";
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  if (horizons.naturalWidth) {
    const width = Math.max(w * 1.1, road * 2.45);
    c.drawImage(
      horizons,
      0,
      [0, 340, 682][zone],
      1536,
      337,
      (w - width) / 2 + shift,
      0,
      width,
      road + 2,
    );
  }
  const grad = c.createLinearGradient(0, road, 0, h);
  [
    ["#fff1bb", "#ffd79b", "#ffdfaa", "#eeb077"],
    ["#aaa09c", "#676373", "#544e56", "#342f3b"],
    ["#fffaff", "#c1e2ff", "#93bcd7", "#a5c1e1"],
  ][zone].forEach((v, i) => grad.addColorStop(i / 3, v));
  c.fillStyle = grad;
  c.fillRect(0, road, w, h - road);
  const finish = (h - road) / depth + 1;
  function trace(x, lift, color, width) {
    c.beginPath();
    for (let i = 0; i <= 36; i++) {
      const t = (i * finish) / 36;
      c.lineTo(X(t, x), Y(t) - t * depth * lift);
    }
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  for (let side of [-1, 1]) {
    const point = (t, u) => [
      X(t, side * (1.49 + Math.sin(u) * 0.88)),
      Y(t) - depth * t * (1 - Math.cos(u)) * 1.12,
    ];
    const colors = [
      ["#ffdb9e", "#d58d57", "#a05837"],
      ["#797783", "#474554", "#332e39"],
      ["#d1eeff", "#74a5cb", "#36598a"],
    ][zone];
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 48,
        b = ((j + 1) * Math.PI) / 48;
      c.beginPath();
      for (let i = 0; i <= 32; i++) c.lineTo(...point((i * finish) / 32, a));
      for (let i = 32; i >= 0; i--) c.lineTo(...point((i * finish) / 32, b));
      c.closePath();
      const v = j / 24;
      c.strokeStyle = c.fillStyle =
        "color-mix(in srgb," +
        colors[0] +
        "," +
        colors[side < 0 ? 2 : 1] +
        " " +
        Math.round(v * v * 100) +
        "%)";
      c.lineWidth = 1;
      c.stroke();
      c.fill();
      if (j % 4 === 3)
        trace(
          side * (1.49 + Math.sin(b) * 0.88),
          (1 - Math.cos(b)) * 1.12,
          "#2c172639",
          1,
        );
    }
    for (let j = 36; j >= 0; j--) {
      const t = 34 / (34 + j * 9 - (d % 9));
      const x = X(t, side * 2.37),
        y = Y(t) - depth * t * 1.12;
      line(
        c,
        [x, y],
        [x, y - depth * t * 0.22],
        Math.max(1, t * scale * 0.032),
        "#544954",
      );
      line(
        c,
        [x - 1, y],
        [x - 1, y - depth * t * 0.22],
        Math.max(0.65, t * scale * 0.013),
        "#fff1cf",
      );
      if (j % 2 === 0) {
        const k = 34 / (34 + j * 9 + 9 - (d % 9));
        const p = (u, v) => [X(u, side * v), Y(u)];
        poly(c, zone === 0 ? "#fff3db" : "#fd4234", [
          p(t, 1.39),
          p(t, 1.49),
          p(k, 1.49),
          p(k, 1.39),
        ]);
      }
    }
    trace(side * 2.37, 1.12, "#514553", 4);
    trace(side * 2.37, 1.34, "#fff8e2", 3);
    trace(side * 1.39, 0, "#fffbdd", 2);
    trace(side * 0.5, 0, zone === 0 ? "#ae6b3550" : "#ffffffad", 2);
  }
  c.save();
  c.beginPath();
  for (let i = 32; i >= 0; i--) {
    const t = (i * finish) / 32;
    c.lineTo(X(t, -2.37), Y(t) - depth * t * 1.12);
  }
  for (let i = 0; i <= 32; i++) {
    const t = (i * finish) / 32;
    c.lineTo(X(t, 2.37), Y(t) - depth * t * 1.12);
  }
  c.lineTo(w * 4, h);
  c.lineTo(-w * 4, h);
  c.clip();
  c.globalAlpha = 0.67;
  c.translate(0, (d * 4) % 256);
  c.fillStyle = c.createPattern(texture, "repeat");
  c.fillRect(0, -256, w, h + 256);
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
  let w, h;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    const scale = Math.min(1.65, devicePixelRatio);
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (r, menu, time) => {
    const portrait = w <= h;
    const d = menu ? time * 16 : r.d,
      road = h * (portrait ? 0.38 : 0.327),
      depth = h * (portrait ? 0.38 : 0.565);
    const scale = Math.min(w * 0.295, h * 0.445);
    const zone = r.zone;
    c.save();
    if (!calm && r.hurt) c.translate(Math.sin(87 * time) * r.hurt * 10, 0);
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
    course(c, w, h, road, depth, scale, X, Y, d, zone);
    if (menu) {
      const x = w * (portrait ? 0.49 : 0.68),
        y = h * (portrait ? 0.656 : 0.87);
      racer(
        c,
        x,
        y,
        Math.min(w * (portrait ? 0.67 : 0.395), h * 0.66),

        0,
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
        const t = 34 / (34 + o.z - d),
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
            size * 0.845,

            -0.11 * o.x,
            false,
            time,
            (r.car + (o.x < 0 ? 1 : 2)) % 3,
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
        scale * 0.97 * (1 + 0.12 * jump),

        r.v * 0.056,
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
