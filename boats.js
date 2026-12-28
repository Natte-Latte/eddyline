/* How a kayak moves: current, paddle strokes, waves that tip you, rocks, flips and rolls. Both racers use the same rules. */
const newBoat = (s, n, o = {}) => ({ s, n, u: 3, v: 0, psi: 0, w: 0, phi: 0, pw: 0, y: 0, vy: 0, air: 0, state: 'up', under: 0, breath: 1, boost: 0, stoke: 0, pow: 4.7, tippy: 1, inp: { x: 0, y: 0 }, ph: 0, ev: [], flips: 0, rolls: 0, swims: 0, lock: 0, spin: 0, spinT: 0, done: 0, tries: 0, mark: 0, topAir: 0, topDrop: 0, stun: 0, pin: 0, slip: 0, safe: 0, ...o });
const ZONE = b => .17 + (b.easy || 0) + Math.min(.12, b.tries * .04); // half the size of the good part of the roll meter
function flip(b, dir) { if (b.state !== 'up') return; b.state = 'under'; b.flips++; b.breath = 1; b.under = 0; b.tries = 0; b.lock = .45; b.side = dir || 1; b.mark = 0; b.ev.push(['flip', 1]); }
// the Roll button: comes back up when flipped, shows off when upright
function pressRoll(b) {
  if (b.state === 'under') { if (b.lock > 0) return; if (Math.abs(b.mark) < ZONE(b)) { b.state = 'rolling'; b.spinT = 0; b.rolls++; b.ev.push(['rollup', 1]); } else { b.tries++; b.lock = .4; b.breath -= .08; b.ev.push(['miss', 1]); } }
  else if (b.state === 'up' && !b.spinT && !b.air) { b.state = 'trick'; b.spinT = 0; b.side = b.inp.x < 0 ? -1 : 1; b.ev.push(['trick', 1]); }
}
// how much harder rough water throws you at this speed: gentle when you slow down, wild when you charge
const RUSH = b => .5 + 2.3 * smooth(5, 12, Math.hypot(b.u, b.v));
function stepBoat(b, dt, rv, t) {
  const up = b.state === 'up', trick = b.state === 'trick', k = (up ? 1 : trick ? .35 : 0) * (b.stun > 0 ? .3 : 1), fx = b.inp.x * k, fy = b.inp.y * k; if (b.boost > 0) b.boost -= dt; const wet = b.air > 0 ? .12 : 1, [cu, cv] = rv.flow(b.s, b.n), C = Math.cos(b.psi), Q = Math.sin(b.psi), ru = b.u - cu, rn = b.v - cv;
  let f = ru * C + rn * Q, l = -ru * Q + rn * C; const go = b.pow * (b.boost > 0 ? 1.75 : 1);
  f += (fy > 0 ? fy * go : fy * b.pow * .85 + (b.boost > 0 && up ? go * .8 : 0)) * dt * wet; l += fx * 4.6 * dt * wet; f *= Math.exp(-1.08 * dt * wet); l *= Math.exp(-1.75 * dt * wet); b.u = cu + f * C - l * Q; b.v = cv + f * Q + l * C;
  const A = rv.pow(b.s), rush = lerp(1, RUSH(b), smooth(.1, .45, A)), hole = !b.air && rv.hole(b.s, b.n);
  if (hole) { const p = hole.drop * hole.power; b.u -= Math.max(0, b.u - .6) * p * 1.5 * dt; b.pw += (Math.sin(b.psi) * 42 + Math.sign(b.n - hole.n) * 15 + Math.sin(t * 7 + b.s) * 13) * p * b.tippy * rush * dt; b.w += Math.sin(t * 5 + b.n) * 5 * p * dt; if (!b.inHole) b.ev.push(['hole', p]); } b.inHole = !!hole;
  // the seam between fast water and an eddy grabs the boat and spins it
  b.stun -= dt; b.slip -= dt; const shear = clamp(rv.flow(b.s, b.n + .5)[0] - rv.flow(b.s, b.n - .5)[0], -4, 4); if (up) { b.w -= shear * 1.5 * dt; b.pw += shear * 1.7 * b.tippy * dt; }
  if (b.state !== 'up') b.pin = 0; if (b.pin > 0) { const x = b.inp.x; b.pin -= dt * (Math.abs(x) > .3 || b.inp.y < -.3 ? 3 : 1); b.u = b.v = 0; b.psi += (b.pinSide * 1.3 - b.psi) * 5 * dt; b.w = 0; b.pw += (Math.sin(t * 9) * 9 + b.pinSide * 3) * b.tippy * dt; if (b.pin <= 0) { b.slip = 1.1; b.slipDir = Math.abs(x) > .3 ? Math.sign(x) : b.pinSide; b.ev.push(['unpin', 1]); } } else if (b.slip > 0 && b.slipDir) b.v = b.slipDir * Math.max(3.2, b.v * b.slipDir); if (b.slip <= 0) b.slipDir = 0;
  // heading: the paddler keeps the bow downstream and leans into turns
  const aim = up || trick ? fx * (fy > .1 ? .62 : fy < -.1 ? -.3 : .2) : b.psi * .6 + Math.sin(t * .8) * .4; b.w += ((aim - b.psi) * (up ? 13 : 3) - b.w * 4.6) * dt + (Math.sin(t * 2.7 + b.s * .4) * 3.2 * A) * dt * wet; b.psi += b.w * dt; if (b.psi > Math.PI) b.psi -= Math.PI * 2; if (b.psi < -Math.PI) b.psi += Math.PI * 2;
  const bend = rv.bend(b.s); b.v -= bend * b.u * b.u * .35 * dt * wet; b.s += b.u * dt / clamp(1 - bend * b.n, .78, 1.3); b.n += b.v * dt; // the inside of a bend is shorter, but you get swept out
  // rocks, using three circles along the hull
  for (const o of rv.near(b.s).rocks) { if (Math.abs(o.s - b.s) > o.r + 2.4) continue; for (const m of [1.05, 0, -1.05]) { const ps = b.s + Math.cos(b.psi) * m, pn = b.n + Math.sin(b.psi) * m, ds = ps - o.s, dn = pn - o.n, D = Math.hypot(ds, dn) || .01, gap = o.r * .94 + .36 - D; if (gap <= 0) continue; const ns = ds / D, nn = dn / D, hit = -(b.u * ns + b.v * nn); b.s += ns * gap; b.n += nn * gap + (dn >= 0 ? 1 : -1) * dt * 1.5; if (hit > 0) { b.u += ns * hit * 1.25; b.v += nn * hit * 1.25; b.w += clamp((nn * Math.cos(b.psi) - ns * Math.sin(b.psi)) * m * hit * .75, -4, 4); if (hit > 1.2 && t - (b.hitT || -9) > .35) { b.hitT = t; smash(b, o, hit, nn); } } } }
  const w = rv.w(b.s) - .7; if (Math.abs(b.n) > w) { const q = Math.sign(b.n); b.n = q * w; if (b.v * q > 1.5 && t - (b.hitT || -9) > .5) { b.hitT = t; b.ev.push(['bank', b.v * q]); b.pw -= q * b.v * q * .5 * b.tippy; } if (b.v * q > 0) b.v *= -.25; b.u *= Math.exp(-.9 * dt); }
  if (b.s > (b.far ?? -9) + 1 || b.inp.y < -.2 || b.state === 'swim') { b.far = b.s; b.jam = 0; } else b.jam += dt; if (b.jam > 1.6) { if (!(b.jam % .5 > dt)) b.free = pilot({ ...b, inp: {} }, rv); b.n += Math.sign((b.free ?? 0) - b.n) * 2.8 * dt; b.s -= 1.2 * dt; } // never stay pinned: slide toward the open line
  // the hull stays on the water: it tips over the lip, slides down the face, digs in at the bottom and climbs the next wave
  const hF = waterY(rv, b.s + 1.2, b.n, t), hB = waterY(rv, b.s - 1.2, b.n, t), h = waterY(rv, b.s, b.n, t) * .5 + (hF + hB) * .25, slope = clamp((hF - hB) / 2.4, -.8, .8); b.y = b.hy === undefined ? h : lerp(b.y, h, 1 - Math.exp(-dt * 22)); b.hy = h; if (b.pin <= 0) b.u -= slope * 4.2 * dt;
  if (slope < -.2 && b.u > 1) { if (!b.ride) { b.ride = 1; b.top0 = b.y; } } else if (b.ride && slope > -.05) { const d = b.top0 - b.y; b.ride = 0; if (d > .95) { b.pw += (Math.sin(b.psi) * 5 + b.phi * 2.6 + Math.sin(b.s * 7) * 1.1) * clamp(d, .6, 2) * b.tippy * rush * .3; b.topDrop = Math.max(b.topDrop || 0, d); b.ev.push(['plunge', d]); } }
  // balance
  const sl = waterY(rv, b.s, b.n + .5, t) - waterY(rv, b.s, b.n - .5, t); b.pitch = lerp(b.pitch || 0, clamp(Math.atan(slope) * 1.15, -.75, .6), 1 - Math.exp(-dt * 11));
  if (up) { b.pw += (-b.phi * 15 - b.pw * 3.1 - (b.air ? 0 : sl * 8 * b.tippy * rush) + fx * 1.6 + (Math.sin(t * 3.1 + b.s * .7) * 3.4 * A * A + clamp(rn, -4, 4) * A * .75) * b.tippy * rush * wet) * dt; b.phi += b.pw * dt; if (Math.abs(b.phi) > 1.18) flip(b, Math.sign(b.phi)); }
  else if (b.state === 'under') { b.under += dt; b.phi += (b.side * Math.PI - b.phi) * (1 - Math.exp(-dt * 6)); b.pw = 0; b.lock -= dt; b.breath -= dt / 7.5; b.mark = Math.sin(b.under * 3.7 - 1.7); if (b.breath <= 0) { b.state = 'swim'; b.spinT = 0; b.swims++; b.ev.push(['swim', 1]); } }
  else if (b.state === 'swim') { b.spinT += dt; b.u *= Math.exp(-1.2 * dt); b.phi = b.side * Math.PI; if (b.spinT > 2.4) { b.state = 'up'; b.phi = .2; b.pw = 0; b.spinT = 0; b.psi = 0; b.n *= .5; } }
  else if (b.state === 'rolling') { b.spinT += dt; const q = smooth(0, .62, b.spinT); b.phi = b.side * Math.PI * (1 - q); if (q >= 1) { b.state = 'up'; b.phi = 0; b.pw = 0; b.spinT = 0; b.safe = 2; } }
  else if (trick) { b.spinT += dt; const q = smooth(0, .95, b.spinT); b.phi = b.side * Math.PI * 2 * q; if (q >= 1) { b.state = 'up'; b.phi = b.pw = b.spinT = 0; b.ev.push(['showoff', 1]); } }
  if (b.safe > 0) { b.safe -= dt; b.pw *= Math.exp(-6 * dt); b.phi *= Math.exp(-3 * dt); }
  b.ph += dt * (Math.abs(fy) > .1 || Math.abs(fx) > .1 ? (b.boost > 0 ? 11 : 7.6) * Math.max(Math.abs(fx), Math.abs(fy)) * (fy < -.1 ? -1 : 1) : 0);
}
// what a rock does to you depends on how hard and how squarely you hit it
function smash(b, o, hit, nn) {
  const side = nn >= 0 ? 1 : -1, up = b.state === 'up'; b.ev.push(['hit', hit]); b.pw += clamp(-nn * hit * 1.7 + Math.sin(b.s * 9) * hit * .6, -11, 11) * b.tippy; if (hit < 2) return;
  b.stun = Math.max(b.stun, Math.min(1.3, hit * .17)); b.w += -side * hit * 1.1; b.u *= .55;
  if (up && b.safe <= 0 && hit * b.tippy ** .6 > 5.9) { b.ev.push(['smash', hit]); flip(b, -side); }
  else if (up && b.slip <= 0 && hit > 2.4 && Math.abs(nn) < .5) { b.pin = 2.4; b.pinSide = Math.abs(o.n) > 4 ? -Math.sign(o.n) : side; b.ev.push(['pin', hit]); }
}
// two boats side by side bump each other
function bump(a, b, t) { const ds = b.s - a.s, dn = b.n - a.n; if (Math.abs(ds) > 2.3 || Math.abs(dn) > .85) return; const q = dn >= 0 ? 1 : -1, p = (.85 - Math.abs(dn)) / 2; a.n -= q * p; b.n += q * p; const rel = a.v - b.v; if (rel * q > 0) { a.v -= rel * .8; b.v += rel * .8; if (Math.abs(rel) > .9 && t - (a.bumpT || -9) > 1) { a.bumpT = t; a.ev.push(['bump', Math.abs(rel)]); } } }
// picks a clean line between the rocks and into the smooth tongues
function pilot(b, rv, o = {}) {
  const w = rv.w(b.s) - 1.3, near = [...new Set([...rv.near(b.s).rocks, ...rv.near(b.s + 18).rocks])].filter(r => r.s > b.s - 1 && r.s < b.s + 26), L = rv.ledges.find(l => l.s + 5 > b.s && l.s < b.s + 34); let best = 0, bc = 1e9;
  for (let n = -w; n <= w; n += .6) { let c = Math.abs(n - b.n) * .1 + Math.abs(n) / w * .5; for (const r of near) { const g = r.r + 1.1 - Math.abs(n - r.n); if (g > 0) c += g * 30 / (r.s - b.s + 4); const m = b.n + (n - b.n) * clamp((r.s - b.s) / 9, 0, 1), g2 = r.r + .8 - Math.abs(m - r.n); if (g2 > 0) c += g2 * 24 / (r.s - b.s + 4); } if (L) c += Math.max(0, Math.abs(n - L.n) - L.gw * .55) * 5 / (Math.max(0, L.s - b.s) * .12 + 1); if (c < bc) { bc = c; best = n; } }
  b.inp.x = clamp((best + (o.sway || 0) - b.n) * .55 - b.v * .12, -1, 1); b.inp.y = o.gas ?? 1; return best;
}
if (typeof module !== 'undefined') Object.assign(globalThis, { newBoat, flip, pressRoll, stepBoat, bump, pilot, ZONE });
