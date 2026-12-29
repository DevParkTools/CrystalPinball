'use strict';
function ballColor(b) { return b.type ? TYPE_COL[b.type] : PAL[b.col]; }
function note(text) { banner(text, true); }
function earn(n) {
  let k = 1 + upLv("shard") * 0.15;
  for (const m of RUN.mods) if (m[1] === "shard") k *= m[2];
  RUN.shards += n * k;
}
function stat(k, n) { if (!G.auto && G.slot >= 0) { SV.stats[k] = (SV.stats[k] || 0) + n; fxMission(k, n); } }
function drop(x, y, type) {
  for (let i = 0; i < items.length; i++) {
    const t = items[i]; if (t.on) continue;
    t.on = true; t.x = x; t.y = y; t.type = type; t.life = 11; t.s.material.map = itemTex[type]; t.s.visible = true; t.s.position.set(x, 0.8, -y);
    return;
  }
}
function randomItem() {
  let t = Math.random() * 10 | 0;
  if (t === 5 && Math.random() < 0.6) t = 0;
  if (t === 9 && !RUN.time) t = 6;
  return t;
}
function useItem(t) {
  stat("items", 1); arpeggio(4, t); note(ITEMS[t].i + " " + ITEMS[t].n);
  if (t === 0) G.spawnQ += 3;
  else if (t === 1) RUN.wide = 12;
  else if (t === 2) RUN.shield = 12;
  else if (t === 3) RUN.slow = 6;
  else if (t === 4) RUN.dbl = 12;
  else if (t === 5) G.lives = Math.min(5, G.lives + 1);
  else if (t === 6) earn(60);
  else if (t === 7) { const k = 1 + (Math.random() * 9 | 0); for (const b of balls) if (b.on) b.type = k; }
  else if (t === 8) { for (let i = 0; i < 64; i++) if (bricks[i].on && Math.random() < 0.45) hurtBrick(bricks[i], 3); if (boss.on) hurtBoss(8); for (let i = 0; i < 40; i++) burst(rand(-4.5, 4.5), 0.6, rand(-6, 1), PAL[i % 10], 4, 4, 0.35); flash(0.4); shake(0.3); }
  else RUN.time += 10;
}
function hurtBrick(o, dmg) {
  if (!o.on) return;
  o.hp -= dmg; o.hit = 1;
  if (o.hp > 0.01) return;
  o.on = false; brickCount--; fxBrick(o); RUN.bricks++; stat("bricks", 1); addScore(200); earn(2);
  const col = BRICK_COL[Math.abs(o.x * 2 + o.y | 0) % 6];
  burst(o.x, 0.5, -o.y, col, G.count > 10 ? 8 : 20, 5, 0.3); floorHit(o.x, o.y, WORLDS[G.world].hue);
  if (G.t - AC.last > 0.04) { AC.last = G.t; tone(PENTA[RUN.bricks % 10] * 1.5, 0.16, 0.14, "triangle"); }
  if (Math.random() < 0.05 + upLv("luck") * 0.008) drop(o.x, o.y, randomItem());
}
function hurtBoss(dmg) {
  if (!boss.on) return;
  if (boss.shield > 0) { tone(180, 0.1, 0.15, "square"); return; }
  boss.hp -= dmg; boss.hit = 1; addScore(150); shake(0.1);
  if (boss.hp > 0) return;
  boss.on = false; boss.g.visible = false; fxBossDown(); stat("bosses", 1); earn(150 + boss.kind * 60); addScore(20000); popup(boss.x, boss.y, 2);
  for (let i = 0; i < 6; i++) { tmpC2.setHSL((BOSSES[boss.kind].hue + i * 0.08) % 1, 1, 0.6); burst(boss.x + rand(-1, 1), 1, -boss.y + rand(-1, 1), tmpC2, 90, 9, 0.5); shockwave(boss.x, boss.y, tmpC2, 3 + i * 1.5); }
  G.slow = 1.6; G.zoom = 0.07; flash(0.7); shake(0.5); noise(1.4, 0.55, "lowpass", 5000, 60); arpeggio(10, 0); note("방해꾼 퇴치");
  if (RUN.mode === "rush") { RUN.rush++; if (RUN.rush < 6) { RUN.next = 2.2; drop(0, 1, 5); } }
}
function damage(b) { return (b.type === 1 ? 3 : b.type === 6 ? 2 : 1) * (1 + upLv("dmg") * 0.2); }
function blast(x, y, rad, dmg) {
  for (let i = 0; i < 64; i++) { const o = bricks[i]; if (o.on && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < rad * rad) hurtBrick(o, dmg); }
  shockwave(x, y, TYPE_COL[8], rad * 2);
}
function struck(b, o) {
  const d = damage(b);
  if (b.type === 2) {
    let left = 2;
    for (let i = 0; i < 64 && left; i++) {
      const u = bricks[i]; if (!u.on || u === o || (u.x - b.x) * (u.x - b.x) + (u.y - b.y) * (u.y - b.y) > 6) continue;
      for (let k = 1; k < 6; k++) burst(b.x + (u.x - b.x) * k / 6, 0.6, -(b.y + (u.y - b.y) * k / 6), TYPE_COL[2], 2, 0.8, 0.22);
      hurtBrick(u, d); left--;
    }
  } else if (b.type === 3) { for (const s of spinners) s.frozen = 2.5; boss.frozen = 2.5; }
  else if (b.type === 6) blast(b.x, b.y, 1.1, d);
  else if (b.type === 8) { blast(b.x, b.y, 2.2, 3 * d); if (boss.on) hurtBoss(5); noise(0.6, 0.4, "lowpass", 2500, 80); shake(0.3); b.type = 0; }
  return d;
}
function onBumper(o, b) {
  RUN.hits++; stat("hits", 1); earn(0.25);
  if (upLv("pow")) addScore(20 * upLv("pow"));
  if (b.type === 4) { b.type = 0; spawn(b.x, b.y, -b.vx + rand(-3, 3), Math.abs(b.vy)); spawn(b.x, b.y, rand(-7, 7), rand(3, 9)); }
  else if (b.type === 5) earn(2);
  else if (b.type === 8 || b.type === 2) struck(b, null);
}

