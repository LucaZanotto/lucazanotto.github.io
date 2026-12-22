/* Work: the projects of this page as a graph. Each name leads to its section. */
import { createStage } from './stage.js';
import './projects.js';
const wide = matchMedia('(min-width:861px)');
const NODES = { // name and place in space
  all: ['Data & AI', [0, .01, .05], .072], connect: ['From symptom to repair', [-.33, .37, .06], .046], field: ['Field sales', [.21, .42, -.10], .046], value: ['Where AI saves time', [.50, .13, .04], .046],
  rules: ['Rules for data and AI', [.37, -.26, .12], .046], platform: ['Cloud data platform', [-.02, -.43, -.04], .046], scout: ['Startup scouting', [-.42, -.27, .02], .046], vendors: ['Software vendors', [-.53, .07, -.10], .046]
};
// on a phone every name gets a height of its own, so that no two of them meet
if (!wide.matches) for (const [k, x, y] of [['connect', -.20, .47], ['field', .22, .34], ['vendors', -.33, .20], ['value', .32, .12], ['all', -.02, -.02], ['scout', -.29, -.16], ['rules', .30, -.24], ['platform', -.04, -.42]]) { NODES[k][1][0] = x; NODES[k][1][1] = y; NODES[k][2] *= .82; }
if (document.documentElement.lang === 'it') for (const [k, t] of [['connect', 'Dal sintomo alla riparazione'], ['field', 'Forza vendita'], ['value', 'Dove serve l’AI'], ['rules', 'Regole per dati e AI'], ['platform', 'Piattaforma dati in cloud'], ['vendors', 'Software vendor']]) NODES[k][0] = t;
const LINKS = [['all', 'rules'], ['all', 'value'], ['all', 'connect'], ['all', 'field'], ['all', 'platform'], ['all', 'scout'], ['all', 'vendors'], ['connect', 'field'], ['field', 'value'], ['value', 'rules'], ['rules', 'platform'], ['vendors', 'scout'], ['vendors', 'connect']];
const ids = Object.keys(NODES), graph = { nodes: ids.map(k => ({ p: NODES[k][1], r: NODES[k][2] })), edges: LINKS.map(([a, b]) => [ids.indexOf(a), ids.indexOf(b)]) };
// small unnamed points around each project
let seed = 41; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
ids.forEach((k, i) => { for (let j = 0; j < (i ? 2 : 0); j++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = .13 + r() * .08, c = NODES[k][1], len = Math.hypot(...c) || 1; graph.nodes.push({ p: [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)].map((v, q) => c[q] + v * d + c[q] / len * .10), r: .010 + r() * .007 }); graph.edges.push([i, graph.nodes.length - 1]); } });

const box = document.getElementById('graph'), canvas = document.getElementById('stage'), gap = document.querySelector('.gap');
const POSE = { true: { shape: 1, yaw: 0, pitch: 6, dist: 3.0, sx: .51, sy: 0 }, false: { shape: 1, yaw: 0, pitch: 5, dist: 4.3, sx: 0, sy: -.05 } };
const names = {}; let stage = null;
for (const k of ids) {
  const e = names[k] = document.createElement(k === 'all' ? 'span' : 'a'); e.textContent = NODES[k][0]; box.append(e);
  if (k === 'all') continue;
  e.href = '#' + k; e.draggable = false; e.append(document.createElement('i')); // the i lies over the sphere, so that the sphere belongs to the link too
  for (const t of ['pointerenter', 'focus']) e.addEventListener(t, () => pick(k)); for (const t of ['pointerleave', 'blur']) e.addEventListener(t, () => pick('all'));
}
function pick(k) {
  if (!stage) return; stage.pick = 1; stage.hi.fill(0);
  ids.forEach((j, i) => { stage.hi[i] = j === k ? 2 : LINKS.some(l => l.includes(j) && l.includes(k)) ? 1 : 0; });
  LINKS.forEach((l, i) => { stage.hi[64 + i] = l.includes(k) ? 1 : 0; });
}
function place(s) {
  Object.assign(s.aim, POSE[wide.matches], wide.matches ? null : s.fit(gap, 1.0, 1.22)); s.aim.yaw = Math.sin(s.time * .22) * (wide.matches ? 16 : 9);
  const W = canvas.clientWidth;
  for (const k of ids) { const [x, y, d] = s.project(NODES[k][1]), q = NODES[k][2] * canvas.clientHeight * 1.866 / d, e = names[k], w = e.offsetWidth, X = Math.max(6, Math.min(W - w - 6, x - w / 2)), Y = k === 'all' || NODES[k][1][1] < 0 ? y + q + 1 : y - q - e.offsetHeight - 1, i = e.querySelector('i'), R = Math.max(q + 5, 21);
    e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; if (i) { i.style.width = i.style.height = `${(R * 2).toFixed(1)}px`; i.style.transform = `translate(${(x - X - R).toFixed(1)}px,${(y - Y - R).toFixed(1)}px)`; }
  }
}
try { stage = createStage(canvas, { graph, start: POSE[wide.matches], tick: place }); } catch (e) { console.warn(e); }
box.hidden = !stage;
if (stage) { pick('all'); stage.step(0, true); place(stage); canvas.classList.add('on'); stage.turnable(document.querySelector('.open')); }
