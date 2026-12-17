/* Point-light walker.
   A sagittal stick figure driven by three joint angle curves (hip, knee, ankle)
   over one gait cycle. The curves are typical adult values typed in by hand:
   they are an illustration, not measurements. */
(() => {
  const KEYS = { // [% of gait cycle, degrees], flexion and dorsiflexion positive
    hip:   [[0,34],[10,31],[30,10],[52,-8],[60,-2],[72,22],[85,36],[93,35]],
    knee:  [[0,6],[14,19],[40,5],[50,9],[60,35],[72,62],[85,32],[95,4]],
    ankle: [[0,1],[7,-6],[20,4],[47,13],[55,4],[62,-18],[72,-4],[82,2],[92,0]]
  };
  const PELVIS_TILT = 11, RAD = Math.PI / 180, N = 200;

  // periodic cubic Hermite interpolation through the key points
  function curve(keys) {
    const n = keys.length, at = i => {
      const k = Math.floor(i / n), [x, y] = keys[((i % n) + n) % n];
      return [x + 100 * k, y];
    };
    const slope = i => { const a = at(i - 1), b = at(i + 1); return (b[1] - a[1]) / (b[0] - a[0]); };
    return p => {
      p = ((p % 100) + 100) % 100;
      let i = n - 1;
      while (i > 0 && at(i)[0] > p) i--;
      const [x0, y0] = at(i), [x1, y1] = at(i + 1), h = x1 - x0, t = (p - x0) / h;
      const t2 = t * t, t3 = t2 * t;
      return (2*t3 - 3*t2 + 1) * y0 + (t3 - 2*t2 + t) * h * slope(i)
           + (3*t2 - 2*t3) * y1 + (t3 - t2) * h * slope(i + 1);
    };
  }
  const joint = { hip: curve(KEYS.hip), knee: curve(KEYS.knee), ankle: curve(KEYS.ankle) };

  // leg relative to the hip, in body heights; x forward, y down
  function leg(p) {
    const thigh = (joint.hip(p) - PELVIS_TILT) * RAD;
    const shank = thigh - joint.knee(p) * RAD;
    const foot = shank + joint.ankle(p) * RAD;
    const knee = [0.245 * Math.sin(thigh), 0.245 * Math.cos(thigh)];
    const ankle = [knee[0] + 0.246 * Math.sin(shank), knee[1] + 0.246 * Math.cos(shank)];
    const along = (f, d) => [ankle[0] + f * Math.cos(foot) + d * Math.sin(foot), ankle[1] - f * Math.sin(foot) + d * Math.cos(foot)];
    return { knee, ankle, heel: along(-0.035, 0.036), toe: along(0.105, 0.036) };
  }

  // hip height that keeps the lower foot on the ground, smoothed over the cycle
  const low = p => { const l = leg(p); return Math.max(l.heel[1], l.toe[1]); };
  const raw = Array.from({ length: N }, (_, i) => Math.max(low(i * 100 / N), low(i * 100 / N + 50)));
  const height = raw.map((_, i) => {
    let s = 0, w = 0;
    for (let k = -10; k <= 10; k++) { const g = Math.exp(-k * k / 32); s += g * raw[(i + k + N) % N]; w += g; }
    return s / w;
  });
  const hipY = p => {
    const u = (((p % 100) + 100) % 100) * N / 100, i = Math.floor(u), f = u - i;
    return height[i % N] * (1 - f) + height[(i + 1) % N] * f;
  };
  // distance covered in one cycle, from how fast the standing ankle moves back
  const STRIDE = (leg(12).ankle[0] - leg(42).ankle[0]) / 0.30;

  const css = getComputedStyle(document.documentElement);
  const C = k => css.getPropertyValue(k).trim();
  const RIGHT = C('--right'), LEFT = C('--left'), INK = C('--ink'), LINE = C('--line');

  const canvas = document.getElementById('walker'), small = 'small' in canvas.dataset, ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  function draw(phase) {
    ctx.clearRect(0, 0, W, H);
    const narrow = W < 760;
    const S = small ? H * 0.93 : narrow ? Math.min(300, H * 0.93) : Math.min(H * 0.86, W * 0.36, 450); // body height in px
    const ground = H - (small ? 2 : 14), x0 = small ? W * 0.74 : narrow ? W * 0.68 : W * 0.79;
    const P = (o, pt, hy) => [o + pt[0] * S, ground - (hy - pt[1]) * S];

    if (!small) {
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, ground + 1); ctx.lineTo(W, ground + 1); ctx.stroke();
    }

    // earlier positions of both legs, left standing where they happened
    const step = small ? 8 : 5, first = Math.floor(phase / step) * step;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let q = first; q > first - 420; q -= step) {
      const back = (phase - q) / 100 * STRIDE * S, o = x0 - back;
      if (o < -S * 0.4) break;
      const fade = Math.max(0, 1 - back / (x0 * 1.02));
      for (const [off, col] of [[50, LEFT], [0, RIGHT]]) {
        const l = leg(q + off), hy = hipY(q);
        ctx.strokeStyle = col; ctx.globalAlpha = 0.34 * Math.pow(fade, 1.5); ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(...P(o, [0, 0], hy)); ctx.lineTo(...P(o, l.knee, hy)); ctx.lineTo(...P(o, l.ankle, hy)); ctx.lineTo(...P(o, l.toe, hy));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // the walker now
    const hy = hipY(phase), far = leg(phase + 50), near = leg(phase), sh = [0.012, -0.288];
    const arm = (p, k) => {
      const a = -k * Math.cos(p / 100 * 2 * Math.PI) * 21 * RAD, e = a + (22 + 10 * -k * Math.cos(p / 100 * 2 * Math.PI)) * RAD;
      const el = [sh[0] + 0.172 * Math.sin(a), sh[1] + 0.172 * Math.cos(a)];
      return [el, [el[0] + 0.157 * Math.sin(e), el[1] + 0.157 * Math.cos(e)]];
    };
    const limb = (pts, col, w) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      pts.forEach((p, i) => { const q = P(x0, p, hy); i ? ctx.lineTo(...q) : ctx.moveTo(...q); });
      ctx.stroke();
    };
    const dots = (pts, col, r) => {
      ctx.fillStyle = col;
      for (const p of pts) { const q = P(x0, p, hy); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 7); ctx.fill(); }
    };
    const R = Math.max(small ? 3 : 4, S * 0.0125), hip = [0, 0], head = [0.028, -0.4];
    const [le, lw] = arm(phase, -1), [re, rw] = arm(phase, 1);
    limb([sh, le, lw], LEFT, 1.5); dots([le, lw], LEFT, R * 0.85);
    limb([hip, far.knee, far.ankle, far.toe], LEFT, 2.5); limb([far.ankle, far.heel], LEFT, 2.5);
    dots([far.knee, far.ankle, far.heel, far.toe], LEFT, R);
    limb([hip, sh, head], INK, 1.5);
    limb([hip, near.knee, near.ankle, near.toe], RIGHT, 2.5); limb([near.ankle, near.heel], RIGHT, 2.5);
    dots([near.knee, near.ankle, near.heel, near.toe], RIGHT, R);
    limb([sh, re, rw], RIGHT, 1.5); dots([re, rw], RIGHT, R * 0.85);
    dots([hip, sh], INK, R); dots([head], INK, R * 2.1);
  }

  // on the home page: no curves, it walks a little when it appears and again on hover
  if (small) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, door = canvas.closest('a');
    let p = 97, left = 0, hover = false, prev = 0, running = false;
    const go = t => {
      const dt = Math.min(50, t - prev); prev = t;
      p += dt / 2300 * 100; left -= dt; draw(p);
      if (hover || left > 0) requestAnimationFrame(go); else running = false;
    };
    const start = () => { if (!still && !running) { running = true; requestAnimationFrame(t => { prev = t; go(t); }); } };
    size(); draw(p);
    addEventListener('resize', () => { size(); draw(p); });
    door.addEventListener('pointerenter', () => { hover = true; start(); });
    door.addEventListener('pointerleave', () => { hover = false; });
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); left = 4600; start(); } }, { threshold: .6 }).observe(canvas);
    return;
  }

  // curves
  const box = document.getElementById('curves');
  const RANGE = { hip: [-20, 45], knee: [-5, 70], ankle: [-25, 20] };
  const plots = [...box.querySelectorAll('figure')].map(fig => {
    const name = fig.dataset.joint, [a, b] = RANGE[name], svg = fig.querySelector('svg');
    const y = v => 105 - (v - a) / (b - a) * 100;
    const path = off => Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${i * 3} ${y(joint[name](i + off)).toFixed(1)}`).join('');
    svg.innerHTML = `<line x1="0" x2="300" y1="${y(0)}" y2="${y(0)}"/><path class="pl" d="${path(50)}"/><path class="pr" d="${path(0)}"/><line class="now" y1="0" y2="110"/>`;
    return { name, now: svg.querySelector('.now'), out: fig.querySelector('output') };
  });

  let phase = 64, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, held = false, last = 0, shown = 0;
  const button = document.getElementById('play');
  const label = () => { button.textContent = playing ? 'Pause' : 'Play'; };

  function render() {
    const p = ((phase % 100) + 100) % 100;
    draw(phase);
    for (const g of plots) {
      g.now.setAttribute('x1', p * 3); g.now.setAttribute('x2', p * 3);
      g.out.textContent = `${Math.round(joint[g.name](p))}°`.replace('-', '\u2212');
    }
    box.setAttribute('aria-valuenow', Math.round(p));
  }
  let visible = true;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(document.querySelector('.hero'));
  function tick(t) {
    const dt = Math.min(50, t - last); last = t;
    if (playing && !held && visible) { phase += dt / 2300 * 100; render(); }
    requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => { playing = !playing; label(); });
  function scrub(e) {
    const svg = [...box.querySelectorAll('svg')].map(s => s.getBoundingClientRect())
      .reduce((m, r) => Math.abs(e.clientX - (r.left + r.width / 2)) < Math.abs(e.clientX - (m.left + m.width / 2)) ? r : m);
    const target = Math.max(0, Math.min(99.9, (e.clientX - svg.left) / svg.width * 100));
    phase = Math.floor(phase / 100) * 100 + target; render();
  }
  box.addEventListener('pointerdown', e => { held = true; box.setPointerCapture(e.pointerId); scrub(e); });
  box.addEventListener('pointermove', e => { if (held) scrub(e); });
  for (const ev of ['pointerup', 'pointercancel']) box.addEventListener(ev, () => { held = false; });
  box.addEventListener('keydown', e => {
    const d = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 10, PageDown: -10 }[e.key];
    if (!d) return;
    e.preventDefault(); playing = false; label(); phase += d; render();
  });

  addEventListener('resize', () => { size(); render(); });
  size(); label(); render(); requestAnimationFrame(t => { last = t; tick(t); });
})();
