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
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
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
    for (const v of [a, b, c, c, d, a]) {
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
      g.computeVertexNormals();
      parts.push(g);
    }
    const mesh = new T.Mesh(T.mergeGeometries(parts), material);
    parent.add(mesh);
    return mesh;
  }
  return { box, ball, cylinder, quad, add, finish };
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
  pic.onload = () => {
    ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
    if (save) atlas.pixels = ctx.getImageData(0, 0, 1024, 1024).data;
    map.needsUpdate = true;
  };
  pic.src = new URL(path, import.meta.url);
  return map;
}
export const uniforms = {
  terrain: { value: texture("../terrain.webp", true) },
  envMapRoad: { value: texture("../../ruptura/assets/horizons.webp") },
  biome: { value: 0 },
  seconds: { value: 0 },
  centers: { value: new Float32Array(24) },
};
export const material = new T.ShaderMaterial({
  uniforms,
  side: T.DoubleSide,
  vertexShader: `
 attribute vec3 tint;
 attribute float surface;
 varying vec3 vColor,N,P;
 varying float kind;
 void main(){
 vColor=tint;kind=surface;
 N=normalize(mat3(modelMatrix)*normal);
 vec4 world=modelMatrix*vec4(position,1.0);
 P=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  fragmentShader: `
 uniform sampler2D terrain,envMapRoad;
 uniform float biome,seconds;
 uniform vec4 centers[6];
 varying vec3 vColor,N,P;
 varying float kind;
 vec3 tile(vec2 pos,vec2 cell){
 vec2 a=abs(fract(pos*.5)*2.-1.);
 return texture2D(terrain,(cell+.012+.976*a)*.5).rgb;
 }
 float noise(vec2 a){return fract(52.982*fract(dot(floor(a),vec2(.06711,.005837))));}
 void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);
 if(dot(n,eye)<0.)n=-n;
 vec3 light=normalize(vec3(-.48,.86,.37));
 vec3 r=reflect(-eye,n);
 float sun=max(0.,dot(n,light));
 float glint=pow(max(dot(light,r),0.),72.);
 float rim=pow(1.-max(0.,dot(n,eye)),3.);
 vec3 c=vColor*(vec3(.59,.62,.69)+vec3(.52,.51,.45)*sun);
 float d=length(cameraPosition-P);
 if(kind>.5&&kind<2.5){
 vec2 uv=vec2(.50+atan(r.x,r.z)*.156,(biome+clamp(.75-r.y*.73,.03,.97))/3.);
 vec3 reflected=texture2D(envMapRoad,uv).rgb;
 vec3 env=mix(vec3(.20,.17,.156)+.08*reflected,reflected,smoothstep(-.16,.04,r.y));
 float strip=smoothstep(.89,.99,cos(r.y*16.+r.x*2.));
 env+=strip*.13;
 if(kind>1.5)c=vColor*.58+env*(.24+.53*rim+.20*max(0.,r.y));
 else{
 c=c*(.70+.38*sun)+env*(.13+rim*.6)+.14*strip*max(0.,n.y);
 c*=.78+.27*smoothstep(-.5,.45,n.y);
 }
 c+=glint*.94;
 }else if(kind>2.5&&kind<3.5)c=vColor*1.19;
 else if(kind>3.5&&kind<4.5){
 vec2 p=P.xz*.215;
 vec3 stone=tile(p,vec2(0.));
 float tread=tile(p*.33,vec2(0.)).r;
 float detail=noise(P.xz*vec2(25.,58.))-.5;
 c*=.60+stone.r*.62+tread*.37+detail*.095;
 c+=vec3(.12,.13,.15)*pow(rim,2.);
 }else if(kind>6.5){
 vec2 face=vec2(P.x*.83+P.z*.68,P.y+.15*P.z);
 vec2 cell=kind<7.5?vec2(1.,0.):kind<8.5?vec2(0.,1.):vec2(1.);
 vec3 albedo=tile((kind>8.5?P.xz:face)*.047,cell);
 c=mix(c,albedo*(.53+.6*sun),kind>7.5&&biome!=1.?.28:.62)*(.77+.45*tile(face*.137,cell).g);
 }else if(kind>5.5){
 float ripple=sin(P.z*1.25+seconds+sin(P.x*1.9)*.41)+sin(P.z*2.21+P.x*.14-seconds);
 c+=vec3(.14,.145,.11)*ripple*.24+pow(max(0.,ripple*.5),12.)*.12;
 }else if(kind>4.5)c=vColor;
 if(abs(kind-4.)<.25||kind<.25){
 float shade=0.;
 for(int j=0;j<6;j++){
 vec4 center=centers[j];
 float dy=max(0.,center.y-P.y);
 vec2 q=P.xz-center.xz-vec2(.14,-.1)*min(dy,3.);
 vec2 axis=vec2(cos(center.w),sin(center.w));
 vec2 footprint=vec2(dot(q,axis),dot(q,vec2(axis.y,-axis.x)));
 float k=length(max(abs(footprint)-vec2(.8,1.75),0.));
 shade=max(shade,(1.-smoothstep(.04,.67+min(dy*.05,1.2),k))*(.74-.43*smoothstep(0.,7.,dy)));
 }
 c*=1.-shade;
 }
 c=mix(c,vec3(.77,.9,.99),smoothstep(44.,540.,d)*.95);

 gl_FragColor=vec4(c,1.);
 }`,
});
export function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
