// Positive values open on the right, negative on the left. Zero marks a split.
const layouts = [
  [
    [145, 1],
    [285, -1],
    [830, 0],
    [980, 1],
    [1130, -1],
    [1680, -1],
    [1815, 1],
    [1960, 0],
  ],
  [
    [135, 1],
    [255, -1],
    [740, 0],
    [848, -1],
    [970, 1],
    [1058, 0],
    [1560, 1],
    [1680, -1],
    [1790, 1],
    [2310, 0],
    [2450, -1],
  ],
  [
    [148, -1],
    [264, 1],
    [378, 0],
    [850, 1],
    [960, -1],
    [1070, 1],
    [1640, 0],
    [1750, 1],
    [1880, -1],
    [2400, -1],
    [2500, 1],
    [3080, 0],
  ],
];
export const gatesFor = (index) =>
  layouts[index].map(([s, side]) => ({ s, side }));
export const blocked = ({ side }, x) =>
  side ? side * x < 1.22 : Math.abs(x) < 2.95;
export function crossGate(c, gate) {
  c.nextGate++;
  c.cool = 0;
  if (blocked(gate, c.x)) {
    c.combo = 0;
    c.v *= 0.79;
    c.shock = 0.38;
    c.fuel = Math.max(0, c.fuel - 7);
    return "Barreira · −7 nitro";
  }
  c.clean++;
  if (Math.abs(Math.abs(c.x) - 4.3) > 1.45) {
    c.combo = 0;
    return "Passagem limpa";
  }
  c.combo++;
  const bonus = 6 + Math.min(c.combo, 4) * 2;
  c.fuel = Math.min(100, c.fuel + bonus);
  c.v = Math.min(77, c.v + 4);
  return "Precisão ×" + c.combo + " · +" + bonus + " nitro";
}