function contentPhysics(b, i, h) {
  if (b.y > -4) {
    for (let k = 0; k < 64 && brickCount; k++) {
      const o = bricks[k]; if (!o.on) continue;
      const dx = b.x - o.x, dy = b.y - o.y;
      if (dx > 0.65 || dx < -0.65 || dy > 0.65 || dy < -0.65 || dx * dx + dy * dy > 0.39) continue;
      if (b.type === 1 || b.type === 7) { if (o.hit <= 0.2) hurtBrick(o, struck(b, o)); }
      else if (collideCircle(b, o, 3.5)) hurtBrick(o, struck(b, o));
    }
    if (boss.on && collideCircle(b, boss, 11)) { if (b.cd <= 0) { b.cd = 0.15; hurtBoss(struck(b, null)); burst(b.x, 1, -b.y, TYPE_COL[6], 8, 5, 0.3); if (G.t - AC.last > 0.05) { AC.last = G.t; tone(140, 0.2, 0.22, "sawtooth", 70); } } }
  }
  for (let k = 0; k < 2; k++) {
    const s = spinners[k];
    if (s.on) {
      const cx = Math.cos(s.a) * s.len / 2, cy = Math.sin(s.a) * s.len / 2;
      let t = ((b.x - s.x) * cx + (b.y - s.y) * cy) / (cx * cx + cy * cy); t = t < -1 ? -1 : t > 1 ? 1 : t;
      const qx = s.x + cx * t, qy = s.y + cy * t, dx = b.x - qx, dy = b.y - qy, d2 = dx * dx + dy * dy;
      if (d2 < 0.14 && d2 > 0) {
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, w = s.frozen > 0 ? 0 : s.w;
        b.x = qx + nx * 0.375; b.y = qy + ny * 0.375;
        const sx = -w * (qy - s.y), sy = w * (qx - s.x), vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
        if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; }
      }
    }
    const p = portals[k];
    if (p.on && b.pc <= 0) {
      const dx = b.x - p.ax, dy = b.y - p.ay;
      if (dx * dx + dy * dy < 0.36) {
        b.x = p.bx; b.y = p.by; b.vx = p.bx > 0 ? -Math.abs(b.vx) - 3 : Math.abs(b.vx) + 3; b.pc = 0.8; stat("portals", 1);
        for (let n = 0; n < TRAIL; n++) { b.tr[n * 2] = b.x; b.tr[n * 2 + 1] = b.y; }
        burst(p.bx, 0.5, -p.by, PAL[b.col], 14, 4, 0.3); tone(300, 0.25, 0.14, "sine", 1400);
      }
    }
    const o = holes[k];
    if (o.on) {
      const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 < 6.5) {
        const d = Math.sqrt(d2) + 0.001;
        if (d < 0.35 && b.pc <= 0) { const a = rand(0.4, 2.74); b.vx = Math.cos(a) * 13; b.vy = Math.sin(a) * 13; b.pc = 0.9; shockwave(o.x, o.y, TYPE_COL[9], 2); tone(90, 0.3, 0.18, "sine", 500); }
        else if (b.pc <= 0) { const f = o.k / Math.max(0.8, d) * h; b.vx += dx / d * f; b.vy += dy / d * f; }
      }
    }
  }
  if (RUN.def && RUN.def.wind) b.vx += Math.sin(G.t * 0.7) * RUN.def.wind * h;
}

