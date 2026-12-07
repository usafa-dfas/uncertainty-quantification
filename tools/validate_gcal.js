// Validation of the E5 Gyro Calibration Explorer's estimator: runs the Physics section of the shipped app
// (gyro-calibration-explorer/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_gcal.js
// (about 15 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'gyro-calibration-explorer', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const K = new Function(src + '; return { createSim, step, analyze, addManeuver, DEG, ARCH, PPM, ENAME };')();
const { createSim, step, analyze, DEG, ARCH, ENAME } = K;
const DT = 0.25;
const BASE = { seed: 1, grade: 'tactical', trackerGrade: 'precise', trackerOn: true, trackerHz: 4, estE: true, att0: 0.1, script: [] };
const cfgOf = (o = {}) => ({ ...JSON.parse(JSON.stringify(BASE)), ...JSON.parse(JSON.stringify(o)) });
const H = (T) => ({ kind: 'hold', T }), SL = (axis, sign = 1, ang = 90, rate = 1) => ({ kind: 'slew', axis, sign, ang, rate });
const run = (S, tEnd, cb) => { while (S.t < tEnd - 1e-9) { step(S, DT); if (cb) cb(S); } return S; };
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f2 = (x) => x.toFixed(2), mean = (a) => a.reduce((t, v) => t + v, 0) / a.length;
const meanV = (A) => A[0].map((_, i) => mean(A.map((r) => r[i])));
function mc(o, nS, tEnd, f) { const out = []; for (let s = 1; s <= nS; s++) { const S = createSim(cfgOf({ ...o, seed: s })); run(S, tEnd); out.push(f(S, analyze(S))); } return out; }
const fmtRel = (r) => r.map((v, i) => `${ENAME[i]} ${f2(v)}`).join(', ');

