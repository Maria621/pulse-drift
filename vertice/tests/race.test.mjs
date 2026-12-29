import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gapLength,
  track,
  tracks,
  models,
  step,
  race,
  rank,
  trick,
  flight,
  clamp,
  G,
} from "../src/race.mjs";

for (const [i, spec] of tracks.entries()) {
  test(
    spec.name + " · full speed envelope lands on a straight, solid deck",
    () => {
      const road = track(i);
      for (const lip of spec.lips) {
        assert.equal(road.at(lip).y, spec.rise);
        assert.ok(road.at(lip + gapLength - 1).gap);
        for (let v = 43; v <= 63; v++) {
          const { range, vertical, duration } = flight(v, spec.rise);
          assert.ok(range > gapLength && range < 290);
          const at = road.at(lip + range);
          assert.ok(!at.gap && !at.slope && !at.angle);
          assert.ok(
            Math.abs(
              spec.rise + vertical * duration - 0.5 * G * duration ** 2,
            ) < 0.0001,
          );
        }
      }
    },
  );
  for (const [j, m] of models.entries())
    test(spec.name + " · " + m.name + " · race, stunts and passing", () => {
      const r = race(i, j),
        p = r.p;
      let swaps = 0;
      while (!p.finished && r.time < 100) {
        const previous = rank(r);
        const steer = clamp(
          (3.5 - p.x) * 0.52 + r.road.at(p.s + 5).curve * p.v * p.v * 0.019,
          -1,
          1,
        );
        if (p.air) trick(p, p.flightCount % 2 ? "spin" : "roll");
        step(r, { steer, boost: p.fuel > 1 });
        if (previous !== rank(r)) swaps++;
        assert.ok(
          r.cars.every((c) => Number.isFinite(c.y) && Number.isFinite(c.s)),
        );
      }
      assert.ok(p.finished && swaps >= 3);
      assert.equal(p.flightCount, spec.lips.length);
      assert.ok(p.longest > gapLength && p.highest > spec.rise);
      assert.ok(p.points > spec.lips.length * 590);
      assert.ok(r.cars.slice(1).every((c) => c.s > spec.length * 0.7));
      assert.ok(r.cars.some((c) => c.id && c.goal !== 3 && c.goal !== -3));
    });
}
test("late stunts cannot start or stack", () => {
  const r = race(0);
  assert.ok(!trick(r.p, "roll"));
  while (!r.p.air && r.time < 25) step(r, { steer: 0 });
  assert.ok(r.p.air);
  r.p.air.t = r.p.air.duration - 1;
  assert.ok(!trick(r.p, "roll"));
});
test("braking lowers speed, steering into the wall costs speed", () => {
  const r = race(1);
  for (let i = 0; i < 480; i++) step(r, { steer: 0 });
  const v = r.p.v;
  for (let i = 0; i < 150; i++) step(r, { steer: -1, brake: true });
  assert.ok(r.p.v < v);
  assert.ok(Math.abs(r.p.x) <= 6.66);
});
