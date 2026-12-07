// Validation of the P1 Orbit Uncertainty Propagation app: runs the Physics section of the shipped app
// (orbit-uncertainty-propagation/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_oprop.js
// (about 5 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'orbit-uncertainty-propagation', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const K = new Function(src + '; return { createSim, step, analyze, kepler, rk4Many, rk4Ref, rv2el, el2rv, accel, MU, RE, J2C, DEG };')();
const { createSim, step, analyze, kepler, rk4Many, rk4Ref, rv2el, el2rv, MU, RE, J2C, DEG } = K;
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), pct = (x) => (100 * x).toFixed(1) + '%';
const BASE = { alt: 500, e: 0, inc: 51.6, sR: 0.1, sV: 0.1, N: 2000, j2: false, seed: 1, dt: 20 };
const runTo = (cfg, orbits) => { const S = createSim(cfg); while (S.t < orbits * S.T - 1e-6) step(S); return S; };

/* 1. the integrator against the exact two-body solution */
{
  const res = [[0, 10], [0.5, 3]].map(([e, orb]) => {
    const a = (RE + 500) / (1 - e), st = el2rv(a, e, 51.6 * DEG, 0.3, 0.7, 0), T = 2 * Math.PI * Math.sqrt(a ** 3 / MU);
    const X = Float64Array.from([...st.r, ...st.v]); let t = 0; while (t < orb * T - 1e-6) { rk4Many(X, 1, 20, false); t += 20; }
    const ex = kepler(st.r, st.v, t), err = Math.hypot(X[0] - ex.r[0], X[1] - ex.r[1], X[2] - ex.r[2]) * 1000;
    const E0 = 0.5 * (st.v[0] ** 2 + st.v[1] ** 2 + st.v[2] ** 2) - MU / Math.hypot(...st.r), E1 = 0.5 * (X[3] ** 2 + X[4] ** 2 + X[5] ** 2) - MU / Math.hypot(X[0], X[1], X[2]);
    return [err, Math.abs(E1 / E0 - 1)];
  });
  check('RK4 (20 s step) against the exact two-body solution: circular LEO after 10 orbits, e = 0.5 after 3 orbits', 'position error below 10 m; energy to 1e−8',
    res.map(([e, de]) => `${f1(e)} m (energy ${de.toExponential(1)})`).join(' · '), res.every(([e, de]) => e < 10 && de < 1e-8));
}
/* 2. the state-transition matrix against finite differences of the full propagation (with J2) */
{
  const st = el2rv(RE + 500, 0.001, 51.6 * DEG, 0, 0, 0), x0 = [...st.r, ...st.v], dt = 20, n = Math.round(3 * 5677 / dt);
  let x = x0.slice(), Phi = new Float64Array(36); for (let i = 0; i < 6; i++) Phi[i * 7] = 1;
  for (let k = 0; k < n; k++) [x, Phi] = rk4Ref(x, Phi, dt, true);
  const h = [1e-3, 1e-3, 1e-3, 1e-6, 1e-6, 1e-6]; let worst = 0;
  for (let j = 0; j < 6; j++) {
    const prop = (s) => { const X = Float64Array.from(x0); X[j] += s * h[j]; for (let k = 0; k < n; k++) rk4Many(X, 1, dt, true); return X; };
    const p = prop(1), m = prop(-1);
    let num = 0, den = 0; for (let i = 0; i < 6; i++) { const fd = (p[i] - m[i]) / (2 * h[j]); num += (fd - Phi[i * 6 + j]) ** 2; den += fd * fd; }
    worst = Math.max(worst, Math.sqrt(num / den));
  }
  check('State-transition matrix (variational equations, J2) against central differences of the propagation, 3 orbits', 'every column within 1e−4 relative', `worst column ${worst.toExponential(2)}`, worst < 1e-4);
}
/* 3. small uncertainty, one orbit: all three agree */
{
  const S = runTo({ ...BASE }, 1), a = analyze(S);
  const ratio = [0, 1, 2].map((i) => a.mcSig[i] / a.linSig[i]), lim = 0.0027 + 3 * Math.sqrt(0.0027 / S.N);
  check('100 m and 0.1 m/s per axis, one orbit, 2000 samples: Monte Carlo σ ÷ LinCov σ (R, I, C), and the share of samples outside the LinCov 3σ position ellipsoid (ideal 0.27%)',
    'ratios within 5%; share within binomial scatter', `${ratio.map(f2).join(' / ')} · outside ${pct(a.outPos)} (limit ${pct(lim)}) · UT σ ${a.utSig.map((v) => (1000 * v).toFixed(0)).join('/')} m vs LinCov ${a.linSig.map((v) => (1000 * v).toFixed(0)).join('/')}`,
    ratio.every((r) => Math.abs(r - 1) < 0.05) && a.outPos < lim);
}
/* 4. along-track growth: σ_I ≈ 3 σ_v t for in-track velocity error */
{
  const S = runTo({ ...BASE, sR: 0.001, sV: 1 }, 10), a = analyze(S, false), pred = 3 * 0.001 * S.t;
  check('In-track σ after 10 orbits from 1 m/s velocity σ, against 3 σ_v t (an in-track speed error changes the period)', 'within 2%', `LinCov ${f1(a.linSig[1])} km vs ${f1(pred)} km`, Math.abs(a.linSig[1] / pred - 1) < 0.02);
}
/* 5. the banana: straight axes fail, along the orbit and in elements hold */
const ban = (() => { const S = runTo({ ...BASE, sV: 1 }, 10); return { S, a: analyze(S) }; })();
{
  const a = ban.a;
  check('1 m/s, 10 orbits: share outside the LinCov 3σ position ellipsoid measured in straight RIC axes, along the orbit (curvilinear), and in (a, λ)',
    'straight: most; along the orbit and elements: near 0.27%', `straight ${pct(a.outPos)} · along the orbit ${pct(a.outCur)} · elements ${pct(a.outAL)} · UT (its own 3σ) ${pct(a.outUtPos)}`,
    a.outPos > 0.5 && a.outCur < 0.012 && a.outAL < 0.012);
  check('Same: the radial spread, Monte Carlo against LinCov', 'Monte Carlo far larger: the banana bends radially', `MC σ_R ${f2(a.mcSig[0])} km · LinCov ${f2(a.linSig[0])} km · along the orbit ${f2(a.curSig[0])} km`, a.mcSig[0] > 10 * a.linSig[0] && Math.abs(a.curSig[0] / a.linSig[0] - 1) < 0.1);
  const pred = -a.linRic[4] / (2 * Math.hypot(ban.S.xr[0], ban.S.xr[1], ban.S.xr[2]));
  check('Same: the cloud\'s mean drops inside the orbit by about σ_I² / 2r; the UT mean follows it, the LinCov mean (the reference) cannot',
    'MC and UT radial means within 15% of −σ_I²/2r', `MC ${f2(a.mcMean[0])} km · UT ${f2(a.utMeanRic[0])} km · −σ_I²/2r ${f2(pred)} km · LinCov 0`, Math.abs(a.mcMean[0] / pred - 1) < 0.15 && Math.abs(a.utMeanRic[0] / pred - 1) < 0.15);
}
/* 6. it happens with small errors too, just later */
{
  const S = runTo({ ...BASE }, 10), a = analyze(S);
  check('0.1 m/s, 10 orbits', 'straight axes already beyond the 0.27% limit; along the orbit still fine', `straight ${pct(a.outPos)} · along the orbit ${pct(a.outCur)} · elements ${pct(a.outAL)}`, a.outPos > 0.02 && a.outCur < 0.01);
}
/* 7. eccentric orbit: only elements hold */
{
  const S = runTo({ ...BASE, e: 0.5, sV: 1 }, 3), a = analyze(S);
  check('e = 0.5 (perigee 500 km), 1 m/s, 3 orbits', 'straight and along-a-circle both fail; elements hold', `straight ${pct(a.outPos)} · along the orbit ${pct(a.outCur)} · elements ${pct(a.outAL)}`, a.outPos > 0.3 && a.outCur > 0.3 && a.outAL < 0.012);
}
/* 8. J2: the reference orbit's node regresses at the analytic rate */
{
  const S = runTo({ ...BASE, j2: true, N: 10 }, 15), a = S.cfg, el0 = rv2el(S.x0.slice(0, 3), S.x0.slice(3)), el1 = rv2el(S.xr.slice(0, 3), S.xr.slice(3));
  const n = Math.sqrt(MU / S.a ** 3), p = S.a, rate = -1.5 * n * J2C * (RE / p) ** 2 * Math.cos(51.6 * DEG);
  const sim = (el1.Om - el0.Om) / S.t;
  check('J2: nodal regression of the reference orbit over 15 orbits against −(3/2) n J2 (R/p)² cos i', 'within 2% (osculating elements)', `${(sim / DEG * 86400).toFixed(3)} vs ${(rate / DEG * 86400).toFixed(3)} °/day`, Math.abs(sim / rate - 1) < 0.02);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
