'use strict';
const goalEl = $("goal"), bossEl = $("boss"), bossBar = $("bbar");
let hGoal = -1, hBoss = -1;
function goalValue() {
  const d = RUN.def;
  if (RUN.mode === "rush") return RUN.rush;
  if (RUN.mode !== "story") return 0;
  return d.goal === "hits" ? Math.min(RUN.hits, d.need) : d.goal === "bricks" ? brickCount : d.goal === "multi" ? G.count : d.goal === "stars" ? RUN.stars : 0;
}
function goalText() {
  const d = RUN.def;
  let t = "";
  if (RUN.mode === "story") t = d.goal === "score" ? "🎯 " + d.need.toLocaleString() + "점" : d.goal === "hits" ? "💥 " + goalValue() + "/" + d.need : d.goal === "bricks" ? "🧈 " + (d.need - brickCount) + "/" + d.need : d.goal === "multi" ? "🌽 " + G.count + "/" + d.need : d.goal === "stars" ? "⭐ " + RUN.stars + "/" + d.need : "😈 " + BOSSES[d.boss].n;
  else if (RUN.mode === "rush") t = "😈 " + Math.min(6, RUN.rush + 1) + "/6";
  if (RUN.time > 0) t += (t ? "  " : "") + "⏱️ " + Math.ceil(RUN.time);
  if (SV.type) t += "  " + TYPES[SV.type].i;
  if (RUN.wide > 0) t += " ↔️";
  if (RUN.shield > 0) t += " 🛡️";
  if (RUN.dbl > 0) t += " ✖️2";
  return t;
}
function secs(t) { return (t / 10).toFixed(1) + "초"; }
function dareBest() { return store.get("cp_dare") || 0; }
function dareTitle() {
  const best = dareBest();
  $("clk").textContent = rival ? secs(rival) : best ? secs(best) : "00:30"; hookEl.textContent = rival ? "친구가 다 터뜨린 시간" : best ? "내 최단 조리 시간" : "문이 열렸습니다. 탈출하세요";
}
function newDare() {
  audioInit(); SV = blankSave(); G.slot = -1; resetRun(); G.state = "play"; G.auto = false; G.reel = false; G.rec = 0;
  Object.assign(RUN, { mode: "dare", lastMode: "dare", id: 0, def: null, time: 60, elapsed: 0, hits: 0, bricks: 0, stars: 0, shards: 0, lost: 0, rush: 0, next: 0, itemT: 1e9, sprint: 0, mark: 0, peak: 1, clock: 0 });
  applyCosmetics(); homeLayout(0); setTargets(false); G.grav = 1; G.need = 30; G.lives = 99;
  serve(); G.save = 0; G.hintT = 3.5; show("hint", true); fx.intro = 1; fx.introN = 0; fx.introT = 0;
  ui(); layout(); banner("30알을 모으세요", true);
}
function dareStep(dt) {
  if (RUN.done) return;
  RUN.sprint += dt;
  if (G.count > RUN.peak) RUN.peak = G.count;
  while (RUN.mark < DARE_MARK.length && G.count >= DARE_MARK[RUN.mark][0]) { banner(DARE_MARK[RUN.mark][1], true); arpeggio(4, RUN.mark + 2); vibrate(30); RUN.mark++; }
  if (G.count >= MAXB) { RUN.peak = MAXB; complete(true); return; }
  if (G.count === 0 && G.spawnQ === 0) serve(), G.save = 0;
}
function dareEnd(win) {
  const t = Math.max(1, Math.round(RUN.sprint * 10)), best = dareBest();
  if (win && (!best || t < best)) store.set("cp_dare", t);
  let line, note2;
  if (!win) { line = "봉지에 남은 최대 " + RUN.peak + "알"; note2 = MAXB - RUN.peak <= 5 ? "딱 " + (MAXB - RUN.peak) + "알이 모자랐습니다" : (MAXB - RUN.peak) + "알 더 터뜨리면 성공"; }
  else {
    line = t < 150 ? "강불 마니아" : t < 250 ? "매점 에이스" : t < 400 ? "정량 조리파" : "약불 신봉자";
    if (rival) note2 = t < rival ? "🏆 친구보다 " + secs(rival - t) + " 빠름" : t === rival ? "🤝 동점" : "친구와 " + secs(t - rival) + " 차이";
    else note2 = !best ? "🎉 첫 기록!" : t < best ? "👑 " + secs(best - t) + " 단축!" : "🔥 최고 기록까지 " + secs(t - best + 1);
  }
  RUN.line = line; RUN.got = [note2]; RUN.earned = 0; RUN.stars3 = 0; RUN.result = win ? t : 0;
  G.maxBalls = RUN.peak;
  gameOver();
  $("result").innerHTML = "<div id='rscore'>" + (win ? secs(t) : RUN.peak + " / 30") + "</div><b>" + line + "</b><br>" + note2;
}
function dareLink() { return location.origin + location.pathname + (RUN.result ? "?c=" + RUN.result : ""); }
async function dareSend() {
  const url = dareLink(), text = RUN.result ? "팝콘 30알 터뜨리는 데 " + secs(RUN.result) + " 걸림" : "팝콘 30알 대탈출";
  try {
    if (navigator.share) { await navigator.share({ text, url }); return; }
    await navigator.clipboard.writeText(text + " " + url); $("send").textContent = "✅ 링크 복사됨";
  } catch (e) { if (e.name !== "AbortError") $("send").textContent = url; }
}
function contentHud() {
  if (RUN.mode === "dare" && !G.auto) {
    const k = Math.floor(RUN.sprint * 10) * 100 + G.count;
    if (k !== hGoal) { hGoal = k; goalEl.textContent = "⏱️ " + (Math.floor(RUN.sprint * 10) / 10).toFixed(1) + "  🌽 " + G.count + "/30"; nearEl.textContent = rival ? "👀 친구 " + secs(rival) : dareBest() ? "👑 " + secs(dareBest()) : ""; }
    return;
  }
  const key = G.auto ? -2 : goalValue() * 100000 + Math.ceil(RUN.time) * 8 + (RUN.wide > 0 ? 4 : 0) + (RUN.shield > 0 ? 2 : 0) + (RUN.dbl > 0 ? 1 : 0);
  if (key !== hGoal) { hGoal = key; goalEl.textContent = G.auto ? "" : goalText(); }
  const hp = boss.on ? Math.ceil(boss.hp / boss.max * 100) : 0;
  if (hp !== hBoss) { hBoss = hp; bossEl.classList.toggle("hidden", !boss.on); bossBar.style.width = hp + "%"; }
}
