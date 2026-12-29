'use strict';
const JOURNEY = [[10, "🎁 첫 선물 · 알 +6", () => { G.spawnQ += 6; earn(60); }], [30, "🎰 행운 슬롯", () => { fx.jackCd = 0; spinSlot(); }], [65, "💥 웰컴 잭팟 · 30알", () => jackpot("💥 웰컴 잭팟")], [120, "📦 보물 상자 +1", () => { SV.chests++; volley(6, 0.15); }], [190, "✖️2 버터 타임", () => { RUN.dbl = 30; volley(10, 0.2); startFever(); }], [300, "👑 5분 보상 · 황금 상자 +3", () => { SV.chests += 3; SV.spins += 2; jackpot("👑 5분 돌파"); }]];
function journeyStep(dt) {
  SV.playSec += dt;
  const j = JOURNEY[SV.journey];
  if (j && SV.playSec >= j[0]) {
    SV.journey++; j[2](); note(j[1]); arpeggio(8, 2); persist();
  } else if (!j && SV.playSec >= SV.bonusAt) { SV.bonusAt = SV.playSec + 75; fx.jackCd = 0; spinSlot(); }
}
function nearText() {
  const j = JOURNEY[SV.journey];
  if (j) return "🎁 " + Math.max(1, Math.ceil(j[0] - SV.playSec)) + "초";
  if ((RUN.mode === "endless" || RUN.mode === "time") && !fx.record && fx.prevBest) return "👑 -" + Math.max(0, fx.prevBest - G.score).toLocaleString();
  return "🎰 " + Math.max(1, Math.ceil(SV.bonusAt - SV.playSec)) + "초";
}

const MISSIONS = [["hits", "팝콘통 맞히기", 200], ["bricks", "버터 부수기", 60], ["combo", "연속 달성", 100], ["plays", "게임 하기", 4], ["fevers", "강불 터뜨리기", 3], ["items", "아이템 먹기", 8], ["jackpots", "슬롯 3개 맞추기", 1], ["bursts", "30알 터뜨리기", 1]];
const RANKS = ["생옥수수", "반쯤 터진 알", "봉지 견습생", "버터 담당", "튀김 고수", "매점 직원", "영화관 점장", "팝콘 장인", "전설의 나비형"];
const needXp = lv => 120 + lv * 60;
function daily() {
  const k = dayNumber();
  if (SV.mis.day !== k) SV.mis = { day: k, v: [0, 0, 0], got: [0, 0, 0], all: 0 };
  return SV.mis;
}
function missionOf(i) { return MISSIONS[(dayNumber() * 3 + i * 3) % MISSIONS.length]; }
function fxMission(kind, n, max) {
  if (G.auto || G.slot < 0) return;
  const m = daily();
  for (let i = 0; i < 3; i++) {
    const d = missionOf(i); if (d[0] !== kind || m.v[i] >= d[2]) continue;
    m.v[i] = Math.min(d[2], max ? Math.max(m.v[i], n) : m.v[i] + n);
    if (m.v[i] >= d[2] && G.state === "play") { note("✅ 미션 · " + d[1]); arpeggio(6, 4); }
  }
}
