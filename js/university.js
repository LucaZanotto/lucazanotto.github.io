/* University: the walker with its joint curves, the walkthrough of the master's thesis, the plié. */
import { createStage, calm } from './stage.js';
import { joint, leg, hipY, STRIDE } from './gait.js';
const $ = s => document.querySelector(s);

/* ---------- walker and curves ---------- */
const wide = matchMedia('(min-width:861px)'), box = $('#curves'), canvas = $('#stage'), button = $('#play');
const RANGE = { hip: [-20, 45], knee: [-5, 70], ankle: [-25, 20] };
const plots = [...box.querySelectorAll('figure')].map(fig => {
  const name = fig.dataset.joint, [a, b] = RANGE[name], svg = fig.querySelector('svg'), y = v => 105 - (v - a) / (b - a) * 100;
  const path = off => Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${i * 3} ${y(joint[name](i + off)).toFixed(1)}`).join('');
  svg.innerHTML = `<line x1="0" x2="300" y1="${y(0)}" y2="${y(0)}"/><path class="pl" d="${path(50)}"/><path class="pr" d="${path(0)}"/><line class="now" y1="0" y2="110"/>`;
  return { name, now: svg.querySelector('.now'), out: fig.querySelector('output') };
});
const show = phase => {
  const p = ((phase % 100) + 100) % 100;
  for (const g of plots) { g.now.setAttribute('x1', p * 3); g.now.setAttribute('x2', p * 3); g.out.textContent = `${Math.round(joint[g.name](p))}°`.replace('-', '\u2212'); }
  box.setAttribute('aria-valuenow', Math.round(p));
};
const POSE = { true: { shape: 0, yaw: -78, pitch: 5, dist: 3.05, y: 0, sx: .40, sy: .205, trail: .75, tint: 1, scan: 0 }, false: { shape: 0, yaw: -74, pitch: 5, dist: 5, y: 0, sx: 0, sy: 0, trail: .55, tint: 1, scan: 0 } };
let stage = null;
try { stage = createStage(canvas, { start: POSE[wide.matches], tick: s => { Object.assign(s.aim, POSE[wide.matches], wide.matches ? null : { ...s.fit($('.gap'), 1.12, .9), sx: .14 }); show(s.phase); } }); } catch (e) { console.warn(e); }
if (stage) {
  stage.phase = 64; stage.step(0, true); canvas.classList.add('on'); stage.turnable($('.open'));
  const label = () => { button.textContent = stage.playing ? 'Pause' : 'Play'; }; label();
  button.addEventListener('click', () => { stage.playing = !stage.playing; label(); });
  const scrub = e => {
    const r = [...box.querySelectorAll('svg')].map(s => s.getBoundingClientRect()).reduce((m, r) => Math.abs(e.clientX - (r.left + r.width / 2)) < Math.abs(e.clientX - (m.left + m.width / 2)) ? r : m);
    stage.phase = Math.floor(stage.phase / 100) * 100 + Math.max(0, Math.min(99.9, (e.clientX - r.left) / r.width * 100));
  };
  box.addEventListener('pointerdown', e => { stage.held = true; box.setPointerCapture(e.pointerId); scrub(e); });
  box.addEventListener('pointermove', e => { if (stage.held) scrub(e); });
  for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { stage.held = false; });
  box.addEventListener('keydown', e => { const d = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 10, PageDown: -10 }[e.key]; if (!d) return; e.preventDefault(); stage.playing = false; label(); stage.phase += d; });
} else { button.hidden = true; show(0); }

/* ---------- a canvas that redraws only while it is on screen ---------- */
export function scene(canvas, draw) {
  const c = canvas.getContext('2d'); let W = 0, H = 0, on = false, id = 0, last = 0, T = 0;
  const size = () => { const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = b.width; H = b.height; canvas.width = W * d; canvas.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  const paint = dt => { c.clearRect(0, 0, W, H); draw(c, W, H, T, dt); };
  const loop = t => { const dt = Math.min(50, t - last); last = t; T += dt / 1000; paint(dt); id = requestAnimationFrame(loop); };
  new ResizeObserver(() => { size(); paint(1000); }).observe(canvas);
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !on && !calm) { last = performance.now(); id = requestAnimationFrame(loop); } if (!v) cancelAnimationFrame(id); on = v; }).observe(canvas);
  canvas.paint = (t = 0) => { T = t; size(); paint(1000); };
  return { paint };
}

/* ---------- master's thesis: markers, then curves, then groups ---------- */
{
  const el = $('#thesis'), steps = [...document.querySelectorAll('.steps li')], notes = [...document.querySelectorAll('#walk-notes p')], N = 264, MINT = '#e0f6ed', CORAL = '#ff8062', IOD = '#f3b85f', MID = '#4d9f91';
  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = () => (r() + r() + r() + r() - 2) * .62;
  const P = Array.from({ length: N }, () => ({ x: 0, y: 0, s: 2, c: [224, 246, 237], a: 1 }));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const col = { m: rgb(MINT), c: rgb(CORAL), i: rgb(IOD), d: rgb(MID) };
  const blobs = Array.from({ length: N }, (_, i) => { const k = i % 4; return { k, x: [.30, .43, .70, .60][k] + g() * .085, y: [.36, .67, .33, .66][k] + g() * .10 }; });
  let step = 0, mix = [1, 0, 0], first = true;
  const targets = [
    (i, W, H, T) => { // where the markers have been
      const S = Math.min(H * .86, W * .62), k = i % 4, back = Math.floor(i / 4) * 2.4, p = T * 38 - back, l = leg(p + (k > 1 ? 50 : 0)), q = k % 2 ? l.knee : l.ankle, hy = hipY(p);
      return { x: W * .70 - back / 100 * STRIDE * S + q[0] * S, y: H * .84 - (hy - q[1]) * S, s: 2.1, c: k > 1 ? col.c : col.m, a: Math.max(0, 1 - back / 165) };
    },
    (i, W, H) => { // the knee angle over one stride, right and left
      const half = N / 2, k = i % half, u = k / (half - 1), left = i >= half, v = joint.knee(u * 100 + (left ? 6 : 0)) * (left ? .74 : 1);
      return { x: W * (.12 + .74 * u), y: H * (.74 - v / 66 * .46), s: 2.4, c: left ? col.c : col.m, a: 1 };
    },
    (i, W, H) => { const b = blobs[i]; return { x: W * b.x, y: H * b.y, s: 3.2, c: [col.m, col.c, col.i, col.d][b.k], a: 1 }; }
  ];
  const line = (c, pts, col, w = 1.6, dash = []) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); c.setLineDash([]); };
  const S = scene(el, (c, W, H, T, dt) => {
    const k = 1 - Math.exp(-dt / 190); mix = mix.map((m, i) => m + ((i === step) - m) * Math.min(1, k * .8)); const font = Math.max(13, Math.min(16, W / 44));
    c.font = `500 ${font}px "LZ Sans",sans-serif`; c.lineJoin = c.lineCap = 'round';
    if (mix[0] > .01) { // the body now, and two cameras
      c.globalAlpha = mix[0]; const Z = Math.min(H * .86, W * .62), p = T * 38, hy = hipY(p), at = q => [W * .70 + q[0] * Z, H * .84 - (hy - q[1]) * Z], hip = [0, 0], sh = [.012, -.29];
      line(c, [[0, H * .84 + 3], [W, H * .84 + 3]], '#2b625c');
      for (const [x, y, d] of [[W * .1, H * .16, 1], [W * .93, H * .13, -1]]) {
        for (const q of [at([.03, -.4]), at(leg(p).toe)]) line(c, [[x, y], q], 'rgba(224,246,237,.28)', 1, [2, 7]);
        c.fillStyle = MINT; c.fillRect(x - 13, y - 9, 26, 18); c.beginPath(); c.arc(x + d * 13, y + 4, 7, 0, 7); c.fill(); c.fillStyle = '#0b3d3a'; c.beginPath(); c.arc(x + d * 13, y + 4, 3, 0, 7); c.fill();
      }
      for (const [o, q] of [[50, CORAL], [0, MINT]]) { const l = leg(p + o); line(c, [hip, l.knee, l.ankle, l.toe].map(at), q, 2.6); line(c, [l.ankle, l.heel].map(at), q, 2.6); c.fillStyle = q; for (const j of [l.knee, l.ankle, l.heel, l.toe]) { c.beginPath(); c.arc(...at(j), 5.5, 0, 7); c.fill(); } }
      line(c, [hip, sh, [.028, -.38]].map(at), '#fff', 2.2); c.fillStyle = '#fff'; for (const [j, s] of [[hip, 5.5], [sh, 5.5], [[.028, -.41], 11]]) { c.beginPath(); c.arc(...at(j), s, 0, 7); c.fill(); }
    }
    if (mix[1] > .01) { // what gets measured on a curve
      c.globalAlpha = mix[1]; const X = u => W * (.12 + .74 * u), Y = v => H * (.74 - v / 66 * .46);
      c.fillStyle = 'rgba(224,246,237,.07)'; c.fillRect(X(.6), H * .14, X(1) - X(.6), H * .64); line(c, [[X(0), H * .78], [X(1), H * .78]], '#4d9f91');
      const top = Y(62), low = Y(4), x = X(.72) + W * .115; line(c, [[X(.72), top], [x + 6, top]], '#fff', 1.2, [3, 5]); line(c, [[X(.4), low], [x + 6, low]], '#fff', 1.2, [3, 5]); line(c, [[x, top + 5], [x, low - 5]], '#fff', 1.8);
      for (const [y, d] of [[top, 1], [low, -1]]) line(c, [[x - 5, y + 9 * d], [x, y + 3 * d], [x + 5, y + 9 * d]], '#fff', 1.8);
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText('how much', x + 12, (top + low) / 2 - 4); c.fillText('it moves', x + 12, (top + low) / 2 + font * 1.05);
      c.textAlign = 'center'; c.fillText('foot in the air', X(.8), H * .78 + font * 1.6); c.fillText('foot on the ground', X(.3), H * .78 + font * 1.6);
      const a = Y(joint.knee(66)), b = Y(joint.knee(72) * .74); c.textAlign = 'right'; c.fillText('right', X(.62), Y(joint.knee(66.5))); c.fillStyle = CORAL; c.fillText('left', X(.535), Y(joint.knee(64) * .74));
    }
    if (mix[2] > .01) { // groups
      c.globalAlpha = mix[2] * .9; [[.30, .36, '#e0f6ed'], [.43, .67, CORAL], [.70, .33, IOD], [.60, .66, '#4d9f91']].forEach(([x, y, q]) => { c.strokeStyle = q; c.lineWidth = 1.4; c.setLineDash([2, 7]); c.beginPath(); c.ellipse(W * x, H * y, W * .125, H * .165, 0, 0, 7); c.stroke(); c.setLineDash([]); });
    }
    P.forEach((p, i) => {
      const t = targets[step](i, W, H, T), q = first ? 1 : Math.min(1, k * (.55 + (i * 37 % 100) / 90) * (step === 0 && mix[0] > .9 ? 9 : 1));
      p.x += (t.x - p.x) * q; p.y += (t.y - p.y) * q; p.s += (t.s - p.s) * q; p.a += (t.a - p.a) * q; p.c = p.c.map((v, j) => v + (t.c[j] - v) * q);
      if (p.a < .02) return; c.globalAlpha = p.a; c.fillStyle = `rgb(${p.c.map(Math.round)})`; c.beginPath(); c.arc(p.x, p.y, p.s * Math.max(.8, W / 760), 0, 7); c.fill();
    });
    first = false; c.globalAlpha = 1;
  });
  const go = i => { step = i; steps.forEach((s, j) => s.classList.toggle('on', j === i)); notes.forEach((s, j) => s.classList.toggle('on', j === i)); if (calm) { mix = [0, 1, 2].map(j => +(j === i)); first = true; S.paint(1000); } };
  go(0); el.go = go;
  const watch = () => { const y = innerHeight * (wide.matches ? .55 : .78); let k = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < y) k = i; }); if (k !== step) go(k); };
  addEventListener('scroll', watch, { passive: true }); watch();
}

/* ---------- bachelor's thesis: how far the heel rises in a grand plié ---------- */
{
  const el = $('#plie'), INK = '#0a2826', TEAL = '#0f6f65', PALE = '#8dbbab';
  const e = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  // depth of the bend over the sequence: two demi pliés, then a grand plié
  const bend = t => { const w = (a, b) => t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI) ** 1.5 : 0; return Math.max(.36 * w(.02, .24), .36 * w(.26, .48), w(.52, .96)); };
  const lift = d => 40 * e((d - .38) / .62);
  scene(el, (c, W, H, T) => {
    const t = calm ? .74 : (T / 9) % 1, d = bend(t), a = lift(d) * Math.PI / 180, tall = H * .70, U = tall / 1.0, gx = W * (W < 500 ? .30 : .30), gy = H * .72, F = .115 * U, L1 = .245 * U, L2 = .25 * U, dot = Math.max(4, U * .012);
    c.lineCap = c.lineJoin = 'round'; const line = (p, q = INK, w = 3) => { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); p.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.stroke(); }, disc = (p, r, q = INK) => { c.fillStyle = q; c.beginPath(); c.arc(...p, r, 0, 7); c.fill(); };
    const pose = (d, a, alpha) => {
      c.globalAlpha = alpha; const ball = [gx + F * .55, gy], toe = [ball[0] + F * .38, gy], heel = [ball[0] - F * Math.cos(a) * 1.05, gy - F * Math.sin(a) * 1.05], ank = [heel[0] + .02 * U + Math.sin(a) * .01 * U, heel[1] - .035 * U];
      const hip = [ank[0] + .02 * U * (1 - d) - .03 * U * d, ank[1] - (L1 + L2) * (.985 - .60 * d)], dx = hip[0] - ank[0], dy = hip[1] - ank[1], l = Math.hypot(dx, dy), m = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - m * m)), knee = [ank[0] + dx * m / l - dy / l * h, ank[1] + dy * m / l + dx / l * h];
      const sh = [hip[0] + .005 * U, hip[1] - .29 * U], head = [sh[0] + .012 * U, sh[1] - .12 * U]; return { ball, toe, heel, ank, hip, knee, sh, head };
    };
    const bones = (P, q, w) => { line([P.heel, P.ball, P.toe], q, w); line([P.heel, P.ank, P.ball], q, w); line([P.ank, P.knee, P.hip, P.sh, P.head], q, w); };
    c.globalAlpha = 1; line([[W * .06, gy + dot], [W * .56, gy + dot]], PALE, 2);
    for (const k of [0, .5]) { const P = pose(k, lift(k) * Math.PI / 180, .28); bones(P, TEAL, 1.6); } 
    const P = pose(d, a, 1); bones(P, INK, Math.max(3, U * .009)); for (const j of ['ball', 'heel', 'ank', 'knee', 'hip', 'sh']) disc(P[j], dot * 1.25); disc(P.head, U * .038);
    // the angle between the foot and the floor
    const R = F * 1.75; if (a > .01) { c.fillStyle = 'rgba(15,111,101,.22)'; c.beginPath(); c.moveTo(...P.ball); c.arc(...P.ball, R, Math.PI, Math.PI + a); c.fill(); line([P.ball, [P.ball[0] - R * Math.cos(a), P.ball[1] - R * Math.sin(a)]], TEAL, 2); } line([P.ball, [P.ball[0] - R, P.ball[1]]], TEAL, 2);
    const f = Math.max(14, W / 46); c.fillStyle = TEAL; c.font = `600 ${f * 1.35}px "LZ Sans",sans-serif`; c.textAlign = 'right'; c.fillText(`${Math.round(a * 180 / Math.PI)}°`, P.ball[0] - R - 10, gy - 4);
    // the same angle over time
    const x0 = W * .60, x1 = W * .95, y0 = H * .72, y1 = H * .26, X = u => x0 + (x1 - x0) * u, Y = v => y0 - v / 44 * (y0 - y1); line([[x0, y0 + dot], [x1, y0 + dot]], PALE, 2);
    const curve = to => { const n = Math.max(2, Math.ceil(to * 120)); return Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * to, b = bend(u); return [X(u), Y(lift(b) + 3.2 * (u < .5 ? b / .36 : 0))]; }); };
    line(curve(1), PALE, 2); const now = curve(Math.max(.01, t)); line(now, TEAL, 3.4); disc(now.at(-1), dot * 1.5, INK);
    c.fillStyle = INK; c.font = `400 ${f}px "LZ Sans",sans-serif`; c.textAlign = 'left'; c.fillText(W > 560 ? 'Angle between foot and floor' : 'Foot angle', x0, y1 - f * 1.1); c.textAlign = 'center'; if (W > 560) { c.fillText('two demi-pliés', X(.24), y0 + dot + f * 1.7); c.fillText('grand plié', X(.74), y0 + dot + f * 1.7); }
  });
}