function bossStep(dt) {
  if (!boss.on) return;
  const d = BOSSES[boss.kind];
  boss.frozen -= dt; boss.shield -= dt;
  if (boss.frozen <= 0) { boss.t += dt; boss.atk -= dt; }
  boss.x = Math.sin(boss.t * (0.5 + boss.kind * 0.08)) * 2.6;
  if (d.atk === "warp" || d.atk === "all") boss.y += (boss.ty - boss.y || 0) * Math.min(1, dt * 4);
  if (boss.atk > 0) return;
  boss.atk = 7 - boss.kind * 0.4;
  const act = d.atk === "all" ? ["wall", "shield", "quake", "warp", "pull"][Math.random() * 5 | 0] : d.atk;
  tone(220, 0.5, 0.2, "sawtooth", 55);
  if (act === "wall") { for (let i = -2; i <= 2; i++) if (brickCount < 12) addBrick(i * 1.1, 1.6, 1); note("🧈"); }
  else if (act === "shield") { boss.shield = 2.6; note("🛡️"); }
  else if (act === "quake") { for (const b of balls) if (b.on) { b.vy -= 7; b.vx += rand(-4, 4); } shake(0.45); note("🍯 끈적"); }
  else if (act === "warp") { boss.ty = rand(2, 5.6); boss.t += rand(1.5, 4); shockwave(boss.x, boss.y, WHITE, 4); note("🌀"); }
  else { for (const b of balls) if (b.on) { const dx = boss.x - b.x, dy = boss.y - b.y, l = Math.hypot(dx, dy) + 0.1; b.vx += dx / l * 7; b.vy += dy / l * 7; } shockwave(boss.x, boss.y, TYPE_COL[9], 7); note("🥤 빨려든다"); }
}
function contentStep(dt) {
  for (const s of spinners) if (s.on) { s.frozen -= dt; if (!(s.frozen > 0)) s.a += s.w * dt; }
  for (let i = 0; i < bumpers.length; i++) { const b = bumpers[i]; if (b.on && b.move) { b.x = b.bx + Math.sin(G.t * Math.abs(b.move) * 1.6 + i) * 0.7 * Math.sign(b.move); if (b.x > 4) b.x = 4; if (b.x < -4) b.x = -4; b.g.position.x = b.x; } }
  if (G.state !== "play") return;
  bossStep(dt);
  if (RUN.wide > 0) RUN.wide -= dt;
  if (RUN.shield > 0) RUN.shield -= dt;
  if (RUN.dbl > 0) RUN.dbl -= dt;
  if (RUN.slow > 0) RUN.slow -= dt;
  let len = 1 + upLv("flip") * 0.03;
  for (const m of RUN.mods) if (m[1] === "len") len *= m[2];
  if (RUN.wide > 0) len *= 1.18;
  len = Math.min(1.34, len);
  for (const f of flippers) { f.len = FL * len; f.mesh.scale.x = len; }
  for (const b of balls) if (b.on) { b.pc -= dt; if (b.type === 9) magnet(b, dt); }
  for (let i = 0; i < items.length; i++) {
    const t = items[i]; if (!t.on) continue;
    t.life -= dt; t.s.position.y = 0.8 + Math.sin(G.t * 4 + i) * 0.2; t.s.visible = t.life > 2.5 || (t.life * 8 & 1) === 1;
    if (t.life <= 0) { t.on = false; t.s.visible = false; continue; }
    if (touching(t, 0.75)) { t.on = false; t.s.visible = false; burst(t.x, 0.8, -t.y, WHITE, 18, 4, 0.3); useItem(t.type); }
  }
  for (let i = 0; i < stars.length; i++) {
    const t = stars[i]; if (!t.on) continue;
    t.s.position.y = 0.8 + Math.sin(G.t * 3 + i) * 0.15; t.s.position.x = t.x; t.s.position.z = -t.y;
    if (touching(t, 0.75)) { t.on = false; t.s.visible = false; RUN.stars++; addScore(1000); popup(t.x, t.y, 3); arpeggio(3, 5 + RUN.stars); burst(t.x, 0.8, -t.y, TYPE_COL[5], 30, 5, 0.3); }
  }
  if (G.auto) return;
  RUN.itemT -= dt;
  if (RUN.itemT <= 0) {
    let luck = upLv("luck") * 0.6;
    for (const m of RUN.mods) if (m[1] === "luck") luck += m[2] * 2;
    RUN.itemT = Math.max(2.5, 11 - luck); drop(rand(-3.6, 3.6), rand(-2.5, 5.5), randomItem());
  }
  if (RUN.done) { RUN.endT -= dt; if (RUN.endT <= 0) finishRun(RUN.win); return; }
  RUN.elapsed += dt;
  if (RUN.next > 0) { RUN.next -= dt; if (RUN.next <= 0) { clearStage(); setTheme(RUN.rush); setBumpers([[-3.4, 1, 0.5], [3.4, 1, 0.5]], WORLDS[RUN.rush].hue, 0); spawnBoss(RUN.rush); } }
  if (RUN.time > 0) { RUN.time -= dt; if (RUN.time <= 0) { RUN.time = 0.001; complete(RUN.mode !== "rush" && RUN.mode !== "dare"); } }
  if (RUN.mode === "daily" && brickCount === 0 && RUN.def.bricks.length) for (const b of RUN.def.bricks) addBrick(b[0], b[1], b[2]);
  if (goalMet()) complete(true);
}
function magnet(b, dt) {
  for (let i = 0; i < 10; i++) {
    const t = i < 5 ? items[i] : stars[i - 5]; if (!t.on) continue;
    const dx = b.x - t.x, dy = b.y - t.y, d2 = dx * dx + dy * dy;
    if (d2 < 9) { t.x += dx * dt * 3; t.y += dy * dt * 3; t.s.position.x = t.x; t.s.position.z = -t.y; }
  }
}
function touching(t, r) { for (let i = 0; i < MAXB; i++) { const b = balls[i]; if (b.on && (b.x - t.x) * (b.x - t.x) + (b.y - t.y) * (b.y - t.y) < r * r) return true; } return false; }
function goalMet() {
  if (RUN.mode === "rush") return RUN.rush >= 6;
  if (RUN.mode !== "story") return false;
  const d = RUN.def;
  if (d.goal === "score") return G.score >= d.need;
  if (d.goal === "hits") return RUN.hits >= d.need;
  if (d.goal === "bricks") return brickCount === 0;
  if (d.goal === "multi") return G.count >= d.need;
  if (d.goal === "stars") return RUN.stars >= d.need;
  return !boss.on;
}
function complete(win) {
  if (RUN.done) return;
  RUN.done = true; RUN.win = win; RUN.endT = win ? 2.8 : 1.5; if (win) { volley(14, 0.12); confetti(0, 3, 0, 260, 13); domConfetti(); } G.slow = 1.2; flash(0.4);
  if (win) { banner("조리 완료"); arpeggio(10, 2); for (const b of bumpers) if (b.on) { shockwave(b.x, b.y, b.col, 5); burst(b.x, 0.8, -b.y, b.col, 50, 8, 0.45); } }
  else banner("띵! 시간 종료");
}
