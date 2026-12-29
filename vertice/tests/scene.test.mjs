import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene, PerspectiveCamera, Vector3 } from "../vendor/three.mjs";
import { car } from "../src/car.mjs";
import { follow } from "../src/camera.mjs";
import { point } from "../src/map.mjs";
import { race, step, tracks, models } from "../src/race.mjs";

for (const [type, model] of models.entries()) {
  test(model.name + " · separate wheels and finite mesh data", () => {
    for (const detailed of [true, false]) {
      const { body, wheels } = car(new Scene(), type, model.color, detailed);
      assert.equal(new Set(wheels.map((w) => w.pivot)).size, 4);
      body.traverse((mesh) => {
        if (!mesh.isMesh) return;
        for (const key of ["position", "normal"])
          assert.ok(mesh.geometry.attributes[key].array.every(Number.isFinite));
      });
    }
  });
}
for (const [index, track] of tracks.entries()) {
  test(track.name + " · driver stays in frame across jumps", () => {
    const r = race(index, 0);
    const views = [16 / 9, 390 / 844].map((aspect) => ({
      camera: new PerspectiveCamera(55, aspect, 0.1, 2000),
      update: follow(),
    }));
    let samples = 0;
    for (let tick = 0; tick < 12000 && !r.p.finished; tick += 4) {
      const p = r.p,
        a = r.road.at(p.s);
      for (const { camera, update } of views) {
        update(camera, r, false, r.time, 1 / 30, tick === 0, false);
        if (!p.air) continue;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        const center = new Vector3(...point(a, p.x, p.y - a.y + 0.55)).project(
          camera,
        );
        assert.ok(
          Math.abs(center.x) < 0.95 &&
            Math.abs(center.y) < 0.95 &&
            Math.abs(center.z) < 1,
          JSON.stringify(center),
        );
        samples++;
      }
      for (let n = 0; n < 4; n++) step(r, { steer: 0 });
    }
    assert.ok(samples > 100 * track.lips.length);
  });
}

for (const [type, model] of models.entries()) {
  test(
    model.name +
      " · distant body preserves independent lights with fewer triangles",
    () => {
      const { distant, hull, lights, body } = car(
        new Scene(),
        type,
        model.color,
        false,
      );
      assert.ok(distant.geometry.index.count < hull.geometry.index.count / 2);
      assert.equal(lights.parent, body);
      assert.equal(lights.visible, true);
      assert.ok(
        lights.geometry.attributes.uv.array.every((x) => x >= 0 && x <= 1),
      );
    },
  );
}
