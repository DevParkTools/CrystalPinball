'use strict';
function setRec(v) { if (!v && G.auto) { toTitle(); return; } G.rec = v; if (!v) G.reel = false; G.paused = false; if (v) show("cap", false); ui(); layout(); }
function nextRec() {
  if (G.reel) { toTitle(); return; }
  if (G.state === "title") { if (!G.rec) { startAuto(false); setRec(1); } else toTitle(); return; }
  setRec((G.rec + 1) % 3);
}
function action(a) {
  audioInit();
  if (a === "auto") {
    if (G.state === "title") startAuto(false);
    else { G.auto = !G.auto; G.paused = false; if (G.auto) { G.slot = -1; bestEl.textContent = "🤖"; G.showT = 0; G.showPhase = 0; releaseAll(); } else { toTitle(); return; } ui(); }
  } else if (a === "reel") startAuto(true);
  else if (a === "rec") nextRec();
  else if (a === "shot") capture8();
  else if (a === "set" && !MP.on) { G.paused = true; ui(); }
}
for (const el of document.querySelectorAll("[data-a]")) el.onclick = () => action(el.dataset.a);
function syncOpt() {
  for (const el of document.querySelectorAll(".tg")) { el.classList.toggle("on", opt[el.dataset.k]); el.setAttribute("aria-pressed", opt[el.dataset.k]); }
  if (AC.master) AC.master.gain.value = opt.sound ? 0.6 : 0;
}
for (const el of document.querySelectorAll(".tg")) el.onclick = () => { opt[el.dataset.k] = !opt[el.dataset.k]; store.set("cp_opt", opt); audioInit(); syncOpt(); };
$("start").onclick = () => { audioInit(); G.state = "slots"; renderSlots(); ui(); };
$("slotBack").onclick = () => { G.state = "title"; ui(); };
$("gear").onclick = () => { if (MP.on) return; releaseAll(); G.paused = true; ui(); };
$("resume").onclick = () => { G.paused = false; ui(); };
$("home").onclick = () => { if (G.auto || G.slot < 0) toTitle(); else openLobby(); };
$("retry").onclick = retry;
$("dare").onclick = newDare;
$("send").onclick = dareSend;
$("next").onclick = () => { audioInit(); newRun("story", RUN.id + 1); };
$("toTitle").onclick = () => openLobby();
$("share").onclick = shareCard;
$("shotsClose").onclick = () => show("shots", false);

