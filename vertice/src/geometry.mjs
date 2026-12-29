import { loadImage } from "./assets.mjs?v=6";
import * as T from "../vendor/three.mjs";
// Each batch shares one material. Surface IDs select paint, glass, lights and paving.
export function batch(parent) {
  const parts = [],
    positions = [],
    colors = [],
    kinds = [];
  function add(
    g,
    color,
    surface = 0,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    g.deleteAttribute("uv");
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (x || y || z) g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3),
      m = new Float32Array(n);
    const tint = new T.Color(color).convertLinearToSRGB();
    for (let i = 0; i < n; i++) tint.toArray(colors, i * 3);
    g.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("surface", new T.Float32BufferAttribute(m.fill(surface), 1));
    parts.push(g);
  }
  function box(col, x, y, z, w, h, l, s = 0, rx = 0, ry = 0, rz = 0) {
    add(new T.BoxGeometry(w, h, l), col, s, x, y, z, rx, ry, rz);
  }
  function ball(col, x, y, z, w, h, l, s = 0, count = 12) {
    add(new T.SphereGeometry(1, count, 8).scale(w, h, l), col, s, x, y, z);
  }
  function cylinder(
    col,
    x,
    y,
    z,
    top,
    bottom,
    h,
    n = 10,
    s = 0,
    rx = 0,
    rz = 0,
  ) {
    add(new T.CylinderGeometry(top, bottom, h, n), col, s, x, y, z, rx, 0, rz);
  }
  function quad(col, a, b, c, d, s = 0) {
    for (const v of [a, b, c, d]) {
      positions.push(v[0], v[1], v[2]);
      colors.push(
        (col >> 16) / 255,
        ((col >> 8) & 255) / 255,
        (col & 255) / 255,
      );
      kinds.push(s);
    }
  }
  function finish() {
    if (positions.length) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      g.setAttribute("surface", new T.Float32BufferAttribute(kinds, 1));
      g.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
      const ids = [];
      for (let i = 0; i < positions.length / 3; i += 4)
        ids.push(i, i + 1, i + 2, i + 2, i + 3, i);
      g.setIndex(ids);
      g.computeVertexNormals();
      parts.push(g);
    }
    const geometry = T.mergeGeometries(parts);
    let flags = 0;
    for (const kind of geometry.attributes.surface.array) flags |= 1 << kind;
    const mesh = new T.Mesh(geometry, shaderFor(flags));
    parent.add(mesh);
    return mesh;
  }
  return {
    box,
    ball,
    cylinder,
    quad,
    add,
    finish,
    populated: () => !!(positions.length || parts.length),
  };
}
export const atlas = { pixels: null };
function texture(path, save = false) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = save ? 1024 : 768;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = save ? "#827e76" : "#6a91b3";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  const pic = new Image();
  loadImage(pic, path, () => {
    ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
    if (save) {
      atlas.pixels = ctx.getImageData(0, 0, 1024, 1024).data;
      // Low-pass the luminance on distant surfaces to prevent texture shimmer.
      atlas.mip = new Uint8Array(256 * 256);
      for (let y = 0; y < 1024; y += 4)
        for (let x = 0; x < 1024; x += 4) {
          let sum = 0;
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 4; i++)
              sum += atlas.pixels[((y + j) * 1024 + x + i) * 4 + 1];
          atlas.mip[(y >> 2) * 256 + (x >> 2)] = sum >> 4;
        }
    } else atlas.sky = ctx.getImageData(0, 0, 768, 768).data;
    map.needsUpdate = true;
  });
  return map;
}
export const uniforms = {
  shade: { value: null },
  terrain: { value: texture("../terrain.webp", true) },
  envMapRoad: { value: texture("../../ruptura/assets/horizons.webp") },
  biome: { value: 0 },
  seconds: { value: 0 },
};
// Keep the inner fragment loop small. Cars never sample the ground atlas,
// and paint reflections are omitted from terrain-only shader programs.
const variants = new Map();
function shaderFor(flags) {
  const variant =
    (flags & 6 ? 1 : 0) | (flags & 16 ? 2 : 0) | (flags & ~63 ? 4 : 0);
  if (variants.has(variant)) return variants.get(variant);
  const material = new T.ShaderMaterial({
    defines: { COAT: variant & 1, PAVEMENT: variant & 2, LAND: variant & 4 },
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 #if PAVEMENT
 attribute vec2 lane;
 varying vec2 roadCoord;
 #endif
 attribute vec3 tint;
 attribute float surface;
 varying vec3 vColor,N,P;
 varying float kind;varying float haze;
 void main(){
 #if PAVEMENT
 roadCoord=lane;
 #endif
 vColor=tint;kind=surface;
 N=normalize(mat3(modelMatrix)*normal);
 vec4 world=modelMatrix*vec4(position,1.0);
 haze=smoothstep(44.,540.,length(cameraPosition-world.xyz))*.95;
 #if !COAT && !LAND
 vec3 normalLit=dot(N,cameraPosition-world.xyz)<0.?-N:N;
 float direct=max(0.,dot(normalLit,normalize(vec3(-.69,.78,.22))));
 if(surface<2.5||surface>3.5)vColor*=vec3(.59,.62,.69)+vec3(.52,.51,.45)*direct;
 #endif
 P=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;
 }`,
    fragmentShader: `
 #if PAVEMENT
 uniform sampler2D shade;
 varying vec2 roadCoord;
 #endif
 uniform sampler2D terrain,envMapRoad;
 uniform float biome,seconds;

 varying vec3 vColor,N,P;
 varying float kind;varying float haze;
 vec3 tile(vec2 pos,vec2 cell){
 vec2 a=abs(fract(pos*.5)*2.-1.);
 return texture2D(terrain,(cell+.012+.976*a)*.5).rgb;
 }

 void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);
 if(dot(n,eye)<0.)n=-n;
 vec3 light=normalize(vec3(-.69,.78,.22));
 #if COAT
 vec3 r=reflect(-eye,n);
 #endif
 float sun=max(0.,dot(n,light));

 float grazing=1.-clamp(dot(n,eye),0.,1.);float rim=grazing*grazing*grazing;
 #if COAT || LAND
 vec3 c=vColor*(vec3(.59,.62,.69)+vec3(.52,.51,.45)*sun);
 #else
 vec3 c=vColor;
 #endif
 #if COAT
 if(kind>.5&&kind<2.5){
 float glint=pow(max(dot(light,r),0.),72.);
 vec2 uv=vec2(.50+atan(r.x,r.z)*.156,(biome+clamp(.75-r.y*.73,.03,.97))/3.);
 vec3 reflected=texture2D(envMapRoad,uv).rgb;
 vec3 env=mix(vec3(.20,.17,.156)+.08*reflected,reflected,smoothstep(-.16,.04,r.y));
 float strip=smoothstep(.92,.995,cos(r.y*16.+r.x*2.));
 float horizon=1.-smoothstep(.012,.077,abs(r.y-.018+.055*sin(8.*r.x)));
 env*=1.-.57*horizon;
 env+=strip*.13;
 if(kind>1.5)c=vColor*.48+env*(.21+.54*rim+.16*max(0.,r.y));
 else{
 float skyBand=smoothstep(-.38,.07,r.y);
 c=c*(.6+.5*sun)+env*(.15+rim*.59)+.13*strip*max(0.,n.y);
 c+=vColor*(.19*skyBand+.23*smoothstep(-.03,.3,n.y));
 float edge=1.-smoothstep(.012,.055,abs(r.y+.22));
 c+=vec3(.18,.17,.16)*edge*max(0.,1.-abs(n.y));
 c*=vec3(1.04,.98,.93);
 c+=vColor*.14*smoothstep(.12,.66,r.y);
 c*=1.-.16*horizon;
 c+=vec3(1.,.91,.78)*pow(max(0.,dot(light,r)),360.)*.74;
 c*=.68+.43*smoothstep(-.48,.4,n.y);
 }
 c+=glint*.94;
 // Shoulder roll-off preserves the hue of sunlit paint.
 vec3 highlight=max(c-.79,vec3(0.));
 c=min(c,vec3(.79))+.25*highlight/(.25+highlight);

 }
 #endif
 if(kind>2.5&&kind<3.5)c=vColor*1.19;
 #if PAVEMENT
 vec4 roadTex=texture2D(shade,roadCoord);
 if(kind>3.5&&kind<4.5){
 c*=.60+roadTex.a;
  c+=vec3(.12,.13,.15)*rim*rim;
 }
 c*=roadTex.rgb;
 #endif
 #if LAND
 if(kind>6.5){
 vec2 face=vec2(P.x*.83+P.z*.68,P.y+.15*P.z);
 face+=vec2(.58,.76)*sin(P.z*.43+P.x*.33+P.y*.17);
 vec2 cell=kind<7.5?vec2(1.,0.):kind<8.5?vec2(0.,1.):vec2(1.);
 vec3 albedo=tile((kind>8.5?P.xz:face)*.047,cell);
 c=mix(c,albedo*(.53+.6*sun),kind>7.5&&biome!=1.?.28:.62)*(.77+.45*tile(face*.137,cell).g);
 if(kind<7.5){
 float strata=sin(1.6*P.y+.27*P.x+.12*P.z+1.4*albedo.g);
 c*=vec3(1.08,.97,.87)*(.94+.12*strata+.15*smoothstep(.82,1.,strata));
 } else if(biome>1.5){
 float ice=smoothstep(.43,.76,abs(n.y)+.42*albedo.r);
 c=mix(c,vec3(.85,.92,1.)*(.63+.55*sun),ice*.79);
 }
 c*=.72+.28*smoothstep(-34.,6.,P.y);
 }else if(kind>5.5){
 float ripple=sin(P.z*1.25+seconds+sin(P.x*1.9)*.41)+sin(P.z*2.21+P.x*.14-seconds);
 float swell=tile(P.xz*vec2(.008,.014)+vec2(seconds*.004,0.),vec2(0.,1.)).g;
 c*=.73+.48*swell;
 c+=vec3(.04,.18,.14)*smoothstep(.38,.69,swell)+vec3(.51,.7,.87)*rim*.62;
 c+=vec3(.14,.145,.11)*ripple*.148+pow(max(0.,ripple*.5),12.)*.19;
 }
 #endif
 if(kind>4.5&&kind<5.5)c=vColor;
 c=mix(c,vec3(.77,.9,.99),haze);

 gl_FragColor=vec4(c,1.);
 }`,
  });
  variants.set(variant, material);
  return material;
}
export function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}

// Local contact patches only shade pixels under cars, instead of testing six
// footprints for every fragment on the entire road and scenery.
export const contactMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  vertexShader: `varying vec2 xy;
 void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 xy;
 void main(){
 float contact=length(max(abs(xy)-vec2(.86,1.93),0.));
 float penumbra=length(max(abs(xy-vec2(.55,-.21))-vec2(.966,2.03),0.));
 gl_FragColor=vec4(.024,.022,.041,.65*(1.-smoothstep(.04,.53,contact))+.34*(1.-smoothstep(.045,.22,penumbra)));
 }`,
});
