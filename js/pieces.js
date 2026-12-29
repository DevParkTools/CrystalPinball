'use strict';
const brickMesh = instanced(artGeo("brick"), 64, artMat(0xffffff, true));
brickMesh.material.transparent = false;
const bricks = []; for (let i = 0; i < 64; i++) bricks.push({ on: false, x: 0, y: 0, r: 0.34, hp: 1, hit: 0 });
const BRICK_COL = [0xffdf6a, 0xffb84a, 0xf08a3a, 0xd85a3a, 0xb04a5a, 0x7a4a6a].map(h => new THREE.Color(h));
let brickCount = 0;

const spinners = [], barGeo = new THREE.BoxGeometry(1, 0.35, 0.18);
for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(barGeo, glassMat(0xc88a4a)); m.visible = false; scene.add(m); spinners.push({ on: false, x: 0, y: 0, len: 1.7, w: 2, a: 0, m }); }
const gateGeo = new THREE.TorusGeometry(0.55, 0.09, 8, 36);
function ringObj(col) { const m = new THREE.Mesh(gateGeo, addMat(col)); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); return m; }
const portals = []; for (let i = 0; i < 2; i++) portals.push({ on: false, ax: 0, ay: 0, bx: 0, by: 0, a: ringObj(i ? 0x7dffb0 : 0x41e0ff), b: ringObj(i ? 0xffd45f : 0xff5fd2) });
const holeMat = new THREE.ShaderMaterial({
  uniforms: { uTime }, transparent: true, depthWrite: false,
  vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "uniform float uTime;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float a=atan(v.y,v.x);float s=pow(.5+.5*sin(a*3.+r*14.-uTime*6.),3.);vec3 c=mix(vec3(.12,.03,.01),mix(vec3(.32,.12,.05),vec3(.86,.66,.44),s),smoothstep(.1,.5,r));gl_FragColor=vec4(c,(1.-smoothstep(.6,1.,r))*.95);}"
});
const holes = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), holeMat); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); holes.push({ on: false, x: 0, y: 0, k: 14, m }); }

function emojiTex(ch) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, "#fff"); gr.addColorStop(0.82, "#ffffffee"); gr.addColorStop(0.9, "#e0262c"); gr.addColorStop(0.97, "#e0262c"); gr.addColorStop(1, "#e0262c00");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.font = "70px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(ch, 64, 70);
  return new THREE.CanvasTexture(c);
}
const itemTex = ITEMS.map(t => emojiTex(t.i)), starTex = emojiTex("⭐");
function sprite(tex, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(size, size, 1); s.visible = false; scene.add(s); return s; }
const items = []; for (let i = 0; i < 5; i++) items.push({ on: false, x: 0, y: 0, type: 0, life: 0, s: sprite(itemTex[0], 1.25) });
const stars = []; for (let i = 0; i < 5; i++) stars.push({ on: false, x: 0, y: 0, s: sprite(starTex, 1.2) });

const boss = { on: false, x: 0, y: 4, r: 1.25, hp: 0, max: 1, kind: 0, t: 0, atk: 4, shield: 0, frozen: 0, hit: 0, g: new THREE.Group() };
boss.body = new THREE.Mesh(artGeo("boss"), artMat(0x41e0ff)); boss.body.position.y = 1.1; boss.body.scale.setScalar(1.15);
boss.halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.07, 8, 48), addMat(0xffffff)); boss.halo.position.y = 1;
boss.crown = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.75, 4), glassMat(0xffffff), 8);
for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; dummy.position.set(Math.cos(a) * 1.2, 1.5, Math.sin(a) * 1.2); dummy.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); boss.crown.setMatrixAt(i, dummy.matrix); }
dummy.rotation.set(0, 0, 0);
const bossGeo = [boss.body.geometry, artGeo("kernelBoss")]; boss.crown.visible = false; boss.g.add(boss.body, boss.halo, boss.crown); boss.g.visible = false; scene.add(boss.g);

