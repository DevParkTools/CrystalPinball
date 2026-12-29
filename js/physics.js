'use strict';
function physics(h) {
  for (const f of flippers) {
    const target = f.on || f.auto > 0 ? 0.52 : -0.5, speed = target > f.a ? 17 : 12;
    const d = target - f.a, m = speed * h, mv = d > m ? m : d < -m ? -m : d;
    f.a += mv; f.w = mv / h;
  }
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i]; if (!b.on) continue;
    b.vy -= GRAV * G.grav * h; b.vx *= 0.9996; b.vy *= 0.9996;
    const sp = b.vx * b.vx + b.vy * b.vy;
    if (sp > VMAX * VMAX) { const k = VMAX / Math.sqrt(sp); b.vx *= k; b.vy *= k; }
    b.x += b.vx * h; b.y += b.vy * h;
    contentPhysics(b, i, h);
    for (let k = 0; k < bumpers.length; k++) if (bumpers[k].on && collideCircle(b, bumpers[k], 10.5)) { if (b.cd <= 0) { bumperHit(bumpers[k], b, k); b.cd = 0.08; } }
    if (b.y > 6) for (let k = 0; k < 5; k++) {
      const t = targets[k];
      if (!t.on) continue;
      if (collideCircle(b, t, 4)) {
        t.hit = 1;
        if (!t.lit) {
          t.lit = true; addScore(500); if (G.count < 6) popup(t.x, t.y, 1); tone(PENTA[5 + k], 0.3, 0.15, "triangle"); burst(t.x, 0.6, -t.y, PAL[0], G.count < 8 ? 14 : 4, 4, 0.26);
          if (targets.every(isLit)) { for (const u of targets) u.lit = false; addScore(3000); popup(0, 6, 3); startFever(); G.spawnQ += 3; }
        }
      }
    }
    for (let k = 0; k < segs.length; k++) {
      const s = segs[k];
      if (b.x < Math.min(s.ax, s.bx) - 0.4 || b.x > Math.max(s.ax, s.bx) + 0.4 || b.y < Math.min(s.ay, s.by) - 0.4 || b.y > Math.max(s.ay, s.by) + 0.4) continue;
      collideSeg(b, s);
    }
    if (b.y < -5) { collideFlipper(b, flippers[0]); collideFlipper(b, flippers[1]); }
    if (b.x < -4.65) { b.x = -4.65; if (b.vx < 0) b.vx *= -0.5; }
    if (b.x > 4.65) { b.x = 4.65; if (b.vx > 0) b.vx *= -0.5; }
    if (b.y > 8.72) { b.y = 8.72; if (b.vy > 0) b.vy *= -0.5; }
  }
  for (let i = 0; i < MAXB; i++) {
    const a = balls[i]; if (!a.on) continue;
    for (let j = i + 1; j < MAXB; j++) {
      const b = balls[j]; if (!b.on) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= 4 * BR * BR || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * BR - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) { const imp = rv * 0.92; a.vx += imp * nx; a.vy += imp * ny; b.vx -= imp * nx; b.vy -= imp * ny; }
    }
  }
}
function isLit(t) { return t.lit; }

