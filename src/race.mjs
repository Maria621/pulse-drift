export const FINISH = 4500;
export const STEP = 1 / 120;
export const zones = ["Solar", "Íon", "Eclipse"];

export function newRace() {
  return {
    distance: 0, speed: 0, score: 0, lives: 3, charge: 1, boost: 0,
    lane: 0, x: 0, immunity: 0, objects: [], next: 145, zone: 0,
    result: null, time: 0, bonus: 0, passed: 0,
  };
}

export function steer(race, direction) {
  race.lane = Math.max(-1, Math.min(1, race.lane + direction));
}

export function turbo(race) {
  if (race.charge < 1 || race.boost > 0 || race.result) return false;
  race.charge--;
  race.boost = 2.4;
  return true;
}

// Reserve one safe lane per row, even when two rivals spawn together.
function populate(race, random) {
  while (race.next < FINISH && race.next < race.distance + 360) {
    const lane = Math.floor(random() * 3) - 1;
    const free = ((lane + 1 + (random() < .5 ? 1 : 2)) % 3) - 1;
    const add = (x, kind) => race.objects.push({ x, kind, at: race.next });
    add(lane, "car");
    if (random() < race.zone * .28) add(-lane - free, "car");
    if (random() < .56) add(free, "energy");
    race.next += 88 - 12 * race.zone + random() * 18;
  }
}

export function tick(race, random = Math.random) {
  if (race.result) return [];
  const events = [];
  race.time += STEP;
  race.boost = Math.max(0, race.boost - STEP);
  race.immunity = Math.max(0, race.immunity - STEP);
  const target = 44 + race.zone * 9 + (race.boost ? 30 : 0);
  race.speed += (target - race.speed) * 2.6 * STEP;
  race.distance = Math.min(FINISH, race.distance + race.speed * STEP);
  race.zone = Math.min(2, Math.floor(race.distance / 1500));
  race.x += Math.sign(race.lane - race.x) * Math.min(5 * STEP, Math.abs(race.lane - race.x));
  populate(race, random);

  for (const item of race.objects) {
    const gap = item.at - race.distance;
    if (gap < -4 && !item.used) {
      item.used = true;
      if (item.kind === "car") {
        race.passed++;
        race.bonus += 100;
      }
    }
    if (item.used || gap > 4 || Math.abs(race.x - item.x) > .56) continue;
    item.used = true;
    if (item.kind === "energy") {
      race.charge = Math.min(3, race.charge + 1);
      race.bonus += 200;
      events.push("energy");
    } else if (race.boost) {
      race.bonus += 300;
      events.push("break");
    } else if (!race.immunity) {
      race.lives--;
      race.speed *= .45;
      race.immunity = 1.6;
      events.push("hit");
    }
  }
  race.objects = race.objects.filter(item => !item.used);
  race.score = Math.floor(race.distance) + race.bonus;
  if (!race.lives) race.result = "loss";
  else if (race.distance >= FINISH) race.result = "win";
  return events;
}
