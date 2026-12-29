'use strict';
const balls = [];
for (let i = 0; i < MAXB; i++) balls.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, col: 0, sq: 0, nx: 0, ny: 1, still: 0, cd: 0, type: 0, pc: 0, sl: 0, tr: new Float32Array(TRAIL * 2), ti: 0 });
const G = { state: "title", paused: false, score: 0, lives: 3, count: 0, gauge: 0, need: 7, stage: 0, fever: 0, save: 0, world: 0, grav: 1, slot: -1, auto: false, reel: false, rec: 0, t: 0, showT: 0, showPhase: 0, relaunch: 0, freeze: 0, slow: 0, shake: 0, flash: 0, zoom: 0, lastStop: 0, nudgeCd: 0, combo: 0, comboT: 0, maxBalls: 1, spawnQ: 0, spawnT: 0, capT: 0, hintT: 0, overT: 0, lastBurst: -9 };

function spawn(x, y, vx, vy) {
  if (G.count >= MAXB) return null;
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i]; if (b.on) continue;
    b.on = true; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.col = i % PAL.length; b.type = 0; b.pop = G.auto && Math.random() < 0.6; b.pc = 0; b.sl = 0; b.sq = 0; b.still = 0; b.cd = 0; b.ti = 0;
    for (let k = 0; k < TRAIL; k++) { b.tr[k * 2] = x; b.tr[k * 2 + 1] = y; }
    G.count++; if (G.count > G.maxBalls) G.maxBalls = G.count;
    return b;
  }
  return null;
}
function spawnTop() {
  const x = rand(-4, 4), y = rand(2, 6.5);
  if (spawn(x, y, rand(-6, 6), rand(-2, 5))) { burst(x, 0.4, -y, PAL[G.count % 10], 5, 3, 0.25); tone(PENTA[G.count % 10], 0.12, 0.09, "sine"); }
}
function clearBalls() { for (const b of balls) b.on = false; G.count = 0; G.spawnQ = 0; }
function serve() {
  const first = spawn(rand(-0.5, 0.5), 7.9, rand(-3, 3), -3);
  if (first && !G.auto) first.type = SV.type;
  G.save = 8 + upLv("save") * 2;
  arpeggio(3, 2);
}
const bigEl = $("big");
function banner(text, small) {
  if (capturing || G.rec || G.state !== "play" && !G.auto) return;
  bigEl.textContent = text; bigEl.classList.toggle("sm", !!small); bigEl.classList.remove("go"); void bigEl.offsetWidth; bigEl.classList.add("go");
}
function addScore(n) { G.score += n * (G.fever > 0 ? 3 : 1) * (RUN.dbl > 0 ? 2 : 1); }
function shake(v) { if (opt.shake) G.shake = Math.min(0.2, Math.max(G.shake, v * 0.4)); }
function flash(v) { if (opt.flash) G.flash = Math.max(G.flash, v); }
function startFever() {
  if (G.fever <= 0) { banner("강불! 점수 3배"); arpeggio(8, 0); flash(0.35); stat("fevers", 1); fxFeverStart(); }
  G.fever = 10;
}
function crystalBurst() {
  if (G.t - G.lastBurst < 3) return;
  addScore(5000); popup(0, 3, 2); banner("30알 전부 튀었다"); stat("bursts", 1); fxBurst30();
  G.slow = 1.4; G.zoom = 0.07; shake(0.5); flash(0.6); G.lastBurst = G.t;
  for (let i = 0; i < bumpers.length; i++) { const b = bumpers[i]; if (!b.on) continue; b.hit = 1; shockwave(b.x, b.y, b.col, 4); burst(b.x, 0.8, -b.y, b.col, 40, 9, 0.5); floorHit(b.x, b.y, b.hue); }
  shockwave(0, 0, WHITE, 11);
  noise(1.3, 0.55, "lowpass", 4000, 60); tone(90, 1.1, 0.4, "sine", 30); arpeggio(10, 0);
  for (const b of balls) if (b.on) { b.vy = rand(6, 16); b.vx += rand(-6, 6); }
  startFever();
}
function addCharge() {
  if (G.auto) return;
  if (RUN.mode === "dare") { if (!RUN.done && ++RUN.clock >= 4 && G.count + G.spawnQ < MAXB) { RUN.clock = 0; G.spawnQ++; } return; }
  G.gauge++;
  if (G.gauge >= G.need && G.count < MAXB) {
    G.gauge = 0; G.stage++;
    const add = [2, 4, 8, 16, 30][Math.min(G.stage - 1, 4)];
    G.spawnQ = Math.min(add, MAXB - G.count);
    G.need = 7 + Math.min(G.stage, 4) * 3 - (upLv("gauge") >> 1);
    banner("🌽 ×" + (G.count + G.spawnQ)); arpeggio(6, G.stage); shake(0.2); G.zoom = 0.04;
    if (G.count + G.spawnQ >= 12) startFever();
  }
}
function hitStop(sec) { if (G.t - G.lastStop > 0.5 && G.count < 8) { G.freeze = sec; G.lastStop = G.t; } }
function bumperHit(o, b, i) {
  o.hit = 1; b.sq = 1; b.sl = 0; if (!b.pop) { b.pop = true; burst(b.x, 0.6, -b.y, WHITE, 16, 4, 0.3); noise(0.06, 0.3, "highpass", 2400, 900); }
  addScore(100); addCharge(); onBumper(o, b);
  G.combo = G.comboT > 0 ? G.combo + 1 : 0; G.comboT = 1.2; fxHit(o);
  if (G.count < 6 || Math.random() < 0.15) popup(o.x, o.y + 0.5, G.count > 14 ? 1 : 0);
  burst(b.x, 0.5, -b.y, o.col, G.count > 12 ? 3 : 14, 5, 0.28);
  if (G.t - o.fx > 0.12) { o.fx = G.t; shockwave(o.x, o.y, o.col, o.r * 3); floorHit(o.x, o.y, o.hue); }
  shake(0.08); hitStop(0.035);
  if (G.t - AC.last > 0.035) { AC.last = G.t; tone(PENTA[G.combo % 10], 0.25, 0.16, "sine"); tone(PENTA[G.combo % 10] * 2.01, 0.12, 0.05, "triangle"); }
}

