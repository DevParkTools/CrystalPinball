'use strict';
const WORLDS = [
  { n: "버터맛 전자레인지", i: "🧈", c1: [0.3, 0.2, 0.13], c2: [0.62, 0.42, 0.22], base: [1, 0.84, 0.46], hue: 0.0, key: 1, bpm: 112, g: "팝콘통" },
  { n: "꽁꽁 냉동실", i: "❄️", c1: [0.16, 0.26, 0.36], c2: [0.42, 0.62, 0.74], base: [0.7, 0.89, 0.97], hue: 0.55, key: 1.122, bpm: 118, g: "움직이는 팝콘통" },
  { n: "카라멜 공장", i: "🍯", c1: [0.26, 0.12, 0.06], c2: [0.62, 0.32, 0.12], base: [0.93, 0.6, 0.28], hue: 0.07, key: 0.891, bpm: 126, g: "회전 주걱" },
  { n: "치즈 연구소", i: "🧀", c1: [0.34, 0.2, 0.04], c2: [0.72, 0.48, 0.1], base: [1, 0.74, 0.2], hue: 0.12, key: 0.944, bpm: 104, g: "치즈 구멍 통로" },
  { n: "심야 영화관", i: "🎬", c1: [0.16, 0.05, 0.09], c2: [0.42, 0.12, 0.18], base: [0.8, 0.3, 0.32], hue: 0.95, key: 1.059, bpm: 122, g: "콜라 소용돌이" },
  { n: "마감 직전 매점", i: "🕛", c1: [0.1, 0.11, 0.22], c2: [0.28, 0.3, 0.5], base: [0.56, 0.62, 0.86], hue: 0.62, key: 1.189, bpm: 132, g: "환풍기 바람과 전부 다" }
];
const NAMES = [
  ["해동 버튼 오작동", "버터 한 스푼", "회전판 멀미", "문 닫힘 확인", "봉지 입구 막힘", "버터 두 스푼", "삐 소리 임박", "출력 700와트", "버터 한 통", "새까맣게 탄 팝콘"],
  ["얼음 틀 옆자리", "성에 낀 벽", "냉기 샤워", "아이스크림 뒤편", "언 손 언 발", "냉동실 정전", "눈 내리는 선반", "영하 18도", "잊혀진 만두 자리", "3년 묵은 얼음"],
  ["설탕 끓는 냄비", "끈적한 바닥", "이에 붙는 맛", "주걱 회전 구간", "카라멜 폭포", "설탕 과다", "치과 예약", "굳기 5분 전", "솥 바닥 긁기", "카라멜 덩어리"],
  ["치즈 가루 폭풍", "주황색 손가락", "구멍 난 치즈", "치즈 배관", "가루 흡입 주의", "두 배 진한 맛", "리모컨에 묻은 치즈", "냄새 민원", "손 닦을 휴지 없음", "치즈 가루 구름"],
  ["예고편 20분", "앞자리 큰 머리", "콜라 리필", "팔걸이 전쟁", "부스럭 금지", "화장실 갈 타이밍", "옆 사람 스포일러", "3시간짜리 영화", "엔딩 크레딧", "바닥에 쏟은 콜라"],
  ["셔터 반쯤 내림", "마지막 한 봉지", "반값 스티커", "환풍기 최대", "카드 단말기 꺼짐", "청소 시작", "불 꺼진 진열대", "막차 시간", "진짜 마지막 주문", "끝까지 안 터진 알"]
];
const FORMS = [
  [[0,5.3],[-2.2,3.1],[2.2,3.1],[0,1.2]],
  [[-2.6,5],[2.6,5],[0,3],[-2.6,1],[2.6,1]],
  [[0,5.6],[-1.5,4],[1.5,4],[-3,2.4],[3,2.4]],
  [[-3.2,4.6],[-1.1,3.2],[1.1,3.2],[3.2,4.6],[0,0.8]],
  [[0,5],[0,2.8],[0,0.6],[-3,3],[3,3]],
  [[-2,5],[2,5],[-3.4,2],[3.4,2],[-1.2,1],[1.2,1]],
  [[0,4],[-2,4],[2,4],[-1,2],[1,2]],
  [[-3,5.4],[-1,4.2],[1,3],[3,1.8],[-3,1]],
  [[3,5.4],[1,4.2],[-1,3],[-3,1.8],[3,1]],
  [[0,5.6],[-3.2,3.4],[3.2,3.4],[-1.7,0.8],[1.7,0.8],[0,3]],
  [[-1.4,5.2],[1.4,5.2],[-1.4,2.2],[1.4,2.2]],
  [[-3.4,4],[3.4,4],[0,4.8],[0,1.6],[-3.4,0.6],[3.4,0.6]]
];
function brickPattern(k, rows) {
  const out = [];
  const add = (x, y) => { if (Math.abs(x) <= 4.1 && y > -1.4 && y < 6.5) out.push([x, y]); };
  for (let r = 0; r < rows; r++) for (let c = -5; c <= 5; c++) {
    const x = c * 0.82, y = 6.2 - r * 0.82, ac = Math.abs(c);
    if (k === 0) add(x, y);
    else if (k === 1) { if ((r + c + 10) % 2 === 0) add(x, y); }
    else if (k === 2) { if (ac >= r) add(x, y); }
    else if (k === 3) { if (ac + Math.abs(r - 2) <= 3) add(x, y - 1); }
    else if (k === 4) { if (c % 2 === 0) add(x, y - r * 0.1); }
    else if (k === 5) { if (ac === 5 || ac === 2 || r === 0) add(x, y); }
    else if (k === 6) { if (ac <= r + 1) add(x, y - 0.6); }
    else if (k === 7) { if (r % 2 === 0 && ac !== 1) add(x, y); }
    else if (k === 8) { if (ac >= 2) add(x, y - ac * 0.2); }
    else { if (ac === r || ac === r + 3 || r === 3) add(x, y); }
  }
  return out;
}
const GOALS = ["score", "hits", "bricks", "multi", "stars", "bricks", "hits", "score", "bricks", "boss"];
const STAR_POS = [[-3.8,5.8],[3.8,5.8],[0,6.1],[-3.9,-1.2],[3.9,-1.2],[0,-0.6],[-2.2,1.9],[2.2,1.9]];
function stageDef(id) {
  const w = id / 10 | 0, i = id % 10, goal = GOALS[i];
  const d = { id, w, i, name: NAMES[w][i], goal, bumpers: [], bricks: [], spinners: [], portals: [], holes: [], stars: [], wind: 0, boss: -1, targets: false, need: 0, move: 0, par: 60 + w * 8 };
  const form = FORMS[(w * 3 + i * 5) % FORMS.length];
  for (let k = 0; k < form.length; k++) d.bumpers.push([form[k][0], form[k][1], k === 0 ? 0.72 : 0.58]);
  if (goal === "score") { d.need = 6000 + w * 5000 + i * 1000; d.targets = true; }
  if (goal === "hits") { d.need = 20 + w * 8 + i * 3; d.targets = true; }
  if (goal === "multi") { d.need = Math.min(30, 4 + w * 3 + i); d.targets = true; }
  if (goal === "stars") { d.need = 5; for (let k = 0; k < 5; k++) d.stars.push(STAR_POS[(k + w + i) % STAR_POS.length]); }
  if (goal === "bricks") {
    d.bumpers.length = 0; d.bumpers.push([-3.2, 0.3, 0.45], [3.2, 0.3, 0.45]);
    const list = brickPattern((i + w * 3) % 10, Math.min(5, 3 + (w + i >> 2)));
    const hp = 1 + (w >> 1);
    for (let k = 0; k < list.length && k < 56; k++) d.bricks.push([list[k][0], list[k][1], k % 5 === 0 ? hp + 1 : hp]);
    d.need = d.bricks.length; d.par += 30;
  }
  if (goal === "boss") { d.boss = w; d.need = 1; d.bumpers = [[-3.4, 1, 0.5], [3.4, 1, 0.5]]; d.par += 40; }
  if (w === 1 || w === 5) d.move = 0.7 + i * 0.05;
  if (w === 2 || (w === 5 && i % 2 === 0)) { d.spinners.push([-2.2, -1.2, 1.7, 2 + i * 0.12]); if (i > 3) d.spinners.push([2.2, -1.2, 1.7, -2 - i * 0.12]); }
  if (w === 3 || (w === 5 && i % 3 === 0)) { d.portals.push([-4, 2.2, 4, 5.4]); if (i > 5) d.portals.push([4, -0.6, -4, 5.4]); }
  if (w === 4 || (w === 5 && i % 2 === 1)) { d.holes.push([i % 2 ? 1.8 : -1.8, 2.2, 14 + i]); if (i > 6) d.holes.push([i % 2 ? -2.4 : 2.4, 4.6, 12]); }
  if (w === 5) d.wind = 1.5 + i * 0.25;
  return d;
}
const BOSSES = [
  { n: "새까맣게 탄 팝콘", hp: 40, hue: 0.06, c: 0x6a4a38, atk: "wall" },
  { n: "3년 묵은 얼음", hp: 55, hue: 0.53, c: 0x9adcf4, atk: "shield" },
  { n: "카라멜 덩어리", hp: 70, hue: 0.07, c: 0xc8742a, atk: "quake" },
  { n: "치즈 가루 구름", hp: 85, hue: 0.1, c: 0xff9a1a, atk: "warp" },
  { n: "쏟은 콜라", hp: 100, hue: 0.03, c: 0x8a4a30, atk: "pull" },
  { n: "끝까지 안 터진 알", hp: 130, hue: 0.13, c: 0xffb81a, atk: "all" }
];
const TYPES = [
  { n: "생옥수수 알", i: "🌽", d: "기본 알", cost: 0 },
  { n: "청양고추 알", i: "🌶️", d: "버터 관통, 피해 3배", cost: 400 },
  { n: "정전기 알", i: "⚡", d: "주변 버터 연쇄 타격", cost: 600 },
  { n: "냉동 알", i: "❄️", d: "방해꾼과 주걱을 얼림", cost: 700 },
  { n: "세쌍둥이 알", i: "👶", d: "팝콘통에 닿으면 3개로", cost: 900 },
  { n: "황금 알", i: "🪙", d: "팝콘통마다 동전 획득", cost: 1100 },
  { n: "대왕 알", i: "🌕", d: "피해 2배, 범위 타격", cost: 1300 },
  { n: "투명 알", i: "👻", d: "버터를 통과하며 타격", cost: 1600 },
  { n: "탄산 알", i: "🥤", d: "첫 타격에 대폭발", cost: 2000 },
  { n: "꿀 바른 알", i: "🍯", d: "아이템과 별이 달라붙음", cost: 2400 }
];
const TYPE_COL = [null, 0xff7a2a, 0xfff36b, 0x9fe8ff, 0x7dff8a, 0xffc83d, 0xf4f4ff, 0x9a8cff, 0xff3d5f, 0xff4fd8].map(h => h === null ? null : new THREE.Color(h));
const ITEMS = [
  { i: "🌽", n: "옥수수 알 +3" }, { i: "↔️", n: "긴 주걱" }, { i: "🛡️", n: "냄비 뚜껑" }, { i: "🐢", n: "약불" }, { i: "✖️", n: "점수 2배" },
  { i: "🍿", n: "봉지 +1" }, { i: "💰", n: "동전 +60" }, { i: "🧪", n: "맛 바꾸기" }, { i: "🧂", n: "소금 폭격" }, { i: "⏱️", n: "시간 +10초" }
];
const UPS = [
  { k: "pow", i: "💥", n: "튀는 힘", d: "팝콘통 점수 +20%" },
  { k: "save", i: "🛟", n: "떨어짐 방지", d: "보호 시간 +2초" },
  { k: "gauge", i: "🔋", n: "출력 와트", d: "필요 타격 -1" },
  { k: "flip", i: "🥄", n: "주걱 길이", d: "길이 +3%" },
  { k: "start", i: "🌽", n: "시작 알", d: "시작할 때 알 +1" },
  { k: "luck", i: "🍀", n: "행운", d: "아이템이 더 자주 등장" },
  { k: "shard", i: "💰", n: "동전 줍기", d: "획득량 +15%" },
  { k: "dmg", i: "🍴", n: "타격력", d: "버터·방해꾼 피해 +20%" }
];
const UPMAX = 8, upCost = lv => Math.round(120 * Math.pow(lv + 1, 1.55) / 10) * 10;
const PALS = [
  ["버터", 0, [0xffd23a,0xffa02a,0xffe27a,0xff7a6a,0xf7b54a,0x9ad46a,0xffc0a0,0xfff0b0,0xd88a4a,0x8ad0c8]],
  ["딸기", 300, [0xff9ec4,0xffd1e3,0xff6fa8,0xfff0f5,0xffb7d5,0xe58cff,0xff8fb1,0xffc6ff,0xff5c8a,0xffe0ee]],
  ["소다", 300, [0x2ee6ff,0x0aa5ff,0x6bffd8,0x3d6bff,0x9fefff,0x00d1b2,0x57b8ff,0xc4fff5,0x1f8fff,0x7de3ff]],
  ["매운맛", 500, [0xff4a1f,0xff8c1a,0xffc21a,0xff2d55,0xffe566,0xff6a3d,0xd9001c,0xffa64d,0xfff0b3,0xff5500]],
  ["녹차", 500, [0x6bff5e,0xc8ff3d,0x2ee89a,0xa8ffb0,0xfff275,0x3dd65c,0x8affd1,0xd7ff8a,0x17c9a0,0xeaffd0]],
  ["젤리", 800, [0xff6bd6,0x6bd6ff,0xfff36b,0x9d7bff,0x6bffb8,0xff9b6b,0xff5a7a,0x7bf0ff,0xd28bff,0xb8ff6b]],
  ["금박", 1500, [0xffd24a,0xffe89a,0xffb300,0xfff6d5,0xe6a100,0xffcf66,0xfff1a8,0xd99a2b,0xffe066,0xffffff]],
  ["쿠키앤크림", 1500, [0xffffff,0xc9d4ff,0x8b93b8,0xeef2ff,0xaab4d6,0xffffff,0x9aa6cc,0xdfe6ff,0x7f88ad,0xf7f9ff]]
];
const SKINS = [["나무 주걱", 0, 0xe0a058, 0xe0a058], ["민트 주걱", 250, 0x6bd8a8, 0x6bc6e0], ["토마토 주걱", 400, 0xff8c42, 0xe83a3a], ["가지 주걱", 600, 0x8a6bd0, 0x5a7be0], ["금 주걱", 1200, 0xffd24a, 0xffb300], ["은 주걱", 1800, 0xe8eef4, 0xc8d4e0]];
const STATS = [
  ["hits", "💥", "팝콘통 타격", [50, 300, 1500, 6000, 20000]], ["bricks", "🧈", "버터 파괴", [20, 150, 600, 2000, 6000]],
  ["bosses", "😈", "방해꾼 퇴치", [1, 3, 6, 15, 40]], ["items", "🎁", "아이템 획득", [5, 30, 100, 300, 800]],
  ["maxBalls", "🌽", "동시에 띄운 알", [5, 10, 18, 24, 30]], ["best", "👑", "최고 점수", [20000, 100000, 500000, 2000000, 8000000]],
  ["cleared", "🗺️", "스테이지 클리어", [1, 10, 25, 40, 60]], ["stars", "⭐", "별 모으기", [10, 40, 80, 130, 180]],
  ["fevers", "🔥", "강불 발동", [1, 10, 40, 120, 300]], ["bursts", "🌠", "30알 폭발", [1, 5, 20, 60, 150]],
  ["portals", "🌀", "치즈 구멍 통과", [5, 40, 150, 500, 1500]], ["plays", "▶️", "플레이 횟수", [3, 15, 50, 150, 400]],
  ["shards", "💰", "누적 동전", [500, 3000, 12000, 40000, 100000]]
];
const C1 = ["버터", "카라멜", "치즈", "딸기", "민트", "초코", "와사비", "소금"], C2 = ["나비형", "버섯형", "구름형", "왕관형", "하트형", "완전체"];
const COLLECT = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 6; b++) COLLECT.push({ n: C1[a] + " " + C2[b], h: (a * 45 + b * 9) % 360, r: b < 3 ? 1 : b < 5 ? 2 : 3 });
const MODS = [["🪨 눅눅한 날", "grav", 1.35], ["🎈 바삭한 날", "grav", 0.7], ["🤏 짧은 주걱", "len", 0.85], ["💰 동전 2배", "shard", 2], ["🌽 시작 알 5개", "start", 5], ["🎁 아이템 비", "luck", 4]];

