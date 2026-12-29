'use strict';
function mold(parts) {
  const P = [], N = [], C = [], K = [], o3 = new THREE.Object3D(), cl = new THREE.Color();
  for (const [geo, color, pos, rot, scl, k] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    o3.position.set(...(pos || [0, 0, 0])); o3.rotation.set(...(rot || [0, 0, 0]));
    if (typeof scl === "number") o3.scale.setScalar(scl); else o3.scale.set(...(scl || [1, 1, 1]));
    o3.updateMatrix(); g.applyMatrix4(o3.matrix); cl.set(color);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(cl.r, cl.g, cl.b); K.push(k || 0); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute("aBase", new THREE.Float32BufferAttribute(C, 3)); o.setAttribute("aPart", new THREE.Float32BufferAttribute(K, 1));
  return o;
}
const mBox = (x, y, z) => new THREE.BoxGeometry(x, y, z), mBall = (q, a = 12, b = 9) => new THREE.SphereGeometry(q, a, b), mCyl = (a, b, h, n = 20, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o), mRing = (q, t, n = 24) => new THREE.TorusGeometry(q, t, 8, n);
const LUMP = [[0, 0, 0, .62], [.52, .1, .12, .5], [-.46, .16, .2, .52], [.08, .16, -.52, .5], [-.12, .1, .56, .46], [.34, .36, -.3, .36], [-.36, .4, -.24, .38], [.1, .5, .2, .42]];
const corn = (s, x, y, z, a, k, seg = 10) => LUMP.map((l, i) => { const c = Math.cos(a), n = Math.sin(a); return [mBall(l[3], seg, seg - 3), i % 3 ? 0xfffaea : 0xfff0cc, [x + (l[0] * c - l[2] * n) * s, y + l[1] * s, z + (l[0] * n + l[2] * c) * s], [0, 0, 0], [s, s * .92, s], k]; });
const eyePair = (s, y, z, g) => [[mBall(.2 * s), 0xffffff, [-g, y, z]], [mBall(.2 * s), 0xffffff, [g, y, z]], [mBall(.11 * s), 0x1c120c, [-g, y + .13 * s, z + .03]], [mBall(.11 * s), 0x1c120c, [g, y + .13 * s, z + .03]]];
const wedge = (n, r1, r2, h, y) => Array.from({ length: n }, (_, i) => [new THREE.CylinderGeometry(r1, r2, h, 3, 1, true, i / n * 6.2832, 6.2832 / n), i % 2 ? 0xffffff : 0xffffff, [0, y, 0], , , i % 2]);
const rimGeo = n => Array.from({ length: n }, (_, i) => { const g = new THREE.RingGeometry(.8, 1.06, 3, 1, i / n * 6.2832, 6.2832 / n); g.rotateX(-Math.PI / 2); return [g, 0xffffff, [0, 1.12, 0], , , i % 2]; });
const kernelShape = (s, y, k) => { const g = mBall(1, 18, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), q = x < 0 ? 1 + x * .55 : 1; p.setXYZ(i, x * 1.08, p.getY(i) * .82 * (.4 + q * .6), p.getZ(i) * q); } g.computeVertexNormals(); return [[g, 0xffffff, [0, y, 0], , s, k], [mBall(.34 * s, 10, 8), 0xfff6dc, [-.86 * s, y, 0], , [1, .8, .8], 0]]; };
const paddle = () => { const s = new THREE.Shape(); s.moveTo(-.1, -.3); s.absarc(0, 0, .3, -Math.PI / 2, Math.PI / 2, true); s.lineTo(1.1, .13); s.quadraticCurveTo(1.5, .3, 1.85, .24); s.quadraticCurveTo(2.2, .16, 2.2, 0); s.quadraticCurveTo(2.2, -.16, 1.85, -.24); s.quadraticCurveTo(1.5, -.3, 1.1, -.13); s.lineTo(0, -.3); const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 2, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g; };
const angry = (y, z, s) => [[mBall(.2 * s), 0xffffff, [-.32 * s, y, z]], [mBall(.2 * s), 0xffffff, [.32 * s, y, z]], [mBall(.1 * s), 0x1c120c, [-.28 * s, y + .06 * s, z + .15 * s]], [mBall(.1 * s), 0x1c120c, [.28 * s, y + .06 * s, z + .15 * s]], [mBox(.42 * s, .1 * s, .12), 0x3a1a10, [-.32 * s, y + .26 * s, z + .1], [0, 0, -.4]], [mBox(.42 * s, .1 * s, .12), 0x3a1a10, [.32 * s, y + .26 * s, z + .1], [0, 0, .4]], [mBox(.55 * s, .16 * s, .1), 0x4a1014, [0, y - .38 * s, z + .1 * s]], [mBox(.12 * s, .1 * s, .12), 0xffffff, [-.1 * s, y - .34 * s, z + .12 * s]], [mBox(.12 * s, .1 * s, .12), 0xffffff, [.12 * s, y - .34 * s, z + .12 * s]]];
const SHAPES = {
  bumperBase: () => [...wedge(16, 1, .8, 1.1, .56), ...rimGeo(16), [mCyl(.8, .8, .04), 0xe8d8b0, [0, 1.02, 0]]],
  bumperGem: () => [...corn(.42, 0, 1.12, 0, 0, .12, 8), ...[0, 1, 2, 3, 4].flatMap(i => corn(.3, Math.cos(i * 1.257) * .5, 1.05, Math.sin(i * 1.257) * .5, i, .12, 7))],
  flipper: () => [[paddle(), 0xffffff, [0, .05, 0], , , 1], [mCyl(.17, .17, .1, 18), 0xfff6e0, [0, .38, 0]]],
  brick: () => [[mBox(.62, .4, .5), 0xffffff, [0, .22, 0], , , 1], [mBox(.2, .42, .52), 0xfff6dc, [.22, .22, 0], , , .35], [mBox(.5, .02, .08), 0xffffff, [-.02, .43, -.1], , , .3]],
  target: () => [[mCyl(.24, .27, .62, 16), 0xffffff, [0, -.1, 0]], [mCyl(.2, .25, .16, 16), 0xb8c0c8, [0, .28, 0]], [mCyl(.275, .275, .2, 16, true), 0xe0262c, [0, -.12, 0]], ...[0, 1, 2, 3].map(i => [mBall(.035, 6, 5), 0x3a3a3a, [Math.cos(i * 1.57) * .09, .37, Math.sin(i * 1.57) * .09]])],
  boss: () => [...corn(1.05, 0, -.1, 0, .4, .55, 14), ...angry(.15, .82, 1.15)],
  kernelBoss: () => [...kernelShape(1.15, 0, 1).map(p => { p[3] = [0, 0, -1.57]; if (p[2][0]) p[2] = [0, .98, 0]; return p; }), ...angry(-.1, .95, 1.15)],
  cluster: () => corn(.8, 0, 0, 0, 0, .1, 9),
  rail: () => [[mBox(1, .6, .22), 0xf6ecd8], [mBox(1, .08, .3), 0xd9c8a8, [0, -.27, 0]]],
  post: () => [[mCyl(.13, .19, .95, 10), 0xffc928, [0, .48, 0]], ...Array.from({ length: 20 }, (_, i) => [mBall(.065, 6, 5), i % 2 ? 0xffd84a : 0xffba1a, [Math.cos(i * 1.257 + (i / 5 | 0) * .6) * .17, .2 + (i / 5 | 0) * .2, Math.sin(i * 1.257 + (i / 5 | 0) * .6) * .17]]), [mBall(.14, 8, 6), 0xffd84a, [0, .96, 0]], ...[0, 1, 2].map(i => [mBall(1, 8, 6), 0x5aa83a, [Math.cos(i * 2.1) * .2, .22, Math.sin(i * 2.1) * .2], [0, -i * 2.1, .3], [.06, .3, .16]])]
};
const artGeo = name => mold(SHAPES[name]());
function artMat(color, tinted) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uGlow: { value: 0 }, uTime },
    defines: tinted ? { TINTED: "" } : {},
    vertexShader: "attribute float aPart;attribute vec3 aBase;\n#ifdef TINTED\nattribute vec3 aCol;\n#endif\nuniform vec3 uCol;varying vec3 n,c,e;void main(){vec4 p=vec4(position,1.);vec3 nn=normal;vec3 t=uCol;\n#ifdef TINTED\nt=aCol;\n#endif\nc=mix(aBase,aBase*t,aPart);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;\n#endif\np=modelMatrix*p;e=cameraPosition-p.xyz;n=mat3(modelMatrix)*nn;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: "uniform float uGlow;varying vec3 n,c,e;void main(){vec3 N=normalize(n),E=normalize(e),D=normalize(vec3(-.45,.72,.42));float d=max(dot(N,D),0.),f=pow(1.-max(dot(N,E),0.),3.);vec3 col=c*(.56+.52*d)*mix(vec3(1.,.93,.86),vec3(1.),d);col+=vec3(1.,.96,.86)*(pow(max(dot(reflect(-D,N),E),0.),26.)*.28+f*.10);col=mix(col,vec3(1.,.97,.82),clamp(uGlow,0.,1.)*.55);gl_FragColor=vec4(col,1.);}"
  });
}
