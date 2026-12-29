'use strict';
function commit(mesh, n) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.col.needsUpdate = true; }

let W = 1, H = 1, baseDist = 30, tilt = 0.4;
const fit = [];
for (const p of [[-5.2, 0, 9], [5.2, 0, 9], [-5.2, 0.7, -5.5], [5.2, 0.7, -5.5], [0, 1, -9.2], [-3.6, 0.7, -8.3], [3.6, 0.7, -8.3], [-5.2, 0, -5.5], [5.2, 0, -5.5]]) fit.push(new THREE.Vector3(p[0], p[1], p[2]));
const box = { x0: 0, y0: 0, x1: 0, y1: 0 };
function place(dist) {
  camera.position.set(0, Math.cos(tilt) * dist, Math.sin(tilt) * dist); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
}
function bounds() {
  box.x0 = box.y0 = 1e9; box.x1 = box.y1 = -1e9;
  for (const p of fit) {
    V.copy(p).project(camera);
    const x = (V.x + 1) / 2 * W, y = (1 - V.y) / 2 * H;
    box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
  }
}
function fitCamera(ml, mt, mr, mb) {
  camera.clearViewOffset(); camera.aspect = W / H; camera.zoom = 1;
  const land = W > H * 1.05;
  tilt = land ? 0.8 : 0.38;
  camera.fov = land ? 36 : 42;
  camera.updateProjectionMatrix();
  const aw = Math.max(50, W - ml - mr), ah = Math.max(50, H - mt - mb);
  let lo = 12, hi = 260;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; place(mid); bounds(); if (box.x1 - box.x0 <= aw && box.y1 - box.y0 <= ah) hi = mid; else lo = mid; }
  baseDist = hi; place(hi); bounds();
  camera.setViewOffset(W, H, (box.x0 + box.x1) / 2 - (ml + aw / 2), (box.y0 + box.y1) / 2 - (mt + ah / 2), W, H);
}

let touchMode = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0 && !matchMedia("(pointer:fine)").matches;
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const rec = G.rec, fixed = rec || capturing;
  body.classList.toggle("land", vw > vh);
  body.classList.toggle("touch", touchMode);
  body.classList.toggle("rec", !!rec);
  let cw = vw, ch = vh, pr = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1.25, 1][quality]);
  if (fixed) {
    W = 1080; H = capturing || rec === 1 ? 1080 : 1920; pr = 1;
    const k = Math.min(vw / W, vh / H); cw = W * k; ch = H * k;
  } else { W = vw; H = vh; }
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  canvas.style.width = cw + "px"; canvas.style.height = ch + "px"; canvas.style.left = (vw - cw) / 2 + "px"; canvas.style.top = (vh - ch) / 2 + "px";
  const pw = Math.round(W * pr), ph = Math.round(H * pr);
  const samples = quality === 0 ? 4 : 0;
  if (sceneRT.samples !== samples) { sceneRT.samples = samples; sceneRT.dispose(); }
  sceneRT.setSize(pw, ph);
  const qw = Math.max(4, pw >> 2), qh = Math.max(4, ph >> 2);
  accA.setSize(qw, qh); accB.setSize(qw, qh); q1.setSize(qw, qh); q2.setSize(qw, qh);
  e1.setSize(Math.max(2, qw >> 1), Math.max(2, qh >> 1)); e2.setSize(Math.max(2, qw >> 1), Math.max(2, qh >> 1));
  if (fixed) fitCamera(30, 30, 30, 30);
  else {
    if (G.state === "title" && !$("title").classList.contains("hidden")) { const q = $("win").getBoundingClientRect(); fitCamera(q.left, q.top - q.height * .1, vw - q.right, vh - q.bottom - q.height * .1); baseDist *= vw > vh ? .5 : .56; return; }
    const cs = getComputedStyle($("safe"));
    const st = parseFloat(cs.paddingTop) || 0, sr = parseFloat(cs.paddingRight) || 0, sb = parseFloat(cs.paddingBottom) || 0, sl = parseFloat(cs.paddingLeft) || 0;
    if (vw > vh * 1.05) {
      const side = touchMode ? Math.min(150, vw * 0.19) : Math.min(180, vw * 0.16);
      fitCamera(sl + side, st + 6, sr + side, sb + 6);
    } else {
      const pad = touchMode ? Math.min(145, vh * 0.19) : 14;
      fitCamera(sl + 6, st + Math.min(92, vh * 0.13), sr + 6, sb + pad);
    }
  }
}
window.addEventListener("resize", layout);
window.addEventListener("orientationchange", () => setTimeout(layout, 250));
if (window.visualViewport) window.visualViewport.addEventListener("resize", layout);
