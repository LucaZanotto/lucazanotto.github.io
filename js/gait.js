/* One stride of a typical adult, from three joint angle curves (hip, knee, ankle).
   The curves are typical values typed in by hand: an illustration, not measurements. */
const KEYS = { // [% of gait cycle, degrees], flexion and dorsiflexion positive
  hip:   [[0,34],[10,31],[30,10],[52,-8],[60,-2],[72,22],[85,36],[93,35]],
  knee:  [[0,6],[14,19],[40,5],[50,9],[60,35],[72,62],[85,32],[95,4]],
  ankle: [[0,1],[7,-6],[20,4],[47,13],[55,4],[62,-18],[72,-4],[82,2],[92,0]]
};
const PELVIS_TILT = 11, RAD = Math.PI / 180, N = 200;

// periodic cubic Hermite interpolation through the key points
function curve(keys) {
  const n = keys.length;
  const at = i => { const k = Math.floor(i / n), [x, y] = keys[((i % n) + n) % n]; return [x + 100 * k, y]; };
  const slope = i => { const a = at(i - 1), b = at(i + 1); return (b[1] - a[1]) / (b[0] - a[0]); };
  return p => {
    p = ((p % 100) + 100) % 100;
    let i = n - 1;
    while (i > 0 && at(i)[0] > p) i--;
    const [x0, y0] = at(i), [x1, y1] = at(i + 1), h = x1 - x0, t = (p - x0) / h, t2 = t * t, t3 = t2 * t;
    return (2*t3 - 3*t2 + 1) * y0 + (t3 - 2*t2 + t) * h * slope(i) + (3*t2 - 2*t3) * y1 + (t3 - t2) * h * slope(i + 1);
  };
}
export const joint = { hip: curve(KEYS.hip), knee: curve(KEYS.knee), ankle: curve(KEYS.ankle) };

// segment angles from the vertical, in radians, forward positive
export function angles(p) {
  const thigh = (joint.hip(p) - PELVIS_TILT) * RAD, shank = thigh - joint.knee(p) * RAD;
  return { thigh, shank, foot: shank + joint.ankle(p) * RAD };
}
// leg relative to the hip, in body heights; first number forward, second down
export function leg(p) {
  const { thigh, shank, foot } = angles(p);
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
export const hipY = p => {
  const u = (((p % 100) + 100) % 100) * N / 100, i = Math.floor(u), f = u - i;
  return height[i % N] * (1 - f) + height[(i + 1) % N] * f;
};
// distance covered in one cycle, from how fast the standing ankle moves back
export const STRIDE = (leg(12).ankle[0] - leg(42).ankle[0]) / 0.30;

// shoulder and elbow swing for the arm that goes with the leg at phase p
export function arm(p) {
  const c = -Math.cos(p / 100 * 2 * Math.PI), a = c * 21 * RAD;
  return { upper: a, fore: a + (24 + 10 * c) * RAD };
}
