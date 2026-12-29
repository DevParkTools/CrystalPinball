'use strict';
const lobbyBody = $("lobbyBody");
let tab = "story", world = 0;
function el(tag, cls, html, onclick) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (onclick) e.onclick = onclick; return e; }
function openLobby(slot) {
  if (slot !== undefined) { G.slot = slot; SV = loadSave(slot); world = Math.min(5, unlockedUpTo() / 10 | 0); tab = "story"; }
  resetRun(); G.state = "lobby"; G.auto = false; G.reel = false; G.rec = 0; applyCosmetics(); homeLayout(world); show("cap", false); renderLobby(); ui(); layout(); fxLobby();
}
function unlockedUpTo() { let i = 0; while (i < 59 && SV.stars[i]) i++; return i; }
function buy(cost, fn) { if (SV.shards < cost) { tone(150, 0.2, 0.2, "square"); return; } SV.shards -= cost; fn(); persist(); arpeggio(4, 4); renderLobby(); }
function row(icon, name, desc, label, fn, on) {
  const r = el("div", "card" + (on ? " sel" : ""));
  r.append(el("span", "ic", icon), el("span", "tx", "<b>" + name + "</b><small>" + desc + "</small>"));
  if (label) r.append(el("button", "ib", label, fn));
  return r;
}
function renderLobby() {
  queueFit();
  const top = $("wallet"); top.textContent = "💰 " + SV.shards.toLocaleString() + "   ⭐ " + totalStars() + "/180   🍿 " + SV.col.length + "/48";
  for (const b of document.querySelectorAll("#tabs button")) b.classList.toggle("sel", b.dataset.t === tab);
  lobbyBody.textContent = "";
  $("tabs").firstElementChild.classList.toggle("dot", claimables() > 0);
  if (tab === "gift") renderGift();
  else if (tab === "story") {
    const open = unlockedUpTo(), head = el("div", "whead");
    head.append(el("button", "ib", "◀", () => { world = (world + 5) % 6; homeLayout(world); renderLobby(); }), el("div", "", "<b>" + WORLDS[world].i + " " + WORLDS[world].n + "</b><small>" + WORLDS[world].g + "</small>"), el("button", "ib", "▶", () => { world = (world + 1) % 6; homeLayout(world); renderLobby(); }));
    lobbyBody.append(head);
    const grid = el("div", "grid");
    for (let i = 0; i < 10; i++) {
      const id = world * 10 + i, locked = id > open, st = SV.stars[id] || 0, d = stageDef(id);
      const icon = { score: "👑", hits: "💥", bricks: "🧈", multi: "🌽", stars: "⭐", boss: "😈" }[d.goal];
      const b = el("button", "stage" + (locked ? " lock" : "") + (id === open ? " sel" : ""), "<b>" + (locked ? "🔒" : icon) + " " + (world + 1) + "-" + (i + 1) + "</b><small>" + d.name + "</small><i>" + "★".repeat(st) + "☆".repeat(3 - st) + "</i>", () => { if (!locked) newRun("story", id); });
      grid.append(b);
    }
    lobbyBody.append(grid);
  } else if (tab === "mode") {
    const k = dayNumber();
    lobbyBody.append(
      row("♾️", "무한 모드", "최고 " + SV.best.toLocaleString(), "▶", () => newRun("endless")),
      row("⏱️", "타임어택 90초", "최고 " + SV.time.toLocaleString(), "▶", () => newRun("time")),
      row("😈", "방해꾼 러시", "최고 " + SV.rush + " / 6", "▶", () => newRun("rush")),
      row("📅", "오늘의 도전", "매일 바뀌는 규칙 · " + (SV.daily[k] || 0).toLocaleString(), "▶", () => newRun("daily")));
  } else if (tab === "up") {
    for (const u of UPS) { const lv = SV.up[u.k] || 0; lobbyBody.append(row(u.i, u.n + " Lv." + lv, u.d, lv >= UPMAX ? "MAX" : "💰" + upCost(lv), () => { if (lv < UPMAX) buy(upCost(lv), () => SV.up[u.k] = lv + 1); })); }
  } else if (tab === "shop") {
    lobbyBody.append(el("h3", "", "🌽 시작 알"));
    TYPES.forEach((t, i) => { const own = SV.types.includes(i); lobbyBody.append(row(t.i, t.n, t.d, own ? (SV.type === i ? "✓" : "장착") : "💰" + t.cost, () => { if (own) { SV.type = i; persist(); renderLobby(); } else buy(t.cost, () => { SV.types.push(i); SV.type = i; }); }, SV.type === i)); });
    lobbyBody.append(el("h3", "", "🌈 맛 고르기"));
    PALS.forEach((p, i) => { const own = SV.pals.includes(i); const dots = p[2].slice(0, 5).map(c => "<u style='background:#" + c.toString(16).padStart(6, "0") + "'></u>").join(""); lobbyBody.append(row("🎨", p[0], dots, own ? (SV.pal === i ? "✓" : "장착") : "💰" + p[1], () => { if (own) { SV.pal = i; persist(); applyCosmetics(); renderLobby(); } else buy(p[1], () => { SV.pals.push(i); SV.pal = i; applyCosmetics(); }); }, SV.pal === i)); });
    lobbyBody.append(el("h3", "", "🥄 주걱"));
    SKINS.forEach((p, i) => { const own = SV.skins.includes(i); const dots = [p[2], p[3]].map(c => "<u style='background:#" + c.toString(16).padStart(6, "0") + "'></u>").join(""); lobbyBody.append(row("🥄", p[0], dots, own ? (SV.skin === i ? "✓" : "장착") : "💰" + p[1], () => { if (own) { SV.skin = i; persist(); applyCosmetics(); renderLobby(); } else buy(p[1], () => { SV.skins.push(i); SV.skin = i; applyCosmetics(); }); }, SV.skin === i)); });
  } else if (tab === "ach") {
    achievements(); persist();
    for (const a of STATS) {
      let t = 0; while (t < 5 && SV.ach[a[0] + t]) t++;
      const v = SV.stats[a[0]] || 0, goal = a[3][Math.min(4, t)];
      const r = row(a[1], a[2] + " " + "★".repeat(t) + "☆".repeat(5 - t), Math.min(v, goal).toLocaleString() + " / " + goal.toLocaleString(), "", null, t === 5);
      r.append(el("em", "bar", "<s style='width:" + Math.min(100, v / goal * 100) + "%'></s>"));
      lobbyBody.append(r);
    }
  } else {
    lobbyBody.append(el("h3", "", "🍿 스테이지를 깨면 희귀 팝콘을 발견합니다"));
    let grid;
    COLLECT.forEach((c, i) => { const own = SV.col.includes(i); if (i % 8 === 0) { grid = el("div", "grid col"); lobbyBody.append(grid); } grid.append(el("div", "gem" + (own ? "" : " lock"), "<i style='--h:" + c.h + "'></i><small>" + (own ? c.n : "???") + "</small>")); });
  }
}
for (const b of document.querySelectorAll("#tabs button")) b.onclick = () => { audioInit(); tab = b.dataset.t; page = 0; renderLobby(); };
$("prev").onclick = () => { page--; queueFit(); };
$("more").onclick = () => { page++; queueFit(); };
$("lobbyBack").onclick = () => toTitle();
