'use strict';
const fx = { intro: 0, introN: 9, introT: 0, comboShow: 0, comboFlip: 0, slotT: 0, slotTick: 0, slotHold: 0, slotOn: false, jackCd: 0, bolt: 0, show: 1, near: 0, tut: 0, tutT: 0, prevBest: 0, record: false, revived: false, level: 0, vib: 0, clock: 0, roll: 0, rollTo: 0, rollMax: 1 };
const comboEl = $("combo"), comboNum = comboEl.firstElementChild, comboWord = comboEl.lastElementChild;
const edgeEl = $("edge"), slotEl = $("slotm"), reels = slotEl.querySelectorAll("i"), slotMsg = slotEl.querySelector("b"), nearEl = $("near"), stageEl = $("stagecard"), tutEl = $("tut"), confEl = $("conf"), modalEl = $("modal"), modalBox = $("modalBox");
const COMBO_TXT = []; for (let i = 0; i < 10000; i++) COMBO_TXT.push("×" + i);
const WORDS = [[100, "전부 튀김"], [75, "봉지 폭발"], [50, "주방 초토화"], [35, "연기 감지"], [20, "타닥타닥"], [10, "잘 튄다"], [3, "연속"]];
const SYM = ["🌽", "🍿", "⭐", "🔥", "💰", "7️⃣"];
const RESULT3 = [0, 0, 0];
for (let i = 0; i < 40; i++) { const s = document.createElement("span"); s.style.cssText = "left:" + (Math.random() * 100) + "%;background:hsl(" + (i * 37 % 360) + ",100%,65%);animation-delay:" + (Math.random() * 0.6) + "s;animation-duration:" + (1.6 + Math.random()) + "s"; confEl.append(s); }
function domConfetti() { confEl.classList.remove("go"); void confEl.offsetWidth; confEl.classList.add("go"); }
function vibrate(p) { if (opt.vibe && !G.auto && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p); }