function blankSave() { return { best: 0, plays: 0, balls: 0, shards: 0, stars: [], up: {}, types: [0], type: 0, pals: [0], pal: 0, skins: [0], skin: 0, ach: {}, col: [], stats: {}, endless: 0, time: 0, rush: 0, daily: {}, xp: 0, lv: 0, chests: 1, spins: 1, runs: 0, att: { day: 0, n: 0 }, mis: { day: 0 }, journey: 0, playSec: 0, bonusAt: 375, combo: 0 }; }
let SV = blankSave();
function loadSave(i) { return Object.assign(blankSave(), store.get("cp_s" + i, null)); }
function persist() { if (G.slot >= 0) store.set("cp_s" + G.slot, SV); }
function upLv(k) { return G.auto ? 0 : SV.up[k] || 0; }
function totalStars() { let n = 0; for (let i = 0; i < 60; i++) n += SV.stars[i] || 0; return n; }
function clearedCount() { let n = 0; for (let i = 0; i < 60; i++) if (SV.stars[i]) n++; return n; }

const RUN = { mode: "endless", id: 0, def: null, time: 0, elapsed: 0, hits: 0, bricks: 0, stars: 0, shards: 0, lost: 0, rush: 0, itemT: 8, wide: 0, shield: 0, slow: 0, dbl: 0, mods: [], done: false, endT: 0, win: false, got: [] };
