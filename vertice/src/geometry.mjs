import * as T from "../vendor/three.mjs";
// Each batch shares one material. Surface IDs select paint, glass, lights and paving.
export function batch(parent) {
  const parts = [];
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
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute([...a, ...b, ...c, ...c, ...d, ...a], 3),
    );
    add(g, col, s);
  }
  function finish() {
    const mesh = new T.Mesh(T.mergeGeometries(parts), material);
    parent.add(mesh);
    return mesh;
  }
  return { box, ball, cylinder, quad, add, finish };
}
export const material = new T.ShaderMaterial({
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
 varying vec3 vColor,N,P;
 varying float kind;
 float noise(vec2 a){return fract(52.982*fract(dot(floor(a),vec2(.06711,.005837))));}
 void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);
 if(dot(n,eye)<0.)n=-n;
 vec3 light=normalize(vec3(-.48,.86,.37));
 vec3 r=reflect(-eye,n);
 float sun=max(0.,dot(n,light));
 float glint=pow(max(dot(light,r),0.),52.);
 float rim=pow(1.-max(0.,dot(n,eye)),3.);
 vec3 c=vColor*(vec3(.61,.64,.71)+vec3(.57,.56,.5)*sun);
 if(kind>.5&&kind<2.5){
 vec3 env=mix(vec3(.12,.13,.2),mix(vec3(.95,1.,1.),vec3(.08,.4,.87),clamp(r.y*1.65,0.,1.)),smoothstep(-.08,.06,r.y));
 env+=.39*smoothstep(.955,.983,cos(6.*r.y+sin(8.*r.x)*.27));
 if(kind>1.5){
 float streak=smoothstep(.85,.985,sin(10.*r.x+2.*sin(5.*r.z)));
 c=mix(vColor,env,.33+.33*rim)+vec3(.11,.14,.17)*streak*max(0.,n.y);
 }
 else c=c*(.83+.27*sun)+env*(.12+rim*.61);
 c+=glint*.87;
 }else if(kind>2.5&&kind<3.5)c=vColor*1.19;
 else if(kind>3.5&&kind<4.5){
 float detail=noise(P.xz*vec2(15.,50.))-.5;
 c+=detail*.077+sin(P.x*2.+P.z*1.5)*.009;
 }
 else if(kind>5.5){
 float ripple=sin(P.z*1.25+sin(P.x*1.9)*.41)+sin(P.z*2.21+P.x*.14);
 c+=vec3(.115,.09,.063)*ripple*.27;
 }else if(kind>4.5)c=vColor;
 float distanceToEye=length(cameraPosition-P);
 c=mix(c,vec3(.77,.9,.99),smoothstep(60.,555.,distanceToEye)*.95);
 gl_FragColor=vec4(c,1.);
 }`,
});
export function group(parent) {
  const g = new T.Group();
  parent.add(g);
  return g;
}
