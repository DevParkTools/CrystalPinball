'use strict';
const TUT = [() => touchMode ? "👆 화면 왼쪽·오른쪽 터치 = 주걱" : "⌨️ A · D 또는 ← → = 주걱", () => "💥 팝콘통을 맞히면 알이 늘어납니다", () => "🍿 30알이 모이면 전부 터집니다"];
function tutStep(dt) {
  if (!fx.tut) return;
  fx.tutT -= dt;
  if (fx.tutT > 0) return;
  if (fx.tut > TUT.length) { fx.tut = 0; tutEl.classList.remove("on"); return; }
  tutEl.textContent = TUT[fx.tut - 1](); tutEl.classList.add("on"); fx.tut++; fx.tutT = 3;
}
function fxReset() {
  for (let i = 0; i < CN; i++) confData[i * 8 + 7] = 0;
  for (let i = 0; i < 24; i++) works[i].on = false;
  for (let i = 0; i < BN; i++) beamData[i].life = 0;
  boltMesh.count = 0; fx.comboShow = 0; comboEl.className = ""; fx.slotOn = false; slotEl.classList.remove("on"); tutEl.classList.remove("on"); fx.tut = 0; stageEl.classList.remove("go"); fx.intro = 0; fx.introN = 99; nearEl.textContent = ""; edgeEl.className = ""; fx.rollTo = 0; modalEl.classList.add("hidden");
}
function fxStep(dt, real) {
  fxSpace(dt);
  const live = G.state === "play" && !G.paused;
  fx.bolt -= dt;
  if (fx.bolt <= 0) { fx.bolt = 0.07; if (G.fever > 0 && quality < 3) bolts(); else boltMesh.count = 0; }
  if (G.auto && (G.state === "title" || G.state === "play") && !capturing) {
    fx.show -= dt;
    if (fx.show <= 0) { fx.show = G.state === "title" ? 1.4 : G.fever > 0 ? 0.4 : 1.6; firework(0, rand(-4.2, 4.2), rand(-2, 7.5)); if (G.reel && G.count >= 30) confetti(0, 4, 0, 60, 11); }
  }
  if (fx.introN < bumpers.length) {
    fx.introT -= real;
    if (fx.introT <= 0) { fx.introT = 0.09; const b = bumpers[fx.introN++]; if (b.on) { b.hit = 1; shockwave(b.x, b.y, b.col, 3); beam(b.x, b.y, b.col); tone(PENTA[fx.introN % 10], 0.15, 0.1, "sine"); } }
  }
  if (fx.intro > 0) fx.intro = Math.max(0, fx.intro - real * 1.2);
  if (fx.rollTo > 0 && G.state === "over") {
    fx.roll = Math.min(fx.rollMax, fx.roll + real);
    const k = fx.roll / fx.rollMax, e = $("rscore");
    if (e) e.textContent = Math.round(fx.rollTo * (1 - (1 - k) * (1 - k))).toLocaleString();
    if ((fx.roll * 20 & 1) === 0) tone(1200, 0.02, 0.03, "square");
    if (k >= 1) { fx.rollTo = 0; arpeggio(5, 5); }
  }
  if (fx.comboShow > 0) { fx.comboShow -= real; if (fx.comboShow <= 0 || !live) { fx.comboShow = 0; comboEl.className = ""; } }
  const edge = G.state === "play" && !G.rec ? G.count >= 30 ? "max" : G.fever > 0 ? "on" : "" : "";
  if (edgeEl.className !== edge) edgeEl.className = edge;
  if (!live || G.auto || G.slot < 0) return;
  if (fx.jackCd > 0) fx.jackCd -= dt;
  slotStep(real); tutStep(real);
  if (RUN.done) return;
  journeyStep(real);
  if (!fx.record && (RUN.mode === "endless" || RUN.mode === "time") && fx.prevBest > 0 && G.score > fx.prevBest) { fx.record = true; note("👑 최고 기록"); volley(10, 0.12); domConfetti(); arpeggio(10, 2); }
  fx.near -= real;
  if (fx.near <= 0) { fx.near = 0.25; const t = nearText(); if (nearEl.textContent !== t) nearEl.textContent = t; }
}
document.addEventListener("visibilitychange", () => { if (document.hidden && G.state === "play" && !G.auto && !MP.on) { releaseAll(); G.paused = true; ui(); persist(); } });
$("revive").onclick = () => { audioInit(); revive(); };
$("chestBtn").onclick = () => { audioInit(); openChest(); };
$("restart").onclick = () => { audioInit(); if (G.auto || G.slot < 0) toTitle(); else retry(); };
$("full").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
if (!document.documentElement.requestFullscreen) $("full").classList.add("hidden");

window.CP = {
  fx, spinSlot, openChest, openWheel, finishRun,
  RUN, boss, bricks, newRun, openLobby, stageDef, save: () => SV, bricksLeft: () => brickCount,
  G, balls, flippers, camera, fit, opt, manual: false,
  step(sec, quiet) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) update(1 / 60); if (!quiet) draw(); },
  quality: () => quality, shots: () => shotURLs
};
syncOpt();
toTitle();
requestAnimationFrame(loop);
