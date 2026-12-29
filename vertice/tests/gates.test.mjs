import { test } from "node:test";
import assert from "node:assert/strict";
import { race, step, tracks, flight, rival } from "../src/race.mjs";
import { blocked, crossGate } from "../src/gates.mjs";

for (const [i, track] of tracks.entries()) {
  test(track.name + " • clear landings and visible safe lanes", () => {
    const { road } = race(i);
    let last = 0;
    for (const g of road.gates) {
      assert.ok(g.s - last >= 86);
      for (const lip of track.lips)
        assert.ok(
          g.s < lip - 64 || g.s > lip + flight(63, track.rise).range + 50,
        );
      assert.ok(blocked(g, 0));
      assert.equal(blocked(g, 4.3), g.side < 0);
      assert.equal(blocked(g, -4.3), g.side > 0);
      last = g.s;
    }
  });
  test(
    track.name +
      " • the AI plans a legal line and all six drivers encounter gates",
    () => {
      const r = race(i);
      const ai = r.cars[1];
      ai.s = r.road.gates[0].s - 65;
      rival(r, ai);
      assert.ok(!blocked(r.road.gates[0], ai.goal));
      while (!r.p.finished && r.time < 110) step(r, { steer: 0 });
      assert.equal(r.p.nextGate, r.road.gates.length);
      assert.ok(r.cars.every((c) => c.nextGate > 0));
      assert.ok(r.cars.slice(1).some((c) => c.clean > r.p.clean));
    },
  );
}
test("a collision is charged only once even after a shove backwards", () => {
  const r = race(1),
    c = r.p;
  c.s = 134.95;
  c.v = 60;
  step(r, { steer: 0 });
  assert.equal(c.nextGate, 1);
  assert.ok(c.v < 50 && c.fuel < 52);
  c.s = 134.95;
  step(r, { steer: 0 });
  assert.ok(c.v > 46 && c.fuel > 50);
});
test("precision pads increase bonus up to the cap and a miss breaks the streak", () => {
  const c = race(0).p;
  c.x = 4.3;
  c.fuel = 0;
  for (let i = 0; i < 5; i++) crossGate(c, { side: 1 });
  assert.equal(c.fuel, 58);
  c.x = 6.2;
  crossGate(c, { side: 0 });
  assert.equal(c.clean, 6);
  assert.equal(c.combo, 0);
  c.fuel = 99;
  c.x = -4;
  crossGate(c, { side: -1 });
  assert.equal(c.fuel, 100);
});
