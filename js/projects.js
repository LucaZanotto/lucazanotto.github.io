/* Work: one crowd of dots that rearranges itself for each project. All examples are invented. */
import { calm } from './stage.js';
import { scene } from './scene.js';
import { LAND } from './land.js';
const el = document.getElementById('crowd'), steps = [...document.querySelectorAll('.steps li')], notes = [...document.querySelectorAll('#walk-notes p')], wide = matchMedia('(min-width:861px)');
const IT = document.documentElement.lang === 'it';
const N = 1180, WHITE = [255, 255, 255], MINT = [190, 226, 213], MID = [77, 159, 145], LOW = [49, 116, 107], IOD = [243, 184, 95], css = (c, a = 1) => `rgba(${c},${a})`;
let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, GA = Math.PI * (3 - Math.sqrt(5));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const disc = (n, f) => Array.from({ length: n }, (_, k) => { const q = Math.sqrt((k + .5) / n), a = k * GA; return f(Math.cos(a) * q, Math.sin(a) * q, q); });
const fill = a => { while (a.length < N) a.push(null); if (a.length > N) console.warn('dots', a.length); return shuffle(a); };
const box = (W, H) => (W < 480 ? { x: W * .5, y: H * .455, s: Math.min(W * .94, H * .86) } : { x: W * .5, y: H * .47, s: Math.min(W * .94, H * .92) }); // the square every drawing lives in

/* 1. who does what: rows are the steps of a process, columns the people */
const ROWS = IT ? ['Carica', 'Pulisci', 'Verifica', 'Pubblica', 'Usa'] : ['Load', 'Clean', 'Check', 'Publish', 'Use'], COLS = ['Owner', 'Steward', 'Engineer', IT ? 'Utente' : 'User'], WHO = ['nad.', 'adn.', 'ad.n', 'andn', 'na.d'];
const cx = j => -.27 + j * .215, cy = i => -.30 + i * .152;
const table = fill(WHO.flatMap((s, i) => [...s].flatMap((k, j) => k === '.' ? [] : disc(k === 'n' ? 16 : 74, (u, v) => ({ x: cx(j) + u * (k === 'n' ? .024 : .056), y: cy(i) + v * (k === 'n' ? .024 : .056), s: k === 'n' ? .0036 : .0052, c: k === 'a' ? IOD : k === 'd' ? WHITE : MID })))));

/* 2. ideas by time saved and complexity, size is how much work they touch */
const IDEAS = [[-.27, -.27, .062, 1], [-.12, -.31, .046, 1], [-.17, -.13, .052, 1], [-.33, -.10, .034, 1], [.10, -.24, .040], [.26, -.33, .048], [.33, -.14, .036], [.17, -.05, .052], [.03, .02, .034], [.30, .10, .044], [.12, .17, .036], [-.09, .13, .040], [-.28, .10, .042], [-.20, .25, .034], [.25, .25, .036], [.04, .28, .028]];
const ideas = fill(IDEAS.flatMap(([x, y, q, on]) => disc(Math.round(q * q * 34000), (u, v) => ({ x: x + u * q, y: y + v * q, s: .0046, c: on ? IOD : MID, a: on ? 1 : .85 }))));

/* 3. from a symptom to a repair */
const NODE = { symptom: ['Symptom', -.33, -.25, .062, 1], fault: ['Fault', -.06, -.05, .082, 1], repair: ['Repair', .27, .16, .070, 1], machine: ['Machine', .24, -.27, .056], part: ['Part', -.06, .29, .052], past: ['Past case', -.34, .13, .050] };
if (IT) for (const [k, t] of [['symptom', 'Sintomo'], ['fault', 'Guasto'], ['repair', 'Riparazione'], ['machine', 'Macchina'], ['part', 'Ricambio'], ['past', 'Caso passato']]) NODE[k][0] = t;
const LINK = [['symptom', 'fault', 1], ['fault', 'repair', 1], ['machine', 'fault'], ['part', 'fault'], ['part', 'repair'], ['past', 'fault'], ['machine', 'repair'], ['symptom', 'past']];
const web = fill([
  ...Object.values(NODE).flatMap(([, x, y, q, on]) => disc(Math.round(q * q * 24000), (u, v) => { const z = Math.sqrt(1 - Math.min(.99, u * u + v * v)), l = Math.max(0, -.45 * u - .6 * v + .66 * z); return { x: x + u * q, y: y + v * q, s: .0022 + .0038 * l, c: on ? IOD : MINT }; })),
  ...LINK.flatMap(([a, b, on]) => { const A = NODE[a], B = NODE[b], L = Math.hypot(B[1] - A[1], B[2] - A[2]), n = Math.round((L - A[3] - B[3]) / (on ? .0125 : .016)); return Array.from({ length: n }, (_, k) => ({ A, B, L, u: (k + .5) / n, s: on ? .0042 : .0026, c: on ? IOD : MID, go: on ? .05 : 0 })); })
]);

