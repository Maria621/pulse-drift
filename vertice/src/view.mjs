import { lightMap } from "./road-light.mjs?v=6";
import { airflow } from "./flow.mjs?v=6";
import { follow } from "./camera.mjs?v=6";
import * as T from "../vendor/three.mjs";
import { batch, group, uniforms, contactMaterial } from "./geometry.mjs?v=6";
import { world, point } from "./map.mjs?v=6";
import { car } from "./car.mjs?v=6";
import { software } from "./cpu.mjs?v=6";
import { paint, clamp, displayDistance } from "./race.mjs?v=6";
export function view(canvas) {
  const profile = new URLSearchParams(location.search).get("graphics");
  const adaptive = profile === "auto";
  let ratio = 1;
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: !adaptive,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: profile !== "full" && !adaptive,
  });
  const gpu = context
    ? new T.WebGLRenderer({
        canvas,
        context,
        alpha: true,
        antialias: !adaptive,
      })
    : null;
  const cpu = context ? null : software(canvas);
  // Without WebGL, scale the fallback too. Avoid paying for a full-size
  // depth buffer before the first measurement on very slow devices.
  if (cpu) ratio = Math.min(1, Math.sqrt(155000 / (innerWidth * innerHeight)));
  canvas.dataset.mode = context ? "webgl" : "software";
  const camera = new T.PerspectiveCamera(56, 1, 0.12, 680);
  function resize() {
    if (gpu) {
      gpu.setPixelRatio(adaptive ? ratio : Math.min(1.6, devicePixelRatio));
      gpu.setSize(innerWidth, innerHeight, false);
    } else cpu.resize(innerWidth * ratio, innerHeight * ratio);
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
  // Overlap CPU preparation with GPU execution, with one outstanding frame on slower devices.
  let pending = null;
  const meter = document.getElementById("fps");
  let sampleStart = 0,
    completed = 0,
    lastDraw = 0;
  function sample(time, count, reset) {
    if (reset || !sampleStart) {
      sampleStart = time;
      completed = 0;
      meter.textContent = "";
      return;
    }
    completed += count;
    if (time - sampleStart >= 1) {
      const fps = completed / (time - sampleStart);
      meter.textContent = (cpu ? "CPU · " : "") + Math.round(fps) + " FPS";
      if (
        (adaptive || cpu) &&
        document.visibilityState === "visible" &&
        !pending
      ) {
        const floor = Math.min(
          1,
          Math.sqrt((cpu ? 86000 : 103000) / (innerWidth * innerHeight)),
        );
        const next = clamp(
          ratio * (fps < 20 ? 0.62 : fps < 32 ? 0.87 : fps > 44 ? 1.09 : 1),
          floor,
          1,
        );
        if (Math.abs(next - ratio) > 0.01) {
          ratio = next;
          resize();
        }
      }
      sampleStart = time;
      completed = 0;
    }
  }
  function busy(time, force) {
    let count = 0;
    if (pending) {
      const fence = pending;
      const status = context.clientWaitSync(fence, 0, 0);
      if (status === context.TIMEOUT_EXPIRED && !force) {
        sample(time, 0, false);
        return true;
      }
      if (
        status === context.CONDITION_SATISFIED ||
        status === context.ALREADY_SIGNALED
      )
        count++;
      context.deleteSync(pending);
      pending = null;
    }
    sample(time, count, force);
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
    const compact = !!cpu || (adaptive && ratio < 0.8);
    animate(p.s, time, compact);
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
        distant.visible =
          !menu &&
          distance - p.s > (distant.visible ? 23 : 27) * (compact ? 0.58 : 1);
        hull.visible = !distant.visible;
      }
      // A wheel's outer face is hidden behind the tire from the opposite side.
      // Signed distance to the centre plane in the rotated vehicle frame.
      const heading = at.angle + c.yaw;
      const sideView =
        (camera.position.x - at.x) * Math.cos(heading) +
        (camera.position.z - at.z) * Math.sin(heading) -
        lateral * Math.cos(c.yaw);
      for (const { pivot, rim, side } of wheels) {
        pivot.visible = hull.visible;
        rim.visible = menu || !!c.air || side * sideView > 0.86;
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
    sky.style.backgroundPositionX = 50 + 24 * Math.sin(yaw) + "%";
    sky.style.transform =
      "translateY(" + clamp(Math.tan(pitch) * 76, -58, 0) + "vh)";
    if (!reduced) flow(p, r.time, elapsed, menu);
    if (cpu) {
      sample(time, 1, reset);
      cpu.render(scene, camera);
    } else {
      gpu.render(scene, camera);
      pending = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
    }
  };
}
