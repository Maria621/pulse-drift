import { test } from "node:test";
import assert from "node:assert/strict";
import {
  race,
  step,
  tracks,
  models,
  clamp,
  dt,
  displayDistance,
  trick,
} from "../src/race.mjs";
for (const [i, track] of tracks.entries())
  for (const [j, model] of models.entries()) {
    test(
      track.name + " / " + model.name + " — rivals challenge a nitro run",
      () => {
        const r = race(i, j),
          p = r.p;
        let close = 0,
          elapsed = 0,
          passes = 0;
        const behind = new Set();
        while (!p.finished && r.time < 100) {
          const steer = clamp(
            (3.5 - p.x) * 0.52 + r.road.at(p.s + 5).curve * p.v * p.v * 0.019,
            -1,
            1,
          );
          if (p.air) trick(p, "roll");
          step(r, { steer, boost: p.fuel > 1 });
          const rivals = r.cars.slice(1);
          if (rivals.some((o) => !o.finished && Math.abs(o.s - p.s) < 35))
            close++;
          elapsed++;
          for (const o of rivals) {
            if (o.s < p.s - 3) behind.add(o.id);
            if (behind.has(o.id) && o.s > p.s + 3) {
              passes++;
              behind.delete(o.id);
            }
          }
        }
        assert.ok(p.finished);
        assert.ok(passes >= 1, "at least one clear re-pass");
        assert.ok(close / elapsed > 0.85, "field stays competitive");
      },
    );
  }
test("a rival can recover a 40 m deficit without jumping positions", () => {
  const r = race(0, 2),
    c = r.cars[1];
  r.cars = [r.p, c];
  r.p.s = 110;
  r.p.v = 59;
  c.s = 70;
  c.v = 56;
  for (let i = 0; i < 10 / dt; i++) {
    const prev = c.s;
    step(r, { steer: 0, boost: false });
    assert.ok(c.s - prev <= 77 * dt + 0.001);
  }
  assert.ok(c.s > r.p.s + 3);
});
test("a finisher keeps moving past the line without changing their result", () => {
  const r = race(0),
    c = r.cars[1];
  c.s = r.road.length - 0.1;
  c.v = 56;
  step(r, { steer: 0 });
  const result = c.finished;
  for (let i = 0; i < 120; i++) step(r, { steer: 0 });
  assert.equal(c.finished, result);
  assert.ok(displayDistance(r, c) > r.road.length + 45);
});