/* 4. six dealers: what they sold, and what is missing to the target */
const SOLD = [15, 19, 9, 21, 13, 17], GOAL = [19, 19, 17, 19, 18, 20], GAP = .0288, BASE = .27, bx = (j, k) => -.345 + j * .138 + (k - 1.5) * GAP, by = n => BASE - (n + .5) * GAP;
const bars = fill(SOLD.flatMap((v, j) => Array.from({ length: Math.max(v, GOAL[j]) * 4 }, (_, q) => { const n = Math.floor(q / 4); return { x: bx(j, q % 4), y: by(n), s: .0098, c: n < v ? WHITE : IOD, a: 1 }; })));

/* 5. a globe, with Italy and the United States */
const D = Math.PI / 180, spot = (lon, lat) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)], MILAN = spot(9.2, 45.5), STATES = spot(-95, 39);
const land = Array.from({ length: LAND.length / 2 }, (_, i) => spot(LAND[i * 2] / 2, LAND[i * 2 + 1] / 2));
const arc = u => { const w = Math.acos(MILAN.reduce((s, v, i) => s + v * STATES[i], 0)), h = 1 + .22 * Math.sin(Math.PI * u); return MILAN.map((v, i) => (v * Math.sin((1 - u) * w) + STATES[i] * Math.sin(u * w)) / Math.sin(w) * h); };
const turn = ([x, y, z], T) => { const a = (42 + Math.sin(T * .25) * 7) * D, b = 34 * D, X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a); return [X, y * Math.cos(b) - Z * Math.sin(b), y * Math.sin(b) + Z * Math.cos(b)]; };
const GR = .43, globe = fill([...land.map(p => ({ p })), ...Array.from({ length: 150 }, (_, k) => ({ rim: k / 150 * 2 * Math.PI })), ...Array.from({ length: 64 }, (_, k) => ({ arc: k / 64 }))]);

const flat = d => ({ x: d.x, y: d.y, s: d.s, c: d.c, a: d.a ?? 1 }), hidden = null;
const LAY = [
  i => table[i] && flat(table[i]), i => ideas[i] && flat(ideas[i]),
  (i, T) => { const d = web[i]; if (!d) return hidden; if (!d.A) return flat(d); const { A, B, L } = d, a = (A[3] + .008) / L, b = 1 - (B[3] + .008) / L, u = a + (b - a) * ((d.u + (calm ? 0 : T * d.go * 1.6)) % 1); return { x: A[1] + (B[1] - A[1]) * u, y: A[2] + (B[2] - A[2]) * u, s: d.s, c: d.c, a: 1 }; },
  i => bars[i] && flat(bars[i]),
  (i, T) => { const d = globe[i]; if (!d) return hidden; if (d.rim !== undefined) return { x: Math.cos(d.rim) * GR, y: Math.sin(d.rim) * GR, s: .0022, c: MID, a: .8 }; if (d.arc !== undefined) { const p = turn(arc((d.arc + (calm ? 0 : T * .045)) % 1), T); return { x: p[0] * GR, y: -p[1] * GR, s: .0046, c: IOD, a: 1 }; } const [x, y, z] = turn(d.p, T); return { x: x * GR, y: -y * GR, s: .0018 + .0052 * Math.max(0, z), c: z > .1 ? MINT : MID, a: Math.max(0, Math.min(1, z * 5 + .2)) }; }
];

