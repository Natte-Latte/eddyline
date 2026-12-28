/* The four rivers: real runs and real rapid names, laid out as race courses. Distances are squeezed so a run takes two or three minutes. A trailing 1 marks a rapid that is made up.
   Positions on a river are (s, n): s metres downstream, n metres right of the middle. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// rapid: name, start, length, power, class, joke, then ledges [metres into the rapid, height of the drop], narrow (1 = normal width), rocks for every 10 m
const RIVERS = [
  { id: 'santiam', name: 'North Santiam', cls: 'Class III', run: 'Packsaddle Park to Mill City', seed: 11, len: 1090, width: 10.5, cliff: .15, rival: 'juniper', mood: 'Misty morning', rapids: [
    ['The Swirlies', 95, 70, .55, 'II+', 'Like your latte art, but angrier.', [], 1, 1.3],
    ['Decaf', 215, 60, .62, 'III', 'Looks calm. Lies.', [[26, .9]], .9, 1.2, 1],
    ['The Unpaid Intern', 330, 65, .7, 'III', 'Lots of work for the exposure.', [], .85, 2, 1],
    ['Spencer’s Hole', 460, 85, .82, 'III+', 'Spencer would like it back.', [[38, 1.4]], .8, 1],
    ['Carnivore', 600, 80, .8, 'III+', 'No vegan options.', [[44, 1]], .85, 2.1],
    ['Oat Milk Falls', 745, 75, .78, 'III+', 'Extra foam at no charge.', [[24, .9], [50, 1.2]], .85, .9, 1],
    ['Mill City Falls', 910, 90, .92, 'III+', 'The whole town is watching.', [[40, 1.8]], .75, 1]] },
  { id: 'clackamas', name: 'Clackamas', cls: 'Class III–IV', run: 'Three Lynx to Bob’s Hole', seed: 27, len: 1420, width: 10, cliff: .4, rival: 'bart', mood: 'Golden afternoon', rapids: [
    ['Powerhouse', 90, 65, .72, 'III+', 'Now with 100% renewable panic.', [[34, 1]], .9, 1.3],
    ['The Narrows', 200, 70, .65, 'III', 'Skinny jeans, river edition.', [], .55, .3],
    ['Roaring River', 312, 75, .78, 'III+', 'It’s not mad, just loud.', [], .95, 2.2],
    ['Hole in the Wall', 435, 85, 1, 'IV', 'Stay left. No, your other left.', [[36, 1.9]], .75, 1.2],
    ['Fish Creek', 562, 65, .68, 'III-', 'The fish have asked for quiet.', [], .9, 1.2],
    ['Armstrong', 668, 70, .75, 'III', 'You will need two of those.', [[30, 1.1]], .85, .9],
    ['Carter Bridge', 785, 85, .95, 'IV', 'Everyone you know is on this bridge.', [[30, 1.2], [58, 1.4]], .85, 1],
    ['Slingshot', 912, 55, .7, 'III', 'Please keep your arms in the metaphor.', [], .6, .6],
    ['Rock and Roll', 1010, 75, .8, 'III', 'You bring the roll. We have the rock.', [], .95, 2.6],
    ['Toilet Bowl', 1130, 65, .9, 'III+', 'Please do not get flushed.', [[34, 1.6]], .8, .8],
    ['Bob’s Hole', 1245, 75, .82, 'III', 'Bob says hi.', [[32, 1.3]], 1, .6]] },
  { id: 'deschutes', name: 'Deschutes', cls: 'Class III–IV', run: 'Best of Whitehorse to Sandy Beach', seed: 43, len: 1430, width: 12.5, cliff: .3, desert: 1, rival: 'dale', mood: 'High desert sunset', rapids: [
    ['Whitehorse', 95, 130, .92, 'IV', 'No horse. Several regrets.', [[46, 1.5]], .85, 1.9],
    ['Buckskin Mary', 268, 75, .8, 'III', 'Mary has left a review: one star.', [[34, 1.3]], .8, .7],
    ['Four Chutes', 388, 65, .66, 'II+', 'Four choices. You will pick the fifth.', [], .95, 2.2],
    ['Wapinitia', 498, 80, .82, 'III', 'Wake-up call, no snooze.', [[42, 1.2]], .85, 1.1],
    ['Boxcar', 622, 80, .9, 'III+', 'All aboard. Hold on to your hat.', [[38, 1.7]], .75, 1],
    ['Surf City', 748, 85, .75, 'II+', 'Zero sharks. One goose.', [], 1.05, 1.4],
    ['Oak Springs', 875, 95, 1.05, 'IV', 'The rock is sharp. So is Dale’s wit.', [[32, 1.6], [62, 1.9]], .75, 1.5],
    ['White River', 1012, 60, .66, 'II+', 'Glacier water, room temperature jokes.', [], 1.05, 1.2],
    ['Upper Elevator', 1115, 70, .82, 'III', 'Going down.', [[30, 1.1]], .85, .4],
    ['Lower Elevator', 1228, 90, .9, 'III', 'Ding. Regret, housewares, cold water.', [[28, 1.1], [58, 1.3]], .85, .4]] },
  { id: 'sandy', name: 'Sandy River Gorge', cls: 'Class IV', run: 'Marmot to Revenue Bridge', seed: 64, len: 1230, width: 9, cliff: .95, rival: 'dot', mood: 'Alpenglow on Mount Hood', rapids: [
    ['’64 Logjam', 90, 65, .78, 'III', 'Est. 1964. Still not cleaned up.', [], .8, 1.9],
    ['Soggy Granola', 200, 70, .8, 'III+', 'Crunchy. Then not.', [[34, 1.2]], .85, 1.4, 1],
    ['Boulder', 322, 90, 1.02, 'IV', 'Guess what’s in it.', [[40, 1.9]], .75, 2],
    ['The Mossy Squeeze', 462, 80, .85, 'III+', 'Cozy. Damp. Very Portland.', [], .55, .3, 1],
    ['Rasp Rock', 592, 95, 1.05, 'IV', 'Free exfoliation.', [[30, 1.3], [62, 1.5]], .7, 1.4],
    ['Drain Hole', 735, 75, .95, 'IV', 'Find the hair of ages.', [[36, 1.7]], .75, 1],
    ['Dot’s Shortcut', 862, 80, .92, 'III+', 'It is not shorter.', [[26, 1], [52, 1.2]], .8, 1.6, 1],
    ['Revenue Bridge', 1010, 120, 1.14, 'IV', 'Exact change only.', [[34, 1.7], [76, 2.2]], .72, 1.4]] }
];

function makeRiver(d) {
  const R = rng(d.seed), N = d.len + 240, H = .5, M = N / H, a = R() * 6, b = R() * 6, c = R() * 6;
  const rapids = d.rapids.map(([name, at, len, power, cls, joke, ledges, narrow, rocks, madeUp]) => ({ name, at, len, power, cls, joke, narrow, rocks, ledges, madeUp }));
  const inR = s => { let v = 0; for (const r of rapids) { if (s < r.at - 12 || s > r.at + r.len + 16) continue; v = Math.max(v, r.power * smooth(r.at - 8, r.at + 10, s) * (1 - smooth(r.at + r.len - 8, r.at + r.len + 14, s))); } return v; };
  const X = new Float32Array(M + 1), Z = new Float32Array(M + 1), T = new Float32Array(M + 1), E = new Float32Array(M + 1), ES = new Float32Array(M + 1), W = new Float32Array(M + 1), K = new Float32Array(M + 1), P = new Float32Array(M + 1);
  const ledges = [], rocks = [];
  for (const r of rapids) for (const [o, drop] of r.ledges) ledges.push({ s: r.at + o, drop, gw: r.cls === 'IV' ? 2 : 2.5, n: 0, power: r.power });
  for (let i = 0; i <= M; i++) {
    const s = i * H; T[i] = .9 * Math.sin(s / 36.5 + a) + .3 * Math.sin(s / 22.5 + b) + .35 * Math.sin(s / 140 + c); K[i] = i ? (T[i] - T[i - 1]) / H : 0; P[i] = inR(s);
    let nar = 1; for (const r of rapids) nar = Math.min(nar, 1 + (r.narrow - 1) * smooth(r.at - 25, r.at + 12, s) * (1 - smooth(r.at + r.len - 10, r.at + r.len + 25, s))) || nar; for (const r of rapids) if (r.narrow > 1) nar = Math.max(nar, 1 + (r.narrow - 1) * smooth(r.at - 25, r.at + 12, s) * (1 - smooth(r.at + r.len - 10, r.at + r.len + 25, s)));
    W[i] = d.width * nar * (1 + .12 * Math.sin(s / 37 + c));
    if (i) { X[i] = X[i - 1] + Math.sin(T[i]) * H; Z[i] = Z[i - 1] - Math.cos(T[i]) * H; E[i] = E[i - 1] - (.012 + .034 * P[i]) * H; }
  }
  for (const l of ledges) { const w = W[l.s / H | 0]; l.n = clamp(-K[l.s / H | 0] * w * 14 + (R() - .5) * w * .7, l.gw + 1.6 - w, w - l.gw - 1.6); for (let i = l.s / H | 0; i <= M; i++) E[i] -= l.drop * smooth(0, 2.6, i * H - l.s); }
  for (let i = 0; i <= M; i++) { let t = 0, k = 0; for (let j = Math.max(0, i - 24); j <= Math.min(M, i + 24); j += 4) { t += E[j]; k++; } ES[i] = t / k; }
  const at = (A, s) => { s = clamp(s / H, 0, M - .001); const i = s | 0; return A[i] + (A[i + 1] - A[i]) * (s - i); };
  const tl = s => { const w = at(W, s); return clamp(-at(K, s) * w * 18, -.5 * w, .5 * w); }, vee = (l, d) => l.gw * (d < 0 ? 1 - d * .07 : 1 - .45 * smooth(0, 9, d)), tongue = (l, n, d) => Math.exp(-(((n - l.n) / vee(l, d)) ** 4)); // the main current swings to the outside of a bend; a tongue is a smooth V pointing downstream
  // boulders, always leaving a way through
  for (const r of rapids) { const n = Math.round(r.rocks * r.len / 10); for (let i = 0, tries = 0; i < n && tries < 400; tries++) { const s = r.at + 4 + R() * (r.len - 6), w = at(W, s), rad = .8 + R() * R() * 1.9, x = (R() * 2 - 1) * (w - .5); if (Math.abs(x) + rad > w - 2.3 && Math.abs(x) + rad < w + .3) continue; if (ledges.some(l => Math.abs(l.s + 2 - s) < 9 && Math.abs(x - l.n) < l.gw + rad + 2.2 || Math.abs(l.s + 2 - s) < 5) || rocks.some(q => Math.hypot(q.s - s, q.n - x) < q.r + rad + 3.4) || rocks.filter(q => Math.abs(q.s - s) < 7).reduce((v, q) => v + q.r * 2, rad * 2) > w * .85) continue; rocks.push({ s, n: x, r: rad, h: rad * (.55 + R() * .5), v: R() }); i++; } }
  for (let s = 60; s < d.len; s += 18 + R() * 30) { if (at(P, s) > .15) continue; const w = at(W, s), rad = .7 + R() * 1.1, x = (R() < .5 ? -1 : 1) * (w * (.35 + R() * .6)); if ((Math.abs(x) + rad < w - 2.3 || Math.abs(x) + rad > w + .3) && !rocks.some(q => Math.hypot(q.s - s, q.n - x) < q.r + rad + 4)) rocks.push({ s, n: x, r: rad, h: rad * .7, v: R() }); }
  const B = 20, bk = Array.from({ length: Math.ceil(N / B) + 1 }, () => ({ rocks: [], ledges: [] })); const put = (k, o) => { for (let i = Math.max(0, (o.s - 14) / B | 0); i <= Math.min(bk.length - 1, (o.s + (k === 'ledges' ? 60 : 14)) / B | 0); i++) bk[i][k].push(o); }; rocks.forEach(o => put('rocks', o)); ledges.forEach(o => put('ledges', o)); const near = s => bk[clamp(s / B | 0, 0, bk.length - 1)];
  const rv = { def: d, N, len: d.len, start: 34, rapids, ledges, rocks, near, w: s => at(W, s), th: s => at(T, s), pow: s => at(P, s), bend: s => at(K, s), tl,
    // the ground beside the river, e metres from the water
    ground(s, e, side) { return lerp(at(E, s), at(ES, s) + .2, smooth(0, 1.6, e)) + .4 * smooth(.6, 3, e) + smooth(5, 27, e) * (d.desert ? 6 : 4.5 + 5 * d.cliff) + Math.sin(s / 11 + side * 2) * .8 * smooth(4, 12, e); }, es: s => at(ES, s), e: s => at(E, s),
    pos(s, n) { const t = at(T, s); return [at(X, s) + Math.cos(t) * n, at(Z, s) + Math.sin(t) * n]; },
    // height of the still parts of the water: slope, ledges, smooth tongues, foam piles and water stacked on rocks
    rest(s, n) { let y = at(E, s); const q = near(s); for (const l of q.ledges) { const d = s - l.s; if (d < -1 || d > 60) continue; if (d > 8) y += .36 * l.drop * Math.exp(-(d - 9) / 17) * smooth(8, 10, d) * Math.exp(-(((n - l.n) / (l.gw * 1.15 + d * .05)) ** 2)) * Math.cos((d - 11.4) * 1.18 + .25 * Math.abs(n - l.n)); if (d > 14) continue; const t = tongue(l, n, d); y += l.drop * t * (smooth(0, 2.6, d) - smooth(-1, 9.5, d)); y += (1 - t) * l.drop * .42 * Math.exp(-(((d - 4.6) / 1.3) ** 2)); } for (const o of q.rocks) { const dx = s - o.s, dn = n - o.n; if (Math.abs(dn) > o.r * 2.2 || dx < -o.r * 2.4 || dx > o.r * 5) continue; const g = Math.exp(-((dn / o.r) ** 2)); y += g * (dx < 0 ? (.3 + .32 * at(P, s)) * o.r * Math.exp(-(((dx + o.r) / (o.r * .8)) ** 2)) : -.34 * o.r * Math.exp(-(((dx - o.r * 1.4) / (o.r * 1.3)) ** 2))) * (.45 + at(P, s)); } return y; },
    amp(s, n) { const x = Math.abs(n) / at(W, s); return (.05 + at(P, s) * (.42 + .72 * Math.exp(-(((n - tl(s)) / (at(W, s) * .42)) ** 2)))) * (1 - .8 * smooth(.62, 1.02, x)) * rv.calm(s, n); },
    calm(s, n) { let v = 1; for (const l of near(s).ledges) { const d = s - l.s; if (d > -11 && d < 9) v = Math.min(v, 1 - .85 * tongue(l, n, d) * smooth(-11, -5, d) * (1 - smooth(4, 9, d))); } for (const o of near(s).rocks) { const dx = s - o.s; if (dx > 0 && dx < o.r * 5) v = Math.min(v, 1 - .8 * Math.exp(-(((n - o.n) / o.r) ** 4)) * (1 - dx / (o.r * 5))); } return v; },
    // white water: curtains and foam piles under a drop, breaking wave crests, cushions on rocks and the two lines trailing off them
    foam(s, n) {
      const p = at(P, s), c = Math.exp(-(((n - tl(s)) / (at(W, s) * .5)) ** 2)); let f = .3 * p * rv.calm(s, n) * (.35 + .65 * c);
      for (const l of near(s).ledges) { const d = s - l.s; if (d < -.5 || d > 34) continue; const t = tongue(l, n, d), g = Math.abs(n - l.n), seam = Math.exp(-(((g - vee(l, d)) / .45) ** 2)); if (d < 14) f += (1 - t) * (d < 3 ? .75 * smooth(-.2, .8, d) : 1.25 * (1 - smooth(7, 14, d))); if (d > -.5 && d < 11) f += seam * .5; if (d > 8) { const crest = Math.max(0, Math.cos((d - 12) * 1.18 + .25 * g)); f += Math.exp(-((g / (l.gw * 1.3 + d * .05)) ** 2)) * (1 - smooth(16, 34, d)) * (.25 + .85 * crest * crest); } }
      for (const o of near(s).rocks) { const dx = (s - o.s) / o.r, dn = Math.abs(n - o.n) / o.r, q = .5 + .7 * p; if (dx < -1.9 || dx > 6 || dn > 2.6) continue; if (dx < .2) f += 1.1 * q * Math.exp(-(((Math.hypot(dx, dn) - 1.18) / .28) ** 2)); else f += q * (1 - dx / 6) * (1.05 * Math.exp(-(((dn - 1.05 - dx * .11) / .24) ** 2)) + .5 * Math.exp(-((dn / .8) ** 2)) * (1 - smooth(1, 2.6, dx))); } return clamp(f, 0, 1.6); },
    flow(s, n) { const x = Math.min(1, Math.abs(n - tl(s) * .5) / at(W, s)); let u = (3.1 + 2.5 * at(P, s) + 14 / at(W, s)) * (1 - .72 * x * x * x), v = -at(K, s) * 34 * (1 - x * x); for (const o of near(s).rocks) { const dx = s - o.s, dn = n - o.n; if (dx > 0 && dx < o.r * 5) { const g = Math.exp(-((dn / (o.r * 1.05)) ** 2)) * (1 - dx / (o.r * 5)); u *= 1 - 1.3 * g; } else if (dx <= 0 && dx > -o.r * 2.6) { const g = Math.exp(-((dn / (o.r * 1.2)) ** 2)) * (1 + dx / (o.r * 2.6)); v += Math.sign(dn || 1) * g * 2.2; } } return [u, v]; },
    hole(s, n) { for (const l of near(s).ledges) { const d = s - l.s; if (d > 2 && d < 6 && Math.abs(n - l.n) > l.gw + .2) return l; } return null; } };
  return rv;
}
// the moving waves; the water shader uses the same sum
const waves = (s, n, t) => .5 * Math.sin(s * .95 + .9 * Math.sin(n * .42)) + .28 * Math.sin(s * .52 - t * 1.3 + n * .75) + .22 * Math.sin(n * 1.35 + t * 2.1 + s * .7);
const waterY = (rv, s, n, t) => rv.rest(s, n) + rv.amp(s, n) * waves(s, n, t);
if (typeof module !== 'undefined') Object.assign(globalThis, { clamp, lerp, smooth, rng, RIVERS, makeRiver, waves, waterY });
