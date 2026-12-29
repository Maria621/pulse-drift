import { test } from "node:test";
import assert from "node:assert/strict";
import { FINISH, newRace, steer, turbo, tick } from "../src/race.mjs";

function encounter(kind) {
  return { kind, x: 0, at: 1 };
}

test("steering clamps to the road and slides to the lane", () => {
  const r = newRace();
  steer(r, -1);
  steer(r, -1);
  tick(r);
  assert.ok(r.x < 0 && r.x > -1);
  for (let i = 0; i < 30; i++) tick(r);
  assert.equal(r.x, -1);
});

test("a crash gives temporary immunity", () => {
  const r = newRace();
  for (let i = 0; i < 2; i++) {
    r.objects.push(encounter("car"));
    tick(r);
  }
  assert.equal(r.lives, 2);
});

test("turbo consumes a charge, protects the car and expires", () => {
  const r = newRace();
  r.next = FINISH; // Keep random energy pickups out of the expiry test.
  assert.ok(turbo(r));
  r.objects.push(encounter("car"));
  assert.deepEqual(tick(r), ["break"]);
  assert.equal(r.lives, 3);
  assert.equal(r.bonus, 300);
  for (let i = 0; i < 300; i++) tick(r);
  assert.equal(r.boost, 0);
  assert.equal(turbo(r), false);
});

test("energy caps at three charges", () => {
  const r = newRace();
  for (let i = 0; i < 4; i++) {
    r.objects.push(encounter("energy"));
    tick(r);
  }
  assert.equal(r.charge, 3);
  assert.equal(r.bonus, 800);
});

test("every traffic row has a free lane", () => {
  for (const distance of [0, 1500, 3000]) {
    const r = newRace();
    r.distance = distance;
    r.next = distance + 10;
    tick(r, () => .1);
    const rows = Map.groupBy(r.objects, item => item.at);
    for (const items of rows.values()) {
      assert.ok(items.filter(i => i.kind === "car").length <= 2);
      assert.equal(new Set(items.map(i => i.x)).size, items.length);
    }
  }
});

test("a full race is winnable by steering alone", () => {
  const r = newRace();
  let seed = 54;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 14000 && !r.result; i++) {
    const row = r.objects.filter(o => o.at === r.objects[0].at && o.kind === "car");
    if (row.length && row[0].at - r.distance < 50) {
      const lane = [-1,0,1].find(x => !row.some(o => o.x === x));
      steer(r, Math.sign(lane - r.lane));
    }
    tick(r, rand);
  }
  assert.equal(r.result, "win");
  assert.equal(r.distance, FINISH);
  assert.equal(r.lives, 3);
  assert.ok(r.passed > 40);
});

test("loss freezes score and distance", () => {
  const r = newRace();
  r.lives = 1;
  r.objects.push(encounter("car"));
  tick(r);
  assert.equal(r.result, "loss");
  const end = structuredClone(r);
  tick(r);
  assert.deepEqual(r, end);
});
