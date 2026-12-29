import { airflow } from "./flow.mjs?v=3";
import { follow } from "./camera.mjs?v=3";
import * as T from "../vendor/three.mjs";
import { batch, group, uniforms } from "./geometry.mjs?v=3";
import { world, point } from "./map.mjs?v=3";
import { car } from "./car.mjs?v=3";
import { software } from "./cpu.mjs?v=3";
import { paint, clamp, displayDistance } from "./race.mjs?v=3";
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
  const updateCamera = follow(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stage,
    objects = [],
    animate,
    lastModel;
  const sky = document.getElementById("sky");
  const flow = airflow(document.getElementById("airflow"));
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
        const model = car(scene, c.model, paint(c), !c.id);
        const g = batch(scene);
        g.add(
          new T.CircleGeometry(1, 24).scale(1.26, 2.56, 1),
          0x242329,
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
      const { body, jets, shadow, wheels } = objects[c.id];
      const distance = displayDistance(r, c),
        at = road.at(distance);
      body.visible = distance > p.s - 24 && distance < p.s + 560;
      if (!c.id) body.visible = true;
      else if (menu) body.visible = false;
      for (const { pivot, rim } of wheels) {
        if (pivot.position.z < 0) pivot.rotation.y = -c.yaw * 0.96;
        rim.rotation.x = -distance / 0.36;
      }
      shadow.visible = !!cpu && body.visible && !at.gap;
      jets.visible = c.boost;
      body.position.set(
        ...point(at, c.x, (c.finished ? 0 : c.y - at.y) + 0.046),
      );
      body.rotation.set(
        c.pitch,
        -at.angle - c.yaw + c.spin,
        c.roll + c.vx * 0.003,
        "YXZ",
      );
      uniforms.centers.value.set(
        [
          body.position.x,
          body.visible ? body.position.y : 0,
          body.visible ? body.position.z : 10000,
          at.angle + c.yaw,
        ],
        4 * c.id,
      );
      shadow.position.set(...point(at, c.x));
      shadow.rotation.set(Math.atan(at.slope), -at.angle - c.yaw, 0, "YXZ");
    }
    ring.visible = !!p.air;
    if (p.air)
      ring.position.set(...point(road.at(p.air.lip + p.air.range), p.x));
    uniforms.biome.value = stage;
    uniforms.seconds.value = time;
    const { pitch, yaw } = updateCamera(
      camera,
      r,
      menu,
      time,
      elapsed,
      reset,
      reduced,
    );
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.style.backgroundPositionX = 50 + 24 * Math.sin(yaw) + "%";
    sky.style.transform =
      "translateY(" + clamp(Math.tan(pitch) * 76, -58, 0) + "vh)";
    if (!reduced) flow(p, r.time, elapsed, menu);
    if (cpu) cpu.render(scene, camera);
    else gpu.render(scene, camera);
  };
}
