'use strict';
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { uTime, uFever, uAsp: { value: 1 }, uC1: { value: new THREE.Vector3(0.3, 0.2, 0.14) }, uC2: { value: new THREE.Vector3(0.5, 0.34, 0.2) } }, depthWrite: false, depthTest: false,
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: "uniform float uTime,uFever,uAsp;uniform vec3 uC1,uC2;varying vec2 v;void main(){vec2 u=(v-.5)*vec2(uAsp,1.);float l=exp(-dot(u-vec2(.1,.42),u-vec2(.1,.42))*2.2);vec3 c=mix(uC1,uC2,l);vec2 g=u*26.;g.x+=.5*mod(floor(g.y),2.);float h=length(fract(g)-.5);c*=1.-.32*smoothstep(.27,.22,h);c+=vec3(.5,.2,.02)*uFever*(.5+.06*sin(uTime*3.))*l;gl_FragColor=vec4(c,1.);}"
}));
bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

const hitU = []; for (let i = 0; i < 8; i++) hitU.push(new THREE.Vector4(0, 0, 9, 0));
const outline = new THREE.Shape();
outline.moveTo(-5, -9); outline.lineTo(-5, 5.5); outline.absellipse(0, 5.5, 5, 3.5, Math.PI, 0, true); outline.lineTo(5, -9); outline.closePath();
const floorGeo = new THREE.ShapeGeometry(outline, 32); floorGeo.rotateX(-Math.PI / 2);
const floor = new THREE.Mesh(floorGeo, new THREE.ShaderMaterial({
  uniforms: { uTime, uFever, uHit: { value: hitU }, uBase: { value: new THREE.Vector3(1, .86, .5) }, uHue: { value: 0.55 } },
  vertexShader: "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `uniform float uTime,uFever;uniform vec3 uBase;uniform vec4 uHit[8];varying vec3 w;
void main(){vec2 p=vec2(w.x,-w.z);vec2 q=p-vec2(0.,1.9);float r=length(q),a=atan(q.y,q.x)+uTime*.35;
vec3 c=uBase*(.90+.07*step(.5,fract(p.x*.5)));
float dish=smoothstep(4.62,4.56,r);c=mix(c,mix(uBase,vec3(1.),.42),dish);
float g=smoothstep(.07,.03,abs(r-4.45))+smoothstep(.05,.02,abs(r-3.3))+smoothstep(.05,.02,abs(r-1.7));
float sp=smoothstep(.06,.03,abs(sin(a*1.5))*r)*step(1.7,r)*step(r,4.45);
c=mix(c,uBase*.80,clamp(g+sp,0.,1.)*.75);
c=mix(c,vec3(1.),smoothstep(.10,.0,abs(q.x*.7+q.y*.7-1.2)-.22)*dish*.16);
float ed=min(5.-abs(p.x),1.);c*=.80+.20*smoothstep(0.,.8,ed);
for(int j=0;j<8;j++){float t=uHit[j].z;if(t<1.2){float d=length(w.xz-uHit[j].xy);float ring=exp(-pow((d-t*7.)*2.2,2.))*(1.2-t);c=mix(c,vec3(1.,.98,.86),clamp(ring*.55+exp(-d*1.1)*exp(-t*5.)*.6,0.,.8));}}
c=mix(c,vec3(1.,.55,.14),uFever*(.2+.03*sin(uTime*3.-r*2.)));
gl_FragColor=vec4(c,1.);}`
}));
scene.add(floor);

function glassMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uGlow: { value: 0 }, uTime },
    vertexShader: "varying vec3 n;void main(){vec4 p=vec4(position,1.);vec3 nn=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;\n#endif\nn=mat3(modelMatrix)*nn;gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}",
    fragmentShader: "uniform vec3 uCol;uniform float uGlow;varying vec3 n;void main(){float d=max(dot(normalize(n),normalize(vec3(-.45,.72,.42))),0.);gl_FragColor=vec4(uCol*(.55+.5*d)+uGlow*.3,1.);}"
  });
}
const addMat = color => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });

const segs = [];
function seg(ax, ay, bx, by, type, e) { segs.push({ ax, ay, bx, by, type, e: e || 0.5, glow: 0 }); }
seg(-5, -9.6, -5, 5.5, 0);
for (let i = 0; i < 22; i++) {
  const a = Math.PI - i / 22 * Math.PI, b = Math.PI - (i + 1) / 22 * Math.PI;
  seg(Math.cos(a) * 5, 5.5 + Math.sin(a) * 3.5, Math.cos(b) * 5, 5.5 + Math.sin(b) * 3.5, 0);
}
seg(5, 5.5, 5, -9.6, 0);
for (const m of [-1, 1]) {
  seg(5 * m, -4.2, 2.55 * m, -6.36, 0, 0.3);
  seg(3.7 * m, -3, 2.7 * m, -5, 1);
  seg(3.7 * m, -3, 3.7 * m, -4.4, 0);
  seg(3.7 * m, -4.4, 2.7 * m, -5, 0);
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const wallGlass = new THREE.InstancedMesh(artGeo("rail"), artMat(0x3670c4), segs.length);
const wallNeon = new THREE.InstancedMesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), segs.length);
segs.forEach((s, i) => {
  const dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy);
  dummy.position.set((s.ax + s.bx) / 2, 0.3, -(s.ay + s.by) / 2); dummy.rotation.set(0, Math.atan2(dy, dx), 0); dummy.scale.set(l + 0.08, 1, 1); dummy.updateMatrix(); wallGlass.setMatrixAt(i, dummy.matrix);
  dummy.position.y = 0.63; dummy.scale.set(l + 0.06, 0.06, 0.08); dummy.updateMatrix(); wallNeon.setMatrixAt(i, dummy.matrix);
  s.col = new THREE.Color(s.type === 1 ? 0xffb81a : 0xe0262c);
  wallNeon.setColorAt(i, s.col);
});
scene.add(wallGlass, wallNeon);
dummy.rotation.set(0, 0, 0);
const postAt = new Map();
segs.forEach((s, i) => {
  const arc = i >= 1 && i <= 22;
  if (!arc || i % 4 === 1) postAt.set(s.ax.toFixed(1) + "," + s.ay.toFixed(1), [s.ax, s.ay]);
  if (!arc) postAt.set(s.bx.toFixed(1) + "," + s.by.toFixed(1), [s.bx, s.by]);
});
const posts = new THREE.InstancedMesh(artGeo("post"), artMat(0x5a93d8), postAt.size);
let postN = 0;
for (const p of postAt.values()) { dummy.position.set(p[0], 0, -p[1]); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); posts.setMatrixAt(postN++, dummy.matrix); }
scene.add(posts);

const bumpers = [[0, 5.3, 0.72, 0.52], [-2.2, 3.1, 0.72, 0.99], [2.2, 3.1, 0.72, 0.01], [0, 1.2, 0.66, 0.58], [-3.55, 0.3, 0.45, 0.36], [3.55, 0.3, 0.45, 0.02]].map(a => ({ x: a[0], y: a[1], r: a[2], hue: a[3], on: true, move: 0, bx: a[0], hit: 0, fx: -9, col: new THREE.Color().setHSL(a[3], 0.78, 0.5) }));
const coreGeo = new THREE.OctahedronGeometry(0.5, 0), torusGeo = new THREE.TorusGeometry(1.08, 0.06, 8, 40);
const bumpBaseGeo = artGeo("bumperBase"), bumpGemGeo = artGeo("bumperGem");
for (const b of bumpers) {
  const g = new THREE.Group(); g.position.set(b.x, 0, -b.y);
  b.shell = new THREE.Mesh(bumpGemGeo, artMat(b.col)); b.shell.scale.setScalar(b.r);
  b.base = new THREE.Mesh(bumpBaseGeo, artMat(b.col)); b.base.material.uniforms.uCol = b.shell.material.uniforms.uCol; b.base.scale.setScalar(b.r);
  b.core = new THREE.Mesh(coreGeo, addMat(b.col)); b.core.position.y = b.r * 1.75; b.core.scale.setScalar(b.r * 0.3);
  b.ring = new THREE.Mesh(torusGeo, addMat(b.col)); b.ring.rotation.x = Math.PI / 2; b.ring.position.y = 0.12; b.ring.scale.setScalar(b.r * 1.1);
  g.add(b.base, b.shell, b.core, b.ring); b.core.visible = false; scene.add(g); b.g = g;
}
const targets = [];
const targetGeo = artGeo("target");
for (let i = 0; i < 5; i++) {
  const t = { on: true, x: -2.4 + i * 1.2, y: 7.25 - Math.abs(i - 2) * 0.22, r: 0.25, lit: false, hit: 0 };
  t.m = new THREE.Mesh(targetGeo, artMat(0x8fdcff)); t.m.position.set(t.x, 0.52, -t.y); t.m.scale.setScalar(1.15); scene.add(t.m); targets.push(t);
}

const FL = 2.1;
const flipGeo = artGeo("flipper");
const flippers = [-1, 1].map(m => {
  const f = { m, len: FL, x: 2.6 * m, y: -6.6, a: -0.5, w: 0, wa: 0, on: false, auto: 0 };
  f.mesh = new THREE.Mesh(flipGeo, artMat(m < 0 ? 0x41e0ff : 0xff5fd2));
  f.mesh.position.set(f.x, 0.05, -f.y); scene.add(f.mesh); return f;
});

const sheen = new THREE.Mesh(new THREE.PlaneGeometry(10, 18), new THREE.ShaderMaterial({
  uniforms: { uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "uniform float uTime;varying vec2 v;void main(){float d=v.x*1.4+v.y;float s=exp(-pow((d-mod(uTime*.22,4.)+.6)*7.,2.))*.025+exp(-pow((d-1.5)*14.,2.))*.008;gl_FragColor=vec4(vec3(.6,.8,1.)*s,1.);}"
}));
sheen.rotation.x = -Math.PI / 2; sheen.position.y = 1.5;

const deco = new THREE.InstancedMesh(artGeo("cluster"), artMat(0x35268f), 40);
const decoData = [];
for (let i = 0; i < 40; i++) decoData.push({ x: (i % 2 ? 1 : -1) * rand(6.4, 15), y: rand(-6, 0.4), z: rand(-12, 11), s: rand(0.3, 1.3), v: rand(0.2, 0.9) });
deco.frustumCulled = false; scene.add(deco);