/* 1. inertial hold: bias only */
{
  const r = meanV(mc({ script: [H(900)] }, 10, 900, (S, a) => [...a.relE, a.sigB.reduce((t, v) => Math.max(t, v), 0) / (S.g.bias * ARCH)]));
  check('Inertial hold, 900 s, 10 runs: σ / prior for the 9 elements of E, then the worst bias σ / prior', 'E ≈ 1 everywhere; bias ≪ 1',
    `${fmtRel(r.slice(0, 9))}; bias ${f2(r[9])}`, Math.min(...r.slice(0, 9)) > 0.97 && r[9] < 0.2);
}
/* 2. one slew about b1 */
{
  const r = meanV(mc({ script: [H(60), SL(0), H(120)] }, 10, 360, (S, a) => a.relE));
  const col1 = [0, 3, 6], other = [1, 2, 4, 5, 7, 8];
  check('Hold 60 s, slew +90° about b̂1 (1 °/s peak), hold 120 s: σ / prior for E', 'column 1 (s₁, m₂₁, m₃₁) ≪ 1; the other six ≈ 1',
    fmtRel(r), Math.max(...col1.map((i) => r[i])) < 0.2 && Math.min(...other.map((i) => r[i])) > 0.9);
}
/* 3. one slew per axis */
const SEQ3 = [H(60), SL(0), H(60), SL(1), H(60), SL(2), H(60)];
{
  const r = meanV(mc({ script: SEQ3 }, 10, 840, (S, a) => a.relE));
  check('One +90° slew per axis with holds between: σ / prior for E', 'all nine ≪ 1', fmtRel(r), Math.max(...r) < 0.2);
}
/* 4. both directions per axis vs one direction, same total angle */
const SEQ_HUB = [H(60), SL(0, 1), SL(0, -1), H(30), SL(1, 1), SL(1, -1), H(30), SL(2, 1), SL(2, -1), H(60)];
const SEQ_ONE = [H(60), SL(0, 1, 180), H(30), SL(1, 1, 180), H(30), SL(2, 1, 180), H(60)];
{
  const tEnd = 1260;
  const a = mean(mc({ script: SEQ_HUB }, 10, tEnd, (S, x) => x.worstE3 / 1e-6));
  const b = mean(mc({ script: SEQ_ONE }, 10, tEnd, (S, x) => x.worstE3 / 1e-6));
  check('Worst 3σ of E (ppm or µrad), ±90° per axis vs +180° per axis (same angle and time)', 'compare', `±90°: ${a.toFixed(0)} · +180°: ${b.toFixed(0)}`, isFinite(a) && isFinite(b));
}
/* 5. NEES */
{
  let n15 = 0, m = 0;
  for (let s = 1; s <= 20; s++) { const S = createSim(cfgOf({ seed: s, script: SEQ3 })); run(S, 840, (X) => { if (X.k % 20) return; const a = analyze(X); if (isFinite(a.nees)) { n15 += a.nees; m++; } }); }
  check('NEES, 20 runs × 840 s, one slew per axis', '≈ 15', f2(n15 / m), Math.abs(n15 / m - 15) < 2.5);
  let h = 0, mh = 0;
  for (let s = 1; s <= 20; s++) { const S = createSim(cfgOf({ seed: s, script: [H(900)] })); run(S, 900, (X) => { if (X.k % 20) return; const a = analyze(X); if (isFinite(a.nees)) { h += a.nees; mh++; } }); }
  check('NEES, 20 runs × 900 s, inertial hold', '≈ 15', f2(h / mh), Math.abs(h / mh - 15) < 2.5);
}
/* 6. a bias-only filter during slews */
{
  let n6 = 0, m = 0, nH = 0, mH = 0;
  for (let s = 1; s <= 20; s++) {
    const S = createSim(cfgOf({ seed: s, estE: false, script: SEQ3 }));
    run(S, 840, (X) => { if (X.k % 20) return; const a = analyze(X); if (!isFinite(a.nees)) return; if (X.t < 60) { nH += a.nees; mH++; } else { n6 += a.nees; m++; } });
  }
  check('Bias-only filter (6 states, E not modelled), one slew per axis: NEES in the first hold, then over the slews', 'first ≈ 6; then ≫ 6', `${f2(nH / mH)}; ${f2(n6 / m)}`, n6 / m > 20);
}
/* 7. tracker off: nothing learned, gyro only */
{
  const S = createSim(cfgOf({ trackerOn: false, script: SEQ3 })); run(S, 840); const a = analyze(S);
  check('Tracker off, one slew per axis: σ / prior for E', 'all ≈ 1', fmtRel(a.relE), Math.min(...a.relE) > 0.99);
}
/* 8. what limits a single slew: ARW over the slew, σ_s ≈ N √T / θ with T = 2θ / ω_peak */
{
  const one = (ang, rate, o = {}) => mean(mc({ ...o, script: [H(60), SL(0, 1, ang, rate), H(30)] }, 10, 90 + 2 * ang / rate, (S, a) => a.sigE[0] / 1e-6));
  const N = 0.01 * DEG / 60, pred = (ang, rate) => N * Math.sqrt(2 * ang / rate) / (ang * DEG) / 1e-6;
  const cases = [[90, 1], [180, 1], [90, 2], [45, 1]];
  const got = cases.map(([a, r]) => [a, r, one(a, r), pred(a, r)]);
  check('One slew about b̂1: σ of s₁ (ppm) against N √T / θ, for 90° at 1 °/s, 180° at 1 °/s, 90° at 2 °/s, 45° at 1 °/s', 'within a factor of 1.5 of the prediction',
    got.map(([a, r, g, p]) => `${a}°@${r}: ${g.toFixed(1)} (pred ${p.toFixed(1)})`).join(' · '), got.every(([, , g, p]) => g / p > 0.67 && g / p < 1.5));
  const coarse = one(90, 1, { trackerGrade: 'coarse' }), slow = mean(mc({ trackerHz: 1, script: [H(60), SL(0), H(30)] }, 10, 270, (S, a) => a.sigE[0] / 1e-6));
  check('Same 90° slew: σ of s₁ (ppm) with the precise tracker at 4 Hz, the coarse tracker (6× noisier), and the precise tracker at 1 Hz', 'tracker barely matters: the gyro noise limits',
    `${got[0][2].toFixed(1)} · ${coarse.toFixed(1)} · ${slow.toFixed(1)}`, coarse < 2 * got[0][2] && slow < 1.5 * got[0][2]);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
