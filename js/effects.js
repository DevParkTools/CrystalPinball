'use strict';
function instanced(geo, count, mat) {
  const g = geo.clone();
  const attr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3); attr.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aCol", attr);
  const m = new THREE.InstancedMesh(g, mat, count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.col = attr; scene.add(m); return m;
}
const glowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: "attribute vec3 aCol;varying vec3 c;varying vec2 v;void main(){c=aCol;v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
  fragmentShader: "varying vec3 c;varying vec2 v;void main(){float d=length(v);if(d>1.)discard;gl_FragColor=vec4(c,smoothstep(1.,.8,d)*.95);}"
});
const quad = new THREE.PlaneGeometry(1, 1);
const flatMat = (fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: glowMat.vertexShader, fragmentShader: "varying vec3 c;varying vec2 v;void main(){float d=length(v);if(d>1.)discard;" + fs + "}" });
const trailMesh = instanced(quad, MAXB * TRAIL, flatMat("gl_FragColor=vec4(c,.16);"));
const partMesh = instanced(quad, MAXP, glowMat);
const kernelGeo = mold([...kernelShape(BR * 1.12, 0, 1), ...eyePair(.42, BR * .74, 0, .1).map(p => { p[2] = [.06, p[2][1], p[2][0]]; return p; })]);
const popGeo = mold([...corn(BR * 1.12, 0, -.02, 0, 0, .3, 8), ...eyePair(.42, BR * 1.02, 0, .1).map(p => { p[2] = [.06, p[2][1], p[2][0]]; return p; })]);
const ballMesh = instanced(kernelGeo, MAXB, artMat(0xffffff, true)), popMesh = instanced(popGeo, MAXB, artMat(0xffffff, true));
const haloMesh = instanced(quad, MAXB, flatMat("gl_FragColor=vec4(.25,.1,.02,smoothstep(1.,.3,d)*.4);"));
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

const parts = [];
for (let i = 0; i < MAXP; i++) parts.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s: 0.1, r: 1, g: 1, b: 1 });
let partHead = 0, quality = 0;
function burst(x, y, z, col, n, speed, size) {
  n = quality >= 2 ? n >> 2 : n >> 1;
  for (let i = 0; i < n; i++) {
    const p = parts[partHead]; partHead = (partHead + 1) % (quality >= 2 ? 800 : MAXP);
    const a = Math.random() * 6.283, s = speed * (0.3 + Math.random() * 0.9);
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = rand(1, 7);
    p.max = p.life = rand(0.4, 1.1); p.s = size * rand(0.4, 1.1);
    const w = 0;
    p.r = col.r + w; p.g = col.g + w; p.b = col.b + w;
  }
}
const rings = [];
const ringGeo = new THREE.RingGeometry(0.86, 1, 48); ringGeo.rotateX(-Math.PI / 2);
for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(ringGeo, addMat(0xffffff)); m.visible = false; scene.add(m); rings.push({ m, t: 1, size: 1 }); }
let ringHead = 0;
function shockwave(x, y, col, size) {
  const r = rings[ringHead]; ringHead = (ringHead + 1) % rings.length;
  r.t = 0; r.size = size; r.m.position.set(x, 0.2, -y); r.m.material.color.copy(col); r.m.visible = true;
}
let hitHead = 0;
function floorHit(x, y, hue) { hitU[hitHead].set(x, -y, 0, hue); hitHead = (hitHead + 1) % 8; }

const popTex = ["+100", "+500", "+5000", "★"].map(t => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 96;
  const g = c.getContext("2d"); g.font = "900 64px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 9; g.strokeStyle = "#c81e24"; g.strokeText(t, 128, 50); g.fillStyle = "#fff"; g.fillText(t, 128, 50);
  return new THREE.CanvasTexture(c);
});
const pops = [];
for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: popTex[0], transparent: true, depthWrite: false, depthTest: false })); s.visible = false; scene.add(s); pops.push({ s, t: 1 }); }
let popHead = 0, capturing = false;
function popup(x, y, k) {
  if (capturing || G.rec) return;
  const p = pops[popHead]; popHead = (popHead + 1) % pops.length;
  p.t = 0; p.s.material.map = popTex[k]; p.s.position.set(x, 1.4, -y); p.s.scale.set(k === 2 ? 2.6 : 1.5, k === 2 ? 1 : 0.56, 1); p.s.visible = true;
}
