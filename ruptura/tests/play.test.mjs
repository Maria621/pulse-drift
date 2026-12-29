import { test } from "node:test";
import assert from "node:assert/strict";
import { race, tick, fire, evolve, aligned, step } from "../src/engine.mjs";
test("continuous steering and road boundaries", () => {
  const r = race();
  r.dir = 1;
  for (let i = 0; i < 9; i++) tick(r);
  assert.ok(r.x > 0 && r.x < 0.9);
  for (let i = 0; i < 80; i++) tick(r);
  assert.equal(r.x, 1.19);
});
test("a ramp clears a barricade, no ramp costs one shield", () => {
  for (const jump of [false, true]) {
    const r = race();
    if (jump) r.items.push({ kind: "ramp", z: 1, x: 0 });
    r.items.push({ kind: "wall", z: 21, x: 0 });
    for (let i = 0; i < 100; i++) tick(r);
    assert.equal(r.lives, jump ? 4 : 3);
  }
});
test("a missed shot burns fuel, cooldown prevents a second hit", () => {
  const r = race();
  r.zone = 2;
  r.x = 1;
  fire(r);
  assert.equal(r.boss, 4);
  assert.equal(r.charge, 1);
  r.x = 0;
  assert.equal(fire(r), false);
});
test("boss has a deadline", () => {
  const r = race();
  r.zone = 2;
  r.clock = step / 2;
  tick(r);
  assert.equal(r.finish, "loss");
});
for (let i = 0; i < 3; i++)
  test("campaign with vehicle " + i, () => {
    const r = race(i);
    let seed = 9;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (r.t < 95 && !r.finish) {
      if (r.zone < 2) {
        const item = r.items.find(
          (o) =>
            !o.used &&
            o.z > r.d &&
            ["ramp", "energy", "repair"].includes(o.kind),
        );
        r.dir = item ? Math.max(-1, Math.min(1, (item.x - r.x) * 4)) : 0;
        if (
          r.items.some(
            (o) =>
              o.z > r.d &&
              o.z - r.d < 9 &&
              Math.abs(o.x - r.x) < 0.65 &&
              ["car", "wall"].includes(o.kind),
          ) &&
          !r.air
        )
          fire(r);
      } else {
        r.dir = Math.max(
          -1,
          Math.min(1, 4 * (Math.sin((r.t + 0.1) * 1.38) * 0.95 - r.x)),
        );
        if (aligned(r)) fire(r);
      }
      tick(r, rng);
      if (r.finish === "pit") evolve(r, "repair");
    }
    assert.equal(r.finish, "win");
  });
