/* The dotted stage behind every page.
   One cloud of dots that can be a walking person (0), a knowledge graph (1)
   or a surface made of real heartbeats (2), and can flow from one to the next. */
import { buildBody, PIVOT } from './body.js';
import { angles, arm, hipY, STRIDE } from './gait.js';
import { SURFACE, ROWS, COLS, ODD } from './beats.js';

const TAU = Math.PI * 2, D = Math.PI / 180;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- small maths ---------- */
const rot = (pitch, yaw) => { // forward swing about the side axis, then a turn about the vertical
  const c = Math.cos(pitch), s = Math.sin(pitch), C = Math.cos(yaw), S = Math.sin(yaw);
  return [C, -s * S, c * S, 0, c, s, -S, -s * C, c * C];
};
const bone = (R, from, to) => { // rotate about a rest point and move it to its place in the world
  const m = new Array(12);
  for (let i = 0; i < 3; i++) {
    const a = R[i * 3], b = R[i * 3 + 1], c = R[i * 3 + 2];
    m[i * 4] = a; m[i * 4 + 1] = b; m[i * 4 + 2] = c; m[i * 4 + 3] = to[i] - (a * from[0] + b * from[1] + c * from[2]);
  }
  return m;
};
const put = (m, p) => [0, 4, 8].map(i => m[i] * p[0] + m[i + 1] * p[1] + m[i + 2] * p[2] + m[i + 3]);
const flip = (p, s) => [p[0] * s, p[1], p[2]];

/* ---------- skeleton ---------- */
function skeleton(p) {
  const w = p / 100 * TAU, M = [], hip = [.012 * Math.sin(w), hipY(p) + .003, 0];
  const yaw = 4.5 * D * Math.cos(w);
  M[0] = bone(rot(0, yaw), [0, .53, 0], hip);
  M[1] = bone(rot(2.5 * D, -yaw * 1.3), PIVOT.waist, put(M[0], PIVOT.waist));
  M[2] = bone(rot(-1 * D, 0), PIVOT.neck, put(M[1], PIVOT.neck));
  for (const [s, off, ar, lg] of [[-1, 0, 3, 7], [1, 50, 5, 10]]) {
    const a = arm(p + off), l = angles(p + off), P = k => flip(PIVOT[k], s);
    M[ar] = bone(rot(a.upper, 0), P('shoulder'), put(M[1], P('shoulder')));
    M[ar + 1] = bone(rot(a.fore, 0), P('elbow'), put(M[ar], P('elbow')));
    M[lg] = bone(rot(l.thigh, 0), P('hip'), put(M[0], P('hip')));
    M[lg + 1] = bone(rot(l.shank, 0), P('knee'), put(M[lg], P('knee')));
    M[lg + 2] = bone(rot(l.foot, 0), P('ankle'), put(M[lg + 1], P('ankle')));
  }
  return M;
}
// reflective markers, placed as in a gait laboratory: [bone on the right, bone on the left, rest point, leaves a trail]
const MARKS = [];
for (const [r, l, p, trail] of [
  [1, 1, [.116, .818, 0]], [3, 5, [.160, .634, 0]], [4, 6, [.166, .487, 0], 1], [0, 0, [.072, .556, .062]],
  [7, 10, [.112, .505, 0]], [7, 10, [.084, .288, 0], 1], [8, 11, [.068, .046, 0], 1], [9, 12, [.046, .030, -.043]], [9, 12, [.072, .020, .074], 1]
]) for (const s of [-1, 1]) MARKS.push({ b: s < 0 ? r : l, p: flip(p, s), s, trail });
MARKS.push({ b: 0, p: [0, .556, -.074], s: 0 }, { b: 1, p: [0, .842, -.052], s: 0 });
const PATHS = MARKS.map(() => new Float32Array(600));
for (let i = 0; i < 200; i++) { const M = skeleton(i / 2); MARKS.forEach((m, k) => PATHS[k].set(put(M[m.b], m.p), i * 3)); }

