/* Work: a toy knowledge graph on the stage. Every fact here is invented. */
import { createStage } from './stage.js';
const NODES = { // name and place in space
  pump: ['Infusion pump', [0, .02, .06], .070], room: ['Operating room 2', [-.40, .30, .08], .043], visit: ['Maintenance visit', [.20, .40, -.16], .043],
  tech: ['Technician', [.52, .10, .04], .043], guide: ['User manual', [.26, -.34, .16], .043], maker: ['Supplier', [-.46, -.20, -.14], .043], part: ['Spare part', [-.12, -.46, -.02], .043]
};
const FACTS = [
  ['pump', 'room', 'The infusion pump is used in operating room 2.'], ['pump', 'maker', 'The supplier makes the infusion pump.'], ['visit', 'pump', 'The maintenance visit checks the infusion pump.'],
  ['guide', 'pump', 'The user manual describes the infusion pump.'], ['part', 'pump', 'The spare part fits the infusion pump.'], ['tech', 'visit', 'The technician carries out the maintenance visit.'],
  ['tech', 'guide', 'The technician reads the user manual.'], ['maker', 'part', 'The supplier sells the spare part.']
];
const ids = Object.keys(NODES), graph = { nodes: ids.map(k => ({ p: NODES[k][1], r: NODES[k][2] })), edges: FACTS.map(f => [ids.indexOf(f[0]), ids.indexOf(f[1])]) };
// small unnamed records around each named thing
let seed = 41; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
ids.forEach((k, i) => { for (let j = 0; j < (i ? 3 : 2); j++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = .13 + r() * .08, c = NODES[k][1], len = Math.hypot(...c) || 1; graph.nodes.push({ p: [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)].map((v, q) => c[q] + v * d + c[q] / len * .10), r: .010 + r() * .007 }); graph.edges.push([i, graph.nodes.length - 1]); } });

const box = document.getElementById('graph'), reading = document.getElementById('reading'), canvas = document.getElementById('stage'), wide = matchMedia('(min-width:861px)');
const POSE = { true: { shape: 1, yaw: 0, pitch: 7, dist: 2.95, sx: .47, sy: -.02 }, false: { shape: 1, yaw: 0, pitch: 5, dist: 4.3, sx: 0, sy: -.05 } };
const buttons = {}, gap = document.querySelector('.gap'); let chosen = 'pump', stage = null;
for (const k of ids) { const b = buttons[k] = document.createElement('button'); b.type = 'button'; b.textContent = NODES[k][0]; b.addEventListener('click', () => pick(k)); box.append(b); }
function pick(k) {
  chosen = k; const mine = FACTS.filter(f => f[0] === k || f[1] === k);
  for (const j of ids) { buttons[j].setAttribute('aria-pressed', j === k); buttons[j].classList.toggle('far', j !== k && !mine.some(f => f[0] === j || f[1] === j)); }
  reading.textContent = mine.map(f => f[2]).join(' ');
  if (stage) { stage.pick = 1; stage.hi.fill(0); ids.forEach((j, i) => { stage.hi[i] = j === k ? 2 : mine.some(f => f[0] === j || f[1] === j) ? 1 : 0; }); FACTS.forEach((f, i) => { stage.hi[64 + i] = mine.includes(f) ? 1 : 0; }); }
}
function place(s) {
  Object.assign(s.aim, POSE[wide.matches], wide.matches ? null : s.fit(gap, 1.28, 1.36)); s.aim.yaw = Math.sin(s.time * .22) * 22;
  const W = canvas.clientWidth;
  ids.forEach(k => { const [x, y, d] = s.project(NODES[k][1]), r = NODES[k][2] * canvas.clientHeight * 1.866 / d, b = buttons[k], w = b.offsetWidth, right = x + r + w < W - 8; b.style.transform = `translate(${(right ? x + r : Math.max(4, x - r - w)).toFixed(1)}px,${(y - b.offsetHeight / 2).toFixed(1)}px)`; });
}
try { stage = createStage(canvas, { graph, start: POSE[wide.matches], tick: place }); } catch (e) { console.warn(e); }
pick('pump'); box.hidden = !stage;
if (stage) { stage.step(0, true); place(stage); canvas.classList.add('on'); stage.turnable(document.querySelector('.open')); }
import './projects.js';
