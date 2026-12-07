// Validation of the P2 Collision Probability Explorer: runs the Physics section of the shipped app
// (collision-probability-explorer/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_pc.js
// (about 20 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'collision-probability-explorer', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const K = new Function(src + '; return { probCollision, maxOverScale, dilutionCurve, geometry, encounterCov, createSim, step, analyze, runCampaign, deadlineCov, makeRng, mahal2, eig2, DAY, HOUR };')();
const { probCollision, maxOverScale, geometry, encounterCov, createSim, step, analyze, runCampaign, deadlineCov, makeRng, DAY, HOUR } = K;
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const e3 = (x) => x.toExponential(3), pct = (x) => (100 * x).toFixed(2) + '%';
const BASE = { seed: 1, phi: 90, R: 20, miss: 100, missDir: 0, grade: 'fair', passH: 12, trackOn: true, T0: 7, deadlineH: 12, realism: 1, threshold: 1e-4, policy: 'pc', autoDecide: true };
const cfgOf = (o = {}) => ({ ...BASE, ...o });
function mc(m, C, R, N, seed) {
  const rng = makeRng(seed), a = Math.sqrt(C[0]), b = C[1] / a, c = Math.sqrt(C[2] - b * b); let h = 0;
  for (let i = 0; i < N; i++) { const n1 = rng.n(), n2 = rng.n(), x = m[0] + a * n1, y = m[1] + b * n1 + c * n2; if (x * x + y * y < R * R) h++; }
  return h / N;
}

