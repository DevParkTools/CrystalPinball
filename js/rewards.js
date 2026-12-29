'use strict';
function modal(html) { modalBox.innerHTML = html; modalEl.classList.remove("hidden"); queueFit(); }
function closeModal() { modalEl.classList.add("hidden"); if (G.state === "lobby") renderLobby(); else if (G.state === "over") resultButtons(); }
function modalButton(label, fn) { const b = el("button", "main", label, fn); modalBox.append(b); queueFit(); return b; }
function prize(big) {
  const r = Math.random();
  if (r < (big ? 0.45 : 0.25)) { const k = findCrystal(); if (k >= 0) return "🍿 " + COLLECT[k].n; }
  if (r < 0.55) { const n = (big ? 500 : 120) + (Math.random() * 10 | 0) * 30; SV.shards += n; return "💰 +" + n; }
  if (r < 0.68) { SV.spins++; return "🎡 룰렛 +1"; }
  if (r < 0.78) { const i = PALS.findIndex((p, k) => !SV.pals.includes(k)); if (i >= 0) { SV.pals.push(i); return "🎨 새로운 맛 · " + PALS[i][0]; } }
  if (r < 0.86) { const i = SKINS.findIndex((p, k) => !SV.skins.includes(k)); if (i >= 0) { SV.skins.push(i); return "🥄 새 주걱 · " + SKINS[i][0]; } }
  const n = big ? 900 : 260; SV.shards += n; return "💰 +" + n;
}
function openChest() {
  if (SV.chests <= 0) return;
  SV.chests--; stat("chests", 1);
  const rare = Math.random() < 0.15, got = prize(rare); persist();
  modal("<div class='chest'>" + (rare ? "👑" : "📦") + "</div><h2>두근두근…</h2>");
  for (let i = 0; i < 6; i++) tone(200 + i * 80, 0.1, 0.12, "square", 0, AC.ctx ? AC.ctx.currentTime + i * 0.14 : 0);
  setTimeout(() => {
    modalBox.innerHTML = "<div class='pop'>" + (rare ? "🌟" : "✨") + "</div><h2>" + got + "</h2>" + (rare ? "<p>황금 상자!</p>" : "");
    domConfetti(); arpeggio(10, rare ? 0 : 3); vibrate([50, 30, 100]);
    if (SV.chests > 0) modalButton("📦 하나 더 (" + SV.chests + ")", openChest);
    modalButton("✓", closeModal);
  }, 950);
}
const WHEEL = [["💰100", () => SV.shards += 100], ["📦+1", () => SV.chests++], ["💰300", () => SV.shards += 300], ["🍿", () => { if (findCrystal() < 0) SV.shards += 400; }], ["💰150", () => SV.shards += 150], ["📦+2", () => SV.chests += 2], ["💰1000", () => SV.shards += 1000], ["🎡+1", () => SV.spins++]];
function openWheel() {
  modal("<h2>🎡 행운 룰렛</h2><div class='wwrap'><em>▼</em><div id='wheel'>" + WHEEL.map((w, i) => "<span style='transform:rotate(" + (i * 45 + 22.5) + "deg)'>" + w[0] + "</span>").join("") + "</div></div><p>남은 횟수 " + SV.spins + "</p>");
  if (SV.spins > 0) {
    const go = modalButton("돌리기", () => {
      go.disabled = true; SV.spins--;
      const r = Math.random(), k = r < 0.04 ? 6 : r < 0.12 ? 3 : r < 0.2 ? 5 : [0, 1, 2, 4, 7][Math.random() * 5 | 0];
      WHEEL[k][1](); persist();
      $("wheel").style.transform = "rotate(" + (360 * 5 - (k * 45 + 22.5)) + "deg)";
      for (let i = 0; i < 18; i++) tone(700, 0.04, 0.08, "square", 0, AC.ctx ? AC.ctx.currentTime + i * i * 0.008 : 0);
      setTimeout(() => { domConfetti(); arpeggio(8, 2); vibrate(80); go.textContent = "🎉 " + WHEEL[k][0]; setTimeout(openWheel, 1100); }, 2800);
    });
  }
  modalButton("✓", closeModal);
}
const ATT = [["💰150", () => SV.shards += 150], ["📦 상자", () => SV.chests++], ["💰300", () => SV.shards += 300], ["🎡 룰렛 2", () => SV.spins += 2], ["💰500", () => SV.shards += 500], ["📦 상자 2", () => SV.chests += 2], ["👑 상자 4 + 🍿", () => { SV.chests += 4; findCrystal(); }]];
function attendance() {
  const k = dayNumber();
  if (SV.att.day === k) return;
  const d = SV.att.n % 7;
  SV.att.day = k; SV.att.n++; SV.spins++; ATT[d][1](); persist();
  modal("<h2>📅 출석 " + SV.att.n + "일</h2><div class='att'>" + ATT.map((a, i) => "<span class='" + (i < d ? "done" : i === d ? "now" : "") + "'><small>" + (i + 1) + "일</small>" + a[0] + "</span>").join("") + "</div><p>무료 룰렛 +1</p>");
  modalButton("받기", closeModal); domConfetti();
}
function claimables() {
  const m = daily(); let n = SV.chests + SV.spins;
  for (let i = 0; i < 3; i++) if (m.v[i] >= missionOf(i)[2] && !m.got[i]) n++;
  return n;
}
function renderGift() {
  const m = daily(), lv = SV.lv;
  const head = row("🏅", "Lv." + (lv + 1) + " " + RANKS[Math.min(RANKS.length - 1, lv / 4 | 0)], SV.xp + " / " + needXp(lv) + " XP", "");
  head.append(el("em", "bar", "<s style='width:" + (SV.xp / needXp(lv) * 100) + "%'></s>"));
  lobbyBody.append(head, row("📦", "보물 상자 × " + SV.chests, "3판마다 1개", SV.chests > 0 ? "열기" : "", openChest, SV.chests > 0), row("🎡", "행운 룰렛 × " + SV.spins, "매일 무료 1회", "열기", openWheel, SV.spins > 0), el("h3", "", "📋 오늘의 미션"));
  for (let i = 0; i < 3; i++) {
    const d = missionOf(i), done = m.v[i] >= d[2];
    const r = row(m.got[i] ? "✅" : "🎯", d[1], m.v[i] + " / " + d[2] + " · 💰200", done && !m.got[i] ? "받기" : "", () => { m.got[i] = 1; SV.shards += 200; if (m.got[0] && m.got[1] && m.got[2] && !m.all) { m.all = 1; SV.chests += 2; note("📦 +2"); } persist(); arpeggio(8, 3); domConfetti(); renderLobby(); }, done && !m.got[i]);
    r.append(el("em", "bar", "<s style='width:" + (m.v[i] / d[2] * 100) + "%'></s>"));
    lobbyBody.append(r);
  }
  lobbyBody.append(el("h3", "", "🚀 첫 5분 여정"));
  JOURNEY.forEach((j, i) => lobbyBody.append(row(i < SV.journey ? "✅" : "🔒", j[1], j[0] + "초 플레이", "", null, i === SV.journey)));
  lobbyBody.append(el("h3", "", "📊 내 기록"), row("👑", "최고 점수", SV.best.toLocaleString(), ""), row("⚡", "최고 연속", "×" + SV.combo, ""), row("🌽", "최다 알", SV.balls + "알", ""), row("⏳", "플레이 시간", (SV.playSec / 60 | 0) + "분", ""));
}

