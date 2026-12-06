// Validation of the E8 estimator (docs/PLAN.md, E8 "Validation"). Runs the Physics section of
// mass-properties-explorer/index.html in Node, so the checks test exactly the code the app ships.
//   node tools/validate_mass.js            (scale-and-shape parameters, as in the app)
//   PARAM=I node tools/validate_mass.js    (rows 2 and 4-11 with the elements of I as states; also J)
// Takes about a minute. Prints a Markdown table of expected vs simulated values.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'mass-properties-explorer', 'index.html'), 'utf8');
const a0 = html.indexOf('/* ====', html.indexOf('(function () {')), b0 = html.indexOf('   Utilities');
if (a0 < 0 || b0 < 0) throw new Error('Physics section markers not found');
const src = html.slice(a0, html.lastIndexOf('/* ====', b0));
const K = new Function(src + '; return { dataInfo, PARAMS, createSim, step, analyze, rk4w, pToM, mToP, inv3, mv, dot, jac6, sandwich, DEG, DT };')();
const { createSim, step, analyze, DEG } = K;
const PARAM = process.env.PARAM || 'S';
const BASE = { seed: 1, pMean: [120, 100, 80, 0, 0, 0], pSig: [5, 2], w0: [0, 0, 0], wSig: 0.1, arw: 0.15, sigDist: 2e-5, hw: [0, 0, 0], param: PARAM, script: [] };
const cfgOf = (o = {}) => ({ ...JSON.parse(JSON.stringify(BASE)), ...JSON.parse(JSON.stringify(o)) });
const run = (S, tEnd, cb) => { while (S.t < tEnd - 1e-9) { step(S); if (cb) cb(S); } return S; };
const rows = [];
const check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f2 = (x) => x.toFixed(2), pc = (x) => (100 * x).toFixed(0) + '%';
const TUMBLE = [2, 1.5, -1.5];
// prior σ of the inverse-inertia elements (for "has this element converged?")
const G0 = K.jac6((p) => K.mToP(K.inv3(K.pToM(p))), BASE.pMean), P0 = new Float64Array(36);
[...Array(3).fill(BASE.pSig[0]), ...Array(3).fill(BASE.pSig[1])].forEach((s, i) => { P0[i * 7] = s * s; });
const sdJ0 = (() => { const M = K.sandwich(G0, P0, G0, 6, 6); return [0, 1, 2, 3, 4, 5].map((i) => Math.sqrt(M[i * 7])); })();
const NAMES = ['11', '22', '33', '12', '13', '23'];
const relJ = (a) => a.sdJ.map((v, i) => v / sdJ0[i]);

