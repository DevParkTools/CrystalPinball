'use strict';
let brickShown = -1;
function contentEffects(dt) {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const o = bricks[i]; if (!o.on) continue;
    o.hit = Math.max(0, o.hit - dt * 6);
    const s = 1 + Math.sin(o.hit * 9) * o.hit * 0.3;
    dummy.position.set(o.x, 0.02, -o.y); dummy.rotation.set(0, i, 0); dummy.scale.set(s * 1.05, 1.1 / s, s * 1.05); dummy.updateMatrix(); brickMesh.setMatrixAt(n, dummy.matrix);
    const c = BRICK_COL[Math.min(5, Math.max(0, Math.ceil(o.hp) - 1))];
    brickMesh.col.setXYZ(n, c.r, c.g, c.b); n++;
  }
  dummy.rotation.set(0, 0, 0);
  commit(brickMesh, n);
  for (const s of spinners) if (s.on) s.m.rotation.y = s.a;
  for (let i = 0; i < 2; i++) { const p = portals[i]; if (p.on) { const k = 1 + Math.sin(uTime.value * 5 + i) * 0.12; p.a.scale.setScalar(k); p.b.scale.setScalar(2 - k); } }
  if (boss.on) {
    boss.hit = Math.max(0, boss.hit - dt * 4);
    const k = 1 + Math.sin(boss.hit * 14) * boss.hit * 0.2;
    boss.g.position.set(boss.x, Math.sin(uTime.value * 2) * 0.15, -boss.y); boss.g.scale.set(k, 2 - k, k);
    boss.body.rotation.y = Math.sin(uTime.value * 0.9) * 0.35; boss.body.rotation.x = -0.6 + Math.sin(uTime.value * 1.7) * 0.08; boss.crown.rotation.y += dt;
    boss.halo.rotation.x = Math.PI / 2 + Math.sin(uTime.value) * 0.4; boss.halo.scale.setScalar(boss.shield > 0 ? 1.25 : 1);
    boss.body.material.uniforms.uGlow.value = boss.shield > 0 ? 0.7 : boss.hit * 0.6;
    boss.halo.material.opacity = boss.shield > 0 ? 1 : 0.4;
  }
  if (RUN.shield > 0 && Math.random() < 0.6) burst(rand(-2.8, 2.8), 0.2, 8.3, TYPE_COL[3], 1, 0.5, 0.45);
}

