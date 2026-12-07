// Validation of the E10 Filter Consistency Explorer: runs the Physics section of the shipped app
// (filter-consistency-explorer/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_nees.js
// (about 10 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'filter-consistency-explorer', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const K = new Function(src + '; return { createMC, stepMC, maneuverMC, chi2band, chi2inv, chi2cdf, SYSTEMS, DEFAULTS_CV, DEFAULTS_ATT };')();
const { createMC, stepMC, maneuverMC, chi2band, chi2inv, chi2cdf } = K;
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f2 = (x) => x.toFixed(2), pct = (x) => (100 * x).toFixed(1) + '%';
const CVB = { ...K.DEFAULTS_CV, sys: 'cv', N: 100, seed: 1, qScale: 1, rScale: 1, bias: 0 };
const ATB = { ...K.DEFAULTS_ATT, sys: 'att', N: 50, seed: 1, qScale: 1, rScale: 1, errFrame: 'inertial' };
/* run to the end; return the fraction of steps with the averaged NEES / NIS inside the 95% band, and their means */
function runStats(cfg, opts = {}) {
  const M = createMC(cfg), T = opts.T || M.sys.T, nb = chi2band(M.n, cfg.N), sb = chi2band(M.m, cfg.N);
  let c = 0, inN = 0, inS = 0, sN = 0, sS = 0, hiN = 0, loN = 0, out3 = 0, lastHalf = { n: 0, nees: 0, nis: 0 };
  const se = new Float64Array(M.n), sp = new Float64Array(M.n), trace = [];
  while (M.t < T - 1e-9) {
    if (opts.man && Math.abs(M.t - opts.man.t) < 1e-9) maneuverMC(M, opts.man.dv);
    const s = stepMC(M); c++;
    if (s.neesAvg >= nb[0] && s.neesAvg <= nb[1]) inN++; else if (s.neesAvg > nb[1]) hiN++; else loN++;
    if (s.nisAvg >= sb[0] && s.nisAvg <= sb[1]) inS++;
    sN += s.neesAvg; sS += s.nisAvg; out3 += s.out3;
    if (M.t > T / 2) { lastHalf.n++; lastHalf.nees += s.neesAvg; lastHalf.nis += s.nisAvg; for (let i = 0; i < M.n; i++) { se[i] += s.rmsErr[i] ** 2; sp[i] += s.rmsSig[i] ** 2; } }
    if (opts.trace) trace.push([M.t, s.neesAvg, s.nisAvg]);
  }
  return {
    M, nb, sb, inN: inN / c, inS: inS / c, hiN: hiN / c, loN: loN / c, nees: sN / c, nis: sS / c, out3: out3 / c,
    neesL: lastHalf.nees / lastHalf.n, nisL: lastHalf.nis / lastHalf.n,
    rmsE: Array.from(se, (v) => Math.sqrt(v / lastHalf.n)), rmsS: Array.from(sp, (v) => Math.sqrt(v / lastHalf.n)), trace,
  };
}

/* 1. χ² quantiles against tables */
{
  const v = [[0.025, 1, 0.000982], [0.975, 1, 5.0239], [0.95, 2, 5.9915], [0.025, 200, 162.728], [0.975, 200, 241.058], [0.975, 600, 669.769]];
  const got = v.map(([p, k, x]) => [chi2inv(p, k), x]);
  check('χ² quantiles against tables: (p, k) = (0.025, 1), (0.975, 1), (0.95, 2), (0.025, 200), (0.975, 200), (0.975, 600)', 'within 0.01%',
    got.map(([a, b]) => a.toPrecision(5)).join(' · '), got.every(([a, b]) => Math.abs(a / b - 1) < 1e-4));
}
/* 2. correct tuning: consistent */
const cvOk = runStats(CVB);
check('Target, correct tuning, N = 100, 300 s: averaged NEES (ideal 2) and NIS (ideal 1), share of steps inside the 95% band',
  'means near 2 and 1; about 95% of steps inside', `NEES ${f2(cvOk.nees)}, ${pct(cvOk.inN)} inside [${cvOk.nb.map(f2)}] · NIS ${cvOk.nis.toFixed(3)}, ${pct(cvOk.inS)} inside [${cvOk.sb.map(f2)}] · outside 3σ ${pct(cvOk.out3)} (ideal 0.27%)`,
  Math.abs(cvOk.nees - 2) < 0.15 && Math.abs(cvOk.nis - 1) < 0.08 && cvOk.inN > 0.88 && cvOk.inS > 0.88 && cvOk.out3 < 0.006);
