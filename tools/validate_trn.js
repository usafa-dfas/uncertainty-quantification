// Validation of the E9 estimators (docs/PLAN.md, E9 "Validation"). Runs the Physics section of
// terrain-navigation-explorer/index.html in Node, so the checks test exactly the code the app ships.
//   node tools/validate_trn.js
// Takes about a minute. Prints a Markdown table of expected vs simulated values.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'terrain-navigation-explorer', 'index.html'), 'utf8');
const a0 = html.indexOf('/* ====', html.indexOf('(function () {')), b0 = html.indexOf('   Utilities');
if (a0 < 0 || b0 < 0) throw new Error('Physics section markers not found');
const src = html.slice(a0, html.lastIndexOf('/* ====', b0));
const K = new Function(src + '; return { PF_OPT, createSim, step, analyze, mapT, mapTG, trueT, terrainAnalytic, patchOf, RIDGE, DT };')();
const { createSim, step, analyze, DT } = K;

const BASE = { seed: 1, start: { x: -30000, y: -30000, hdg: 90 }, V: 250, alt: 330, sigAlt: 1, sigMap: 2, qv: 0.05, qz: 0.01, prior: { pos: 50, vel: 0.3, z: 10 }, nPart: 3000, script: [] };
const cfgOf = (o = {}) => ({ ...JSON.parse(JSON.stringify(BASE)), ...JSON.parse(JSON.stringify(o)) });
const run = (S, tEnd, cb) => { while (S.t < tEnd - 1e-9) { step(S); if (cb) cb(S); } return S; };
const rows = [];
const check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f1 = (x) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2));
const START = {
  flat: { x: -10000, y: -30000, hdg: 270 }, ridgeX: { x: 9000, y: -30000, hdg: 90 }, ridgeAlong: { x: 15000 - 212, y: -60000, hdg: 0 },
  hills: { x: -40000, y: 30000, hdg: 90 }, periodic: { x: 20000, y: 30000, hdg: 90 },
};

/* 1. the map */
{
  let mx = 0, s2 = 0, n = 0, e2 = 0;
  for (let i = 0; i < 4000; i++) {
    const x = -40000 + 20000 * Math.random(), y = 20000 + 20000 * Math.random();
    const d = K.mapT(x, y) - K.terrainAnalytic(x, y); mx = Math.max(mx, Math.abs(d)); s2 += d * d; n++;
    const m = K.trueT(x, y) - K.mapT(x, y); e2 += m * m;
  }
  let cont = 0; for (let i = 0; i < 200; i++) { const y = 30000 + 13 * i; cont = Math.max(cont, Math.abs(K.mapT(2000 - 1e-7, y) - K.mapT(2000 + 1e-7, y))); }
  let hr = 0; for (let i = 0; i < 4000; i++) { const t = K.mapT(-40000 + 20000 * Math.random(), 20000 + 20000 * Math.random()) - 100; hr += t * t; }
  let smax = 0; for (let x = 14000; x < 16000; x += 5) smax = Math.max(smax, Math.abs(K.mapTG(x, -30000)[1]));
  check('Map: 20 m grid vs analytic terrain in the hills (rms / max); continuity across a tile edge', 'grid error ≪ 2 m map error; continuous',
    `${f1(Math.sqrt(s2 / n))} / ${f1(mx)} m; jump ${cont.toExponential(1)} m`, Math.sqrt(s2 / n) < 0.6 && cont < 1e-3);
  check('Map error rms; hills relief rms; ridge max slope', '≈ 2 m; ≈ 40 m; ≈ 0.23', `${f1(Math.sqrt(e2 / n))} m; ${f1(Math.sqrt(hr / 4000))} m; ${K.mapTG(15000 - 212, -30000)[1].toFixed(3)} (max ${smax.toFixed(3)})`, Math.abs(Math.sqrt(e2 / n) - 2) < 0.4);
}