function setTheme(w) {
  const t = WORLDS[w]; G.world = w;
  bg.material.uniforms.uC1.value.fromArray(t.c1); bg.material.uniforms.uC2.value.fromArray(t.c2);
  floor.material.uniforms.uBase.value.fromArray(t.base); floor.material.uniforms.uHue.value = t.hue;
}
function setBumpers(list, hueBase, move) {
  for (let i = 0; i < bumpers.length; i++) {
    const b = bumpers[i], d = list[i];
    b.on = !!d; b.g.visible = !!d; if (!d) continue;
    b.x = b.bx = d[0]; b.y = d[1]; b.r = d[2]; b.move = i % 2 === 0 ? move : -move; b.hit = 0;
    b.hue = d[3] !== undefined ? d[3] : (hueBase + i * 0.17) % 1;
    b.col.setHSL(b.hue, 0.78, 0.5);
    b.shell.material.uniforms.uCol.value.copy(b.col); b.core.material.color.copy(b.col); b.ring.material.color.copy(b.col);
    b.shell.scale.setScalar(b.r); b.base.scale.setScalar(b.r); b.core.position.y = b.r * 1.75; b.core.scale.setScalar(b.r * 0.3); b.ring.scale.setScalar(b.r * 1.1); b.g.position.set(b.x, 0, -b.y);
  }
}
const HOME = [[0,5.3,0.72,0.0],[-2.2,3.1,0.72,0.99],[2.2,3.1,0.72,0.01],[0,1.2,0.66,0.58],[-3.55,0.3,0.45,0.36],[3.55,0.3,0.45,0.1]];
function addBrick(x, y, hp) {
  for (let i = 0; i < 64; i++) { const b = bricks[i]; if (b.on) continue; b.on = true; b.x = x; b.y = y; b.hp = hp; b.hit = 0; brickCount++; return b; }
  return null;
}
function clearStage() {
  for (const b of bricks) b.on = false; brickCount = 0;
  for (const s of spinners) { s.on = false; s.m.visible = false; }
  for (const p of portals) { p.on = false; p.a.visible = p.b.visible = false; }
  for (const h of holes) { h.on = false; h.m.visible = false; }
  for (const t of items) { t.on = false; t.s.visible = false; }
  for (const t of stars) { t.on = false; t.s.visible = false; }
  boss.on = false; boss.g.visible = false;
}
function setTargets(on) { for (const t of targets) { t.on = on; t.m.visible = on; t.lit = false; } }
function spawnBoss(kind) {
  const d = BOSSES[kind];
  Object.assign(boss, { on: true, kind, hp: d.hp, max: d.hp, x: 0, y: 4, t: 0, atk: 5, shield: 0, frozen: 0, hit: 0, ty: 4 });
  boss.body.geometry = bossGeo[kind === 5 ? 1 : 0]; tmpC.setHex(d.c);
  boss.body.material.uniforms.uCol.value.copy(tmpC); boss.crown.material.uniforms.uCol.value.copy(tmpC); boss.halo.material.color.copy(tmpC);
  boss.g.visible = true; boss.g.position.set(0, 0, -4);
  banner("😈 " + d.n);
}
function applyStage(d) {
  clearStage(); setTheme(d.w);
  setBumpers(d.bumpers, WORLDS[d.w].hue, d.move);
  setTargets(d.targets);
  for (const b of d.bricks) addBrick(b[0], b[1], b[2]);
  d.spinners.forEach((s, i) => { const o = spinners[i]; o.on = true; o.x = s[0]; o.y = s[1]; o.len = s[2]; o.w = s[3]; o.a = i; o.m.visible = true; o.m.position.set(o.x, 0.3, -o.y); o.m.scale.x = o.len; });
  d.portals.forEach((s, i) => { const o = portals[i]; o.on = true; o.ax = s[0]; o.ay = s[1]; o.bx = s[2]; o.by = s[3]; o.a.position.set(o.ax, 0.25, -o.ay); o.b.position.set(o.bx, 0.25, -o.by); o.a.visible = o.b.visible = true; });
  d.holes.forEach((s, i) => { const o = holes[i]; o.on = true; o.x = s[0]; o.y = s[1]; o.k = s[2]; o.m.visible = true; o.m.position.set(o.x, 0.04, -o.y); });
  d.stars.forEach((s, i) => { const o = stars[i]; o.on = true; o.x = s[0]; o.y = s[1]; o.s.visible = true; o.s.position.set(o.x, 0.8, -o.y); });
  if (d.boss >= 0) spawnBoss(d.boss);
}
function homeLayout(w) { clearStage(); setTheme(w); setBumpers(HOME, 0, 0); if (w) for (let i = 0; i < 6; i++) { const b = bumpers[i]; b.hue = (WORLDS[w].hue + i * 0.13) % 1; b.col.setHSL(b.hue, 0.78, 0.5); b.shell.material.uniforms.uCol.value.copy(b.col); b.core.material.color.copy(b.col); b.ring.material.color.copy(b.col); } setTargets(true); }
function applyCosmetics() {
  const pal = PALS[G.auto ? 0 : SV.pal][2];
  for (let i = 0; i < PAL.length; i++) PAL[i].setHex(pal[i]);
  const sk = SKINS[G.auto ? 0 : SV.skin];
  flippers[0].mesh.material.uniforms.uCol.value.setHex(sk[2]); flippers[1].mesh.material.uniforms.uCol.value.setHex(sk[3]);
}