const CN = 360, confData = new Float32Array(CN * 8);
const confMesh = instanced(new THREE.PlaneGeometry(0.22, 0.13), CN, new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: "attribute vec3 aCol;varying vec3 c;void main(){c=aCol;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
  fragmentShader: "varying vec3 c;void main(){gl_FragColor=vec4(c*1.15,1.);}"
}));
let confHead = 0;
function confetti(x, y, z, n, up) {
  n >>= quality >= 2 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const k = confHead * 8; confHead = (confHead + 1) % CN;
    const a = Math.random() * 6.283, s = rand(1, 6);
    confData[k] = x; confData[k + 1] = y; confData[k + 2] = z; confData[k + 3] = Math.cos(a) * s; confData[k + 4] = rand(up * 0.4, up); confData[k + 5] = Math.sin(a) * s; confData[k + 6] = Math.random() * 6; confData[k + 7] = rand(1.4, 2.6);
  }
}
const works = []; for (let i = 0; i < 24; i++) works.push({ on: false, t: 0, x: 0, y: 0, c: 0 });
function firework(delay, x, y) {
  for (let i = 0; i < 24; i++) { const w = works[i]; if (w.on) continue; w.on = true; w.t = 0.45 + delay; w.x = x; w.y = y; w.c = Math.random() * PAL.length | 0; return; }
}
function volley(n, gap) { for (let i = 0; i < n; i++) firework(i * gap, rand(-4.2, 4.2), rand(-2, 7.5)); }
const BN = 16, beamData = [];
for (let i = 0; i < BN; i++) beamData.push({ life: 0, x: 0, y: 0, r: 1, g: 1, b: 1 });
const beamMesh = instanced(new THREE.CylinderGeometry(0.2, 0.55, 7, 14, 1, true).translate(0, 3.5, 0), BN, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: "attribute vec3 aCol;varying vec3 c;varying float h;void main(){c=aCol;h=position.y/7.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}",
  fragmentShader: "varying vec3 c;varying float h;void main(){gl_FragColor=vec4(1.,.99,.95,(1.-h)*(1.-h)*.45*c.r);}"
}));
let beamHead = 0;
function beam(x, y, col) { const b = beamData[beamHead]; beamHead = (beamHead + 1) % BN; b.life = 0.6; b.x = x; b.y = y; b.r = col.r; b.g = col.g; b.b = col.b; }
const boltMesh = instanced(boxGeo, 48, new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: 0.8, depthWrite: false }));
const onList = new Int8Array(32);
function bolts() {
  let m = 0, n = 0;
  for (let i = 0; i < bumpers.length && m < 32; i++) if (bumpers[i].on) onList[m++] = i;
  if (m > 1) for (let a = 0; a < 4; a++) {
    const p = bumpers[onList[Math.random() * m | 0]], q = bumpers[onList[Math.random() * m | 0]];
    if (p === q) continue;
    let px = p.x, py = p.y;
    for (let s = 1; s <= 8; s++) {
      const x = p.x + (q.x - p.x) * s / 8 + (s < 8 ? rand(-0.35, 0.35) : 0), y = p.y + (q.y - p.y) * s / 8 + (s < 8 ? rand(-0.35, 0.35) : 0);
      const dx = x - px, dy = y - py, len = Math.sqrt(dx * dx + dy * dy);
      dummy.position.set((px + x) / 2, 0.95, -(py + y) / 2); dummy.rotation.set(0, Math.atan2(dy, dx), 0); dummy.scale.set(len, 0.05, 0.05); dummy.updateMatrix(); boltMesh.setMatrixAt(n++, dummy.matrix);
      px = x; py = y;
    }
  }
  dummy.rotation.set(0, 0, 0);
  boltMesh.count = n; boltMesh.instanceMatrix.needsUpdate = true;
}
const SN = 220, starData = new Float32Array(SN * 4);
const skyMesh = instanced(quad, SN, glowMat);
for (let i = 0; i < SN; i++) { starData[i * 4] = rand(-28, 28); starData[i * 4 + 1] = rand(-9, -2); starData[i * 4 + 2] = rand(-32, 24); starData[i * 4 + 3] = rand(0.04, 0.12); skyMesh.col.setXYZ(i, 1, 0.93, 0.76); }