/* 1. truth dynamics: torque-free invariants; scale invariance */
{
  const I = K.pToM([120, 100, 80, 4, -3, 2]), J = K.inv3(I), I2 = I.map((v) => 2 * v), J2 = K.inv3(I2);
  let w = TUMBLE.map((v) => v * DEG), w2 = w.slice();
  const E0 = 0.5 * K.dot(w, K.mv(I, w)), H0 = Math.hypot(...K.mv(I, w));
  let dmax = 0;
  for (let k = 0; k < 12000; k++) { w = K.rk4w(w, I, J, [0, 0, 0], [0, 0, 0], 0.1); w2 = K.rk4w(w2, I2, J2, [0, 0, 0], [0, 0, 0], 0.1); dmax = Math.max(dmax, Math.hypot(w[0] - w2[0], w[1] - w2[1], w[2] - w2[2])); }
  const E = 0.5 * K.dot(w, K.mv(I, w)), H = Math.hypot(...K.mv(I, w));
  check('Torque-free, 1200 s: energy and |H| drift; ω(t) for I vs 2I', '≈ 0; identical', `${((E - E0) / E0).toExponential(1)}, ${((H - H0) / H0).toExponential(1)}; ${(dmax / DEG).toExponential(1)} °/s`, Math.abs((E - E0) / E0) < 1e-8 && dmax < 1e-12);
}
/* Monte Carlo helper */
function mc(o, nS, tEnd, f) { const out = []; for (let s = 1; s <= nS; s++) { const S = createSim(cfgOf({ ...o, seed: s })); run(S, tEnd); out.push(f(S, analyze(S))); } return out; }
const mean = (a) => a.reduce((t, v) => t + v, 0) / a.length;
const meanV = (A) => A[0].map((_, i) => mean(A.map((r) => r[i])));
/* 2. torque-free tumble: shape learned, scale stuck */
{
  const r = mc({ w0: TUMBLE }, 30, 600, (S, a) => [a.scaleRatio, Math.max(...a.eigW.slice(1)), a.weakAngle, a.eigW[0]]);
  const m = meanV(r);
  check('Torque-free tumble, 600 s, 30 runs: σ along the scale direction / prior; largest other whitened σ; angle of the weakest direction from the true p', '≈ 1; ≪ 1; ≈ 0°',
    `${f2(m[0])}; ${f2(m[1])}; ${m[2].toFixed(1)}°`, m[0] > 0.9 && m[1] < 0.3 && m[2] < 10);
}
/* 2b. the same tumble with the elements of I as states (the app's naive scenario) */
{
  const r = mean(mc({ w0: TUMBLE, param: 'I', pSig: [10, 4] }, 20, 600, (S, a) => a.scaleRatio));
  const q = mean(mc({ w0: TUMBLE, param: 'S', pSig: [10, 4] }, 20, 600, (S, a) => a.scaleRatio));
  check('Same tumble, prior 10 / 4 kg·m², 20 runs: σ along the scale direction / prior with the elements of I as states, vs scale and shape', 'I: below 1 (false information); scale and shape: 1', `I ${f2(r)}; scale and shape ${f2(q)}`, r < 0.85 && q > 0.95);
}
/* 3–4. information rank: what the data (not the prior) taught. λ > 1 means the data beat the prior. */
const rank = (S) => K.dataInfo(S).val.filter((v) => v > 1).length;
const lamStr = (S) => K.dataInfo(S).val.map((v) => (v >= 100 ? sci1(v) : v.toFixed(1))).join(', ');
const sci1 = (v) => v.toExponential(0).replace('e+', 'e');
{
  const S = createSim(cfgOf({ w0: TUMBLE })); run(S, 600);
  check('Torque-free tumble, 600 s: information the data added (λ, relative to the prior), and its rank', 'rank 5: everything but the scale', `${lamStr(S)}; rank ${rank(S)}`, rank(S) === 5);
  const Sp = createSim(cfgOf({ w0: [3, 0, 0], spinPrincipal: true, wSig: 1 })); run(Sp, 600);
  const lp = K.dataInfo(Sp).val;
  check('Steady spin about the true major axis (3 °/s), 600 s: same', 'two directions dominate (the spin axis is principal)', `${lamStr(Sp)}; 3rd / 2nd ${(lp[2] / lp[1]).toExponential(0)}`, lp[2] < 1e-2 * lp[1]);
  const Sr = createSim(cfgOf({ wSig: 0.1, wSigTruth: 0.0001, script: [{ t: 10, kind: 'r2r', axis: 0, m: 0.1, T: 10 }] })); run(Sr, 80);
  // the learned directions, in J = I⁻¹ coordinates: share of each data direction inside column 1 (J11, J12, J13)
  const di = K.dataInfo(Sr), toJ = (p) => K.mToP(K.inv3(K.pToM(K.PARAMS[Sr.cfg.param].toI(p)))), Gj = K.jac6(toJ, Sr.x.slice(3));
  const share = di.vec.slice(0, 3).map((v) => { const d = [0, 1, 2, 3, 4, 5].map((i) => v.reduce((t, x, k) => t + Gj[i * 6 + k] * x, 0)); const sw = d.map((x, i) => x / sdJ0[i]); const n2 = sw.reduce((t, x) => t + x * x, 0); return (sw[0] ** 2 + sw[3] ** 2 + sw[4] ** 2) / n2; });
  check('Rest-to-rest pulse about b̂1 (±0.1 N·m, 2 × 10 s) from rest, t = 80 s: information λ; share of the 3 strongest directions lying in column 1 of I⁻¹', '3 strong directions, all in column 1; the rest much weaker (gyroscopic coupling)',
    `${lamStr(Sr)}; ${share.map((v) => pc(v)).join(', ')}`, Math.min(...share) > 0.9 && di.val[3] < 0.05 * di.val[2]);
}
/* 5. pulse then tumble; 6. rest-to-rest on all axes; 7. chirp */
{
  const a = meanV(mc({ script: [{ t: 10, kind: 'pulse', axis: 0, m: 0.1, T: 30 }] }, 20, 900, (S, x) => x.relSd));
  check('Pulse about b̂1 (0.1 N·m, 30 s), then tumble to 900 s: σ / prior, I11 … I23', 'all learned', a.map((v, i) => `${NAMES[i]} ${f2(v)}`).join(', '), Math.max(...a) < 0.5);
  const b = meanV(mc({ script: [0, 1, 2].map((k) => ({ t: 10 + 70 * k, kind: 'r2r', axis: k, m: 0.1, T: 30 })) }, 20, 240, (S, x) => relJ(x)));
  check('Rest-to-rest pulses about b̂1, b̂2, b̂3, t = 240 s: σ / prior for J elements', 'all learned', b.map((v, i) => `${NAMES[i]} ${f2(v)}`).join(', '), Math.max(...b) < 0.5);
  const c = meanV(mc({ script: [{ t: 10, kind: 'chirp', axis: 0, m: 0.1, T: 300 }] }, 20, 320, (S, x) => x.relSd));
  check('Multi-axis chirp (0.1 N·m, 0.005 → 0.05 Hz, 300 s): σ / prior, I11 … I23', 'all learned', c.map((v, i) => `${NAMES[i]} ${f2(v)}`).join(', '), Math.max(...c) < 0.3);
}
/* 8. a spinning wheel breaks the scale symmetry */
{
  const r = mean(mc({ w0: TUMBLE, hw: [0, 0, 5] }, 20, 600, (S, a) => a.scaleRatio));
  check('Torque-free tumble with a known wheel momentum h_w = 5 N·m·s about b̂3, 600 s: σ along the scale direction / prior', 'well below 1', f2(r), r < 0.5);
}
/* 8b. consistency when torqued from rest */
{
  let n9 = 0, m = 0;
  for (let s2 = 1; s2 <= 20; s2++) { const S = createSim(cfgOf({ seed: s2, wSig: 0.1, wSigTruth: 0.0001, script: [0, 1, 2].map((k) => ({ t: 10 + 30 * k, kind: 'r2r', axis: k, m: 0.1, T: 10 })) })); run(S, 240, (X) => { if (X.k % 10) return; const a = analyze(X); if (isFinite(a.nees)) { n9 += a.nees; m++; } }); }
  check('NEES, 20 runs × 240 s, rest-to-rest about all three axes from rest', '≈ 9', f2(n9 / m), Math.abs(n9 / m - 9) < 2.5);
}
/* 9. consistency, both parameterizations */
function neesMC(param, pSig, nS) {
  let n9 = 0, n6 = 0, m = 0, proj = 0;
  for (let s = 1; s <= nS; s++) {
    const S = createSim(cfgOf({ seed: s, param, pSig, w0: TUMBLE, script: [{ t: 60, kind: 'chirp', axis: 0, m: 0.1, T: 240 }] }));
    run(S, 600, (X) => { if (X.k % 10) return; const a = analyze(X); if (isFinite(a.nees)) { n9 += a.nees; n6 += a.neesP; m++; } });
    proj += S.projected;
  }
  return [n9 / m, n6 / m, proj];
}
{
  const R = {}; for (const pm of ['I', 'J', 'S']) R[pm] = [neesMC(pm, [5, 2], 20), neesMC(pm, [10, 4], 20)];
  const fm = (x) => `${f2(x[0])} (${f2(x[1])})${x[2] ? `, ${x[2]} proj.` : ''}`;
  check('NEES, 20 runs × 600 s (tumble, then chirp at 60 s), prior 5 / 2 kg·m² (default): I · J = I⁻¹ · scale and shape', '≈ 9 (parameters ≈ 6)', `I ${fm(R.I[0])} · J ${fm(R.J[0])} · S ${fm(R.S[0])}`, Math.abs(R.S[0][0] - 9) < 2);
  check('Same with a wider prior, 10 / 4 kg·m²', '≈ 9, or above (second-order error during torques)', `I ${fm(R.I[1])} · J ${fm(R.J[1])} · S ${fm(R.S[1])}`, R.S[1][0] < 20);
}
console.log(`Parameterization for rows 2 and 4–11: ${PARAM}`);
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