/* ---------- graph ---------- */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
export function wildGraph(n = 30, seed = 23) { // a loose network, pushed apart until it breathes
  const r = rng(seed), nodes = [], edges = [];
  for (let i = 0; i < n; i++) nodes.push({ p: [r() - .5, r() - .5, r() - .5], r: i < 5 ? .052 - i * .005 : .012 + r() * .017 });
  for (let i = 1; i < n; i++) edges.push([i, i < 5 ? 0 : Math.floor(r() * 5)]);
  for (let i = 0; i < n * .45; i++) { const a = 5 + Math.floor(r() * (n - 5)), b = 5 + Math.floor(r() * (n - 5)); if (a !== b) edges.push([a, b]); }
  for (let k = 0; k < 400; k++) {
    const f = nodes.map(() => [0, 0, 0]);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const d = nodes[i].p.map((v, q) => v - nodes[j].p[q]), l = Math.hypot(...d) + .01, g = .0022 * (i < 5 && j < 5 ? 5 : 1) / (l * l * l);
      d.forEach((v, q) => { f[i][q] += v * g; f[j][q] -= v * g; });
    }
    for (const [a, b] of edges) nodes[a].p.forEach((v, q) => { const g = (nodes[b].p[q] - v) * (a < 5 && b < 5 ? .02 : .05); f[a][q] += g; f[b][q] -= g; });
    nodes.forEach((m, i) => { m.p = m.p.map((v, q) => v + Math.max(-.03, Math.min(.03, f[i][q])) - v * .02); });
  }
  const top = Math.max(...nodes.map(m => Math.hypot(...m.p)));
  nodes.forEach(m => { m.p = m.p.map(v => v / top * .60); });
  return { nodes, edges };
}
function graphDots({ nodes, edges }, N) {
  const area = nodes.reduce((s, n) => s + 4 * Math.PI * n.r * n.r, 0);
  const len = edges.map(([a, b]) => Math.hypot(...nodes[a].p.map((v, i) => v - nodes[b].p[i])) - nodes[a].r - nodes[b].r);
  const total = len.reduce((s, v) => s + v, 0), E = Math.min(Math.floor(N * .55), Math.floor(total / .0042)), out = [];
  let used = 0;
  nodes.forEach((n, i) => {
    const c = i === nodes.length - 1 ? N - E - used : Math.floor((N - E) * (4 * Math.PI * n.r * n.r) / area); used += c;
    for (let k = 0; k < c; k++) {
      const y = 1 - 2 * (k + .5) / c, q = Math.sqrt(1 - y * y), a = k * 2.39996323, d = [q * Math.cos(a), y, q * Math.sin(a)];
      out.push({ p: n.p.map((v, j) => v + d[j] * n.r), n: d, id: i, t: 0 });
    }
  });
  let e = 0;
  edges.forEach(([a, b], i) => {
    const c = i === edges.length - 1 ? E - e : Math.floor(E * len[i] / total); e += c;
    const A = nodes[a], B = nodes[b], d = B.p.map((v, j) => v - A.p[j]), l = Math.hypot(...d);
    for (let k = 0; k < c; k++) {
      const t = (A.r + (k + .5) / c * (l - A.r - B.r)) / l;
      out.push({ p: A.p.map((v, j) => v + d[j] * t), n: [0, 0, 0], id: 64 + i, t });
    }
  });
  return out;
}

