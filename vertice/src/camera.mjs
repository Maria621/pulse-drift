import { clamp } from "./race.mjs?v=6";
import { point } from "./map.mjs?v=6";
const ease = (t) => t * t * (3 - 2 * t);
export function follow() {
  let pitch = 0,
    yaw = 0,
    fov = 56,
    wasFlying = false,
    contact = 0;
  return (camera, r, menu, time, elapsed, reset, reduced) => {
    const { road, p } = r,
      a = road.at(p.s),
      portrait = camera.aspect < 0.95;
    const flight = p.air;
    const speed = clamp(p.v / 72, 0, 1);
    const zoom = flight
      ? ease(Math.min(1, flight.t * 0.93, (flight.duration - flight.t) * 0.93))
      : 0;
    if (menu) {
      const angle = 0.405 + Math.sin(time * 0.33) * 0.144;
      const distance = portrait ? 10.7 : Math.max(7.68, 12.45 / camera.aspect);
      const offset = portrait ? 0 : 1.42;
      const x = Math.sin(angle),
        z = -Math.cos(angle);
      camera.position.set(
        ...point(
          a,
          x * distance - z * offset,
          portrait ? 2.18 : 1.5,
          z * distance + x * offset,
        ),
      );
      camera.lookAt(
        ...point(a, -z * offset, portrait ? 0.43 : 0.67, x * offset),
      );
      camera.fov = portrait ? 61 : 43;
      return { pitch: -0.11, yaw: angle };
    }
    if (wasFlying && !flight && !reset) contact = 0.38;
    if (reset) contact = 0;
    wasFlying = !!flight;
    contact = Math.max(0, contact - elapsed);
    const spring = reduced
      ? 0
      : Math.sin((0.38 - contact) * 21) * 0.19 * (contact / 0.38) ** 2;
    const ahead = road.at(p.s + 14 + speed * 6);
    const turn = a.angle + (ahead.angle - a.angle) * 0.37 + p.yaw * 0.093;
    const remaining = flight ? flight.range - flight.t * flight.horizontal : 0;
    const target = flight
      ? -0.177 -
        ease(clamp((flight.duration - flight.t) * 0.98, 0, 1)) *
          Math.atan2(p.y, Math.max(28, remaining + 12))
      : Math.atan(a.slope) - 0.194;
    const lag = reset ? 1 : 1 - Math.exp(-elapsed * (flight ? 5 : 10));
    yaw += (turn - yaw) * lag;
    pitch += (target - pitch) * lag;
    const desired =
      (portrait ? 58 : 51) +
      (reduced ? 4 : speed * 9 + (p.boost ? 6 : 0)) +
      zoom * 3;
    fov += (desired - fov) * (reset ? 1 : 1 - Math.exp(-elapsed * 5));
    camera.fov = fov;
    const distance = (portrait ? 9.65 : 6.82) + zoom * (portrait ? 4.8 : 6.55);
    const angle = pitch - (portrait ? 0.098 : 0.125);
    const offset = zoom * (portrait ? 1.6 : 3.5);
    const vibration =
      reduced || flight ? 0 : Math.sin(time * 53) * 0.013 * speed * speed;
    camera.position.set(
      ...point(
        a,
        p.x * 0.905 + offset,
        p.y - a.y + 0.58 - distance * Math.sin(angle) - spring + vibration,
        distance * Math.cos(angle),
      ),
    );
    const lean = reduced
      ? 0
      : clamp((ahead.angle - a.angle) * -0.16, -0.036, 0.036);
    camera.rotation.set(
      pitch,
      -yaw + Math.atan2(offset, distance) * 0.86,
      lean,
      "YXZ",
    );
    return { pitch, yaw };
  };
}
