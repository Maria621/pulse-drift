import * as T from "../vendor/three.mjs";
import { batch, group } from "./geometry.mjs";
import { world, point } from "./map.mjs";
import { car } from "./car.mjs";
import { software } from "./cpu.mjs";
import { models, clamp } from "./race.mjs";
export function view(canvas) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  const gpu = context
    ? new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : null;
  const cpu = context ? null : software(canvas);
  canvas.dataset.mode = context ? "webgl" : "software";
  const camera = new T.PerspectiveCamera(56, 1, 0.12, 680);
  function resize() {
    if (gpu) {
      gpu.setPixelRatio(Math.min(1.6, devicePixelRatio));
      gpu.setSize(innerWidth, innerHeight, false);
    } else cpu.resize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  const scene = new T.Scene(),
    scenery = group(scene);
  let stage,
    objects = [],
    animate,
    lastModel,
    camPitch = 0,
    camYaw = 0;
  const sky = document.getElementById("sky");
  function prepare(r) {
    if (stage !== r.road.index) {
      scenery.traverse((o) => o.geometry?.dispose());
      scenery.clear();
      stage = r.road.index;
      animate = world(scenery, r.road);
      sky.style.backgroundPositionY = ["0%", "50%", "100%"][stage];
    }
    if (lastModel !== r.p.model) {
      lastModel = r.p.model;
      for (const { body, shadow } of objects) {
        for (const mesh of [body, shadow]) {
          mesh.traverse((o) => o.geometry?.dispose());
          scene.remove(mesh);
        }
      }
      objects = r.cars.map((c) => {
        const model = car(
          scene,
          c.model,
          c.id > 2
            ? [0xffffff, 0x75e815, 0x9740e8][c.id - 3]
            : models[c.model].color,
          !c.id,
        );
        const g = batch(scene);
        g.add(
          new T.CircleGeometry(1, 24).scale(1.26, 2.56, 1),
          0x423436,
          5,
          0,
          0.038,
          0,
          -Math.PI / 2,
        );
        return { ...model, shadow: g.finish() };
      });
    }
  }
  const landing = batch(scene);
  landing.add(
    new T.TorusGeometry(3.2, 0.115, 6, 40),
    0x00ffdb,
    3,
    0,
    0.12,
    0,
    Math.PI / 2,
  );
  const ring = landing.finish();
  return (r, menu, time, elapsed, reset) => {
    prepare(r);
    const { road, p } = r,
      a = road.at(p.s);
    animate(p.s, time);
    for (const c of r.cars) {
      const { body, jets, shadow } = objects[c.id];
      const at = road.at(c.s);
      body.visible = c.s > p.s - 2.65 && c.s < p.s + 300 && !c.finished;
      if (!c.id) body.visible = true;
      shadow.visible = body.visible && !at.gap;
      jets.visible = c.boost;
      body.position.set(...point(at, c.x, c.y - at.y + 0.046));
      body.rotation.set(
        c.pitch,
        -at.angle - c.yaw + c.spin,
        c.roll + c.vx * 0.003,
        "YXZ",
      );
      shadow.position.set(...point(at, c.x));
      shadow.rotation.set(Math.atan(at.slope), -at.angle - c.yaw, 0, "YXZ");
    }
    ring.visible = !!p.air;
    if (p.air)
      ring.position.set(...point(road.at(p.air.lip + p.air.range), p.x));
    const portrait = camera.aspect < 0.95;
    const zoom = p.air
      ? Math.min(1, p.air.t * 1.22, (p.air.duration - p.air.t) * 1.22)
      : 0;
    const ease = zoom * zoom * (3 - 2 * zoom);
    const distance = menu
      ? portrait
        ? 10.8
        : 5.6
      : (portrait ? 9.7 : 7.15) + ease * 5.3;
    let pitch, yaw;
    if (menu) {
      const angle = 0.64 + Math.sin(time * 0.37) * 0.18;
      const side = portrait ? 0 : 1.36;
      camera.position.set(
        ...point(
          a,
          distance * Math.sin(angle) - side,
          portrait ? 2.96 : 1.77,
          distance * Math.cos(angle) + side * 0.65,
        ),
      );
      camera.lookAt(...point(a, -side, 0.75, side * 0.65));
      pitch = -0.17;
      yaw = angle;
    } else {
      const ahead = road.at(p.s + 14);
      const targetYaw = a.angle + (ahead.angle - a.angle) * 0.28 + p.yaw * 0.15;
      const slope = p.air ? 0 : Math.atan(a.slope);
      const targetPitch = p.air
        ? -0.22 +
          clamp((p.air.duration - p.air.t) * 1.42, 0, 1) *
            Math.atan2(
              -p.y,
              Math.max(22, p.air.range - p.air.t * p.air.horizontal + distance),
            )
        : slope - 0.233;
      const lag = reset ? 1 : 1 - Math.exp(-elapsed * (p.air ? 4.4 : 10));
      camYaw += (targetYaw - camYaw) * lag;
      camPitch += (targetPitch - camPitch) * lag;
      yaw = camYaw;
      pitch = camPitch;
      const angle = pitch - (portrait ? 0.09 : 0.119);
      camera.position.set(
        ...point(
          a,
          p.x * 0.88 + ease * 2.1,
          p.y - a.y + 0.61 - distance * Math.sin(angle),
          distance * Math.cos(angle),
        ),
      );
      camera.rotation.set(pitch, -yaw + ease * 0.14, 0, "YXZ");
    }
    camera.fov = (portrait ? 62 : menu ? 43 : 56) + (p.boost ? 4 : 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.style.backgroundPositionX = 50 + 24 * Math.sin(yaw) + "%";
    sky.style.transform =
      "translateY(" + clamp(Math.tan(pitch) * 76, -58, 0) + "vh)";
    if (cpu) cpu.render(scene, camera);
    else gpu.render(scene, camera);
  };
}
