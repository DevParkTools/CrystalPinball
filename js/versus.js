"use strict";
const versus = DPMulti.setup({
  game: "CrystalPinball", title: "전자레인지 대결", desc: "60초 동안 팝콘을 튀겨 점수를 겨룹니다. 20만 점마다 상대 팝콘을 두 알씩 식혀 버립니다.",
  rule: "score", time: 60, aiScore: [150000,420000,1000000], aiStep: 50, unit: "", attackEvery: 200000, attackText: "상대가 전자레인지 문을 열었습니다",
  theme: { accent: "#1a9a5a", accentInk: "#ffffff", bg: "#f3ead8", ink: "#2b2320", line: "#2b2320" },
  onPrepare(m) { versusOn(m); audioInit(); SV = blankSave(); G.slot = -1; G.rec = 0; G.paused = false; newRun("time", 0); RUN.time = 0; bestEl.textContent = "⚔️ 1:1 대전"; stageEl.classList.remove("go"); hGoal = -1; },
  onStart() { MP.hold = false; },
  getScore: () => G.score,
  onAttack(n) {
    let left = Math.min(6, n * 2);
    for (const b of balls) { if (!left || G.count < 2) break; if (!b.on) continue; b.on = false; G.count--; left--; burst(b.x, 0.5, -b.y, WHITE, 24, 5, 0.35); }
    if (left) { G.gauge = 0; G.fever = 0; }
    shake(0.4); tone(300, 0.4, 0.2, "sawtooth", 80);
  },
  onEnd(r, m) { aiTune.end(r, m); MP.hold = true; releaseAll(); },
  onExit() { versusOff(); toTitle(); }
});
$("bVersus").onclick = () => versus.open();
