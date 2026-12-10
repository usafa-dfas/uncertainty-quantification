// Validation of the C1 Allan Variance Explorer: runs the Physics section of the shipped app
// (allan-variance-explorer/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_allan.js
// (about 40 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'allan-variance-explorer', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const X = new Function(src + '; return { GRADES, BFAC, GM_T, theoryAvar, angleVar, createRecord, adevPoints, adevBand, analyze, coverage, PHI };')();
const { GRADES, BFAC, GM_T, theoryAvar, angleVar, createRecord, adevPoints, adevBand, analyze, coverage, PHI } = X;
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3), pc = (x) => (100 * x).toFixed(1) + '%';
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const ALL = { arw: true, bi: true, rrw: true };
const rec = (cfg) => { const r = createRecord(cfg); r.step(1e12); return r; };

/* 1. the bias-instability bank is flat */
{
  let lo = Infinity, hi = 0;
  for (let lt = Math.log10(3); lt <= 5 + 1e-9; lt += 0.05) { const v = Math.sqrt(theoryAvar({ N: 0, B: 3, K: 0, terms: { bi: true } }, 10 ** lt).bi) / (BFAC * 3); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  check(`Bias instability from ${GM_T.length} Gauss–Markov processes: theoretical Allan deviation ÷ 0.664 B, τ = 3 s to 10⁵ s`, 'within ±1% of 1 (flicker)', `${f3(lo)} to ${f3(hi)}`, lo > 0.99 && hi < 1.01);
}
/* 2. each term alone: simulated Allan variance against theory, within the scatter each point's EDF allows */
{
  const out = [], ok = [];
  for (const [nm, terms, t0] of [['ARW', { arw: true }, 0.01], ['BI', { bi: true }, 3], ['RRW', { rrw: true }, 3]]) {
    const r = {}, nr = 8;
    for (let s = 1; s <= nr; s++) {
      const cfg = { ...GRADES.mems, terms, T: 3 * 3600, seed: s }, R = rec(cfg);
      for (const p of adevPoints(R, true, (t) => theoryAvar(cfg, t))) if (p.tau >= t0 && p.tau <= 3000) (r[p.tau] = r[p.tau] || []).push([p.avar / theoryAvar(cfg, p.tau).tot, p.edf]);
    }
    let wz = 0, wt = 0;
    for (const [t, v] of Object.entries(r)) { const m = mean(v.map((q) => q[0])), sd = Math.sqrt(2 / mean(v.map((q) => q[1]))) / Math.sqrt(nr), z = Math.abs(m - 1) / sd; if (z > wz) { wz = z; wt = +t; } }
    out.push(`${nm} worst ${f2(wz)}σ (τ = ${wt} s)`); ok.push(wz < 3.5);
  }
  check('Each noise term alone (MEMS, 8 records of 3 h): mean simulated Allan variance ÷ theory at every τ from 0.01 s (ARW) or 3 s up to 3000 s, in units of the σ its EDF allows', 'every τ within 3.5σ of 1', out.join(' · '), ok.every(Boolean));
}
/* 3. the angle drift envelope */
{
  const cfg = { ...GRADES.mems, terms: ALL, T: 600 }, v = [];
  for (let s = 1; s <= 200; s++) { const R = rec({ ...cfg, seed: 1000 + s }); v.push(R.th2[600] - cfg.b0 / 3600 * 600); }
  const m = mean(v), sv = mean(v.map((x) => (x - m) ** 2)), r = sv / angleVar(cfg, 600);
  check('Angle drift after 10 min (200 MEMS records, turn-on bias removed): sample variance ÷ theoretical variance', '1 ± 0.25 (sampling σ 0.10)', f2(r), Math.abs(r - 1) < 0.25);
}
/* 4. error bars hold the true curve as often as they claim */
{
  const c = { o1: { n: 0, k: 0 }, o3: { n: 0, k: 0 }, n1: { n: 0, k: 0 }, nl: { n: 0, k: 0 } };
  for (let s = 1; s <= 30; s++) {
    const cfg = { ...GRADES.mems, terms: ALL, T: 3 * 3600, seed: 200 + s }, R = rec(cfg);
    const a = analyze(R, true), b = analyze(R, false);
    for (const [k, pts, p] of [['o1', a.pts, PHI[1]], ['o3', a.pts, PHI[3]], ['n1', b.pts, PHI[1]]]) { const q = coverage(cfg, pts, p); c[k].n += q.n; c[k].k += q.k; }
    const q = coverage(cfg, b.pts.filter((p) => p.tau >= 1000), PHI[1]); c.nl.n += q.n; c.nl.k += q.k;
  }
  const r = (k) => c[k].k / c[k].n;
  check('Error bars, 30 MEMS records of 3 h: share of points whose bar holds the true Allan deviation', '68% bars 62–76% (overlapping and end to end, and ≥ 50% at τ ≥ 1000 s end to end); 99.7% bars ≥ 97%',
    `overlapping 68%: ${pc(r('o1'))} · 99.7%: ${pc(r('o3'))} · end to end 68%: ${pc(r('n1'))}, τ ≥ 1000 s: ${pc(r('nl'))}`, r('o1') > 0.62 && r('o1') < 0.76 && r('n1') > 0.62 && r('n1') < 0.76 && r('o3') > 0.97 && r('nl') > 0.5);
}
/* 5. the bars widen at long τ; overlapping beats end to end where the noise is white */
{
  const R = rec({ ...GRADES.mems, terms: ALL, T: 6 * 3600, seed: 1 }), a = analyze(R, true), b = analyze(R, false);
  const w = (pts, t) => { const p = pts.find((q) => q.tau === t), [lo, hi] = adevBand(p, PHI[1]); return (hi - lo) / p.adev; };
  const ws = [1, 10, 100, 1000, 3000].map((t) => w(a.pts, t)), ratio = a.pts.find((p) => p.tau === 1).edf / b.pts.find((p) => p.tau === 1).edf;
  check('6 h MEMS record: width of the 68% bar ÷ the value at τ = 1, 10, 100, 1000, 3000 s; EDF overlapping ÷ end to end at τ = 1 s', 'widths increasing with τ; EDF ratio about 2 (white noise)', `${ws.map(pc).join(', ')} · EDF ratio ${f2(ratio)}`, ws.every((v, i) => !i || v > ws[i - 1]) && ratio > 1.8 && ratio < 2.6);
}
/* 6. recovered N and K for a long enough record (the plan's check) */
{
  const n = [], k = [], det = [];
  for (let s = 1; s <= 10; s++) { const f = analyze(rec({ ...GRADES.mems, terms: ALL, T: 12 * 3600, seed: 300 + s }), true).fit; n.push(f.par[0] / 0.15); k.push(f.par[2] / 10); det.push(f.det[2]); }
  const mn = mean(n), mk = mean(k);
  check('Fit, 10 MEMS records of 12 h: mean N̂ ÷ N and K̂ ÷ K; records in which K is detected', 'N within 2%, K within 10%; K detected in all', `N ${f3(mn)} · K ${f3(mk)} · K detected ${det.filter(Boolean).length}/10`, Math.abs(mn - 1) < 0.02 && Math.abs(mk - 1) < 0.1 && det.every(Boolean));
}
/* 7. the fit's σ is honest */
{
  const out = [], ok = [];
  for (const [g, h, nr] of [['mems', 1, 30], ['mems', 3, 30], ['consumer', 1, 20], ['nav', 12, 10]]) {
    const tru = [GRADES[g].N, GRADES[g].B, GRADES[g].K]; let z = 0, c = 0;
    for (let s = 1; s <= nr; s++) { const f = analyze(rec({ ...GRADES[g], terms: ALL, T: h * 3600, seed: 500 + s }), true).fit; for (let i = 0; i < 3; i++) if (f.det[i]) { z += ((f.par[i] - tru[i]) / f.sig[i]) ** 2; c++; } }
    const nees = z / c; out.push(`${g} ${h} h: ${f2(nees)}`); ok.push(nees > 0.5 && nees < 1.5);
  }
  check('Fit consistency: average NEES per detected term, ((estimate − truth)/σ)², over Monte Carlo records', '0.5–1.5 (ideal 1) for every grade and length', out.join(' · '), ok.every(Boolean));
}
/* 8. what a record length can see */
{
  const d30 = [0, 0, 0], d24 = [0, 0, 0];
  for (let s = 1; s <= 20; s++) { analyze(rec({ ...GRADES.mems, terms: ALL, T: 1800, seed: 700 + s }), true).fit.det.forEach((v, i) => { d30[i] += v; }); }
  for (let s = 1; s <= 3; s++) { analyze(rec({ ...GRADES.mems, terms: ALL, T: 86400, seed: 700 + s }), true).fit.det.forEach((v, i) => { d24[i] += v; }); }
  check('Detection by record length (MEMS): N/B/K detected in 20 records of 30 min and 3 records of 24 h', '30 min: N always, B in ≥ 15, K in ≤ 3; 24 h: all three', `30 min ${d30.join('/')} · 24 h ${d24.join('/')}`, d30[0] === 20 && d30[1] >= 15 && d30[2] <= 3 && d24.every((v) => v === 3));
}
/* 9. slope lines read high; with no flicker they invent a floor */
{
  const sb = [], fb = [], nb = [], nd = [];
  for (let s = 1; s <= 8; s++) {
    const a = analyze(rec({ ...GRADES.mems, terms: ALL, T: 6 * 3600, seed: 800 + s }), true); sb.push(a.slope.par[1] / 3); fb.push(a.fit.par[1] / 3);
    const b = analyze(rec({ ...GRADES.mems, terms: { arw: true, rrw: true }, T: 6 * 3600, seed: 800 + s }), true); nb.push(b.slope.par[1]); nd.push(b.fit.det[1]);
  }
  check('Slope lines, 8 MEMS records of 6 h: B read from the floor ÷ true B (fit beside it); with no bias instability, the slope-line B and the fit\'s detections',
    'slope-line B ≥ 5% high, fit within 5%; with no flicker the slope lines read B > 1.5 °/h and the fit detects B in ≤ 1',
    `slope ${f3(mean(sb))}, fit ${f3(mean(fb))} · no flicker: slope B ${f2(Math.min(...nb))}–${f2(Math.max(...nb))} °/h, fit detects ${nd.filter(Boolean).length}/8`,
    mean(sb) > 1.05 && Math.abs(mean(fb) - 1) < 0.05 && Math.min(...nb) > 1.5 && nd.filter(Boolean).length <= 1);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
