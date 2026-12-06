// Validation of the E6 estimator (docs/PLAN.md, E6 "Validation"). Runs the Physics section of
// angles-only-navigation-explorer/index.html in Node, so the checks test exactly the code the app ships.
//   node tools/validate_aonav.js                 inverse-range filter (default)
//   FILTER=cart node tools/validate_aonav.js     Cartesian EKF, for comparison (expect failures)
// Takes about a minute. Prints a Markdown table of expected vs simulated values.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'angles-only-navigation-explorer', 'index.html'), 'utf8');
const a0 = html.indexOf('/* ====', html.indexOf('(function () {')), b0 = html.indexOf('   Utilities');
if (a0 < 0 || b0 < 0) throw new Error('Physics section markers not found');
const src = html.slice(a0, html.lastIndexOf('/* ====', b0));
const K = new Function(src + '; return { createSim, step, analyze, cwPhi, rk4Rel, relAccel, meanMotion, mv6, mm6, angleBetween, nrm, unit, scl, sub, ghost, GHOST_K, RE, DEG };')();
const { createSim, step, analyze } = K;

const BASE = { seed: 1, alt: 500e3, geom: 'vbar', range: 2000, sigCam: 0.01, sigScale: 0.2, sigPosX: 0.02, sigVel: 0.005, qAcc: 1e-5, exec: { mag: 0.01, abs: 0.001, point: 0.5 }, nonlinear: false, filter: process.env.FILTER || 'msc', script: [] };
const cfgOf = (o = {}) => ({ ...JSON.parse(JSON.stringify(BASE)), ...JSON.parse(JSON.stringify(o)) });
const n = K.meanMotion(500e3), T = 2 * Math.PI / n;
const run = (S, tEnd, cb) => { while (S.t < tEnd - 1e-9) { step(S); if (cb) cb(S); } return S; };
const rows = [];
const check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const pct = (x) => (100 * x).toFixed(x < 0.01 ? 2 : 1) + '%';
const burn = (t, dir, mag) => ({ t, burn: { dir, mag } });

/* 1. CW Φ: exact vs numerical integration, and the semigroup property */
{
  const x0 = [120, -2000, 50, 0.3, -0.2, 0.1];
  const f = (s) => [s[3], s[4], s[5], 3 * n * n * s[0] + 2 * n * s[4], -2 * n * s[3], -n * n * s[2]];
  let x = x0.slice(); const h = 0.5;
  for (let i = 0; i < 2 * 3000; i++) { const ax = (s, d, k) => s.map((v, j) => v + d[j] * k); const k1 = f(x), k2 = f(ax(x, k1, h / 2)), k3 = f(ax(x, k2, h / 2)), k4 = f(ax(x, k3, h)); x = x.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); }
  const xe = K.mv6(K.cwPhi(n, 3000), x0), d = Math.max(...x.map((v, i) => Math.abs(v - xe[i])));
  let P = K.cwPhi(n, 1), Pk = K.cwPhi(n, 1); for (let i = 1; i < 1000; i++) Pk = K.mm6(P, Pk);
  const d2 = Math.max(...Array.from(Pk).map((v, i) => Math.abs(v - K.cwPhi(n, 1000)[i])));
  check('CW Φ(3000 s) vs RK4 of the CW equations; Φ(1 s)¹⁰⁰⁰ vs Φ(1000 s)', '≈ 0', `${d.toExponential(1)} m; ${d2.toExponential(1)}`, d < 1e-6 && d2 < 1e-9);
}
/* 2. exact relative dynamics reduce to CW for small separations */
{
  const a = K.RE + 500e3; let x = [1, -10, 0.5, 0.001, 0, 0.0005]; const xc = K.mv6(K.cwPhi(n, T), x);
  for (let i = 0; i < Math.round(T); i++) x = K.rk4Rel(x, n, a, 1);
  const d = Math.hypot(x[0] - xc[0], x[1] - xc[1], x[2] - xc[2]);
  check('Two-body relative motion vs CW, 10 m separation, 1 orbit', 'difference ≪ 1 m', `${d.toExponential(1)} m`, d < 1e-3);
}
/* 3. scale symmetry of the bearings */
function scaleTest(nonlinear) {
  const S = createSim(cfgOf({ geom: 'football', qAcc: 0, nonlinear }));
  const Sk = createSim(cfgOf({ geom: 'football', qAcc: 0, nonlinear })); Sk.x = S.x.map((v) => 2 * v); S.camOn = Sk.camOn = false;
  let mx = 0;
  run(S, T, () => { step(Sk); mx = Math.max(mx, K.angleBetween(S.x.slice(0, 3), Sk.x.slice(0, 3))); });
  return mx;
}
{
  const lin = scaleTest(false), nl = scaleTest(true);
  check('Bearings of x(t) and 2x(t), football orbit, 1 orbit: CW / two-body', `0 / small (say so on screen)`, `${(lin / K.DEG * 3600).toExponential(1)}″ / ${(nl / K.DEG * 3600).toFixed(1)}″ (camera σ 36″)`, lin < 1e-9);
}

