'use strict';
const SHOT_STAGE = [-1, 12, 29, -1, 37, 45, 59, 22];
const SHOTS = [
  { n: 6, run: 0.5, fever: 0, pos: [0, 17, 17], look: [0, 0, -2], burst: [0] },
  { n: 30, run: 0.9, fever: 1, pos: [0, 27, 16], look: [0, 0, -0.5], burst: [0, 1, 2, 3] },
  { n: 8, run: 0.6, fever: 0, pos: [-6.5, 7, 3.5], look: [-1.6, 0, -3], burst: [1] },
  { n: 14, run: 0.7, fever: 0, pos: [0, 9, 17], look: [0, 0, 3], burst: [3] },
  { n: 22, run: 0.45, fever: 1, pos: [9, 11, 8], look: [0, 0, -2], burst: [0, 2, 5] },
  { n: 12, run: 1.1, fever: 0, pos: [0, 33, 0.1], look: [0, 0, 0], burst: [4, 5] },
  { n: 30, run: 0.3, fever: 1, pos: [0, 10, 6], look: [0, 0, -3.5], burst: [0, 1, 2] },
  { n: 18, run: 0.8, fever: 0, pos: [-10, 14, 13], look: [0, 0, 0], burst: [0, 3, 4] }
];
let shotURLs = [];
function capture8() {
  audioInit();
  const sound = opt.sound, shk = opt.shake; opt.sound = false; opt.shake = false;
  capturing = true; resetRun(); G.state = "shot"; G.auto = true; ui(); show("title", false); layout();
  camera.clearViewOffset(); camera.aspect = 1; camera.fov = 42; camera.zoom = 1; camera.updateProjectionMatrix();
  shotURLs = [];
  for (let s = 0; s < SHOTS.length; s++) {
    const sh = SHOTS[s];
    resetRun(); G.auto = true;
    if (SHOT_STAGE[s] < 0) homeLayout(s ? 1 : 0); else applyStage(stageDef(SHOT_STAGE[s]));
    for (const p of pops) p.s.visible = false;
    for (const r of rings) r.m.visible = false;
    for (let i = 0; i < 8; i++) hitU[i].z = 9;
    camera.position.set(sh.pos[0], sh.pos[1], sh.pos[2]); camera.lookAt(sh.look[0], sh.look[1], sh.look[2]); camera.updateMatrixWorld();
    for (let i = 0; i < sh.n; i++) spawn(rand(-4, 4), rand(-3, 7), rand(-8, 8), rand(-4, 10));
    const frames = Math.round(sh.run * 60);
    for (let f = 0; f < frames; f++) {
      G.fever = sh.fever ? 5 : 0;
      if (f === frames - 9) for (const k of sh.burst) { const b = bumpers[k]; if (!b.on) continue; b.hit = 1; shockwave(b.x, b.y, b.col, 4); floorHit(b.x, b.y, b.hue); burst(b.x, 0.8, -b.y, b.col, 70, 7, 0.45); }
      autoFlip(STEP * 2); for (let k = 0; k < 2; k++) { for (let j = 0; j < SUB; j++) physics(STEP / SUB); drainCheck(STEP); }
      for (const b of balls) if (b.on) { b.ti = (b.ti + 1) % TRAIL; b.tr[b.ti * 2] = b.x; b.tr[b.ti * 2 + 1] = b.y; b.sq *= 0.86; }
      contentStep(STEP * 2);
      effects(1 / 60);
      if (f === frames - 40) { volley(4, 0.08); confetti(0, 4, 0, 90, 11); }
      if (f === frames - 7) for (const k of sh.burst) if (bumpers[k].on) beam(bumpers[k].x, bumpers[k].y, bumpers[k].col);
      fxStep(1 / 60, 1 / 60);
      mComp.uniforms.flash.value = 0; mComp.uniforms.ab.value = 0;
      if (f > frames - 14) draw();
    }
    shotURLs.push(canvas.toDataURL("image/png"));
  }
  capturing = false; opt.sound = sound; opt.shake = shk;
  toTitle();
  const gal = $("gal"); gal.textContent = "";
  shotURLs.forEach((u, i) => {
    const a = document.createElement("a"), img = document.createElement("img");
    a.href = u; a.download = "popcorn-escape-" + (i + 1) + ".png"; img.src = u; img.alt = String(i + 1); a.append(img); gal.append(a);
    setTimeout(() => download(u, a.download), i * 350);
  });
  show("shots", true); queueFit();
}