const reviveCost = () => 200;
function canRevive() { return !RUN.win && !fx.revived && G.lives <= 0 && G.slot >= 0 && SV.shards >= reviveCost(); }
function revive() {
  if (!canRevive()) return;
  SV.shards -= reviveCost(); fx.revived = true; persist();
  clearBalls(); G.state = "play"; G.lives = 1; G.relaunch = 0; G.save = 10; RUN.done = false; RUN.shards = 0; RUN.lost++; acc = 0;
  serve(); G.spawnQ = 5; ui(); layout(); volley(8, 0.1); note("💖 부활");
}
function resultButtons() {
  $("revive").classList.toggle("hidden", !canRevive()); $("revive").textContent = "💖 이어하기 💰" + reviveCost();
  $("chestBtn").classList.toggle("hidden", !(SV.chests > 0)); $("chestBtn").textContent = "📦 상자 열기 (" + SV.chests + ")";
}
function fxResult() {
  if (G.slot < 0) return;
  const score = G.score, isNew = score > fx.prevBest && score > 0 && (RUN.mode === "endless" || RUN.mode === "time");
  const gain = 30 + Math.min(300, score / 600 | 0) + (RUN.win ? 60 : 0);
  SV.xp += gain;
  let ups = 0;
  while (SV.xp >= needXp(SV.lv)) { SV.xp -= needXp(SV.lv); SV.lv++; ups++; SV.shards += 100 + SV.lv * 20; SV.chests++; }
  SV.runs++; if (SV.runs % 3 === 0) SV.chests++;
  persist();
  const stars3 = RUN.mode === "story" && RUN.win ? startStars() : 0;
  let h = "<div id='rscore'>0</div>";
  if (stars3) { h += "<div class='rstars'>"; for (let i = 0; i < 3; i++) h += "<i style='animation-delay:" + (0.35 + i * 0.3) + "s' class='" + (i < stars3 ? "on" : "") + "'>★</i>"; h += "</div>"; }
  if (isNew) h += "<div class='badge'>👑 최고 기록</div>";
  if (ups) h += "<div class='badge'>🏅 레벨 " + (SV.lv + 1) + " · 📦 +" + ups + "</div>";
  h += "<div class='bar'><s style='width:" + (SV.xp / needXp(SV.lv) * 100) + "%'></s></div><small>+" + gain + " XP · 다음 레벨까지 " + (needXp(SV.lv) - SV.xp) + "</small>";
  if (!isNew && fx.prevBest > score && score > fx.prevBest * 0.6) h += "<div class='badge'>🔥 기록까지 " + (fx.prevBest - score).toLocaleString() + "점!</div>";
  $("result").insertAdjacentHTML("afterbegin", h);
  fx.roll = 0; fx.rollTo = score; fx.rollMax = 1.1;
  if (RUN.win || isNew || ups) { domConfetti(); volley(10, 0.15); }
  resultButtons(); queueFit();
}
function fxLobby() { fx.slotOn = false; slotEl.classList.remove("on"); if (G.slot >= 0) { daily(); persist(); attendance(); renderLobby(); } }
function fxStart() {
  fx.prevBest = RUN.mode === "time" ? SV.time : SV.best; fx.record = false; fx.revived = false; fx.intro = 1; fx.introN = 0; fx.introT = 0; fx.jackCd = 0; fx.near = 0;
  if (SV.playSec < 60) G.need = 4;
  const d = RUN.def;
  stageEl.innerHTML = RUN.mode === "story" ? "<small>" + WORLDS[d.w].i + " " + (d.w + 1) + "-" + (d.i + 1) + "</small><b>" + d.name + "</b><span>" + goalText() + "</span>" : "<small>조리 준비</small><b>" + (RUN.mode === "rush" ? "😈 방해꾼 러시" : RUN.mode === "daily" ? "📅 오늘의 도전" : RUN.mode === "time" ? "⏱️ 타임어택" : "♾️ 무한 모드") + "</b><span>가열 시작</span>";
  stageEl.classList.remove("go"); void stageEl.offsetWidth; stageEl.classList.add("go");
  fx.tut = SV.playSec < 20 ? 1 : 0; fx.tutT = 1.8;
  if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {});
}
