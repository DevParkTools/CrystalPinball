'use strict';
function resetRun() {
  clearBalls();
  Object.assign(G, { paused: false, score: 0, lives: 3, gauge: 0, need: 7, stage: 0, fever: 0, save: 0, showT: 0, showPhase: 0, relaunch: 0, freeze: 0, slow: 0, shake: 0, flash: 0, zoom: 0, combo: 0, comboT: 0, maxBalls: 1, lastBurst: -9 });
  for (const t of targets) t.lit = false;
  RUN.mode = "endless"; RUN.done = false; RUN.def = null; RUN.mods = []; RUN.wide = RUN.shield = RUN.dbl = RUN.slow = RUN.time = RUN.next = 0; G.grav = 1;
  for (const f of flippers) { f.len = FL; f.mesh.scale.x = 1; }
  for (const p of parts) p.life = 0;
  releaseAll(); fxReset();
}
function startAuto(reel) {
  audioInit(); resetRun(); G.state = "play"; G.auto = true; G.reel = reel; G.slot = -1; applyCosmetics(); homeLayout(0);
  if (reel) G.rec = 2;
  bestEl.textContent = "🤖"; ui(); layout();
  if (reel) { showcase(0.001); while (G.spawnQ > 0) { G.spawnQ--; spawnTop(); } }
  caption();
}
function toTitle() {
  resetRun(); G.state = "title"; G.auto = true; G.reel = false; G.rec = 0; applyCosmetics(); homeLayout(0); show("cap", false); ui(); layout();
}
function slotData(i) { return loadSave(i); }
function renderSlots() {
  const list = $("slotList"); list.textContent = "";
  for (let i = 0; i < 3; i++) {
    const d = slotData(i), row = document.createElement("div"), b = document.createElement("button"), del = document.createElement("button");
    row.className = "slot"; b.className = "s"; del.className = "ib"; del.textContent = "🗑"; del.setAttribute("aria-label", "삭제");
    b.innerHTML = "<b>🍿 슬롯 " + (i + 1) + "</b>" + (d.plays ? "👑 " + d.best.toLocaleString() + " · ⭐ " + d.stars.reduce((a, v) => a + (v || 0), 0) + " · 💰 " + d.shards.toLocaleString() : "✨ 새로 시작");
    b.onclick = () => { audioInit(); openLobby(i); };
    let armed = false;
    del.onclick = () => { if (!armed) { armed = true; del.textContent = "❓"; return; } store.del("cp_s" + i); renderSlots(); };
    del.style.visibility = d.plays ? "visible" : "hidden";
    row.append(b, del); list.append(row);
  }
}
let cardURL = "";
function makeCard(shot, score, maxB, line) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const g = c.getContext("2d");
  g.fillStyle = "#f3ead8"; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#e0262c"; for (let i = 0; i < 9; i++) g.fillRect(i * 120, 0, 60, 250);
  const font = 'Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  g.fillStyle = "#fff"; g.beginPath(); g.roundRect(90, 45, 900, 160, 26); g.fill();
  g.textAlign = "center"; g.fillStyle = "#e0262c"; g.font = "900 100px " + font; g.fillText("팝콘 30알 대탈출", 540, 162, 860);
  g.fillStyle = "#231c1a"; g.beginPath(); g.roundRect(60, 280, 960, 690, 46); g.fill();
  g.save(); g.beginPath(); g.roundRect(90, 310, 900, 630, 28); g.clip();
  const k = Math.max(900 / shot.width, 630 / shot.height);
  g.drawImage(shot, 540 - shot.width * k / 2, 625 - shot.height * k / 2, shot.width * k, shot.height * k); g.restore();
  g.fillStyle = "#14201c"; g.beginPath(); g.roundRect(60, 1005, 960, 210, 26); g.fill();
  g.fillStyle = "#5dffb0"; g.font = "900 150px " + font; g.fillText(RUN.mode === "dare" ? RUN.result ? secs(RUN.result) : RUN.peak + " / 30" : score.toLocaleString(), 540, 1165, 900);
  g.fillStyle = "#2b2320"; g.font = "800 48px " + font; g.fillText(line + " · 최대 " + maxB + "알", 540, 1292, 980);
  return c.toDataURL("image/png");
}
function gameOver() {
  G.state = "over"; G.overT = performance.now();
  releaseAll(); show("cap", false);
  const score = G.score, mb = G.maxBalls;
  clearBalls();
  for (let i = 0; i < 16; i++) spawn(rand(-4, 4), rand(-2, 7), 0, 0);
  for (const b of bumpers) if (b.on) { b.hit = 1; burst(b.x, 0.8, -b.y, b.col, 8, 6, 0.35); floorHit(b.x, b.y, b.hue); }
  effects(0.05); draw();
  cardURL = makeCard(canvas, score, mb, RUN.line); $("card").src = cardURL;
  $("result").innerHTML = "<b>" + RUN.line + "</b><br>💰 +" + RUN.earned + (RUN.got.length ? "<br>" + RUN.got.slice(0, 4).join("<br>") + (RUN.got.length > 4 ? "<br>+" + (RUN.got.length - 4) : "") : "");
  $("next").classList.toggle("hidden", !(RUN.mode === "story" && RUN.win && RUN.id < 59));
  const dare = RUN.mode === "dare";
  askEl.innerHTML = "";
  show("send", dare); $("send").textContent = "📨 기록 보내기";
  if (dare) { show("revive", false); show("chestBtn", false); }
  clearBalls(); ui(); arpeggio(5, 4); fxResult();
}
function retry() { if (RUN.lastMode === "dare") { newDare(); return; } audioInit(); newRun(RUN.lastMode, RUN.id); }
async function shareCard() {
  const name = "popcorn-escape.png";
  try {
    const blob = await (await fetch(cardURL)).blob(), file = new File([blob], name, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: RUN.mode === "dare" ? "팝콘 30알 대탈출 " + RUN.line + " " + dareLink() : "팝콘 30알 대탈출 " + G.score.toLocaleString() + "점 " + location.origin + location.pathname }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  download(cardURL, name);
}
function download(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); }