/* ---------- shaders ---------- */
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aSkin;
layout(location=3) in vec3 aG; layout(location=4) in vec3 aGn; layout(location=5) in vec2 aGi;
layout(location=6) in vec2 aW; layout(location=7) in vec2 aRnd;
uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uB[39]; uniform sampler2D uBeats;
uniform float uShape, uTime, uPx, uTint, uPass, uScan, uSize; uniform float uHi[128]; uniform float uPick;
out vec4 vC;
const vec3 MINT=vec3(.878,.965,.925), DEEP=vec3(.165,.51,.455), CORAL=vec3(1.,.50,.385);
vec3 sk(vec3 p,int b){return vec3(dot(uB[b*3],vec4(p,1.)),dot(uB[b*3+1],vec4(p,1.)),dot(uB[b*3+2],vec4(p,1.)));}
vec3 sn(vec3 n,int b){return vec3(dot(uB[b*3].xyz,n),dot(uB[b*3+1].xyz,n),dot(uB[b*3+2].xyz,n));}
float beat(float u,float r){return textureLod(uBeats,vec2(u,(r+.5)/${ROWS}.),0.).r;}
struct Dot{vec3 p;vec3 c;float a;float s;};
Dot body(){
  int a=int(aSkin.x),b=int(aSkin.y); vec3 p=mix(sk(aPos,a),sk(aPos,b),aSkin.z), n=normalize(mix(sn(aNor,a),sn(aNor,b),aSkin.z));
  vec3 v=normalize(uEye-p); float f=dot(n,v);
  float key=max(0.,dot(n,normalize(vec3(-.45,.75,.62)))), rim=pow(1.-max(f,0.),2.6);
  float l=.10+.78*key+.42*rim*smoothstep(-.2,.5,n.y+.5), scan=exp(-pow((p.y-uScan)*70.,2.));
  vec3 c=mix(DEEP,MINT,clamp(l,0.,1.)); float side=aSkin.w;
  c=mix(c,mix(DEEP*.7,CORAL,clamp(l*1.25+.15,0.,1.)),uTint*step(.5,side)*smoothstep(.56,.47,aPos.y));
  c=mix(c,vec3(1.),scan*.55);
  if(uPass>.5) p-=n*.010; 
  return Dot(p,c,smoothstep(.0,.26,f)*(.35+.65*clamp(l+.12,0.,1.))+scan*.35*step(0.,f),.80+.45*clamp(l,0.,1.)+scan*.4);
}
Dot graph(){
  int id=int(aGi.x+.5); float hi=uHi[id], edge=step(63.5,aGi.x);
  vec3 v=normalize(uEye-aG); float f=dot(aGn,v), l=.12+.95*max(0.,dot(aGn,normalize(vec3(-.4,.8,.5))));
  float run=fract(aGi.y*1.0-uTime*.22+float(id)*.37), pulse=smoothstep(.90,1.,run)*edge;
  vec3 c=mix(mix(DEEP,MINT,clamp(l,0.,1.)),mix(DEEP*1.55,MINT,clamp(pulse+hi*.8,0.,1.)),edge);
  c=mix(c,mix(vec3(.62,.40,.14),vec3(1.,.80,.45),clamp(l*1.1+.1,0.,1.)),(1.-edge)*step(1.5,hi)); 
  float a=mix(smoothstep(-.02,.3,f),.62+.38*max(pulse,min(hi,1.)),edge);
  float dimmed=uPick*(1.-step(.5,hi)); a*=1.-.55*dimmed;
  return Dot(aG,c,a,mix(1.02,.74+.95*pulse+.35*hi,edge));
}
Dot wave(){
  float r=mod(aW.y+uTime*1.15,${ROWS}.), u=aW.x, h=beat(u,aW.y), e=.012;
  float hx=(beat(u+e,aW.y)-beat(u-e,aW.y))/(2.*e);
  float z=(r/${ROWS}.-.5), odd=${ODD.map(o => `step(abs(aW.y-${o}.),.2)`).join('+')};
  float edge=smoothstep(0.,.16,u)*smoothstep(1.,.84,u);
  vec3 p=vec3((u-.56)*2.15,(h-.25)*.42*mix(.35,1.,edge)-.17,z*1.75);
  float l=smoothstep(.22,.85,h)*.80+.20+.12*clamp(hx*-.12,0.,1.);
  vec3 c=mix(mix(DEEP,MINT,clamp(l,0.,1.)),CORAL*(.72+.4*clamp(l,0.,1.)),odd);
  float a=smoothstep(-.5,-.30,z)*smoothstep(.5,.40,z)*edge*(.55+.45*clamp(l+odd*.6,0.,1.));
  return Dot(p,c,a,.98+.34*clamp(l,0.,1.)+odd*.4);
}
void main(){
  float s=clamp(uShape,0.,2.), k=floor(min(s,1.999)), t=s-k;
  float q=smoothstep(aRnd.y*.55,aRnd.y*.55+.45,t); Dot A,B;
  if(k<.5){A=body(); B=A; if(t>0.) B=graph();} else {A=graph(); B=A; if(t>0.) B=wave();}
  if(k<.5&&uPass<.5&&t==0.) q=0.;
  float m=sin(q*3.14159); vec3 p=mix(A.p-(k<.5?vec3(0,.5,0):vec3(0)),B.p,q);
  float h=aRnd.x*6.2831; 
  p+=m*vec3(sin(p.y*7.+h+uTime*.6),cos(p.x*6.+h*1.7)*.6,sin(p.x*5.-p.y*4.+h))*.11;
  vec4 c=uVP*vec4(p,1.); gl_Position=c;
  float a=mix(A.a,B.a,q)*mix(1.,.75,m), z=mix(A.s,B.s,q);
  gl_PointSize=uPass>.5?uPx*uSize*5.2/c.w:max(1.,uPx*uSize*z/c.w);
  if(uPass>.5&&a<.05) gl_Position=vec4(2.,2.,2.,1.);
  vC=vec4(mix(A.c,B.c,q),a);
}`;
const FS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o;
void main(){vec2 d=gl_PointCoord-.5; float a=vC.a*smoothstep(.5,.36,length(d)); if(a<.01) discard; o=vec4(vC.rgb*a,a);}`;
const VS2 = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 c; uniform mat4 uVP; uniform float uPx; out vec4 v;
void main(){vec4 p=uVP*vec4(a.xyz,1.); gl_Position=p; gl_PointSize=max(1.,uPx*a.w/p.w); v=c;}`;
const FS2 = `#version 300 es
precision mediump float; in vec4 v; out vec4 o;
void main(){float r=length(gl_PointCoord-.5)*2.; float g=v.a<0.?0.:1.; float k=abs(v.a);
  float a=g>.5?k*smoothstep(1.,.7,r):k*(smoothstep(.44,.34,r)+.34*pow(max(0.,1.-r),2.)); if(a<.004) discard; o=vec4(v.rgb*a,a);}`;

/* ---------- the stage ---------- */
export function createStage(canvas, { graph = wildGraph(), start = {}, tick } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const main = program(VS, FS), extra = program(VS2, FS2);

  const small = Math.min(innerWidth, innerHeight) < 600, gap = small ? .0092 : .0069;
  const B = buildBody(gap), N = B.weight.length, G = graphDots(graph, N);
  // the same dot sits at a similar height in every shape, so the changes flow instead of exploding
  const byBody = Array.from({ length: N }, (_, i) => i).sort((a, b) => B.pos[b * 3 + 1] - B.pos[a * 3 + 1]);
  G.sort((a, b) => b.p[1] - a.p[1]);
  const r = rng(7), F = 21, data = new Float32Array(N * F), per = Math.ceil(N / ROWS);
  const bytes = Uint8Array.from(atob(SURFACE), c => c.charCodeAt(0));
  const along = Array.from({ length: ROWS }, (_, q) => { // equal steps along the curve, so steep beats keep their dots
    const L = [0]; for (let i = 1; i < COLS; i++) L.push(L[i - 1] + Math.hypot(2.15 / COLS, (bytes[q * COLS + i] - bytes[q * COLS + i - 1]) / 255 * .30));
    return t => { const v = t * L[COLS - 1]; let i = 1; while (i < COLS - 1 && L[i] < v) i++; return (i - 1 + (v - L[i - 1]) / (L[i] - L[i - 1]) + .5) / COLS; };
  });
  byBody.forEach((b, i) => {
    const g = G[i], q = Math.floor(i / per) % ROWS;
    data.set([B.pos[b*3], B.pos[b*3+1], B.pos[b*3+2], B.nor[b*3], B.nor[b*3+1], B.nor[b*3+2], B.bone[b*2], B.bone[b*2+1], B.weight[b], B.side[b],
      ...g.p, ...g.n, g.id, g.t, along[q](((i * 7919) % per + .5) / per), q, 0], i * F);
  });
  const rnd = new Float32Array(N * 2); for (let i = 0; i < N; i++) { rnd[i * 2] = r(); rnd[i * 2 + 1] = i / N * .55 + r() * .45; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let o = 0; [[0,3],[1,3],[2,4],[3,3],[4,3],[5,2],[6,2]].forEach(([l, n]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F * 4, o * 4); o += n; });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, COLS, ROWS, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const MAX = 4000, dots = new Float32Array(MAX * 8), dotBuf = gl.createBuffer(), vao2 = gl.createVertexArray();
  gl.bindVertexArray(vao2); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferData(gl.ARRAY_BUFFER, dots.byteLength, gl.DYNAMIC_DRAW);
  for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  const view = { shape: 0, yaw: -52, pitch: 6, dist: 3.1, x: 0, y: 0, z: 0, sx: 0, sy: 0, trail: .5, marks: 1, floor: 1, tint: 0, size: 1, scan: 1, ...start };
  const aim = { ...view }, hi = new Float32Array(128), stage = { view, aim, hi, phase: 97, time: 0, speed: 100 / 2300, playing: !calm, pick: 0, drag: { yaw: 0, pitch: 0, vy: 0 }, ease: 5.5 };
  let W = 0, H = 0, dpr = 1, VP = new Float32Array(16), eye = [0, 0, 0], slow = 0, cap = Math.min(devicePixelRatio || 1, 2);
  stage.resize = () => {
    const b = canvas.getBoundingClientRect(); if (!b.width) return; W = b.width; H = b.height; dpr = cap;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
  };
  function camera() {
    const v = view, yaw = (v.yaw + stage.drag.yaw) * D, pit = Math.max(-5, Math.min(80, v.pitch + stage.drag.pitch)) * D, asp = W / H, f = 1 / Math.tan(15 * D), n = .1, F = 20;
    const d = v.dist, t = [v.x, v.y, v.z], k = [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)];
    eye = t.map((q, i) => q + k[i] * d);
    const R = [Math.cos(yaw), 0, -Math.sin(yaw)], U = [k[1] * R[2] - k[2] * R[1], k[2] * R[0] - k[0] * R[2], k[0] * R[1] - k[1] * R[0]];
    const e = q => -(q[0] * eye[0] + q[1] * eye[1] + q[2] * eye[2]), x = f / asp, z = (F + n) / (n - F), w = 2 * F * n / (n - F);
    // view matrix rows R, U, k and an off-centre projection
    for (let i = 0; i < 4; i++) {
      const r0 = i < 3 ? R[i] : e(R), u0 = i < 3 ? U[i] : e(U), k0 = i < 3 ? k[i] : e(k);
      VP[i * 4] = x * r0 - v.sx * k0; VP[i * 4 + 1] = f * u0 - v.sy * k0; VP[i * 4 + 2] = z * k0 + (i === 3 ? w : 0); VP[i * 4 + 3] = -k0;
    }
  }
  stage.project = p => { const c = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return [(c[0] / c[3] + 1) / 2 * W, (1 - c[1] / c[3]) / 2 * H, c[3]]; };

  function extras() { // floor, trails and markers, only while the person is on stage
    const on = Math.max(0, 1 - view.shape * 3.2); if (!on) return 0;
    let n = 0; const dot = (x, y, z, s, c, a) => { if (n < MAX) dots.set([x, y - .5, z, s, c[0], c[1], c[2], a], n++ * 8); };
    const go = stage.phase / 100 * STRIDE, M = [.72, .95, .87], C = [1, .5, .385], L = [.30, .62, .56];
    if (view.floor > .01) for (let i = -11; i <= 11; i++) for (let j = -26; j <= 16; j++) {
      const x = i * .1, z = j * .1 - (go % .1), q = Math.max(0, 1 - Math.hypot(x / 1.15, (z + .35) / 2.0)); if (q > 0) dot(x, 0, z, .0062, L, on * view.floor * .75 * q);
    }
    if (view.trail > .01) MARKS.forEach((m, k) => {
      if (!m.trail) return;
      for (let q = Math.floor(stage.phase / 1.25) * 1.25, i = 0; i < 230; q -= 1.25, i++) {
        const back = (stage.phase - q) / 100 * STRIDE, a = Math.pow(Math.max(0, 1 - back / (1.9 * view.trail + .5)), 1.4); if (a <= .01) break;
        const u = Math.floor((((q % 100) + 100) % 100) * 2) % 200 * 3, P = PATHS[k];
        dot(P[u], P[u + 1], P[u + 2] - back, .0072, m.s > 0 ? C : M, on * a * .8 * Math.min(1, view.trail * 1.6));
      }
    });
    if (view.marks > .01) { const S = stage.bones; MARKS.forEach(m => { const p = put(S[m.b], m.p); dot(p[0], p[1], p[2], .052, m.s > 0 ? [1, .62, .5] : m.s < 0 ? [.86, 1, .95] : [1, 1, 1], -on * view.marks); }); }
    return n;
  }
  function draw() {
    stage.bones = skeleton(stage.phase); camera();
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { u } = main; gl.useProgram(main.p); gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3f(u.uEye, eye[0], eye[1] + (view.shape < .5 ? .5 : 0), eye[2]); gl.uniform4fv(u.uB, new Float32Array(stage.bones.flat()));
    gl.uniform1f(u.uShape, view.shape); gl.uniform1f(u.uTime, stage.time); gl.uniform1f(u.uPx, H * dpr * 3.73 / 2); gl.uniform1f(u.uTint, view.tint);
    gl.uniform1f(u.uScan, calm ? 9 : view.scan * ((stage.time * .16) % 1.5) + (1 - view.scan) * 9); gl.uniform1f(u.uSize, .0057 * view.size * gap / .0069); gl.uniform1fv(u.uHi, hi); gl.uniform1f(u.uPick, stage.pick);
    const solid = view.shape < .02;
    if (solid) { gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); gl.uniform1f(u.uPass, 1); gl.drawArrays(gl.POINTS, 0, N); gl.colorMask(true, true, true, true); } else gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false); gl.uniform1f(u.uPass, 0); gl.drawArrays(gl.POINTS, 0, N);
    const n = extras();
    if (n) {
      gl.useProgram(extra.p); gl.bindVertexArray(vao2); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots.subarray(0, n * 8));
      gl.uniformMatrix4fv(extra.u.uVP, false, VP); gl.uniform1f(extra.u.uPx, H * dpr * 3.73 / 2); gl.drawArrays(gl.POINTS, 0, n);
    }
  }
  stage.step = (dt, jump) => {
    if (stage.playing && !stage.held) stage.phase += dt * stage.speed;
    if (!calm) stage.time += dt / 1000;
    const k = jump ? 1 : 1 - Math.exp(-dt / 1000 * stage.ease);
    for (const i in aim) view[i] += (aim[i] - view[i]) * k;
    if (Math.abs(aim.shape - view.shape) < .002) view.shape = aim.shape;
    if (!stage.dragging) { stage.drag.yaw += stage.drag.vy * dt / 16; stage.drag.vy *= Math.pow(.94, dt / 16); }
    tick && tick(stage, dt); draw();
  };
  let last = 0, seen = true, id = 0;
  const loop = t => {
    const dt = Math.min(50, t - last || 16); last = t; stage.step(dt);
    if (dt > 30) { if (++slow > 40 && cap > 1) { cap = Math.max(1, cap - .5); slow = 0; stage.resize(); } } else slow = Math.max(0, slow - 1);
    id = requestAnimationFrame(loop);
  };
  stage.run = on => { cancelAnimationFrame(id); if (on && !stage.frozen) id = requestAnimationFrame(t => { last = t; loop(t); }); };
  stage.freeze = () => { stage.frozen = true; cancelAnimationFrame(id); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; stage.run(seen && !document.hidden); }).observe(canvas);
  document.addEventListener('visibilitychange', () => stage.run(seen && !document.hidden));
  new ResizeObserver(() => { stage.resize(); stage.step(0, true); }).observe(canvas);

  // camera settings that fit something `tall` by `wide` body heights into the space of an element
  stage.fit = (el, tall, wide) => {
    const c = canvas.getBoundingClientRect(), b = el.getBoundingClientRect(), k = .536;
    return { dist: Math.max(tall * c.height / (k * b.height), wide * c.height / (k * b.width)), sx: 0, sy: 1 - 2 * (b.top - c.top + b.height / 2) / c.height };
  };
  // turn the figure by dragging sideways
  stage.turnable = el => {
    let x = 0, y = 0, id = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('a,button,[role=slider]')) return; id = e.pointerId; x = e.clientX; y = e.clientY; stage.dragging = true; el.setPointerCapture(id); el.classList.add('turning'); });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return; const dx = (e.clientX - x) * -.38; stage.drag.yaw += dx; stage.drag.vy = dx * .6;
      if (e.pointerType === 'mouse') stage.drag.pitch = Math.max(-12, Math.min(50, stage.drag.pitch + (e.clientY - y) * .2)); x = e.clientX; y = e.clientY;
    });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { id = null; stage.dragging = false; el.classList.remove('turning'); });
  };
  stage.resize(); canvas.stage = stage;
  return stage;
}