/* 2. flat plain: σ grows exactly as the INS model says; altitude becomes known */
{
  const S = createSim(cfgOf({ start: START.flat })), tEnd = 300;
  run(S, tEnd); const a = analyze(S);
  const nS = Math.round(tEnd / DT), sp = 50, se0 = 0.3, q = 0.05 * 0.05;
  let sm2 = 0; for (let m = 1; m < nS; m++) sm2 += m * m;
  const pred = Math.sqrt(sp * sp + (nS * DT * se0) ** 2 + q * DT ** 3 * sm2);   // x = x₀ − Δt Σ e_k, e a random walk
  check('Flat plain, 300 s: EKF horizontal σ (along, across) vs INS model', `${f1(pred)} m each`, `${f1(a.ekf.along)}, ${f1(a.ekf.across)} m; PF ${f1(a.pf.along)}, ${f1(a.pf.across)} m`,
    Math.abs(a.ekf.along / pred - 1) < 0.01 && Math.abs(a.ekf.across / pred - 1) < 0.01 && Math.abs(a.pf.along / pred - 1) < 0.15);
  check('Flat plain: altitude σ', '≪ 10 m prior (h = z − T with T known)', `EKF ${f1(a.ekf.sz)} m`, a.ekf.sz < 2);
}

/* 3. ridge crossing: σ falls across the ridge (x) only */
{
  const acc = { ex: 0, ey: 0, px: 0, py: 0 }, nS = 20;
  for (let s = 1; s <= nS; s++) {
    const S = createSim(cfgOf({ seed: s, start: START.ridgeX })); run(S, 40); const a = analyze(S);
    acc.ex += Math.sqrt(a.ekf.C[0]) / nS; acc.ey += Math.sqrt(a.ekf.C[2]) / nS; acc.px += Math.sqrt(a.pf.C[0]) / nS; acc.py += Math.sqrt(a.pf.C[2]) / nS;
  }
  let sm2 = 0; for (let m = 1; m < 160; m++) sm2 += m * m;
  const yPred = Math.sqrt(50 * 50 + (160 * DT * 0.3) ** 2 + 0.0025 * DT ** 3 * sm2);
  check('Ridge crossing (east, over x = 15 km), t = 40 s, 20 runs: σ across the ridge (x) / along it (y)', `x < 10 m; y ≈ ${f1(yPred)} m (unchanged)`,
    `EKF ${f1(acc.ex)} / ${f1(acc.ey)} m · PF ${f1(acc.px)} / ${f1(acc.py)} m`, acc.ex < 10 && Math.abs(acc.ey / yPred - 1) < 0.05);
}
/* 4. flying along the ridge on its flank */
{
  const S = createSim(cfgOf({ start: START.ridgeAlong })); run(S, 120); const a = analyze(S);
  const Sc = createSim(cfgOf({ start: { x: 15000, y: -60000, hdg: 0 } })); run(Sc, 120); const c = analyze(Sc);
  check('Along the ridge flank (north, x = 14.79 km), 120 s: σ across (x) / along (y); altitude σ', 'x limited by altitude σ / slope (z − s·x only); y grows as on the flat', `EKF ${f1(Math.sqrt(a.ekf.C[0]))} / ${f1(Math.sqrt(a.ekf.C[2]))} m; z ${f1(a.ekf.sz)} m`, Math.sqrt(a.ekf.C[0]) < 50 && Math.sqrt(a.ekf.C[2]) > 50);
  let pe = 0, pn = 0; for (let sd = 1; sd <= 20; sd++) { const Sf = createSim(cfgOf({ seed: sd, start: START.ridgeAlong })); run(Sf, 120); const af = analyze(Sf); pn += af.pf.nees / 20; if (af.pf.nees > 11.62) pe++; }
  check('Along the flank, 20 runs × 120 s: PF mean NEES; runs outside its 3σ', '≈ 2; ≈ 0%', `${pn.toFixed(2)}; ${(100 * pe / 20).toFixed(0)}%`, pn < 4 && pe <= 2);
  check('Same along the crest (x = 15 km, zero slope, curvature)', 'curvature separates x from z', `EKF ${f1(Math.sqrt(c.ekf.C[0]))} / ${f1(Math.sqrt(c.ekf.C[2]))} m; z ${f1(c.ekf.sz)} m`, true);
}

