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
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const colors = [
    ["#070321", "#311365", "#a12797", "#ff785f"],
    ["#050829", "#12337a", "#0559aa", "#34e3ed"],
    ["#100024", "#500477", "#dc176c", "#fc464e"],
  ][zone];
  c.fillStyle = gradient(c, h, colors);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 360; i++) {
    c.fillStyle = "rgba(255,255,255," + rand() + ")";
    c.fillRect(rand() * w, rand() * h * .8, rand() * 2, 1.5);
  }

  const radius = Math.min(w * .3, h * .43);
  c.save();
  c.translate(w / 2, h * .87);
  const halo = c.createRadialGradient(0, 0, radius * .6, 0, 0, radius * 2);
  halo.addColorStop(0, "#ffbb4788");
  halo.addColorStop(1, "#ff538000");
  c.fillStyle = halo;
  c.fillRect(-2 * radius, -2 * radius, 4 * radius, 4 * radius);
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.clip();
  c.translate(0, -radius);
  c.fillStyle = gradient(c, radius * 1.3, zone === 1 ? ["white", aqua] : ["#fffc9e", "#ff872c", pink]);
  c.fillRect(-radius, 0, 2 * radius, .43 * radius);
  for (let i = 0; i < 11; i++) {
    c.fillRect(-radius, (.44 + .09 * i) * radius, radius * 2, (.08 - .005 * i) * radius);
  }
  c.restore();

  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < w;) {
      const width = (12 + rand() * 36) * (1 + layer * .35);
      const edge = Math.min(1, Math.abs(x + width / 2 - w / 2) / (w * .45));
      const height = h * (.04 + (.14 + rand() * .69) * edge ** 1.6);
      const y = h - height;
      c.fillStyle = ["#7b388f", "#35175f", "#120e36"][layer];
      c.fillRect(x, y, width, height);
      c.fillRect(x + width * .2, y - height * .09, width * .54, height * .1);
      const neon = rand() > .5 ? aqua : pink;
      if (rand() < .45) {
        c.fillRect(x + width / 2, y - height * .28, 2, height * .3);
        c.fillStyle = pink;
        c.fillRect(x + width / 2, y - height * .28, 3, 3);
      }
      c.fillStyle = neon;
      c.fillRect(x + width - 3, y + 2, 2, height * rand());
      for (let j = y + 6; j < h; j += 8) {
        for (let k = x + 4; k < x + width - 6; k += 7) {
          if (rand() > .48) continue;
          c.fillStyle = rand() < .6 ? "#9966ff" : neon;
          c.fillRect(k, j, 3, 2);
        }
      }
      x += width + rand() * 8;
    }
  }
  return sky;
}

function car(c, x, y, size, paint, player, boost, lean) {
  c.save();
  c.translate(x, y);
  c.scale(size / 200, size / 200);
  c.transform(1, 0, lean * .25, 1, 0, 0);
  c.shadowColor = boost ? aqua : paint;
  c.shadowBlur = size * .13;
  c.fillStyle = "#08031c";
  c.fillRect(-88, -10, 176, 10);
  c.shadowBlur = 0;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.fillRect(64, -34, 29, 34);
    polygon(c, paint, 65,-46, 99,-58, 104,-51, 75,-42);
    c.restore();
  }
  polygon(c, paint, -95,-47, -73,-54, -51,-83, 51,-83, 73,-54, 95,-47, 98,-16, 76,-9, -76,-9, -98,-16);
  polygon(c, "#1d1045", -65,-51, -47,-79, 47,-79, 65,-51);
  polygon(c, "#633792", -57,-56, -45,-77, 44,-77, 50,-67);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = "#110f31";
    c.fillRect(-49 - i * 2, -75 + i * 5, 98 + i * 4, 2);
  }
  polygon(c, "#fff4ff99", -95,-47, -66,-52, 65,-52, 96,-47, 64,-45, -64,-45);
  polygon(c, "#09091f", -97,-42, 97,-42, 92,-22, 74,-12, -74,-12, -92,-22);
  polygon(c, "#402260", -88,-22, 88,-22, 72,-12, -72,-12);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.shadowColor = "#ff004d";
    c.shadowBlur = size * .06;
    for (let i = 0; i < 3; i++) {
      c.fillStyle = "#ff1359";
      c.fillRect(31 + i * 20, -39, 18, 11);
      c.fillStyle = "#ffdab7";
      c.fillRect(31 + i * 20, -37, 18, 3);
    }
    c.shadowBlur = 0;
    c.fillStyle = "#a089c9";
    c.fillRect(50,-18,20,8);
    c.fillStyle = "#090818";
    c.fillRect(52,-17,16,6);
    if (boost) polygon(c, aqua, 50,-13, 70,-13, 60,36);
    c.restore();
  }
  if (player) {
    c.fillStyle = "#fff1b9";
    c.fillRect(-19,-36,38,13);
    c.fillStyle = "#160c31";
    c.font = "bold 10px monospace";
    c.textAlign = "center";
    c.fillText("PULSE", 0, -26);
    c.fillStyle = "#1b1034";
    c.fillRect(-79,-58,158,6);
    c.fillRect(-64,-54,6,9);
    c.fillRect(58,-54,6,9);
    c.fillStyle = "#ffa7ef";
    c.fillRect(-79,-59,158,2);
  }
  c.restore();
}

