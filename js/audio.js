'use strict';
const AC = { ctx: null, voices: [], noises: [], vi: 0, ni: 0, step: 0, next: 0, master: null, last: 0 };
function audioInit() {
  if (AC.ctx) { if (AC.ctx.state === "suspended" && !document.hidden) AC.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ctx = AC.ctx = new C();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  AC.master = ctx.createGain(); AC.master.gain.value = opt.sound ? 0.6 : 0; AC.master.connect(comp);
  for (let i = 0; i < 20; i++) { const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(AC.master); o.start(); AC.voices.push({ o, g }); }
  const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  for (let i = 0; i < 6; i++) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(AC.master); s.start(0, i / 7); AC.noises.push({ f, g }); }
  AC.next = ctx.currentTime;
  setInterval(music, 30);
}
function tone(freq, dur, vol, type, slide, at) {
  if (!AC.ctx || !opt.sound) return;
  const v = AC.voices[AC.vi]; AC.vi = (AC.vi + 1) % AC.voices.length;
  const t = at || AC.ctx.currentTime;
  v.o.type = type; v.o.frequency.cancelScheduledValues(t); v.o.frequency.setValueAtTime(freq, t);
  if (slide) v.o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(0.0001, t); v.g.gain.linearRampToValueAtTime(vol, t + 0.006); v.g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function noise(dur, vol, type, freq, end, at) {
  if (!AC.ctx || !opt.sound) return;
  const v = AC.noises[AC.ni]; AC.ni = (AC.ni + 1) % AC.noises.length;
  const t = at || AC.ctx.currentTime;
  v.f.type = type; v.f.frequency.cancelScheduledValues(t); v.f.frequency.setValueAtTime(freq, t); v.f.frequency.exponentialRampToValueAtTime(end, t + dur);
  v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(vol, t); v.g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
const BASS = [55, 55, 43.65, 49], ARP = [0, 3, 5, 7, 4, 7, 9, 5];
function music() {
  const ctx = AC.ctx; if (!ctx || ctx.state !== "running") return;
  if (!opt.sound || AC.next < ctx.currentTime - 0.2) AC.next = ctx.currentTime + 0.05;
  if (!opt.sound || !opt.music) { AC.next = ctx.currentTime + 0.05; return; }
  const world = WORLDS[G.world], key = world.key, len = 60 / (world.bpm + (G.fever > 0 ? 28 : 0) + (boss.on ? 14 : 0)) / 4;
  while (AC.next < ctx.currentTime + 0.12) {
    const s = AC.step, t = AC.next, bar = (s >> 4) % 4;
    if (s % 4 === 0) tone(130, 0.14, 0.32, "sine", 40, t);
    if (s % 4 === 2) noise(0.05, 0.06, "highpass", 7000, 9000, t);
    if (s % 8 === 4) noise(0.11, 0.09, "bandpass", 1800, 1200, t);
    if (s % 4 === 2) tone(BASS[bar] * 2 * key, 0.2, 0.12, "sawtooth", 0, t);
    if (G.state === "play" || G.fever > 0 ? s % 2 === 0 : s % 4 === 0) tone(PENTA[(ARP[((s >> 1) + G.world * (s >> 4)) % 8] + bar) % 10] * key / (G.fever > 0 ? 1 : 2), 0.16, 0.045, "triangle", 0, t);
    AC.step = (s + 1) % 64; AC.next += len;
  }
}
function arpeggio(n, base) { if (!AC.ctx) return; const t = AC.ctx.currentTime; for (let i = 0; i < n; i++) tone(PENTA[(base + i) % 10], 0.22, 0.12, "square", 0, t + i * 0.055); }
