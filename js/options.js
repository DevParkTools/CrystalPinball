'use strict';
const saveOpt = () => store.set("cp_opt", opt);
CTRL.wrap("tone", 2); CTRL.wrap("noise", 1); CTRL.music("music");
CTRL.seedAudio(!opt.music, false); opt.music = true;
CTRL.ping = () => { audioInit(); tone(880, 0.2, 0.2, "triangle"); };
CTRL.attach("bl", "br", "joy");
DPSettings.setup({
  theme: { bg: "#fff7e6", text: "#3a0d10", accent: "#e0262c", accentText: "#ffffff", line: "#3a0d10", off: "#d9c3b0" },
  onOpen() { releaseAll(); G.paused = true; },
  onClose() { G.paused = false; ui(); },
  rows: [
    ...CTRL.sound(() => opt.sound, v => { opt.sound = v; saveOpt(); audioInit(); if (AC.master) AC.master.gain.value = v ? 0.6 : 0; }),
    optFlag("screen", "화면 흔들림", opt, "shake", saveOpt),
    optFlag("screen", "번쩍임", opt, "flash", saveOpt),
    optFlag("screen", "빛 번짐", opt, "bloom", saveOpt),
    optFlag("screen","특수 효과",GX,"on",GX.save,"그림자, 구름, 속도감 효과입니다. 화면이 끊기면 꺼 주세요"),
    ...CTRL.rows({ size: false, left: false }),
    optFlag("control", "진동", opt, "vibe", saveOpt),
    { tab: "control", type: "note", label: "조작 방법", hint: "화면 왼쪽과 오른쪽 어디를 눌러도 양쪽 채가 움직입니다. 가운데 조이스틱을 밀면 판이 흔들립니다. PC는 ←→, 흔들기는 ↑입니다." },
    optGo("다시 하기", "다시", () => { audioInit(); if (G.auto || G.slot < 0) toTitle(); else retry(); }, () => G.state === "play"),
    optGo("로비로 돌아가기", "나가기", () => { if (G.auto || G.slot < 0) toTitle(); else openLobby(); }, () => G.state === "play"),
    optGo("자동 플레이", "켜고 끄기", () => action("auto")),
    optGo("촬영 모드", "시작", () => action("rec"))
  ]
});
