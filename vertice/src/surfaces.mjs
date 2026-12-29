import { loadImage } from "./assets.mjs?v=5";
import * as T from "../vendor/three.mjs";

// Clipped foliage and clear lenses have different depth and light responses.
// Share one texture and one draw call per layer within each section.
function surfaceMaterial(file, leaves) {
  const image = typeof Image === "undefined" ? null : new Image();
  const texture = image
    ? new T.CanvasTexture(document.createElement("canvas"))
    : null;
  const bits = { value: null };
  if (image) {
    texture.flipY = false;
    texture.generateMipmaps = true;
    loadImage(image, file, () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0, 1024, 1024);
      bits.value = ctx.getImageData(0, 0, 1024, 1024).data;
      texture.image = image;
      texture.needsUpdate = true;
    });
  }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sheet: { value: texture } },
    vertexShader: `
    varying vec2 coord;
    varying float haze,light;
    attribute float brightness;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      coord=uv;light=brightness;
      haze=smoothstep(48.,470.,-view.z);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    uniform sampler2D sheet;
    varying vec2 coord;
    varying float haze,light;
    void main(){
      vec4 pixel=texture2D(sheet,coord);
      #ifdef FOLIAGE
       if(pixel.a<.42)discard;
       vec3 color=pixel.rgb*light;
      #else
       vec3 color=pixel.rgb*light+vec3(.013,.019,.028);
       color+=max(color-.6,0.)*.57;
      #endif
      gl_FragColor=vec4(mix(color,vec3(.77,.9,.99),haze),1.);
    }`,
    defines: leaves ? { FOLIAGE: 1 } : {},
  });
  mat.userData.pixels = bits;
  return mat;
}
const foliage = surfaceMaterial("../grove.webp", true);
const fascia = surfaceMaterial("../fascia.webp", false);
export function panels(parent, plants = false) {
  const points = [],
    coords = [],
    brightness = [],
    indices = [];
  function quad(a, b, c, d, x, y, u, v, light = 1) {
    const n = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    coords.push(x, y, u, y, u, v, x, v);
    brightness.push(light, light, light, light);
    indices.push(n, n + 1, n + 2, n + 2, n + 3, n);
  }
  function tree(x, y, z, width, height, cell, angle, light) {
    const [left, top, right, bottom] = [
      [0, 0, 0.53, 0.519],
      [0.546, 0, 1, 0.518],
      [0, 0.536, 0.503, 1],
      [0.511, 0.52, 0.999, 0.999],
    ][cell];
    // Two interleaved planes preserve crown volume when seen from the side.
    for (const rot of [angle, angle + Math.PI * 0.5]) {
      const dx = width * 0.5 * Math.cos(rot),
        dz = width * 0.5 * Math.sin(rot);
      quad(
        [x - dx, y + height, z - dz],
        [x + dx, y + height, z + dz],
        [x + dx, y, z + dz],
        [x - dx, y, z - dz],
        left,
        top,
        right,
        bottom,
        light,
      );
    }
  }
  function finish() {
    if (!indices.length) return;
    const g = new T.BufferGeometry();
    for (const [name, array, size] of [
      ["position", points, 3],
      ["uv", coords, 2],
      ["brightness", brightness, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, size));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, plants ? foliage : fascia);
    mesh.renderOrder = plants ? 4 : 0;
    parent.add(mesh);
    return mesh;
  }
  return { quad, tree, finish };
}
