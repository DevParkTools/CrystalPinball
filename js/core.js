'use strict';
const MP={on:false,hold:false,match:null};
THREE.ColorManagement.enabled = false;

const $ = id => document.getElementById(id);
const canvas = $("gl"), body = document.body;
const MAXB = 30, BR = 0.28, STEP = 1 / 120, SUB = 4, TRAIL = 16, MAXP = 1600, GRAV = 14, VMAX = 26;
const rand = (a, b) => a + Math.random() * (b - a);

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const opt = Object.assign({ sound: true, bloom: true, shake: true, flash: true, music: true, vibe: true }, store.get("cp_opt", {}));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
renderer.setClearColor(0x241a16, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 300);
const uTime = { value: 0 }, uFever = { value: 0 };

const PAL = [0xffd23a,0xffa02a,0xffe27a,0xff7a6a,0xf7b54a,0x9ad46a,0xffc0a0,0xfff0b0,0xd88a4a,0x8ad0c8].map(h => new THREE.Color(h));
const WHITE = new THREE.Color(1, 1, 1);
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
const dummy = new THREE.Object3D();
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
