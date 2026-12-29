import { lightMap } from "./road-light.mjs?v=5";
import { airflow } from "./flow.mjs?v=5";
import { follow } from "./camera.mjs?v=5";
import * as T from "../vendor/three.mjs";
import { batch, group, uniforms, contactMaterial } from "./geometry.mjs?v=5";
import { world, point } from "./map.mjs?v=5";
import { car } from "./car.mjs?v=5";
import { software } from "./cpu.mjs?v=5";
import { paint, clamp, displayDistance } from "./race.mjs?v=5";
export function view(canvas) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat:
      new URLSearchParams(location.search).get("graphics") !== "full",
  });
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
  // Near opaque cars first so early depth testing can reject the pavement below.
  scenery.renderOrder = 1;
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
      if (gpu) {
        uniforms.shade.value?.dispose();
        uniforms.shade.value = lightMap(stage);
      }
      animate = world(scenery, r.road);
      scenery.traverse((o) => {
        if (o.geometry) o.geometry.computeBoundingSphere();
      });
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
          cpu
            ? new T.CircleGeometry(1, 24).scale(1.34, 2.61, 1)
            : new T.PlaneGeometry(3.95, 5.6),
          0x242329,
          5,
          0,
          0,
          0,
          0,
        );
        const shadow = g.finish();
        if (gpu) shadow.material = contactMaterial;
        return { ...model, shadow };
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
  // Keep controls and the race clock responsive even when a slow GPU is
  // still processing the last frame. Never queue a backlog of stale poses.
  let pending = null,
    submittedAt = 0,
    lastDraw = 0;
  function busy(time, force) {
    if (!pending) return false;
    if (
      !force &&
      time - submittedAt < 0.25 &&
      context.clientWaitSync(pending, 0, 0) === context.TIMEOUT_EXPIRED
    )
      return true;
    context.deleteSync(pending);
    pending = null;
    return false;
  }
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    pending = null;
  });
  return (r, menu, time, elapsed, reset) => {
    if (gpu && busy(time, reset)) return;
    if (!reset && lastDraw)
      elapsed = Math.min(0.12, Math.max(elapsed, time - lastDraw));
    lastDraw = time;
    prepare(r);
    const { road, p } = r,
      a = road.at(p.s);
    animate(p.s, time);
    for (const c of r.cars) {
      const { body, jets, shadow, wheels, hull, distant } = objects[c.id];
      const showcase = menu && c.id > 0 && c.id < 3;
      const lateral = showcase ? (c.id === 1 ? -0.25 : -4.27) : c.x;
      const distance = showcase
          ? c.id === 1
            ? -5.12
            : -1.56
          : displayDistance(r, c),
        at = road.at(distance);
      body.visible = distance > p.s - 24 && distance < p.s + 560;
      if (!c.id) body.visible = true;
      else if (menu) body.visible = showcase;
      // Preserve the silhouette and lamp textures as mechanical details
      // drop below a pixel. Hysteresis avoids flickering at the boundary.
      if (distant) {
        distant.visible = distance - p.s > (distant.visible ? 23 : 27);
        hull.visible = !distant.visible;
      }
      // A wheel's outer face is hidden behind the tire from the opposite side.
      const sideView =
        (p.x - c.x) * Math.cos(c.yaw) + (distance - p.s + 7) * Math.sin(c.yaw);
      for (const { pivot, rim, side } of wheels) {
        pivot.visible = hull.visible;
        rim.visible =
          menu ||
          !!p.air ||
          !!c.air ||
          Math.abs(at.angle - a.angle) > 0.04 ||
          Math.abs(c.yaw) > 0.04 ||
          side * sideView > 0.15;
        if (pivot.position.z < 0) pivot.rotation.y = -c.yaw * 0.96;
        rim.rotation.x = -distance / 0.36;
      }
      shadow.visible = body.visible && !at.gap && !c.air;
      jets.visible = c.boost;
      body.position.set(
        ...point(at, lateral, (menu || c.finished ? 0 : c.y - at.y) + 0.023),
      );
      body.rotation.set(
        menu ? Math.atan(at.slope) : c.pitch,
        -at.angle - c.yaw + c.spin,
        c.roll + c.vx * 0.003,
        "YXZ",
      );
      shadow.position.set(...point(at, lateral, 0.055));
      shadow.rotation.set(
        Math.atan(at.slope) - Math.PI / 2,
        -at.angle - c.yaw,
        0,
        "YXZ",
      );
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
    else {
      gpu.render(scene, camera);
      pending = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
      submittedAt = time;
    }
  };
}
