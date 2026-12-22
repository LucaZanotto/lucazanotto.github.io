/* A human body as horizontal slices of dots, like a stack of scans.
   Units are body heights: x to the left side of the body, y up, z forward.
   Each table row is [y, centre x, centre z, half width, depth in front, depth behind]. */
const TRUNK = [
  [.462,0,0,.028,.030,.034],[.480,0,0,.082,.058,.070],[.505,0,0,.097,.060,.083],[.530,0,0,.099,.060,.079],
  [.560,0,0,.092,.060,.062],[.600,0,0,.080,.057,.049],[.630,0,0,.078,.058,.047],[.670,0,0,.085,.063,.052],
  [.710,0,0,.094,.070,.058],[.745,0,0,.101,.071,.064],[.775,0,0,.104,.062,.066],[.797,0,0,.104,.050,.062],
  [.815,0,-.002,.094,.040,.054],[.829,0,-.001,.064,.036,.046],[.843,0,.002,.042,.034,.038],[.860,0,.007,.0345,.034,.036],[.884,0,.012,.034,.032,.036]
];
const HEAD = [
  [.862,0,.016,.012,.036,.004],[.868,0,.016,.022,.047,.012],[.878,0,.016,.030,.052,.030],[.892,0,.014,.0355,.052,.050],
  [.908,0,.012,.039,.052,.062],[.924,0,.010,.0415,.053,.069],[.942,0,.008,.0435,.054,.072],[.960,0,.006,.043,.053,.069],
  [.977,0,.004,.037,.046,.058],[.990,0,.002,.026,.032,.040],[.997,0,.001,.014,.017,.021],[1.0,0,0,.003,.003,.004]
];
const LEG = [
  [.545,.058,-.004,.040,.046,.050],[.500,.053,-.002,.050,.055,.060],[.450,.051,0,.049,.055,.054],[.400,.050,0,.044,.050,.047],
  [.350,.049,0,.038,.043,.040],[.312,.048,0,.033,.037,.035],[.287,.048,0,.0315,.037,.031],[.260,.048,0,.029,.031,.033],
  [.225,.048,0,.031,.029,.042],[.190,.047,0,.030,.027,.040],[.150,.047,0,.025,.024,.031],[.100,.046,0,.019,.020,.023],
  [.062,.046,0,.0175,.021,.022],[.036,.046,0,.018,.024,.025]
];
const ARM = [
  [.829,.088,0,.010,.012,.012],[.820,.096,0,.024,.025,.026],[.800,.107,0,.031,.032,.033],[.768,.114,0,.0305,.032,.032],
  [.728,.120,0,.027,.030,.029],[.682,.127,0,.0235,.026,.025],[.640,.132,0,.0215,.022,.023],[.610,.135,0,.023,.024,.023],
  [.578,.138,0,.0215,.022,.021],[.530,.143,0,.0175,.017,.016],[.487,.147,0,.014,.013,.012],[.465,.149,.003,.0105,.019,.015],
  [.440,.150,.005,.011,.021,.017],[.415,.151,.007,.010,.018,.015],[.392,.151,.010,.008,.012,.011],[.374,.151,.012,.004,.006,.006]
];
// [z, centre x, height, half width]
const FOOT = [
  [-.037,.046,.012,.007],[-.030,.046,.034,.016],[-.010,.046,.050,.019],[.012,.046,.052,.020],[.034,.047,.041,.022],
  [.058,.048,.029,.026],[.082,.049,.020,.027],[.102,.050,.013,.021],[.113,.050,.006,.009]
];
export const PIVOT = {
  hip: [.050, .530, 0], knee: [.048, .285, 0], ankle: [.046, .039, 0], shoulder: [.112, .802, 0], elbow: [.133, .630, 0], waist: [0, .580, 0], neck: [0, .865, .005]
};
export const BONES = ['pelvis','torso','head','armR','foreR','armL','foreL','thighR','shankR','footR','thighL','shankL','footL'];

const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function row(T, v) { // smooth lookup in a table sorted either way
  const up = T[0][0] < T[T.length - 1][0]; let i = 0;
  while (i < T.length - 2 && (up ? T[i + 1][0] < v : T[i + 1][0] > v)) i++;
  const p0 = T[Math.max(0, i - 1)], p1 = T[i], p2 = T[i + 1], p3 = T[Math.min(T.length - 1, i + 2)], h = p2[0] - p1[0], t = Math.min(1, Math.max(0, (v - p1[0]) / h));
  const t2 = t * t, t3 = t2 * t;
  return p1.map((_, k) => {
    if (!k) return v;
    const s = (a, b, c) => { const l = (b[k] - a[k]) / (b[0] - a[0] || 1), r = (c[k] - b[k]) / (c[0] - b[0] || 1); return l * r <= 0 || a === b || b === c ? 0 : 2 * l * r / (l + r); };
    return (2*t3 - 3*t2 + 1) * p1[k] + (t3 - 2*t2 + t) * h * s(p0, p1, p2) + (3*t2 - 2*t3) * p2[k] + (t3 - t2) * h * s(p1, p2, p3);
  });
}
const SQ = .86; // slightly squarer than an ellipse
const sgn = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

