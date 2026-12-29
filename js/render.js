'use strict';
const post = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
const vs = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const pm = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false });
const mBright = pm({ t: { value: null }, p: { value: null }, decay: { value: 0.6 } }, "uniform sampler2D t,p;uniform float decay;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.3,l);gl_FragColor=vec4(max(c,texture2D(p,v).rgb*decay-.004),1.);}");
const mBlur = pm({ t: { value: null }, d: { value: new THREE.Vector2() } }, "uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}");
const mComp = pm({ t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, bloom: { value: 1 }, flash: { value: 0 }, ab: { value: 0 } }, "uniform sampler2D t,a,b,c;uniform float bloom,flash,ab;varying vec2 v;void main(){vec2 o=(v-.5)*ab;vec3 col=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);col+=(texture2D(a,v).rgb*.02+texture2D(b,v).rgb*.03)*bloom;vec2 q=v-.5;col*=1.-dot(q,q)*.2;col+=flash*.16*vec3(1.,.9,.7);gl_FragColor=vec4(col,1.);}");
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mComp); fsq.frustumCulled = false; post.scene.add(fsq);
const rtOpt = { type: THREE.HalfFloatType, depthBuffer: false };
const sceneRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
let accA = new THREE.WebGLRenderTarget(4, 4, rtOpt), accB = new THREE.WebGLRenderTarget(4, 4, rtOpt);
const q1 = new THREE.WebGLRenderTarget(4, 4, rtOpt), q2 = new THREE.WebGLRenderTarget(4, 4, rtOpt), e1 = new THREE.WebGLRenderTarget(4, 4, rtOpt), e2 = new THREE.WebGLRenderTarget(4, 4, rtOpt);
function pass(mat, target) { fsq.material = mat; renderer.setRenderTarget(target); renderer.render(post.scene, post.cam); }
function blur(src, tmp, dst, w, h) {
  mBlur.uniforms.t.value = src.texture; mBlur.uniforms.d.value.set(1 / w, 0); pass(mBlur, tmp);
  mBlur.uniforms.t.value = tmp.texture; mBlur.uniforms.d.value.set(0, 1 / h); pass(mBlur, dst);
}
const gfx = GX.attach({ renderer, camera, comp: mComp, src: "t", uv: "v", ao: 0.9, aoRadius: 0.6, aoFar: 60, aoColor: 0x3a0a10 });
gfx.sunColor.set(0xffe2a0);
const streak = GX.ribbons({ scene, count: MAXB, length: 14, width: BR * 0.8, alpha: 0.5, step: 0.16 });
function streaks() {
  const use = GX.light(); trailMesh.visible = !use;
  for (let i = 0; i < MAXB; i++) {
    const b = balls[i]; if (!b.on) { streak.clear(i); continue; }
    if (Math.hypot(b.vx, b.vy) > 3) streak.push(i, b.x, BR, -b.y); else streak.fade(i);
    if (G.fever > 0) streak.color(i, 1, 0.8, 0.25); else streak.color(i, 1, 1, 0.94);
  }
  streak.flush(camera);
}
function draw() {
  gfx.blur = Math.min(0.5, uFever.value * 0.18 + G.flash * 0.5); gfx.y = 0.6;
  gfx.flare = Math.min(1, uFever.value * 0.35 + G.flash * 0.6) * gfx.sun(-3.6, 1, -7.6);
  gfx.before(sceneRT);
  renderer.setRenderTarget(sceneRT); renderer.render(scene, camera); gfx.after(sceneRT);
  mComp.uniforms.t.value = sceneRT.texture;
  if (opt.bloom) {
    mBright.uniforms.t.value = sceneRT.texture; mBright.uniforms.p.value = accB.texture; pass(mBright, accA);
    blur(accA, q1, q2, q1.width, q1.height);
    blur(q2, e1, e2, e1.width, e1.height);
    mComp.uniforms.a.value = q2.texture; mComp.uniforms.b.value = e2.texture; mComp.uniforms.c.value = accA.texture;
    const t = accA; accA = accB; accB = t;
  }
  mComp.uniforms.bloom.value = opt.bloom ? 1 : 0;
  pass(mComp, null);
}
