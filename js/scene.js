/* A 2D canvas that redraws only while it is on screen. */
import { calm } from './stage.js';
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
