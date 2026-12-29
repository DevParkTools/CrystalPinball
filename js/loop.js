'use strict';
let last = performance.now(), acc = 0, frameSum = 0, frameN = 0, slowRuns = 0;
function update(real) {
  if (padCount) gamepad();
  if (G.paused || MP.hold) return;
  let scale = 1;
  if (G.freeze > 0) { G.freeze -= real; scale = 0; }
  else if (G.slow > 0) { G.slow -= real; scale = 0.32; }
  else if (RUN.slow > 0) scale = 0.6;
  if (G.state !== "over") {
    acc += real * scale;
    let n = 0;
    while (acc >= STEP && n < 6) { simulate(STEP); acc -= STEP; n++; }
    if (n === 6) acc = 0;
  }
  effects(real * (scale || 0.1));
  fxStep(real * (scale || 0.1), real);
  if (G.capT > 0) { G.capT -= real; if (G.capT <= 0) show("cap", false); }
  if (G.hintT > 0) { G.hintT -= real; if (G.hintT <= 0) show("hint", false); }
  G.shake = Math.max(0, G.shake - real * 1.4);
  G.flash = opt.flash ? Math.max(0, G.flash - real * 2.4) : 0;
  G.zoom = Math.max(0, G.zoom - real * 0.09);
  if (G.state === "title") {
    const a = Math.sin(uTime.value * 0.18) * 0.3;
    camera.position.set(Math.sin(a) * baseDist * 0.6, Math.cos(tilt) * baseDist * 0.86, Math.sin(tilt) * baseDist + 3);
    camera.lookAt(0, 0, -3.2);
  } else {
    const s = opt.shake ? G.shake : 0;
    camera.position.set((Math.random() - 0.5) * s, Math.cos(tilt) * baseDist, Math.sin(tilt) * baseDist + (Math.random() - 0.5) * s);
    camera.rotation.set(tilt - Math.PI / 2, 0, 0);
  }
  const zoom = (1 + G.zoom) * (1 - fx.intro * fx.intro * 0.3);
  if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
  mComp.uniforms.flash.value = G.flash;
  mComp.uniforms.ab.value = 0;
  hudUpdate();
}
function loop(now) {
  requestAnimationFrame(loop);
  if (window.CP.manual) return;
  const raw = (now - last) / 1000; last = now;
  const real = Math.min(0.05, Math.max(0, raw));
  update(real); draw();
  if (raw < 0.2 && !document.hidden) { frameSum += raw; frameN++; }
  if (frameN >= 90) {
    slowRuns = frameSum / frameN > 0.0205 ? slowRuns + 1 : 0;
    frameSum = 0; frameN = 0;
    if (slowRuns >= 2 && quality < 3) { quality++; slowRuns = 0; layout(); }
  }
}