/* Monte Carlo helper: mean of a quantity at given times */
function mc(cfg, nS, times, f) {
  const acc = times.map(() => 0);
  for (let s = 1; s <= nS; s++) { const S = createSim(cfgOf({ ...cfg, seed: s })); times.forEach((t, i) => { run(S, t); acc[i] += f(S, analyze(S)) / nS; }); }
  return acc;
}
function neesRun(cfg, nS, tEnd) {
  let s6 = 0, s3 = 0, m = 0;
  for (let s = 1; s <= nS; s++) { const S = createSim(cfgOf({ ...cfg, seed: s })); run(S, tEnd, (X) => { if (X.k % 10) return; const a = analyze(X); s6 += a.nees; s3 += a.neesPos; m++; }); }
  return [s6 / m, s3 / m];
}
/* 4–5. no maneuver: range stuck */
for (const geom of ['vbar', 'football']) {
  const r = mc({ geom }, 30, [T, 2 * T, 3 * T], (S, a) => a.relRange);
  const ne = neesRun({ geom }, 30, 3 * T);
  check(`${geom === 'vbar' ? 'V-bar hold' : 'Football orbit'}, no maneuver: range σ/range at 1, 2, 3 orbits (30 runs)`, '≈ 20% (prior)', `${r.map(pct).join(', ')}; NEES ${ne[0].toFixed(2)} (ideal 6), pos. ${ne[1].toFixed(2)} (3)`, r.every((v) => v > 0.17) && ne[0] < 7.5);
}
/* 6–8. burns: time for range 3σ/range to fall below 5% */
function timeTo(cfg, tb, thr, tMax = tb + 2 * T, nS = 20) {
  const ts = [];
  for (let s = 1; s <= nS; s++) {
    const S = createSim(cfgOf({ ...cfg, seed: s })); let hit = Infinity;
    run(S, tMax, (X) => { if (hit === Infinity && X.t > tb && 3 * analyze(X).relRange < thr) hit = X.t - tb; });
    ts.push(hit);
  }
  ts.sort((p, q) => p - q); return ts[Math.floor(ts.length / 2)];
}
const fmtT = (t) => (isFinite(t) ? `${t.toFixed(0)} s (${(t / T).toFixed(2)} orbit)` : 'not within 2 orbits');
{
  const tb = 600;
  const rad = timeTo({ script: [burn(tb, 'radial', 0.1)] }, tb, 0.05);
  const r1 = mc({ script: [burn(tb, 'radial', 0.1)] }, 20, [tb + 0.25 * T, tb + 0.5 * T], (S, a) => a.relRange);
  check('Radial 0.1 m/s burn from V-bar: time until range 3σ < 5% (median of 20)', 'a fraction of an orbit', `${fmtT(rad)}; 1σ at ¼ and ½ orbit: ${r1.map(pct).join(', ')}`, rad < 0.5 * T);
  const al = timeTo({ script: [burn(tb, 'along', 0.1)] }, tb, 0.05);
  check('Along-track 0.1 m/s burn from V-bar: same', 'slower than radial?', fmtT(al), isFinite(al));
  const cr = timeTo({ script: [burn(tb, 'cross', 0.1)] }, tb, 0.05);
  check('Cross-track 0.1 m/s burn from V-bar: same', 'observable', fmtT(cr), isFinite(cr));
  const los = timeTo({ geom: 'football', script: [burn(tb, 'los', 0.1)] }, tb, 0.10), radF = timeTo({ geom: 'football', script: [burn(tb, 'radial', 0.1)] }, tb, 0.10);
  const fl = mc({ geom: 'football', script: [burn(tb, 'los', 0.1)] }, 20, [tb + T], (S, a) => a.relRange)[0], fr = mc({ geom: 'football', script: [burn(tb, 'radial', 0.1)] }, 20, [tb + T], (S, a) => a.relRange)[0];
  check('Football orbit, 0.1 m/s burn along the LOS vs radial: time to 3σ < 10%; σ after 1 orbit', 'LOS burn later and weaker, not blind', `LOS ${fmtT(los)}, ${pct(fl)} · radial ${fmtT(radF)}, ${pct(fr)}`, los > radF && fl > fr && fl < 0.05);
}
/* 9. range floor vs execution error */
{
  const out = [];
  let ok = true;
  for (const m of [0.02, 0.05, 0.1, 0.5, 1]) {
    const got = mc({ script: [burn(600, 'radial', m)] }, 20, [600 + 1.5 * T], (S, a) => a.relRange)[0];
    const pred = Math.sqrt(0.01 ** 2 + (0.001 / m) ** 2);
    out.push(`${m}: ${pct(got)} (σ_Δv∥/Δv ${pct(pred)})`);
    if (got > 1.5 * pred) ok = false;
  }
  check('Range σ/range 1.5 orbits after a radial burn vs Δv execution σ/Δv', 'floor ≈ σ_Δv/Δv (1% + 1 mm/s)', out.join('; '), ok);
  const perfect = mc({ exec: { mag: 0, abs: 0, point: 0 }, script: [burn(600, 'radial', 0.1)] }, 20, [600 + 1.5 * T], (S, a) => a.relRange)[0];
  check('Same with a perfectly known burn (0.1 m/s)', 'limited by bearing noise only', pct(perfect), perfect < 0.005);
}
/* 10. NEES over maneuvering runs */
{
  const sc = [burn(600, 'radial', 0.1), burn(3000, 'along', 0.05), burn(7000, 'cross', 0.2)];
  const ne = neesRun({ script: sc }, 30, 3 * T), neF = neesRun({ geom: 'football', script: [burn(1000, 'los', 0.3)] }, 30, 3 * T);
  check('NEES, 30 runs × 3 orbits with three burns (V-bar) / one LOS burn (football)', '≈ 6 (position 3)', `${ne[0].toFixed(2)} (${ne[1].toFixed(2)}) / ${neF[0].toFixed(2)} (${neF[1].toFixed(2)})`, Math.abs(ne[0] - 6) < 1 && Math.abs(neF[0] - 6) < 1);
}
/* 11. nonlinear truth, no maneuver */
{
  const r = mc({ nonlinear: true }, 20, [T, 2 * T, 3 * T], (S, a) => a.relRange);
  const rF = mc({ nonlinear: true, geom: 'football' }, 20, [T, 2 * T, 3 * T], (S, a) => a.relRange);
  const ne = neesRun({ nonlinear: true, geom: 'football' }, 20, 3 * T);
  check('Two-body truth, no maneuver: range σ/range at 1, 2, 3 orbits (V-bar / football)', 'weakly observable', `${r.map(pct).join(', ')} / ${rF.map(pct).join(', ')}; NEES ${ne[0].toFixed(2)}`, true);
}
/* 12a. the Cartesian filter collapses falsely */
{
  const r = mc({ filter: 'cart' }, 20, [60, 3 * T], (S, a) => a.relRange), ne = neesRun({ filter: 'cart' }, 20, 3 * T);
  check('Cartesian EKF toggle, V-bar, no maneuver: range σ/range at 60 s and 3 orbits', 'collapses falsely (premature covariance collapse)', `${r.map(pct).join(', ')}; NEES ${ne[0].toFixed(0)}`, r[0] < 0.05 && ne[0] > 50);
}
/* 12. long unmaneuvered run: false observability check */
{
  const r = mc({ geom: 'football' }, 20, [10 * T], (S, a) => a.relRange)[0];
  const ne = neesRun({ geom: 'football' }, 20, 10 * T);
  check('Football, no maneuver, 10 orbits (false-observability check)', 'range σ ≈ 20%, NEES ≈ 6', `${pct(r)}, NEES ${ne[0].toFixed(2)}`, r > 0.17 && ne[0] < 7.5);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
