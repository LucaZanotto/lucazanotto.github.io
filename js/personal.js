/* Personal: the heartbeat surface, and the five kinds of beat. */
import { createStage, calm } from './stage.js';
import { CLASSES } from './beats.js';
const canvas = document.getElementById('stage'), wide = matchMedia('(min-width:861px)');
const POSE = { true: { shape: 2, yaw: -26, pitch: 19, dist: 2.25, y: -.10, sx: .10, sy: -.22 }, false: { shape: 2, yaw: -30, pitch: 24, dist: 3.3, y: 0, sx: .05, sy: -.36 } };
let stage = null;
try { stage = createStage(canvas, { start: POSE[wide.matches], tick: s => { Object.assign(s.aim, POSE[wide.matches]); s.aim.yaw += Math.sin(s.time * .13) * 9; } }); } catch (e) { console.warn(e); }
if (stage) { stage.time = 12; stage.step(0, true); canvas.classList.add('on'); stage.turnable(document.querySelector('.open')); }

/* fourteen real beats of the chosen class, and their average drawn on top */
const el = document.getElementById('beat'), tabs = document.getElementById('beat-tabs'), c = el.getContext('2d'); let k = 0, t0 = 0, id = 0;
const btn = CLASSES.map((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = document.documentElement.lang === 'it' ? ['Normale', 'Sopraventricolare', 'Ventricolare', 'Fusione', 'Altro'][i] : q.n; b.addEventListener('click', () => pick(i)); tabs.append(b); return b; });
function draw(p) {
  const b = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = b.width, H = b.height; if (!W) return;
  if (el.width !== Math.round(W * d) || el.height !== Math.round(H * d)) { el.width = Math.round(W * d); el.height = Math.round(H * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(224,246,237,.13)'; const g = Math.max(20, W / 32); for (let x = g / 2; x < W; x += g) for (let y = g / 2; y < H; y += g) { c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); }
  const X = i => W * .05 + i / 115 * W * .9, Y = v => H * .88 - v * H * .74, line = (v, s, w, n) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(X(i), Y(v[i])) : c.moveTo(X(i), Y(v[i])); c.stroke(); };
  c.lineJoin = c.lineCap = 'round'; const q = CLASSES[k], hot = k === 0 ? '#e0f6ed' : '#ff8062';
  q.s.forEach((s, i) => { const n = Math.round(s.length * Math.min(1, Math.max(0, p * 1.5 - i * .035))); if (n > 1) line(s.map(v => v / 99), 'rgba(120,190,174,.42)', 1.3, n); });
  const n = Math.max(2, Math.round(116 * p)); c.shadowColor = hot; c.shadowBlur = 14; line(q.m, hot, 4, n); c.shadowBlur = 0; c.fillStyle = '#fff'; if (p < 1) { c.beginPath(); c.arc(X(n - 1), Y(q.m[n - 1]), 6, 0, 7); c.fill(); }
}
function pick(i) { k = i; btn.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); cancelAnimationFrame(id); if (calm) return draw(1); t0 = performance.now(); const run = t => { const p = Math.min(1, (t - t0) / 1300); draw(1 - (1 - p) ** 2); if (p < 1) id = requestAnimationFrame(run); }; id = requestAnimationFrame(run); }
btn.forEach((b, j) => b.setAttribute('aria-pressed', j === 0)); new ResizeObserver(() => draw(1)).observe(el);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pick(0); } }, { threshold: .4 }).observe(el);

/* the roster: someone is away, a colleague takes over */
const roster = document.getElementById('roster');
if (roster && !calm) {
  const cases = JSON.parse(roster.dataset.cases), away = roster.querySelector('.away'), cover = roster.querySelector('.cover'), arc = roster.querySelector('.arc'), day = roster.querySelectorAll('.d'); let n = 0, on = false;
  new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(roster);
  const at = (a, c) => [+roster.dataset.x + c * +roster.dataset.dx, +roster.dataset.y + a * +roster.dataset.dy];
  setInterval(() => {
    if (!on || document.hidden) return; n = (n + 1) % cases.length; const [c, a, b] = cases[n], [x, y] = at(a, c), [x2, y2] = at(b, c);
    away.setAttribute('transform', `translate(${x} ${y})`); cover.setAttribute('transform', `translate(${x2} ${y2})`); const s = y2 > y ? 1 : -1; arc.setAttribute('d', `M${x} ${y + 21 * s}V${y2 - 23 * s}`);
    day.forEach((d, i) => { const [cc, aa] = d.dataset.p.split(',').map(Number); d.style.opacity = cc === c && (aa === a || aa === b) ? 0 : 1; });
    for (const q of [away, cover, arc]) { q.getAnimations().forEach(v => v.cancel()); } cover.firstElementChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.5,.5,1)', delay: 420, fill: 'both' }); arc.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, fill: 'both' });
  }, 2600);
}