const held = new Map(), keys = new Set();
const bl = $("bl"), br = $("br"), joy = $("joy"), knob = $("knob");
function refresh() {
  let l = keys.has("L"), r = keys.has("R");
  held.forEach(s => { if (s === 0) l = true; else r = true; });
  setFlip(0, l); setFlip(1, r);
}
function setFlip(i, v) {
  const f = flippers[i];
  if (f.on === v) return;
  f.on = v; (i ? br : bl).classList.toggle("on", v);
  if (v) { noise(0.07, 0.22, "bandpass", 1500, 300); tone(120, 0.08, 0.2, "square", 60); if (G.state === "play") show("hint", false); }
}
function releaseAll() { held.clear(); keys.clear(); refresh(); knob.style.transform = ""; joyId = -1; }
const canPlay = () => G.state === "play" && !G.paused && !G.auto;
function press(id, side) { if (!canPlay()) return; held.set(id, side); refresh(); }
function release(e) { if (held.delete(e.pointerId)) refresh(); }
let lastTop = 0;
$("touch").addEventListener("pointerdown", e => {
  e.preventDefault(); audioInit();
  if ((G.rec || G.reel) && e.clientY < window.innerHeight * 0.12) { const n = performance.now(); if (n - lastTop < 400) { lastTop = 0; nextRec(); } else lastTop = n; return; }
  if (e.pointerType === "mouse" && e.button === 2) press(e.pointerId, 1);
  else press(e.pointerId, e.clientX < window.innerWidth / 2 ? 0 : 1);
});
bl.addEventListener("pointerdown", e => { e.preventDefault(); audioInit(); press(e.pointerId, 0); });
br.addEventListener("pointerdown", e => { e.preventDefault(); audioInit(); press(e.pointerId, 1); });
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
window.addEventListener("contextmenu", e => e.preventDefault());
window.addEventListener("touchstart", () => { if (!touchMode) { touchMode = true; layout(); } }, { passive: true });
let joyId = -1, joyX = 0, joyY = 0, joyArmed = true;
function nudge(dx, dy) {
  if (!canPlay() || G.nudgeCd > 0) return;
  G.nudgeCd = 0.9;
  for (const b of balls) if (b.on && b.y > -6) { b.vx += dx * 4.5; b.vy += Math.max(0.35, dy) * 5; }
  shake(0.3); noise(0.2, 0.3, "lowpass", 500, 80);
}
function joyMove(e) {
  if (e.pointerId !== joyId) return;
  let dx = e.clientX - joyX, dy = e.clientY - joyY;
  const d = Math.hypot(dx, dy), k = d > 32 ? 32 / d : 1;
  dx *= k; dy *= k;
  knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  if (d > 24 && joyArmed) { joyArmed = false; nudge(dx / 32, -dy / 32); }
  if (d < 12) joyArmed = true;
}
joy.addEventListener("pointerdown", e => { e.preventDefault(); audioInit(); joyId = e.pointerId; const r = joy.getBoundingClientRect(); joyX = r.left + r.width / 2; joyY = r.top + r.height / 2; joyArmed = true; joy.setPointerCapture(e.pointerId); joyMove(e); });
joy.addEventListener("pointermove", joyMove);
const joyEnd = e => { if (e.pointerId === joyId) { joyId = -1; knob.style.transform = ""; } };
joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);
const KL = ["KeyA", "KeyZ", "ArrowLeft", "ShiftLeft"], KR = ["KeyD", "Slash", "ArrowRight", "ShiftRight"];
window.addEventListener("keydown", e => {
  audioInit();
  if (e.code === "Escape") {
    if (G.rec || G.reel) { if (G.reel) toTitle(); else setRec(0); }
    else if (!$("shots").classList.contains("hidden")) show("shots", false);
    else if (G.state === "slots") { G.state = "title"; ui(); }
    else if (G.state === "lobby") toTitle();
    else if (!MP.on && (G.state === "play" || G.paused)) { releaseAll(); G.paused = !G.paused; ui(); }
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyC" && (G.state === "play" || G.state === "title")) { nextRec(); return; }
  if (G.state === "over" && (e.code === "Enter" || e.code === "Space") && performance.now() - G.overT > 400) { e.preventDefault(); retry(); return; }
  if (!canPlay()) return;
  e.preventDefault();
  if (KL.includes(e.code)) keys.add("L");
  if (KR.includes(e.code)) keys.add("R");
  if (e.code === "Space") { keys.add("L"); keys.add("R"); }
  if (e.code === "ArrowUp" || e.code === "KeyW") nudge(rand(-0.3, 0.3), 1);
  refresh();
});
window.addEventListener("keyup", e => {
  if (KL.includes(e.code)) keys.delete("L");
  if (KR.includes(e.code)) keys.delete("R");
  if (e.code === "Space") { keys.delete("L"); keys.delete("R"); }
  refresh();
});
window.addEventListener("blur", releaseAll);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { releaseAll(); if (G.state === "play" && !G.auto && !MP.on) { G.paused = true; ui(); } if (AC.ctx) AC.ctx.suspend(); }
  else if (AC.ctx) AC.ctx.resume();
});
let padL = false, padR = false, padStart = false, padCount = 0;
window.addEventListener("gamepadconnected", () => padCount++);
window.addEventListener("gamepaddisconnected", () => padCount = Math.max(0, padCount - 1));
function down(p, n) { return !!(p.buttons[n] && p.buttons[n].pressed); }
function gamepad() {
  const list = navigator.getGamepads();
  for (let i = 0; i < list.length; i++) {
    const p = list[i]; if (!p) continue;
    const l = down(p, 4) || down(p, 6) || down(p, 14), r = down(p, 5) || down(p, 7) || down(p, 0), s = down(p, 9);
    if (l !== padL) { padL = l; if (l && canPlay()) keys.add("L"); else keys.delete("L"); refresh(); }
    if (r !== padR) { padR = r; if (r && canPlay()) keys.add("R"); else keys.delete("R"); refresh(); }
    if (s && !padStart) { if (G.state === "over") retry(); else if (G.state === "play" && !MP.on) { G.paused = !G.paused; ui(); } }
    padStart = s;
    if (p.axes[1] < -0.7) nudge(p.axes[0], 1);
    break;
  }
}
