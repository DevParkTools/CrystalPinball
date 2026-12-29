'use strict';
function effects(dt) {
  uTime.value += dt;
  bg.material.uniforms.uAsp.value = W / H;
  uFever.value += ((G.fever > 0 ? 1 : 0) - uFever.value) * Math.min(1, dt * 5);
  for (let i = 0; i < 8; i++) hitU[i].z += dt;
  for (let i = 0; i < bumpers.length; i++) {
    const b = bumpers[i]; if (!b.on) continue; b.hit = Math.max(0, b.hit - dt * 3.5);
    const k = b.hit, wob = Math.sin(k * 14) * k * 0.28;
    b.g.scale.set(1 + wob, 1 - wob * 1.2 + k * 0.1, 1 + wob);
    b.shell.rotation.y += dt * (0.5 + k * 8); b.core.rotation.y -= dt * 2; b.core.rotation.x += dt;
    b.shell.material.uniforms.uGlow.value = k * 0.8;
    b.core.material.opacity = 0.35 + k * 0.4; b.ring.material.opacity = 0.35 + k * 0.2;
    b.ring.scale.setScalar(b.r * (1.1 + k * 0.45));
  }
  for (let i = 0; i < 5; i++) {
    const t = targets[i]; t.hit = Math.max(0, t.hit - dt * 4);
    t.m.rotation.y += dt * (t.lit ? 4 : 1);
    t.m.material.uniforms.uGlow.value = (t.lit ? 0.3 : 0) + t.hit * 0.35;
  }
  let dirty = false;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]; if (s.glow <= 0) continue;
    s.glow = Math.max(0, s.glow - dt * 4); dirty = true;
    wallNeon.setColorAt(i, tmpC.copy(s.col).lerp(WHITE, s.glow));
  }
  if (dirty) wallNeon.instanceColor.needsUpdate = true;
  for (const f of flippers) f.mesh.rotation.y = f.m < 0 ? f.a : Math.PI - f.a;
  for (let i = 0; i < 40; i++) {
    const d = decoData[i];
    dummy.position.set(d.x, d.y + Math.sin(uTime.value * d.v + i) * 0.6, d.z); dummy.rotation.set(uTime.value * d.v * 0.4, uTime.value * d.v, 0); dummy.scale.setScalar(d.s * 1.25); dummy.updateMatrix(); deco.setMatrixAt(i, dummy.matrix);
  }
  deco.instanceMatrix.needsUpdate = true;

  let n = 0, nt = 0, nk = 0, nh = 0;
  const trailLen = quality >= 2 ? 9 : TRAIL;
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i]; if (!b.on) continue;
    const col = ballColor(b);
    const sp = Math.hypot(b.vx, b.vy);
    let dx = b.vx, dy = b.vy, st = 1 + Math.min(0.35, sp * 0.016);
    if (b.sq > 0.08) { dx = b.nx; dy = b.ny; st = 1 - b.sq * 0.42; }
    Q.setFromAxisAngle(UP, Math.atan2(dy, dx));
    M.compose(V.set(b.x, BR + 0.02, -b.y), Q, S.set(st, 1 / Math.sqrt(st), 1 / Math.sqrt(st)));
    if (b.pop) { popMesh.setMatrixAt(n, M); popMesh.col.setXYZ(n++, col.r, col.g, col.b); } else { ballMesh.setMatrixAt(nk, M); ballMesh.col.setXYZ(nk++, col.r, col.g, col.b); }
    M.compose(V.set(b.x + 0.06, 0.04, -b.y + 0.1), FLAT, S.setScalar(BR * 3));
    haloMesh.setMatrixAt(nh++, M);
    for (let k = 1; k < trailLen; k++) {
      const idx = (b.ti - k + TRAIL) % TRAIL, f = 1 - k / trailLen;
      M.compose(V.set(b.tr[idx * 2], BR, -b.tr[idx * 2 + 1]), camera.quaternion, S.setScalar(BR * 1.5 * f + 0.05));
      trailMesh.setMatrixAt(nt, M); trailMesh.col.setXYZ(nt, 1, 1, 0.96); nt++;
    }
  }
  commit(popMesh, n); commit(ballMesh, nk); commit(haloMesh, nh); commit(trailMesh, nt);
  contentEffects(dt);
  let np = 0;
  for (let i = 0; i < MAXP; i++) {
    const p = parts[i]; if (p.life <= 0) continue;
    p.life -= dt; p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.97; p.vz *= 0.97;
    if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.45; }
    const k = Math.max(0, p.life / p.max);
    M.compose(V.set(p.x, p.y, p.z), camera.quaternion, S.setScalar(p.s * (0.4 + k)));
    partMesh.setMatrixAt(np, M); partMesh.col.setXYZ(np, p.r, p.g, p.b); np++;
  }
  commit(partMesh, np);
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i]; if (!r.m.visible) continue;
    r.t += dt * 2.2; if (r.t >= 1) { r.m.visible = false; continue; }
    const e = 1 - (1 - r.t) * (1 - r.t);
    r.m.scale.setScalar(0.3 + r.size * e); r.m.material.opacity = (1 - r.t) * (G.count > 12 ? 0.08 : 0.28);
  }
  for (let i = 0; i < pops.length; i++) {
    const p = pops[i]; if (!p.s.visible) continue;
    p.t += dt * 2; if (p.t >= 1) { p.s.visible = false; continue; }
    p.s.position.y += dt * 2.5; p.s.material.opacity = 1 - p.t * p.t;
  }
}
