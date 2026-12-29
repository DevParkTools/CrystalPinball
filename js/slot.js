'use strict';
function spinSlot() {
  if (G.auto || G.rec || G.state !== "play" || fx.slotOn || fx.jackCd > 0 || RUN.done) return;
  fx.slotOn = true; fx.slotT = 1.5; fx.slotTick = 0; fx.slotHold = 0; fx.jackCd = 25;
  const r = Math.random();
  if (r < 0.28) RESULT3[0] = RESULT3[1] = RESULT3[2] = r < 0.05 ? 5 : Math.random() * 5 | 0;
  else if (r < 0.75) { RESULT3[0] = RESULT3[1] = Math.random() * 6 | 0; RESULT3[2] = (RESULT3[0] + 1 + (Math.random() * 5 | 0)) % 6; }
  else { RESULT3[0] = Math.random() * 6 | 0; RESULT3[1] = (RESULT3[0] + 1) % 6; RESULT3[2] = (RESULT3[0] + 3) % 6; }
  slotMsg.textContent = "🎰 행운 슬롯"; slotEl.classList.add("on");
}
function jackpot(text) {
  note(text); G.spawnQ = MAXB - G.count; startFever(); volley(16, 0.08); confetti(0, 4, 0, 300, 14); domConfetti(); flash(0.6); shake(0.4); G.slow = 0.8; G.zoom = 0.07; arpeggio(10, 0); vibrate([100, 40, 100, 40, 300]);
}
function payout() {
  const a = RESULT3[0], trip = a === RESULT3[1] && a === RESULT3[2];
  let msg;
  if (trip) {
    stat("jackpots", 1);
    if (a === 5) { msg = "팝콘 대잔치"; earn(500); jackpot(msg); }
    else if (a === 0) { msg = "🌽 +12"; G.spawnQ += 12; }
    else if (a === 1) { const k = findCrystal(); msg = k < 0 ? "💰 +400" : "🍿 " + COLLECT[k].n; if (k < 0) earn(400); }
    else if (a === 2) { msg = "⭐ +30,000"; addScore(30000); }
    else if (a === 3) { msg = "🔥 강불"; startFever(); G.fever = 18; }
    else { msg = "💰 +300"; earn(300); }
    volley(8, 0.1); domConfetti(); flash(0.35); arpeggio(10, 3); vibrate([60, 30, 120]);
  } else if (a === RESULT3[1]) { msg = "🌽 +3"; G.spawnQ += 3; earn(30); arpeggio(5, 3); }
  else { msg = "+1,000"; addScore(1000); arpeggio(2, 1); }
  slotMsg.textContent = msg;
}
function slotStep(dt) {
  if (!fx.slotOn) return;
  if (fx.slotT > 0) {
    fx.slotT -= dt; fx.slotTick -= dt;
    if (fx.slotTick <= 0) {
      fx.slotTick = 0.07;
      for (let i = 0; i < 3; i++) reels[i].textContent = fx.slotT < 0.9 - i * 0.35 ? SYM[RESULT3[i]] : SYM[Math.random() * 6 | 0];
      tone(900, 0.03, 0.05, "square");
    }
    if (fx.slotT <= 0) { for (let i = 0; i < 3; i++) reels[i].textContent = SYM[RESULT3[i]]; fx.slotHold = 1.3; payout(); }
  } else { fx.slotHold -= dt; if (fx.slotHold <= 0) { fx.slotOn = false; slotEl.classList.remove("on"); } }
}
