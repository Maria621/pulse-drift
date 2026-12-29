import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera } from "../vendor/three.mjs";
import { software } from "../src/cpu.mjs";
import { world } from "../src/map.mjs";
import { track, tracks } from "../src/race.mjs";
import { batch } from "../src/geometry.mjs";

test("software rasterizer clips an indexed quad crossing the near plane", () => {
  let buffer;
  const canvas = {
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (frame) => (buffer = frame.data),
    }),
  };
  const renderer = software(canvas),
    scene = new Scene();
  renderer.resize(96, 54);
  const g = batch(scene);
  g.quad(0xef1700, [-1, -1, -3], [1, -1, -3], [1, 1, 0.2], [-1, 1, 0.2], 3);
  const mesh = g.finish();
  const camera = new PerspectiveCamera(55, 96 / 54, 0.12, 680);
  renderer.render(scene, camera);
  const center = 4 * (27 * 96 + 48);
  assert.equal(buffer[center], 255);
  assert.equal(buffer[center + 3], 255);
  mesh.position.z = 10;
  renderer.render(scene, camera);
  assert.ok(buffer.every((x) => x === 0));
});
for (const [i, spec] of tracks.entries()) {
  test(spec.name + " · indexed scenery and camera range", () => {
    const scene = new Scene();
    const visible = world(scene, track(i));
    scene.traverse((m) => {
      if (!m.isMesh) return;
      const { index, attributes } = m.geometry;
      assert.ok(index.count > 0 && index.count % 3 === 0);
      assert.ok(index.array.every((id) => id < attributes.position.count));
      assert.ok(attributes.position.array.every(Number.isFinite));
    });
    for (const s of [0, ...spec.lips, spec.length]) {
      visible(s, 0);
      const active = scene.children.filter((m) => m.visible);
      assert.ok(active.length > 1 && active.length < scene.children.length);
    }
  });
}