/* the crowd */
const P = Array.from({ length: N }, () => ({ x: (r() - .5) * 1.1, y: (r() - .5) * 1, s: .002, c: MID, a: 0, wait: r(), bend: (r() - .5) * .5 })); let step = 0, from = null, since = 0, mix = [1, 0, 0, 0, 0], clock = 0, fresh = true;
const ease = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
const S = scene(el, (c, W, H, T, dt) => {
  clock = T; const B = box(W, H), at = (x, y) => [B.x + x * B.s, B.y + y * B.s], f = Math.max(12.5, Math.min(17, B.s / 33)), age = fresh || calm ? 9 : T - since;
  mix = mix.map((m, i) => { const t = i === step && age > .55 ? 1 : 0; return calm || fresh ? +(i === step) : m + (t - m) * Math.min(1, dt / (t ? 260 : 90)); });
  const say = (t, x, y, o = {}) => { c.font = `${o.w || 500} ${(o.f || 1) * f}px "LZ Sans",sans-serif`; c.textAlign = o.al || 'center'; c.lineJoin = 'round'; c.lineWidth = f * .42; c.strokeStyle = '#0b3d3a'; if (o.halo) c.strokeText(t, ...at(x, y)); c.fillStyle = o.c || css(WHITE); c.fillText(t, ...at(x, y)); };
  const rule = (a, b, col) => { c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(...at(...a)); c.lineTo(...at(...b)); c.stroke(); };
  if (mix[0] > .01) { c.globalAlpha = mix[0]; COLS.forEach((t, j) => say(t, cx(j), -.415)); ROWS.forEach((t, i) => { say(t, W < 480 ? -.565 : -.485, cy(i) + .012, { al: 'left' }); if (i) rule([W < 480 ? -.565 : -.485, cy(i) - .076], [cx(3) + .09, cy(i) - .076], css(MID, .28)); }); }
  if (mix[1] > .01) { c.globalAlpha = mix[1]; rule([-.42, .36], [.42, .36], css(MID)); rule([-.42, .36], [-.42, -.42], css(MID)); say(IT ? 'più complesso' : 'more complex', .42, .41, { al: 'right', c: css(MINT) }); say(IT ? 'più tempo risparmiato' : 'more time saved', -.40, -.40, { al: 'left', c: css(MINT) }); say(IT ? 'si parte qui' : 'start here', -.10, -.118, { al: 'left', w: 600, c: css(IOD) }); }
  if (fresh || !from) from = P.map(p => ({ ...p }));
  for (let i = 0; i < N; i++) {
    const p = P[i], o = from[i], t = LAY[step](i, T) || { x: o.x + (o.x > 0 ? .06 : -.06), y: o.y, s: .001, c: MID, a: 0 }, u = age >= 9 ? 1 : ease(Math.max(0, Math.min(1, (age - p.wait * .45) / 1.05))), k = Math.sin(Math.PI * u) * p.bend, dx = t.x - o.x, dy = t.y - o.y;
    p.x = o.x + dx * u - dy * k; p.y = o.y + dy * u + dx * k; p.s = o.s + (t.s - o.s) * u; p.a = o.a + (t.a - o.a) * u; p.c = u >= 1 ? t.c : o.c.map((v, j) => v + (t.c[j] - v) * u);
    if (p.a < .03) continue; c.globalAlpha = p.a; c.fillStyle = `rgb(${p.c[0] | 0},${p.c[1] | 0},${p.c[2] | 0})`; c.beginPath(); c.arc(B.x + p.x * B.s, B.y + p.y * B.s, Math.max(.7, p.s * B.s), 0, 6.3); c.fill();
  }
  if (mix[3] > .01) { c.globalAlpha = mix[3]; SOLD.forEach((_, j) => { const y = BASE - GOAL[j] * GAP; rule([bx(j, -.7), y], [bx(j, 3.7), y], css(IOD)); say('ABCDEF'[j], bx(j, 1.5), BASE + .055); }); rule([bx(0, -.7), BASE + .003], [bx(5, 3.7), BASE + .003], css(MID)); say('target', bx(0, -.7), BASE - GOAL[0] * GAP - .022, { al: 'left', c: css(IOD), w: 600 }); say(IT ? 'dealer' : 'dealers', bx(5, 3.7), BASE + .11, { al: 'right', c: css(MINT) }); }
  if (mix[2] > .01) { c.globalAlpha = mix[2]; for (const [t, x, y, q, on] of Object.values(NODE)) say(t, x, y + q + .042, { halo: 1, w: on ? 600 : 500, c: on ? css(WHITE) : css(MINT) }); }
  if (mix[4] > .01) { c.globalAlpha = mix[4]; for (const [t, p, al, d] of [[IT ? 'Milano' : 'Milan', MILAN, 'left', .03], [IT ? 'Stati Uniti' : 'United States', STATES, 'right', -.03]]) { const [x, y] = turn(p, T); c.fillStyle = css(WHITE); c.beginPath(); c.arc(...at(x * GR, -y * GR), B.s * .012, 0, 7); c.fill(); say(t, x * GR + (al === 'left' ? d : 0), -y * GR + (al === 'left' ? .013 : .058), { halo: 1, al: al === 'left' ? 'left' : 'center', w: 600 }); } }
  c.globalAlpha = 1; fresh = false;
});
const SCENES = ['rules', 'value', 'connect', 'field', 'platform'], show = steps.map(s => SCENES.indexOf(s.id)); let at = -1;
const go = i => { if (i === at) return; at = i; from = P.map(p => ({ ...p })); since = clock; step = show[i]; steps.forEach((s, j) => s.classList.toggle('on', j === i)); notes.forEach((s, j) => s.classList.toggle('on', j === i)); if (calm) S.paint(1000); };
go(0); fresh = true;
const watch = () => { const y = innerHeight * (wide.matches ? .55 : .78); let k = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < y) k = i; }); go(k); };
addEventListener('scroll', watch, { passive: true }); watch();
