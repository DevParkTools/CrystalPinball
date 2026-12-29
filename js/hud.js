'use strict';
const hud = $("hud"), pads = $("pads"), scoreEl = $("score"), ballsEl = $("balls"), livesEl = $("lives"), gbar = $("gbar"), bestEl = $("best");
let hScore = -1, hBalls = -1, hLives = -1, hGauge = -1;
function hudUpdate() {
  const sc = G.score;
  if (sc !== hScore) { hScore = sc; scoreEl.textContent = sc.toLocaleString(); }
  if (G.count !== hBalls) { hBalls = G.count; ballsEl.textContent = "🌽" + G.count; }
  if (G.lives !== hLives) { hLives = G.lives; livesEl.textContent = G.auto ? "🤖" : G.lives >= 99 ? "🍿∞" : "🍿".repeat(Math.max(0, G.lives)); }
  contentHud();
  const g = RUN.mode === "dare" && !G.auto ? Math.round(G.count / MAXB * 100) : G.fever > 0 ? Math.round(G.fever * 10) : Math.round(G.gauge / G.need * 100);
  if (g !== hGauge) { hGauge = g; gbar.style.transform = "scaleX(" + Math.min(1, g / 100) + ")"; }
}
const DARE_MARK = [[10, "10알 터짐"], [20, "20알 터짐"], [25, "5알 남음"], [29, "딱 한 알 남음"]];
const askEl = $("ask"), hookEl = $("hook");
const rival = Math.max(0, Math.min(600, parseInt(new URLSearchParams(location.search).get("c"), 10) || 0));
function show(id, v) { $(id).classList.toggle("hidden", !v); }
const FITS = ["slots", "over", "shots", "lobby", "modal"].map(id => $(id));
let fitReq = 0, page = 0;
function queueFit() { if (!fitReq) fitReq = requestAnimationFrame(fitScreens); }
function room(ov) { const c = getComputedStyle(ov); return ov.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom); }
function paginate(h) {
  const body = $("lobbyBody"), box = body.parentElement, list = Array.from(body.children), pager = $("pager");
  for (const e of list) e.classList.add("hidden");
  pager.classList.remove("hidden");
  const free = h - (box.offsetHeight - body.offsetHeight);
  const pages = [[]];
  for (let i = 0; i < list.length; i++) {
    let cur = pages[pages.length - 1];
    cur.push(list[i]); list[i].classList.remove("hidden");
    if (body.offsetHeight <= free || cur.length === 1 || (cur.length === 2 && cur[0].classList.contains("whead"))) continue;
    cur.pop();
    const head = cur.length > 1 && cur[cur.length - 1].tagName === "H3" ? cur.pop() : null;
    for (const e of cur) e.classList.add("hidden");
    if (head) head.classList.add("hidden");
    list[i].classList.add("hidden");
    cur = head ? [head] : [];
    cur.push(list[i]); pages.push(cur);
    for (const e of cur) e.classList.remove("hidden");
  }
  page = Math.max(0, Math.min(page, pages.length - 1));
  for (const e of list) e.classList.add("hidden");
  for (const e of pages[page]) e.classList.remove("hidden");
  pager.classList.toggle("hidden", pages.length < 2);
  pager.children[1].textContent = (page + 1) + " / " + pages.length;
}
function fitScreens() {
  fitReq = 0;
  for (const ov of FITS) {
    if (ov.classList.contains("hidden")) continue;
    const box = ov.firstElementChild;
    box.style.scale = "";
    const h = room(ov);
    if (ov.id === "lobby") paginate(h);
    const tall = box.offsetHeight;
    if (tall > h) box.style.scale = String(h / tall);
  }
}
addEventListener("resize", queueFit);
addEventListener("orientationchange", queueFit);
function ui() {
  const clean = !!G.rec || G.reel;
  const play = G.state === "play";
  document.body.classList.toggle("dare", play && !G.auto && RUN.mode === "dare");
  if (G.state === "title") dareTitle();
  show("title", G.state === "title" && !clean);
  show("slots", G.state === "slots");
  show("lobby", G.state === "lobby");
  show("over", G.state === "over");
  if (G.paused) DPSettings.open(); else DPSettings.close();
  show("hud", play && !clean);
  show("pads", play && !clean);
  if (G.paused) show("cap", false);
  if (!play) { show("hint", false); }
  if (clean) { show("hint", false); bigEl.classList.remove("go"); }
  if (G.rec && !G.reel) show("cap", false);
  hScore = hBalls = hLives = hGauge = hBoss = hGoal = -1;
  queueFit();
}
function caption() { if (G.rec && !G.reel) return;  }