const bump = (v, m, w) => Math.exp(-(((v - m) / w) ** 2));
const face = (x, y) => .015 * bump(x, 0, .0085) * (y < .921 ? bump(y, .921, .006) : bump(y, .921, .016)) + .004 * bump(x, 0, .020) * bump(y, .897, .008) + .003 * bump(x, 0, .03) * bump(y, .946, .008) - .004 * bump(Math.abs(x), .017, .009) * bump(y, .935, .007);

/* Returns flat arrays: pos and nor (3 per dot), bone (2 per dot), weight, side (-1 right, 0, 1 left) */
export function buildBody(gap = .007) {
  const out = { pos: [], nor: [], bone: [], weight: [], side: [] };
  const add = (p, n, a, b, w, s) => { out.pos.push(...p); out.nor.push(...n); out.bone.push(a, b); out.weight.push(w); out.side.push(s); };
  const inside = (T, p, grow = 0) => {
    const [y0, y1] = [T[0][0], T[T.length - 1][0]].sort((a, b) => a - b);
    if (p[1] < y0 || p[1] > y1) return false;
    const [, cx, cz, rx, rf, rb] = row(T, p[1]), dz = p[2] - cz, rz = dz > 0 ? rf : rb;
    return ((p[0] - cx) / (rx + grow)) ** 2 + (dz / (rz + grow)) ** 2 < 1;
  };
  const slices = (T, skin, side = 0, skip = () => false) => {
    const mir = side < 0 ? -1 : 1, [lo, hi] = [T[0][0], T[T.length - 1][0]].sort((a, b) => a - b);
    let k = 0;
    for (let y = lo + gap * .5; y < hi; y += gap, k++) {
      const [, cx, cz, rx, rf, rb] = row(T, y), up = row(T, Math.min(hi, y + .003)), dn = row(T, Math.max(lo, y - .003));
      const per = Math.PI * (rx + (rf + rb) / 2) * 1.02, n = Math.max(4, Math.round(per / gap));
      for (let i = 0; i < n; i++) {
        const a = (i + (k % 2) / 2) / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), rz = s > 0 ? rf : rb, j = s > 0 ? 4 : 5;
        const p = [cx + rx * sgn(c, SQ), y, cz + rz * sgn(s, SQ)];
        if (T === HEAD && s > 0) p[2] += face(p[0], y);
        if (skip(p)) continue;
        const slope = -Math.max(-1.4, Math.min(1.4, ((up[3] - dn[3]) * c * c + (up[j] - dn[j]) * s * s) / (up[0] - dn[0])));
        const m = [c / rx, 0, s / rz], l = Math.hypot(m[0], m[2]); m[0] /= l; m[2] /= l; m[1] = slope;
        const q = Math.hypot(...m), [b1, b2, w] = skin(y);
        add([p[0] * mir, p[1], p[2]], [m[0] / q * mir, m[1] / q, m[2] / q], b1, b2, w, side);
      }
    }
  };
  slices(TRUNK, y => y < .7 ? [0, 1, step(.53, .64, y)] : [1, 2, step(.835, .885, y)], 0, p => p[1] > .868 && inside(HEAD, p));
  slices(HEAD, () => [2, 2, 0]);
  for (const s of [-1, 1]) {
    const o = s < 0 ? 0 : 1, th = o ? 10 : 7, ar = o ? 5 : 3;
    slices(LEG, y => y > .40 ? [0, th, 1 - step(.485, .56, y)] : y > .15 ? [th, th + 1, 1 - step(.262, .308, y)] : [th + 1, th + 2, 1 - step(.030, .062, y)], s, p => inside(TRUNK, p, -.003) || p[0] < .002);
    slices(ARM, y => y > .72 ? [1, ar, 1 - step(.80, .835, y) * .5] : [ar, ar + 1, 1 - step(.610, .650, y)], s, p => inside(TRUNK, p, -.004));
    let k = 0; // feet are sliced front to back
    for (let z = FOOT[0][0] + gap * .4; z < .113; z += gap, k++) {
      const [, cx, h, rx] = row(FOOT, z), n = Math.max(4, Math.round(Math.PI * (rx + h / 2) / gap));
      for (let i = 0; i < n; i++) {
        const a = (i + (k % 2) / 2) / n * 2 * Math.PI, c = Math.cos(a), v = Math.sin(a), p = [cx + rx * sgn(c, .8), .003 + h / 2 + h / 2 * sgn(v, .8), z];
        if (p[1] > .036 && inside(LEG, p, -.002)) continue;
        const l = Math.hypot(c / rx, v / (h / 2));
        add([p[0] * s, p[1], p[2]], [c / rx / l * s, v / (h / 2) / l, .15], o ? 12 : 9, o ? 12 : 9, 0, s);
      }
    }
  }
  return out;
}