/* 3. Q too small */
const cvQs = runStats({ ...CVB, qScale: 0.01 });
check('Target, Q × 0.01: overconfident', 'NEES and NIS above their bands; real error several times the claimed σ',
  `NEES ${f2(cvQs.nees)} (above the band ${pct(cvQs.hiN)} of steps) · NIS ${f2(cvQs.nis)} · last half: velocity RMS error ${f2(cvQs.rmsE[1])} m/s vs claimed σ ${f2(cvQs.rmsS[1])}`,
  cvQs.hiN > 0.9 && cvQs.nisL > cvOk.sb[1] && cvQs.rmsE[1] > 3 * cvQs.rmsS[1]);
/* 4. Q too large */
const cvQl = runStats({ ...CVB, qScale: 100 });
check('Target, Q × 100: conservative, and noisier', 'NEES below its band; real error larger than with correct tuning',
  `NEES ${f2(cvQl.nees)} (below the band ${pct(cvQl.loN)}) · NIS ${f2(cvQl.nis)} (inside ${pct(cvQl.inS)}) · position RMS error ${f2(cvQl.rmsE[0])} m vs ${f2(cvOk.rmsE[0])} correctly tuned; velocity ${f2(cvQl.rmsE[1])} vs ${f2(cvOk.rmsE[1])} m/s`,
  cvQl.loN > 0.9 && cvQl.rmsE[0] > cvOk.rmsE[0] && cvQl.rmsE[1] > 1.3 * cvOk.rmsE[1]);
/* 5. R too large and too small */
const cvRl = runStats({ ...CVB, rScale: 10 }), cvRs = runStats({ ...CVB, rScale: 0.1 });
check('Target, R × 10 and R × 0.1', 'R × 10: NEES and NIS below their bands; R × 0.1: above',
  `R × 10: NEES ${f2(cvRl.nees)}, NIS ${f2(cvRl.nis)} · R × 0.1: NEES ${f2(cvRs.nees)}, NIS ${f2(cvRs.nis)}`,
  cvRl.loN > 0.9 && cvRl.nisL < cvOk.sb[0] && cvRs.hiN > 0.9 && cvRs.nisL > cvOk.sb[1]);
/* 6. unmodeled measurement bias: NEES fails, NIS does not */
const cvB = runStats({ ...CVB, bias: 30 });
check('Target, unmodeled 30 m measurement bias', 'NEES far above its band; NIS inside its band (the residuals look perfect)',
  `NEES ${f2(cvB.nees)} · NIS ${cvB.nis.toFixed(3)}, ${pct(cvB.inS)} of steps inside · position RMS error ${f2(cvB.rmsE[0])} m vs claimed σ ${f2(cvB.rmsS[0])}`,
  cvB.hiN > 0.95 && cvB.inS > 0.88 && cvB.rmsE[0] > 25);