/* 1. exact isotropic case at zero miss: P_c = 1 − exp(−R² / 2σ²) */
{
  const cases = [[20, 200], [20, 20], [20, 2], [5, 3000]];
  const got = cases.map(([R, s]) => { const p = probCollision([0, 0], [s * s, 0, s * s], R), ex = -Math.expm1(-R * R / (2 * s * s)); return [R, s, p, ex, Math.abs(p / ex - 1)]; });
  check('Zero miss, isotropic σ: integral vs 1 − exp(−R²/2σ²), for (R, σ) = (20, 200), (20, 20), (20, 2), (5, 3000) m', 'relative error < 1e-4',
    got.map(([R, s, p, ex, e]) => `${e3(p)} (${e.toExponential(1)})`).join(' · '), got.every((g) => g[4] < 1e-4));
}
/* 2. off-centre isotropic case: the Rice integral P_c = ∫₀ᴿ (r/σ²) exp(−(r² + d²)/2σ²) I₀(rd/σ²) dr */
{
  const I0 = (x) => { let t = 1, s = 1; for (let k = 1; k < 200 && t > 1e-17 * s; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; };
  const rice = (d, s, R) => { const n = 4000, h = R / n; let a = 0; for (let i = 0; i <= n; i++) { const r = i * h, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; a += w * r / (s * s) * Math.exp(-(r * r + d * d) / (2 * s * s)) * I0(r * d / (s * s)); } return a * h / 3; };
  const cases = [[0, 300, 5], [300, 300, 5], [1200, 300, 5], [2000, 300, 5], [40, 30, 20], [90, 30, 20]];
  const got = cases.map(([d, s, R]) => { const p = probCollision([d * 0.6, d * 0.8], [s * s, 0, s * s], R), q = rice(d, s, R); return [p, q, Math.abs(p / q - 1)]; });
  check('Off-centre isotropic: integral vs the Rice-distribution integral, (d, σ, R) = (0, 300, 5) … (2000, 300, 5), (40, 30, 20), (90, 30, 20) m', 'relative error < 1e-4',
    got.map(([p, q, e]) => `${e3(p)} (${e.toExponential(1)})`).join(' · '), got.every((g) => g[2] < 1e-4));
}
/* 3. anisotropic and correlated: integral vs Monte Carlo */
{
  const cases = [[[50, -30], [300 * 300, 0.5 * 300 * 40, 40 * 40], 20], [[0, 0], [5 * 5, 0, 900 * 900], 20], [[15, 0], [4, 0, 4], 20], [[25, 0], [16, 0, 16], 20], [[400, 300], [800 * 800, -0.7 * 800 * 120, 120 * 120], 20]];
  const N = 2e6;
  const got = cases.map(([m, C, R], i) => { const p = probCollision(m, C, R), q = mc(m, C, R, N, 11 + i), se = Math.sqrt(Math.max(q * (1 - q), 1 / N) / N); return [p, q, Math.abs(p - q) / se]; });
  check('Anisotropic, correlated and tiny covariances: integral vs Monte Carlo (2 million samples each)', 'within 3 Monte Carlo σ',
    got.map(([p, q, z]) => `${e3(p)} vs ${e3(q)} (${z.toFixed(1)}σ)`).join(' · '), got.every((g) => g[2] < 3));
}
/* 4. dilution: the maximum over the covariance scale */
{
  const R = 2, d = 300, s = 100;
  const iso = maxOverScale([d, 0], [s * s, 0, s * s], R), sigPeak = iso.k * s;
  const C = [400 * 400, 0.3 * 400 * 60, 60 * 60], m = [150, 40], an = maxOverScale(m, C, R);
  const dmAt = K.mahal2(m, C) / an.k;
  check('Dilution peak: isotropic d = 300 m (σ at the peak vs d/√2 = 212.1 m); anisotropic (Mahalanobis distance at the peak vs √2)', 'both within 1%',
    `σ* = ${sigPeak.toFixed(1)} m · d_M* = ${dmAt.toFixed(4)}`, Math.abs(sigPeak / (d / Math.SQRT2) - 1) < 0.01 && Math.abs(dmAt / Math.SQRT2 - 1) < 0.01);
}
/* 5. geometry: head-on hides along-track error, crossing does not */
{
  const G180 = geometry(180), G90 = geometry(90);
  const a = encounterCov(G180, 'fair', 0.5).C, b = encounterCov(G180, 'fair', 3).C;   // σ_I grows a lot, σ_R a little
  const c = encounterCov(G90, 'fair', 0.5).C, d = encounterCov(G90, 'fair', 3).C;
  check('Encounter-plane σ (m) at 0.5 d and 3 d since the last pass: head-on (along-track drops out) vs 90° crossing',
    'head-on: horizontal σ unchanged; crossing: grows with along-track σ',
    `head-on y ${Math.sqrt(a[2]).toFixed(0)} → ${Math.sqrt(b[2]).toFixed(0)}, x ${Math.sqrt(a[0]).toFixed(0)} → ${Math.sqrt(b[0]).toFixed(0)} · crossing y ${Math.sqrt(c[2]).toFixed(0)} → ${Math.sqrt(d[2]).toFixed(0)}`,
    Math.abs(Math.sqrt(b[2]) / Math.sqrt(a[2]) - 1) < 0.01 && Math.sqrt(d[2]) > 5 * Math.sqrt(c[2]));
}
/* 6. tracking updates: the estimate stays consistent, NEES ≈ 2 */
{
  let s = 0, n = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const S = createSim(cfgOf({ seed, miss: 300 }));
    while (S.t < S.T - 1) { const k0 = S.nPass; step(S, 600); if (S.nPass !== k0 || S.t === 600) { s += analyze(S).nees; n++; } }
  }
  check('Miss-estimate NEES over 300 conjunctions × every tracking pass (2 states)', '≈ 2', (s / n).toFixed(3), Math.abs(s / n - 2) < 0.15);
}
/* 7. calibration: with truths spread over the region, collisions ≈ Σ P_c */
{
  const r = runCampaign(cfgOf({ grade: 'fair', passH: 24, deadlineH: 24 }), 200000, 'prior', 3);
  const z = (r.hitsAll - r.expected) / Math.sqrt(r.expected);
  const bin = (a, b) => { let h = 0, e = 0; for (let i = 0; i < r.n; i++) if (r.pcs[i] >= a && r.pcs[i] < b) { h += r.hits[i]; e += r.pcs[i]; } return `${h} vs ${e.toFixed(1)}`; };
  check('Calibration, 200 000 conjunctions with true misses spread over the region (fair tracking, last pass 1 d out): collisions vs Σ P_c, all and by P_c bin',
    'within 3 Poisson σ', `all ${r.hitsAll} vs ${r.expected.toFixed(1)} (${z.toFixed(1)}σ) · P_c < 1e−4: ${bin(0, 1e-4)} · 1e−4…1e−2: ${bin(1e-4, 1e-2)} · > 1e−2: ${bin(1e-2, 1.1)}`, Math.abs(z) < 3);
}
/* 8. realism: a covariance too small hides real collisions; one too large spends maneuvers */
{
  const c = cfgOf({ grade: 'fair', passH: 24, deadlineH: 24, miss: 5 });
  const sh = (o) => { const r = runCampaign({ ...c, ...o }, 20000, 'course', 5); return 1 - r.maneuvers / r.n; };
  const fa = (o) => { const r = runCampaign({ ...c, miss: 300, ...o }, 20000, 'course', 5); return r.maneuvers / r.n; };
  const s1 = sh({}), s05 = sh({ realism: 0.5 }), s2 = sh({ realism: 2 });
  check('True miss 5 m, fair tracking, 20 000 draws: share of real collisions waved off (P_c < 1e−4) when the σ used is ×1, ×0.5 (overconfident), ×2; and maneuvers for a true 300 m miss',
    'overconfident: many more waved off; conservative: more maneuvers', `waved off ${pct(s1)} · ${pct(s05)} · ${pct(s2)} — 300 m maneuvers ${pct(fa({}))} · ${pct(fa({ realism: 0.5 }))} · ${pct(fa({ realism: 2 }))}`,
    s05 > 20 * Math.max(s1, 0.002) && s2 <= s1 && fa({ realism: 2 }) > fa({}));
}
/* 9–11. false confidence: a real collision course, poorly tracked */
{
  const P = { grade: 'poor', deadlineH: 12 };
  const run = (o) => runCampaign(cfgOf({ miss: 5, ...P, ...o }), 20000, 'course', 7);
  const poor = run({ passH: 96 }), good = run({ grade: 'good', passH: 12 });
  check('True miss 5 m (inside the 20 m hard body), 20 000 draws: share with P_c below 1e−4 at the deadline, poor tracking last seen 3 d out vs good tracking 12 h out',
    'poor: nearly all look safe; good: almost none', `poor ${pct(1 - poor.maneuvers / poor.n)} (σ ${poor.sig.map((v) => v.toFixed(0)).join(' × ')} m, P_c at zero miss ${e3(probCollision([0, 0], deadlineCov(cfgOf({ ...P, passH: 96 })).C, 20))}) · good ${pct(1 - good.maneuvers / good.n)}`,
    1 - poor.maneuvers / poor.n > 0.95 && 1 - good.maneuvers / good.n < 0.02);
  const m96 = run({ passH: 96, policy: 'max' }), p72 = run({ passH: 72 });
  check('Same collision course: share caught by the max-P_c policy on the 3-day-old track, and by the P_c policy with one more pass (last seen 1 d out)',
    'max-P_c catches a few; one more pass catches nearly all', `max-P_c ${pct(m96.maneuvers / m96.n)} · one more pass ${pct(p72.maneuvers / p72.n)}`,
    m96.maneuvers / m96.n < 0.5 && p72.maneuvers / p72.n > 0.9);
  const fa = (o) => { const r = runCampaign(cfgOf({ ...P, passH: 72, miss: 500, ...o }), 20000, 'course', 7); return r.maneuvers / r.n; };
  const m72 = run({ passH: 72, policy: 'max' });
  check('The cost of the max-P_c policy (last seen 1 d out): collisions caught, and maneuvers for a true 500 m miss',
    'max-P_c: catches all, maneuvers for many safe misses', `P_c policy ${pct(p72.maneuvers / p72.n)} caught, ${pct(fa({}))} of 500 m misses maneuver · max-P_c ${pct(m72.maneuvers / m72.n)} caught, ${pct(fa({ policy: 'max' }))}`,
    m72.maneuvers / m72.n >= p72.maneuvers / p72.n && fa({ policy: 'max' }) > 5 * fa({}));
}
/* 12. the time history of one conjunction: P_c rises as the covariance shrinks, then falls for a miss */
{
  const S = createSim(cfgOf({ seed: 4, grade: 'fair', miss: 150, passH: 8, autoDecide: false, deadlineH: 1 }));
  const hist = []; while (S.t < S.T - 1) { step(S, 1800); const a = analyze(S); hist.push([S.t, a.pc, a.sig[0]]); }
  const iMax = hist.reduce((b, h, i) => (h[1] > hist[b][1] ? i : b), 0);
  check('One conjunction, true miss 150 m, fair tracking every 8 h: P_c over the week', 'rises to a peak, then falls as σ drops below the miss',
    `start ${e3(hist[0][1])} · peak ${e3(hist[iMax][1])} at ${((S.T - hist[iMax][0]) / DAY).toFixed(1)} d before TCA (σ ${hist[iMax][2].toFixed(0)} m) · end ${e3(hist.at(-1)[1])}`,
    hist[iMax][1] > 10 * hist[0][1] && hist.at(-1)[1] < hist[iMax][1] / 10);
}
/* 13. the value of one more pass: a 200 m radial miss, fair tracking every 12 h, decided 36 h or 24 h before TCA */
{
  const c = cfgOf({ grade: 'fair', passH: 12, miss: 200, missDir: 0 });
  const share = (dl) => { const r = runCampaign({ ...c, deadlineH: dl }, 20000, 'course', 5); return r.maneuvers / r.n; };
  const a = share(36), b = share(24), d = share(12);
  check('True miss 200 m (safe), fair tracking every 12 h, 20 000 draws: share that maneuvers when deciding 36 h, 24 h and 12 h before TCA',
    'falls sharply with each pass', `${pct(a)} · ${pct(b)} · ${pct(d)}`, a > 0.15 && b < 0.04 && d < b);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