function newRun(mode, id) {
  resetRun(); G.state = "play"; G.auto = false; G.reel = false;
  Object.assign(RUN, { mode, id: id || 0, def: null, time: 0, elapsed: 0, hits: 0, bricks: 0, stars: 0, shards: 0, lost: 0, rush: 0, next: 0, itemT: 6, wide: 0, shield: 0, slow: 0, dbl: 0, mods: [], done: false, endT: 0, win: false, got: [] });
  applyCosmetics();
  if (mode === "story") { RUN.def = stageDef(RUN.id); applyStage(RUN.def); }
  else if (mode === "rush") { homeLayout(0); setTargets(false); setBumpers([[-3.4, 1, 0.5], [3.4, 1, 0.5]], 0.55, 0); spawnBoss(0); }
  else if (mode === "daily") {
    const seed = dayNumber();
    RUN.def = stageDef((seed * 37) % 60); if (RUN.def.boss >= 0) RUN.def = stageDef((seed * 37 + 3) % 60);
    applyStage(RUN.def); RUN.mods = [MODS[seed % MODS.length], MODS[(seed * 5 + 2) % MODS.length]]; RUN.time = 90;
    if (RUN.def.goal === "bricks") RUN.def.wind = 0;
  } else { homeLayout(mode === "time" ? 4 : SV.endless % 6); if (mode === "time") RUN.time = 90; }
  G.grav = 1;
  for (const m of RUN.mods) if (m[1] === "grav") G.grav = m[2];
  G.need = Math.max(4, 7 - (upLv("gauge") >> 1));
  G.lives = mode === "time" || mode === "daily" ? 99 : 3;
  SV.plays++; stat("plays", 1); persist();
  bestEl.textContent = mode === "story" ? WORLDS[RUN.def.w].i + " " + (RUN.def.w + 1) + "-" + (RUN.def.i + 1) + " " + RUN.def.name : mode === "rush" ? "😈 방해꾼 러시" : mode === "daily" ? "📅 " + RUN.mods.map(m => m[0]).join(" · ") : mode === "time" ? "⏱️ 👑 " + SV.time.toLocaleString() : "♾️ 👑 " + SV.best.toLocaleString();
  serve();
  let extra = upLv("start");
  for (const m of RUN.mods) if (m[1] === "start") extra = Math.max(extra, m[2] - 1);
  G.spawnQ = extra;
  fxStart();
  G.hintT = 3.5; show("hint", true); RUN.lastMode = mode; ui(); layout(); caption();
}
function dayNumber() { const d = new Date(); return d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); }
function startStars() { let s = 1; if (RUN.lost === 0) s++; if (RUN.elapsed <= RUN.def.par) s++; return s; }
function achievements() {
  const s = SV.stats;
  s.best = SV.best; s.cleared = clearedCount(); s.stars = totalStars(); s.maxBalls = SV.balls;
  const got = [];
  for (const a of STATS) for (let t = 0; t < a[3].length; t++) {
    const key = a[0] + t;
    if (!SV.ach[key] && (s[a[0]] || 0) >= a[3][t]) { SV.ach[key] = 1; SV.shards += 50 * (t + 1) * (t + 1); got.push(a[1] + " " + a[2] + " " + "Ⅰ Ⅱ Ⅲ Ⅳ Ⅴ".split(" ")[t]); }
  }
  return got;
}
function findCrystal() {
  const left = [];
  for (let i = 0; i < COLLECT.length; i++) if (!SV.col.includes(i) && (COLLECT[i].r === 1 || Math.random() < 0.6 / COLLECT[i].r)) left.push(i);
  if (!left.length) return -1;
  const k = left[Math.random() * left.length | 0]; SV.col.push(k); return k;
}
function finishRun(win) {
  if (G.state !== "play" || G.auto || MP.on) return;
  RUN.done = true;
  if (RUN.mode === "dare") { dareEnd(win); return; }
  let line = "", stars3 = 0;
  SV.balls = Math.max(SV.balls, G.maxBalls);
  if (RUN.mode !== "story" && RUN.mode !== "daily") SV.best = Math.max(SV.best, G.score);
  if (RUN.mode === "story") {
    if (win) { stars3 = startStars(); const before = SV.stars[RUN.id] || 0; SV.stars[RUN.id] = Math.max(before, stars3); earn(before ? 30 : 100 + RUN.def.w * 30); line = "⭐".repeat(stars3) + " " + RUN.def.name; }
    else line = "💔 " + RUN.def.name;
  } else if (RUN.mode === "time") { SV.time = Math.max(SV.time, G.score); line = "⏱️ 90초 타임어택"; }
  else if (RUN.mode === "rush") { SV.rush = Math.max(SV.rush, RUN.rush); line = "😈 방해꾼 " + RUN.rush + " / 6"; }
  else if (RUN.mode === "daily") { const k = dayNumber(); SV.daily = { [k]: Math.max(SV.daily[k] || 0, G.score) }; line = "📅 오늘의 도전"; }
  else { SV.endless++; line = "♾️ 무한 모드"; }
  earn(Math.min(300, G.score / 2000));
  const got = [];
  if (win || Math.random() < 0.25) { const k = findCrystal(); if (k >= 0) got.push("🍿 " + COLLECT[k].n + " " + "★".repeat(COLLECT[k].r)); }
  const shards = Math.round(RUN.shards); SV.shards += shards; stat("shards", shards);
  got.push(...achievements());
  RUN.line = line; RUN.got = got; RUN.earned = shards; RUN.stars3 = stars3;
  persist(); gameOver();
}
