/* Home: one stage, four stops. The dots change shape as you scroll. */
import { createStage } from './stage.js';
const canvas = document.getElementById('stage'), shots = [...document.querySelectorAll('.shot')], links = [...document.querySelectorAll('.dots a')];
const wide = matchMedia('(min-width:861px)');
const KEYS = {
  true: [
    { shape: 0, yaw: -44, pitch: 5, dist: 2.62, y: -.015, sx: .44, sy: 0, trail: .42, tint: 0, scan: 1 },
    { shape: 0, yaw: -90, pitch: 3, dist: 1.66, y: -.27, sx: .47, sy: 0, trail: .8, tint: 1, scan: 0 },
    { shape: 1, yaw: 24, pitch: 8, dist: 2.85, y: 0, sx: .50, sy: 0, trail: 0, tint: 1, scan: 0 },
    { shape: 2, yaw: -30, pitch: 21, dist: 2.5, y: -.06, sx: .58, sy: .02, trail: 0, tint: 1, scan: 0 }
  ],
  false: [
    { shape: 0, yaw: -44, pitch: 5, dist: 3.6, y: 0, sx: .10, sy: .42, trail: .25, tint: 0, scan: 1 },
    { shape: 0, yaw: -78, pitch: 4, dist: 3.3, y: -.22, sx: .16, sy: .56, trail: .5, tint: 1, scan: 0 },
    { shape: 1, yaw: 24, pitch: 6, dist: 5.2, y: 0, sx: .05, sy: .60, trail: 0, tint: 1, scan: 0 },
    { shape: 2, yaw: -30, pitch: 24, dist: 4.0, y: 0, sx: .05, sy: .66, trail: 0, tint: 1, scan: 0 }
  ]
};
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let where = 0;
function read() {
  const mid = innerHeight / 2, c = shots.map(s => { const b = s.getBoundingClientRect(); return b.top + b.height / 2 - mid; });
  let i = 0; while (i < c.length - 1 && c[i + 1] <= 0) i++;
  where = i >= c.length - 1 ? c.length - 1 : i + Math.min(1, Math.max(0, -c[i] / (c[i + 1] - c[i])));
  const k = Math.round(where); links.forEach((a, j) => j === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  document.querySelector('.dots').classList.toggle('gone', shots.at(-1).getBoundingClientRect().bottom < innerHeight * .75);
}
function pose(s) {
  const K = KEYS[wide.matches], i = Math.min(K.length - 2, Math.floor(where)), t = ease((where - i - .2) / .6);
  for (const k in K[0]) s.aim[k] = K[i][k] + (K[i + 1][k] - K[i][k]) * t;
  const free = Math.min(1, s.aim.shape); s.aim.yaw += Math.sin(s.time * .16) * 26 * free * (s.aim.shape > 1 ? 1.2 - s.aim.shape * .5 : 1);
  s.aim.yaw += look[0] * 7; s.aim.pitch += look[1] * 3;
}
const look = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { look[0] = -(e.clientX / innerWidth - .5); look[1] = e.clientY / innerHeight - .5; } }, { passive: true });
addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);
read();
let stage = null; try { stage = createStage(canvas, { tick: pose }); } catch (e) { console.warn(e); }
if (stage) { pose(stage); stage.step(0, true); canvas.classList.add('on'); }