function energy(c, x, y, size) {
  c.save();
  c.translate(x, y - size * .3);
  c.scale(size / 100, size / 100);
  c.shadowBlur = size / 4;
  c.shadowColor = aqua;
  polygon(c, aqua, 0,-35, 29,-16, 29,16, 0,35, -29,16, -29,-16);
  polygon(c, "#112961", 0,-30, 25,-14, 25,14, 0,30, -25,14, -25,-14);
  polygon(c, "white", 9,-23, -15,3, -3,3, -9,23, 15,-4, 4,-4);
  c.restore();
}

export function renderer(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  let w, h, sky, sector;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = w * scale;
    canvas.height = h * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    sky = null;
  }
  resize();
  window.addEventListener("resize", resize);

  return (race, menu, clock) => {
    const horizon = h * .435;
    const depth = h * .36;
    const center = w / 2;
    const lane = Math.min(w * .31, h * .37);
    if (!sky || sector !== race.zone) {
      sector = race.zone;
      sky = skyline(w, horizon, sector);
    }
    c.drawImage(sky, 0, 0);
    c.fillStyle = "#150932";
    c.fillRect(0, horizon, w, h);
    const distance = menu ? clock * 12 : race.distance;
    const curve = menu ? 0 : Math.sin(distance / 180) * lane * .45;
    const X = (t, offset) => center + curve * (1 - t) ** 2 + lane * offset * t;
    const Y = t => horizon + depth * t;
    const band = (t, end, a, b, color) =>
      polygon(c, color, X(t,a),Y(t), X(t,b),Y(t), X(end,b),Y(end), X(end,a),Y(end));
    for (let i = -15; i <= 15; i++) band(0, 1.6, i, i + .012, "#7822ab");
    for (let i = 35; i >= -1; i--) {
      const t = 34 / (34 + i * 10 - distance % 10);
      c.fillStyle = "#71269d";
      c.fillRect(0, Y(t), w, 2 * t);
    }
    for (let i = 0; i < 90; i++) {
      const t = i / 56;
      const end = (i + 1) / 56;
      band(t, end, -1.5, 1.5, i < 6 ? "#60356d" : "#201441");
      for (const side of [-1,1]) {
        band(t,end,1.5*side,1.56*side,pink);
        band(t,end,1.56*side,1.59*side,"#ffbaff");
        band(t,end,1.64*side,1.67*side,aqua);
      }
    }
    for (let i = 40; i >= -1; i--) {
      const z = i * 14 - distance % 14;
      const t = 34 / (34 + z);
      if (t < 0 || t > 2) continue;
      for (const side of [-1, 1]) {
        band(t,34/(40+z),.49*side,.515*side,"#c9aeff");
        const x = X(t, side * 1.74);
        const y = Y(t);
        const height = lane * .8 * t;
        c.fillStyle = "#110725";
        c.fillRect(x, y - height, 11 * t, height);
        c.fillStyle = sector === 2 ? pink : aqua;
        c.fillRect(x, y - height, 6 * t, height * .8);
        c.fillRect(x, y - height, -side * height * .24, 7 * t);
      }
    }

    for (const item of [...race.objects].reverse()) {
      const t = 34 / (34 + item.at - race.distance);
      const x = X(t, item.x);
      if (item.kind === "energy") energy(c, x, Y(t), lane * .84 * t);
      else car(c, x, Y(t), lane * .7 * t, item.x ? "#ffd035" : "#52bcff", false, false, 0);
    }
    if (race.immunity) c.globalAlpha = .65;
    if (menu) {
      const base = Math.min(h * .74, h - (h <= 580 ? 60 : 145));
      car(c, center, base, Math.min(w * .78, h * .51), pink, true, false, 0);
    } else {
      car(c, X(1,race.x), Y(1), lane * .76, pink, true, race.boost, race.x - race.lane);
    }
    c.globalAlpha = 1;
  };
}