function drainCheck(dt) {
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i]; if (!b.on) continue;
    b.cd -= dt;
    if (RUN.shield > 0 && b.y < -8.2 && b.vy < 0 && Math.abs(b.x) < 3) { b.vy = rand(14, 19); b.vx += rand(-3, 3); shockwave(b.x, b.y, TYPE_COL[3], 1.5); tone(500, 0.1, 0.12, "sine", 900); }
    if (G.auto && b.y < -7.5 && b.vy < 0) { b.vy = rand(17, 22); b.vx = rand(-5, 5); b.y = -7.4; shockwave(b.x, b.y, PAL[b.col], 2.5); burst(b.x, 0.3, -b.y, PAL[b.col], 16, 4, 0.3); }
    if (b.y < -9.4) {
      b.on = false; G.count--;
      burst(b.x, 0.2, 9, ballColor(b), 30, 4, 0.35); tone(220, 0.35, 0.16, "sawtooth", 55);
      if (G.save > 0) G.spawnQ++;
      continue;
    }
    if (b.vx * b.vx + b.vy * b.vy < 0.35 && (b.y > -5.2 || !flippers[0].on && !flippers[1].on)) { b.still += dt; if (b.still > (b.y > -5.2 ? 1.2 : 2.5)) { b.vx = rand(-5, 5); b.vy = rand(4, 8); b.still = 0; } } else b.still = 0;
  }
}
function autoFlip(dt) {
  for (const f of flippers) f.auto = Math.max(-0.12, f.auto - dt);
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i];
    if (!b.on || b.vy > 1 || b.y > -5.2 || b.y < -7.3 || Math.abs(b.x) > 2.4) continue;
    const f = flippers[b.x < 0 ? 0 : 1];
    if (f.auto <= -0.12) f.auto = 0.2;
  }
}
function fillTo(n) { G.spawnQ = Math.max(0, Math.min(MAXB, n) - G.count); }
let showPrev = 0;
function reached(t) { return showPrev <= t && G.showT > t; }
function showcase(dt) {
  showPrev = G.showT; G.showT += dt;
  if (G.showPhase === 0) {
    G.showPhase = 1;
    while (G.count < MAXB) spawnTop();
    G.lastBurst = -9; crystalBurst(); G.slow = 0;
  }
  if (reached(3.2)) trimTo(10);
  if (reached(4)) { startFever(); fillTo(20); }
  if (reached(6.5)) for (const b of bumpers) if (b.on) { b.hit = 1; shockwave(b.x, b.y, b.col, 4); floorHit(b.x, b.y, b.hue); }
  if (reached(9)) fillTo(30);
  if (reached(10.8)) { G.lastBurst = -9; crystalBurst(); }
  if (G.showT > 15) { G.showT = 0; G.showPhase = 0; homeLayout((G.world + 1) % 6); }
}
function trimTo(n) {
  for (let i = MAXB - 1; i >= 0 && G.count > n; i--) if (balls[i].on) { balls[i].on = false; G.count--; burst(balls[i].x, 0.4, -balls[i].y, PAL[balls[i].col], 12, 6, 0.35); }
}
function simulate(dt) {
  G.t += dt;
  if (G.auto) { autoFlip(dt); if (G.state === "play") showcase(dt); else if (G.count < 4) spawnTop(); }
  if (G.spawnQ > 0) { G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = 0.06; G.spawnQ--; spawnTop(); if (G.count >= MAXB) { G.spawnQ = 0; if (!G.auto) { crystalBurst(); G.stage = 2; G.need = 14; G.gauge = 0; } } } }
  contentStep(dt);
  if (G.state !== "play" && G.state !== "title" && G.state !== "lobby" && G.state !== "slots") return;
  for (let i = 0; i < SUB; i++) physics(dt / SUB);
  drainCheck(dt);
  if (G.save > 0) G.save -= dt;
  if (G.fever > 0) G.fever -= dt;
  if (G.comboT > 0) G.comboT -= dt;
  if (G.nudgeCd > 0) G.nudgeCd -= dt;
  if (RUN.mode === "dare" && G.state === "play" && !G.auto) dareStep(dt);
  else if (G.state === "play" && !G.auto && !RUN.done && G.count === 0 && G.spawnQ === 0) {
    if (G.relaunch <= 0) { if (G.lives < 99) G.lives--; RUN.lost++; G.stage = 0; G.gauge = 0; G.need = Math.max(4, 7 - (upLv("gauge") >> 1)); G.fever = 0; if (G.lives > 0) { G.relaunch = 0.6; banner("💔"); } else finishRun(false); }
    else { G.relaunch -= dt; if (G.relaunch <= 0) { G.relaunch = 0; serve(); } }
  }
  for (const b of balls) if (b.on) { b.ti = (b.ti + 1) % TRAIL; b.tr[b.ti * 2] = b.x; b.tr[b.ti * 2 + 1] = b.y; b.sq *= 0.86; }
}