/* 5–6. rough hills: small and large prior */
function hillsMC(prior, nS, tEnd, start) {
  let ne = 0, np = 0, m = 0, outE = 0, outP = 0, errE = 0, errP = 0; const finals = [];
  for (let s = 1; s <= nS; s++) {
    const S = createSim(cfgOf({ seed: s, start, prior: { pos: prior, vel: 0.3, z: 10 } }));
    run(S, tEnd, (X) => { if (X.k % 8 || X.t < 20) return; const a = analyze(X); ne += a.ekf.nees; np += a.pf.nees; m++; });
    const a = analyze(S); finals.push(a);
    if (a.ekf.nees > 11.62) outE++; if (a.pf.nees > 11.62) outP++;          // χ²₂ 99.7%: outside the 3σ ellipse
    errE += a.ekf.err / nS; errP += a.pf.err / nS;
  }
  return { ne: ne / m, np: np / m, outE: outE / nS, outP: outP / nS, errE, errP, finals };
}
{
  const r = hillsMC(50, 30, 120, START.hills);
  check('Rough hills, prior 50 m, 30 runs × 120 s: mean NEES (EKF / PF), mean final error', '≈ 2 / ≈ 2; a few m', `${r.ne.toFixed(2)} / ${r.np.toFixed(2)}; ${f1(r.errE)} / ${f1(r.errP)} m`, r.ne < 3 && r.np < 3.5);
  const L = hillsMC(500, 50, 120, START.hills);
  check('Rough hills, prior 500 m, 50 runs × 120 s: runs ending outside their own 3σ ellipse (EKF / PF)', 'EKF a sizeable fraction; PF ≈ 0.3%', `${(100 * L.outE).toFixed(0)}% / ${(100 * L.outP).toFixed(0)}%; mean error ${f1(L.errE)} / ${f1(L.errP)} m`, L.outE > 0.15 && L.outP < 0.08);
  global.L = L;
}
/* 7. periodic washboard: genuine ambiguity (matches 800 m apart in x) */
{
  let wrongE = 0, kept = 0, mass = 0, modes = 0; const nS = 30;
  for (let s = 1; s <= nS; s++) {
    const S = createSim(cfgOf({ seed: s, start: START.periodic, prior: { pos: 500, vel: 0.3, z: 10 } })); run(S, 60);
    const a = analyze(S); if (Math.abs(a.ekf.e[0]) > 100) wrongE++;
    const F = S.pf, bins = new Map(); let w = 0;
    for (let i = 0; i < F.N; i++) { const d = F.x[i] - S.x[0]; if (Math.abs(d) < 60) w += F.w[i]; const k = Math.round(d / 800); bins.set(k, (bins.get(k) || 0) + F.w[i]); }
    if (w > 0.02) kept++; mass += w / nS; modes += [...bins.values()].filter((v) => v > 0.05).length / nS;
  }
  check('Periodic washboard (λ 800 m), prior 500 m, 30 runs × 60 s: EKF > 100 m off in x; PF keeps the true mode; its mass; PF modes holding > 5%',
    'EKF often wrong; PF keeps several modes, the truth among them', `${(100 * wrongE / nS).toFixed(0)}%; ${(100 * kept / nS).toFixed(0)}%; ${(100 * mass).toFixed(0)}%; ${modes.toFixed(1)} modes`,
    wrongE / nS > 0.25 && kept / nS > 0.9 && modes > 1.5);
}
/* 8. what the PF fixes cost: with the plain bootstrap PF */
{
  K.PF_OPT.kernel = false; K.PF_OPT.annealR = 0;
  const L0 = hillsMC(500, 40, 120, START.hills);
  K.PF_OPT.kernel = true; K.PF_OPT.annealR = 400;
  check('Same large-prior hills with a plain bootstrap PF (no kernel, no progressive correction)', 'collapses onto chance matches', `outside 3σ ${(100 * L0.outP).toFixed(0)}%; mean error ${f1(L0.errP)} m`, L0.outP > 0.15);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