/* 7. unmodeled maneuver: a spike, then recovery */
{
  const r = runStats({ ...CVB }, { man: { t: 150, dv: 10 }, trace: true });
  const after = r.trace.filter(([t]) => t > 150), peakN = Math.max(...after.map((x) => x[1])), peakS = Math.max(...after.map((x) => x[2]));
  const back = after.find(([t, n]) => t > 152 && n < r.nb[1]);
  check('Target, unmodeled 10 m/s velocity jump at 150 s (correct Q otherwise)', 'NEES and NIS spike above their bands, then return',
    `peak NEES ${f2(peakN)}, peak NIS ${f2(peakS)} · NEES back inside the band ${back ? (back[0] - 150).toFixed(0) + ' s' : 'never'} after the jump`,
    peakN > 10 * r.nb[1] && peakS > 3 * r.sb[1] && back && back[0] - 150 < 120);
}
/* 8. the NEES of individual runs is χ²₂ */
{
  const M = createMC({ ...CVB, N: 4000 }); while (M.t < 100) stepMC(M);
  const v = M.last.nees, q95 = chi2inv(0.95, 2); let m = 0, m2 = 0, over = 0;
  for (const x of v) { m += x; m2 += x * x; if (x > q95) over++; }
  m /= v.length; const varr = m2 / v.length - m * m;
  // Kolmogorov–Smirnov distance to the χ²₂ CDF
  const s = Array.from(v).sort((a, b) => a - b); let D = 0;
  s.forEach((x, i) => { const F = chi2cdf(x, 2); D = Math.max(D, Math.abs(F - i / s.length), Math.abs(F - (i + 1) / s.length)); });
  check('Target, 4000 runs at 100 s: distribution of each run\'s NEES against χ²₂', 'mean 2, variance 4, 5% above the 95% point, KS distance < 1.36/√N',
    `mean ${f2(m)}, variance ${f2(varr)}, ${pct(over / v.length)} above ${f2(q95)}, KS ${D.toFixed(4)} (limit ${(1.36 / Math.sqrt(v.length)).toFixed(4)})`,
    Math.abs(m - 2) < 0.15 && Math.abs(varr - 4) < 0.6 && Math.abs(over / v.length - 0.05) < 0.012 && D < 1.36 / Math.sqrt(v.length));
}
/* 9. one run, no truth: the time-averaged NIS over a window */
{
  const W = 50, b = chi2band(1, W);
  const one = (cfg) => { const M = createMC({ ...cfg, N: 1 }); const nis = []; let inside = 0, c = 0; while (M.t < 300) { const s = stepMC(M); nis.push(s.nisAvg); if (nis.length >= W) { const a = nis.slice(-W).reduce((x, y) => x + y, 0) / W; c++; if (a >= b[0] && a <= b[1]) inside++; } } return inside / c; };
  const okS = [1, 2, 3, 4, 5].map((sd) => one({ ...CVB, seed: sd })), badS = [1, 2, 3, 4, 5].map((sd) => one({ ...CVB, seed: sd, qScale: 0.01 })), rS = [1, 2, 3, 4, 5].map((sd) => one({ ...CVB, seed: sd, rScale: 10 }));
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  check(`One run, no truth: NIS averaged over the last ${W} measurements, share of time inside its 95% band [${b.map(f2)}] (5 seeds)`, 'correct: most of the time; Q × 0.01 and R × 10: rarely',
    `correct ${pct(avg(okS))} · Q × 0.01 ${pct(avg(badS))} · R × 10 ${pct(avg(rS))}`, avg(okS) > 0.8 && avg(badS) < 0.35 && avg(rS) < 0.05);
}
/* 10. the band narrows with N */
{
  const w = [1, 10, 100, 200].map((N) => chi2band(2, N));
  check('Width of the 95% band for the averaged NEES (n = 2) with N = 1, 10, 100, 200 runs', 'narrows like 1/√N',
    w.map((b, i) => `N ${[1, 10, 100, 200][i]}: ${f2(b[0])}–${f2(b[1])}`).join(' · '), w[0][1] - w[0][0] > 6 * (w[2][1] - w[2][0]));
}
/* 11. attitude, inertial error: consistent; body error: overconfident, invisible to NIS */
{
  const ai = runStats(ATB), ab = runStats({ ...ATB, errFrame: 'body' });
  check('Sun-only attitude, 6 states, N = 50, 2 h: error in inertial axes vs body axes (standard MEKF)', 'inertial: NEES in its band; body: far above it, with NIS still inside',
    `inertial: NEES ${f2(ai.nees)}, ${pct(ai.inN)} inside [${ai.nb.map(f2)}], NIS ${f2(ai.nis)} · body: NEES ${f2(ab.nees)} (above ${pct(ab.hiN)}), NIS ${f2(ab.nis)}, ${pct(ab.inS)} inside`,
    ai.inN > 0.85 && ab.hiN > 0.95 && ab.inS > 0.85);
  const ia = ai.M.last, ba = ab.M.last, ang = (s, i) => s.rmsErr[i] / Math.PI * 180, cs = (s, i) => s.rmsSig[i] / Math.PI * 180;
  check('Same, at 2 h: RMS attitude error vs the σ each filter claims, per axis (deg)', 'body: claims far less than its real error',
    `inertial ${[0, 1, 2].map((i) => `${f2(ang(ia, i))}/${f2(cs(ia, i))}`).join(', ')} · body ${[0, 1, 2].map((i) => `${f2(ang(ba, i))}/${f2(cs(ba, i))}`).join(', ')}`,
    [0, 1, 2].some((i) => ang(ba, i) > 2 * cs(ba, i)));
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