function fxSpace(dt) {
  const warp = G.fever > 0 ? 16 : 1.2, count = quality >= 2 ? SN >> 1 : SN;
  for (let i = 0; i < count; i++) {
    const k = i * 4;
    starData[k + 2] += warp * dt; if (starData[k + 2] > 24) starData[k + 2] = -32;
    const s = starData[k + 3];
    dummy.position.set(starData[k], starData[k + 1], starData[k + 2]); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.set(s, s * (G.fever > 0 ? 7 : 1), 1); dummy.updateMatrix(); skyMesh.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  skyMesh.count = count; skyMesh.instanceMatrix.needsUpdate = true; skyMesh.col.needsUpdate = true;
  let n = 0;
  for (let i = 0; i < CN; i++) {
    const k = i * 8; if (confData[k + 7] <= 0) continue;
    confData[k + 7] -= dt; confData[k + 4] -= 9 * dt; if (confData[k + 4] < -2.2) confData[k + 4] = -2.2;
    confData[k + 3] *= 1 - dt; confData[k + 5] *= 1 - dt;
    confData[k] += confData[k + 3] * dt; confData[k + 1] = Math.max(0.05, confData[k + 1] + confData[k + 4] * dt); confData[k + 2] += confData[k + 5] * dt; confData[k + 6] += dt * 7;
    dummy.position.set(confData[k], confData[k + 1], confData[k + 2]); dummy.rotation.set(confData[k + 6], confData[k + 6] * 0.7, i); dummy.scale.setScalar(Math.min(1, confData[k + 7] * 2)); dummy.updateMatrix(); confMesh.setMatrixAt(n, dummy.matrix);
    const c = PAL[i % PAL.length]; confMesh.col.setXYZ(n, c.r, c.g, c.b); n++;
  }
  dummy.rotation.set(0, 0, 0);
  commit(confMesh, n);
  n = 0;
  for (let i = 0; i < BN; i++) {
    const b = beamData[i]; if (b.life <= 0) continue;
    b.life -= dt; const k = Math.max(0, b.life / 0.6);
    dummy.position.set(b.x, 0, -b.y); dummy.scale.set(0.4 + k, 0.5 + (1 - k) * 0.7, 0.4 + k); dummy.updateMatrix(); beamMesh.setMatrixAt(n, dummy.matrix);
    beamMesh.col.setXYZ(n, k, k, k); n++;
  }
  commit(beamMesh, n);
  for (let i = 0; i < 24; i++) {
    const w = works[i]; if (!w.on) continue;
    w.t -= dt;
    const col = PAL[w.c];
    if (w.t <= 0) {
      w.on = false;
      burst(w.x, 2.5, -w.y, col, 34, 7, 0.36); burst(w.x, 2.5, -w.y, WHITE, 5, 3, 0.25); shockwave(w.x, w.y, col, 3); beam(w.x, w.y, col);
      if (!G.auto) { noise(0.25, 0.12, "bandpass", 2600, 500); tone(PENTA[w.c], 0.2, 0.06, "triangle"); }
    } else if (w.t < 0.45) burst(w.x, 2.5 * (1 - w.t / 0.45), -w.y, col, 1, 0.3, 0.25);
  }
}

function fxCombo() {
  const n = Math.min(9999, G.combo + 1);
  if (n < 3) return;
  let word = "";
  for (let i = 0; i < WORDS.length; i++) if (n >= WORDS[i][0]) { word = WORDS[i][1]; break; }
  if (!G.auto && G.state === "play" && !G.rec) {
    comboNum.textContent = COMBO_TXT[n]; if (comboWord.textContent !== word) comboWord.textContent = word;
    fx.comboShow = 1.3; fx.comboFlip ^= 1; comboEl.className = fx.comboFlip ? "a" : "b"; comboEl.style.color = n >= 50 ? "#ff76d9" : n >= 20 ? "#ffd45f" : "#8ff6ff";
    if (SV.combo < n) SV.combo = n;
    fxMission("combo", n, true);
  }
  if (n === 10 || n === 20 || n === 35 || n === 50 || n === 75 || n === 100 || n % 250 === 0) {
    volley(Math.min(5, n / 10 | 0), 0.1); confetti(0, 2, 0, 50, 9); G.zoom = 0.045; flash(0.2); arpeggio(7, n % 7); vibrate(30);
    if (!G.auto) { earn(n); addScore(n * 100); }
  }
  if (n % 25 === 0) spinSlot();
}
function fxHit(o) { if (G.count < 14 && G.combo % 5 === 4 || G.fever > 0 && Math.random() < 0.08) beam(o.x, o.y, o.col); if (G.combo % 7 === 0) vibrate(8); fxCombo(); }
function fxBrick(o) { G.combo = G.comboT > 0 ? G.combo + 1 : 0; G.comboT = 1.2; if (G.count < 8) beam(o.x, o.y, BRICK_COL[Math.abs(o.x * 2 + o.y | 0) % 6]); fxCombo(); }
function fxFeverStart() { volley(6, 0.12); vibrate([40, 30, 80]); }
function fxBurst30() { volley(7, 0.18); confetti(0, 3, 0, 260, 13); for (const b of bumpers) if (b.on) beam(b.x, b.y, b.col); domConfetti(); vibrate([80, 40, 80, 40, 200]); }
function fxBossDown() { volley(18, 0.1); confetti(boss.x, 2, -boss.y, 240, 12); domConfetti(); vibrate([100, 50, 300]); }