function collideCircle(b, o, kick) {
  const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy, min = BR + o.r;
  if (d2 >= min * min || d2 === 0) return false;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
  b.x = o.x + nx * min; b.y = o.y + ny * min;
  const vn = b.vx * nx + b.vy * ny;
  const out = Math.max(kick, -vn * 0.8);
  b.vx += (out - vn) * nx; b.vy += (out - vn) * ny; b.nx = nx; b.ny = ny;
  return true;
}
function collideSeg(b, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay;
  let t = ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / (dx * dx + dy * dy);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = b.x - s.ax - dx * t, py = b.y - s.ay - dy * t, d2 = px * px + py * py, min = BR + 0.07;
  if (d2 >= min * min || d2 === 0) return;
  const d = Math.sqrt(d2), nx = px / d, ny = py / d;
  b.x += nx * (min - d); b.y += ny * (min - d);
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return;
  let out = -vn * s.e;
  if (s.type === 1 && vn < -1.5 && b.sl < 3) { b.sl++; out = Math.max(rand(8, 11), out); s.glow = 1; addScore(50); burst(b.x, 0.4, -b.y, PAL[1], 8, 4, 0.25); tone(330, 0.12, 0.14, "square", 660); shake(0.05); }
  else if (vn < -5) { b.sq = Math.min(1, -vn / 16); b.nx = nx; b.ny = ny; if (G.t - AC.last > 0.06) { AC.last = G.t; tone(1900, 0.04, 0.03, "sine"); } }
  b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
}
function collideFlipper(b, f) {
  const a = f.m < 0 ? f.a : Math.PI - f.a, w = f.m < 0 ? f.w : -f.w;
  const cx = Math.cos(a) * f.len, cy = Math.sin(a) * f.len;
  let t = ((b.x - f.x) * cx + (b.y - f.y) * cy) / (f.len * f.len);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = f.x + cx * t, qy = f.y + cy * t, dx = b.x - qx, dy = b.y - qy, d2 = dx * dx + dy * dy, min = BR + 0.3 - 0.12 * t;
  if (d2 >= min * min || d2 === 0) return;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
  b.x = qx + nx * min; b.y = qy + ny * min;
  const sx = -w * (qy - f.y), sy = w * (qx - f.x);
  const rx = b.vx - sx, ry = b.vy - sy, vn = rx * nx + ry * ny;
  if (vn >= 0) return;
  const e = vn < -4 ? 0.3 : 0;
  b.sl = 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
}
