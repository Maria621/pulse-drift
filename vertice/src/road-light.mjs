import { atlas } from "./geometry.mjs?v=6";
import { CanvasTexture, Float32BufferAttribute } from "../vendor/three.mjs";

// Bake static guardrail shadows, tree silhouettes and rubber wear once.
// Each tile spans 60 m. The mesh stores track coordinates through bends.
export function lightMap(zone) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1536;
  const c = canvas.getContext("2d");
  c.fillStyle = "white";
  c.fillRect(0, 0, 512, 1536);
  c.scale(25.6, 25.6);
  c.translate(10, 0);
  let seed = 793;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    const edge = c.createLinearGradient(5, 0, 8, 0);
    edge.addColorStop(0, "#ffffff00");
    edge.addColorStop(1, "#20191170");
    c.fillStyle = edge;
    c.fillRect(5, 0, 4, 60);
    c.fillStyle = "#29202a60";
    for (let s = 0; s < 60; s += 2) {
      c.fillRect(7.43, s, 0.46, 0.034);
      c.fillRect(-8, s, 16, 0.012);
    }
    c.restore();
  }
  c.fillStyle = "#12213d76";
  const barrier = [6.47, 7.04, 6.65][zone];
  c.fillRect(-barrier, 0, 0.255, 60);
  for (let s = 0; s <= 60; s += 6) c.fillRect(-8, s, 8.14 - barrier, 0.127);
  for (let j = 0; j < 6; j++) {
    c.beginPath();
    c.strokeStyle = "#1415231c";
    c.lineWidth = 0.135 + random() * 0.08;
    const x = ((j % 2) - 0.5) * 1.56 + 4.85 * (Math.floor(j / 2) - 1);
    c.moveTo(x, 0);
    c.bezierCurveTo(x + random() * 0.45, 15, x - random() * 0.85, 45, x, 60);
    c.stroke();
  }
  // Project the crown silhouette only in the forest and on the palm-lined coast.
  if (zone !== 1) {
    c.filter = "blur(3px)";
    for (let k = 0; k < 4; k++) {
      const x = -8 + random() * 2,
        y = k * 15 + 5;
      c.fillStyle = "#10213677";
      c.beginPath();
      for (let i = 0; i < 260; i++) {
        const angle = (i * 2 * Math.PI) / 260;
        const r =
          zone === 0
            ? 1.25 +
              2.9 * Math.pow(Math.abs(Math.cos(5 * angle)), 8) +
              0.6 * random()
            : 2 + random() * 1.8;
        c.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
      }
      c.fill();
    }
  }
  // Pack two scales of aggregate and fine grit into the spare channel.
  // Derive the grain in lane space so it follows the sweep of a corner.
  const pixels = atlas.pixels;
  if (pixels) {
    const image = c.getImageData(0, 0, 512, 1536);
    const grain = (x, y) => pixels[4 * ((y & 511) * 1024 + (x & 511))];
    for (let y = 0, i = 3; y < 1536; y++)
      for (let x = 0; x < 512; x++, i += 4) {
        const coarse = grain(x * 1.5, y * 1.5);
        const fine = grain(x * 4, y * 4);
        image.data[i] = fine * 0.62 + coarse * 0.37 + (random() - 0.5) * 24;
      }
    c.putImageData(image, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = false;
  texture.flipY = false;
  texture.wrapT = 1000; // RepeatWrapping
  return texture;
}

export function mapRoad(mesh, road, start) {
  const pos = mesh.geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const rows = Array.from({ length: 61 }, (_, i) => road.at(start + i));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    let lo = 0,
      hi = 60;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (rows[mid].z > z) lo = mid;
      else hi = mid;
    }
    let along = lo,
      cross = 0;
    for (let j = 0; j < 3; j++) {
      const index = Math.max(0, Math.min(60, Math.round(along)));
      const a = rows[index],
        sin = Math.sin(a.angle),
        cos = Math.cos(a.angle);
      cross = (x - a.x) * cos + (z - a.z) * sin;
      along =
        index +
        ((x - a.x) * sin - (z - a.z) * cos) /
          Math.max(0.4, 1 - cross * a.curve);
    }
    uv[i * 2] = 0.5 + cross * 0.05;
    uv[i * 2 + 1] = along / 60;
  }
  mesh.geometry.setAttribute("lane", new Float32BufferAttribute(uv, 2));
  return mesh;
}
