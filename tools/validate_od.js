// Validation of the E7 Orbit Determination Explorer: runs the Physics section of the shipped app
// (orbit-determination-explorer/index.html) against the checks in docs/PLAN.md. Usage: node tools/validate_od.js
// (about 30 s). SRC=path/to/core.js or another HTML file overrides the source.
const fs = require('fs'), path = require('path');
const SRC = process.env.SRC || path.join(__dirname, '..', 'orbit-determination-explorer', 'index.html');
let src = fs.readFileSync(SRC, 'utf8');
if (SRC.endsWith('.html')) { const a = src.indexOf('/* ====', src.indexOf('(function () {')); const b = src.indexOf('   Utilities'); src = src.slice(a, src.lastIndexOf('/* ====', b)); }
const K = new Function(src + '; return { createSim, step, solve, analyze, dataInformation, mcTrial, observe, forceModel, rk4STM, rk4Orbit, startY, nUpTo, mahal, invSPD, phi9, dot, STATIONS, STATE_NAMES };')();
const { createSim, step, solve, analyze, dataInformation, mcTrial, observe, forceModel, rk4STM, rk4Orbit, startY, nUpTo, mahal, phi9, dot, STATIONS, STATE_NAMES } = K;
const rows = [], check = (name, expected, got, pass) => rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' });
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3), km = (x) => x >= 1 ? f2(x) + ' km' : (1000 * x).toFixed(0) + ' m';
const runTo = (S, h) => { const k = Math.round(h * 3600 / S.dt); while (S.k < k && step(S) !== false); return S; };
const sim = (cfg, h) => runTo(createSim(cfg), h);

/* 1. measurement partials */
{
  const S = createSim({}), x = Array.from(S.XT.slice(40 * 6, 40 * 6 + 6)), st = STATIONS[0], o = observe(x.slice(0, 3), x.slice(3), 800, st);
  let worst = 0;
  for (let j = 0; j < 6; j++) {
    const h = j < 3 ? 1e-4 : 1e-7, xp = x.slice(), xm = x.slice(); xp[j] += h; xm[j] -= h;
    const op = observe(xp.slice(0, 3), xp.slice(3), 800, st), om = observe(xm.slice(0, 3), xm.slice(3), 800, st);
    for (let t = 0; t < 4; t++) { const fd = (op.h[t] - om.h[t]) / (2 * h), an = o.H[t][j]; if (Math.abs(fd) + Math.abs(an) > 1e-12) worst = Math.max(worst, Math.abs(fd - an) / (Math.abs(fd) + Math.abs(an))); }
  }
  check('Measurement partials ∂h/∂(r, v) for range, range rate, azimuth and elevation against central differences', 'within 10⁻⁶ relative', worst.toExponential(1), worst < 1e-6);
}
/* 2. the 8×8 state-transition matrix */
{
  const S = createSim({ alt: 300 }), x0 = [...S.x0, 1.1, 0.9], fm = forceModel(S.cfg, 1.1, 0.9), n = 4320, y = startY(x0);
  for (let k = 0; k < n; k++) rk4STM(y, 20, fm);
  const prop = (xx) => { const g = forceModel(S.cfg, xx[6], xx[7]), X = Float64Array.from(xx.slice(0, 6)); for (let k = 0; k < n; k++) rk4Orbit(X, 20, g); return X; };
  const hs = [1e-3, 1e-3, 1e-3, 1e-6, 1e-6, 1e-6, 1e-4, 1e-3]; let worst = 0;
  for (let j = 0; j < 8; j++) {
    const p = x0.slice(), m = x0.slice(); p[j] += hs[j]; m[j] -= hs[j]; const P = prop(p), M = prop(m);
    let num = 0, den = 0; for (let i = 0; i < 6; i++) { const fd = (P[i] - M[i]) / (2 * hs[j]); num += (fd - y[6 + i * 8 + j]) ** 2; den += fd * fd; }
    worst = Math.max(worst, Math.sqrt(num / den));
  }
  check('State-transition matrix for [r, v, f_B, f_R] (variational equations, 300 km, all forces) against central differences, one day', 'every column within 10⁻⁴ relative (C_R column limited by the shadow edges)', `worst column ${worst.toExponential(1)}`, worst < 1e-4);
}
/* 3. the fit converges and fits to the noise */
{
  const rms = [], its = []; let conv = true;
  for (let s = 1; s <= 10; s++) { const S = sim({ seed: s, rr: true, ang: true }, 24); rms.push(S.sol.rms); its.push(...S.solves.map((q) => q.iters)); conv = conv && S.sol.converged; }
  const mean = rms.reduce((a, b) => a + b, 0) / rms.length;
  check('One day of range, range rate and angles from Colorado Springs (400 km, B and C_R estimated), 10 draws, a fit after every pass', 'every fit converges; post-fit RMS of normalized residuals ≈ 1',
    `RMS ${f2(Math.min(...rms))}–${f2(Math.max(...rms))} (mean ${f2(mean)}); ${Math.min(...its)}–${Math.max(...its)} iterations`, conv && mean > 0.85 && mean < 1.15);
}
/* 4. consistency at epoch over many draws */
{
  const qs = [], qf = [];
  for (let s = 1; s <= 40; s++) {
    const S = sim({ seed: 100 + s }, 24), E = S.E, nE = E.length, sol = S.sol;
    const xt = [...S.x0, S.truth.fB, S.truth.fR], e = E.map((i) => sol.x[i] - xt[i]);
    const Pc = new Float64Array(nE * nE), Pf = new Float64Array(nE * nE);
    for (let a = 0; a < nE; a++) for (let b = 0; b < nE; b++) { Pc[a * nE + b] = sol.Pc[E[a] * 9 + E[b]]; Pf[a * nE + b] = sol.Pf[E[a] * 9 + E[b]]; }
    qs.push(mahal(Pc, e, nE)); qf.push(mahal(Pf, e, nE));
  }
  const m = (a) => a.reduce((x, y) => x + y, 0) / a.length, med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  check('NEES of the 8 estimated states at epoch (one day, range only), 40 draws: consider covariance (density scale k considered) against formal',
    'consider mean within 8 ± 3; formal far above (f_B absorbs the density error)', `consider ${f1(m(qs))} · formal median ${f1(med(qf))}`, m(qs) > 5 && m(qs) < 11 && med(qf) > 50);
}
/* 5. one pass: the orbit plane is weak with range only; angles fix it */
{
  const a1 = analyze(sim({ arcH: 0.3 }, 0.3)), S1 = sim({ arcH: 0.3 }, 0.3), di = dataInformation(S1), a2 = analyze(sim({ arcH: 0.3, ang: true }, 0.3));
  const orbitWeak = di.find((d) => d.main < 6);
  check('One pass, Colorado Springs, range only, then range and angles: RIC 1σ at the end of the pass, and the weakest orbit direction of the data alone',
    'range only: cross-track σ largest, data weaker than the prior there; angles cut cross-track several times',
    `range only ${a1.sigF.slice(0, 3).map(km).join(' / ')} (weakest: ${STATE_NAMES[orbitWeak.main]}, data σ ${f1(orbitWeak.ratio)}× prior) · with angles ${a2.sigF.slice(0, 3).map(km).join(' / ')}`,
    a1.sigF[2] > a1.sigF[0] && a1.sigF[2] > a1.sigF[1] && orbitWeak.main % 3 === 2 && orbitWeak.ratio > 1 && a2.sigF[2] < a1.sigF[2] / 3);
}
/* 6. more passes, more stations */
{
  const s = [[{ arcH: 0.3 }, 0.3], [{ arcH: 5.1 }, 5.1], [{ arcH: 24 }, 24], [{ arcH: 24, stations: ['cos', 'dgs'] }, 24]].map(([c, h]) => { const a = analyze(sim(c, h)); return Math.max(...a.sigF.slice(0, 3)); });
  check('Largest position σ at the end of the tracking span: one pass, three passes, one day, one day with Diego Garcia added', 'falls at each step', s.map(km).join(' → '), s[0] > s[1] && s[1] > s[2] && s[2] > s[3]);
}
/* 7. drag observability depends on altitude */
{
  const r = [300, 400, 800].map((alt) => { const a = analyze(sim({ alt }, 24)); return a.sBf / 0.2; });
  check('Formal σ of B after one day (range only, one station) as a fraction of its prior, at 300, 400 and 800 km', '300 km: under 5%; 800 km: above 70% (drag too weak to see)', r.map((x) => (100 * x).toFixed(1) + '%').join(' · '), r[0] < 0.05 && r[2] > 0.7);
}
/* 8. estimated B absorbs the density error */
{
  const S = sim({}, 24), a = analyze(S);
  check('B estimated, 400 km, one day: the estimate against f_B and against f_B k (only their product affects the orbit); formal and consider σ_B; correlation of B with k; orbit σ formal vs consider',
    'f̂_B ≈ f_B k; consider σ_B ≈ σ_k f̂_B; correlation −1; orbit σ the same', `f̂_B ${f3(a.fB)} · f_B ${f3(a.fBt)} · f_B k ${f3(a.fBt * a.kt)} · σ_B ${f3(a.sBf)} / ${f3(a.sBc)} · ρ ${f2(a.corrBK)} · σ_I ${km(a.sigF[1])} / ${km(a.sigC[1])}`,
    Math.abs(a.fB - a.fBt * a.kt) < 3 * a.sBf + 0.002 && Math.abs(a.sBc / (0.2 * a.fB) - 1) < 0.05 && a.corrBK < -0.99 && Math.abs(a.sigC[1] / a.sigF[1] - 1) < 0.01);
}
/* 9–11. prediction: B fixed at a wrong value against B estimated, with Monte Carlo fits */
const N = 40;
const mcSet = (cfg, hs) => { const ks = hs.map((h) => Math.round(h * 3600 / 20)); return Array.from({ length: N }, (_, s) => mcTrial(cfg, 1000 + s, ks)); };
{
  const cfg = { arcH: 24, estB: false }, S = createSim(cfg), hs = [24, 36, 48, 72], A = hs.map((h) => analyze(runTo(S, h)));
  const g = Math.log(A[3].sigC[1] / A[1].sigC[1]) / Math.log((72 - 12) / (36 - 12));
  check('B held at nominal (wrong by the draw), 400 km, one-day span: consider in-track σ 12 h and 48 h after the span, and its growth exponent counted from the middle of the span',
    'about t² (exponent 1.7–2.3)', `${km(A[1].sigC[1])} → ${km(A[3].sigC[1])}, exponent ${f2(g)}`, g > 1.7 && g < 2.3);
  check('Same: post-fit residual RMS (normalized)', 'well above 1: the residuals show the model error', `${f1(S.sol.rms)} (B estimated: about 0.9)`, S.sol.rms > 3);
  const tr = mcSet(cfg, hs);
  const res = A.map((a, i) => { let iF = 0, iC = 0, q = 0; for (const t of tr) { const e = t.err[i][1]; if (Math.abs(e) < 3 * a.sigF[1]) iF++; if (Math.abs(e) < 3 * a.sigC[1]) iC++; q += (e / a.sigC[1]) ** 2; } return { iF, iC, q: q / N }; });
  check(`Same, ${N} Monte Carlo fits (new truth, density and noise each): in-track errors inside the formal and the consider 3σ at the end of the span and 12, 24, 48 h after`,
    'formal: almost none; consider: about all, mean (e/σ)² ≈ 1', res.map((r, i) => `+${hs[i] - 24} h: ${r.iF}/${r.iC} (${f2(r.q)})`).join(' · '), res.every((r) => r.iF <= 2 && r.iC >= N - 3 && r.q > 0.6 && r.q < 1.5));
}
{
  const cfg = { arcH: 24 }, S = createSim(cfg), hs = [24, 48, 72], A = hs.map((h) => analyze(runTo(S, h))), tr = mcSet(cfg, hs);
  const res = A.map((a, i) => { let q = 0, inn = 0; for (const t of tr) { const Q = new Float64Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) Q[r * 3 + c] = a.Pc[r * 6 + c]; const m = mahal(Q, t.err[i], 3); q += m; if (m < 14.16) inn++; } return { q: q / N, inn }; });
  check(`B estimated, 400 km, one-day span, ${N} Monte Carlo fits: 3-D position NEES (consider = formal here) at the end of the span, +24 h and +48 h`, 'mean within 3 ± 1.5; nearly all inside 3σ',
    res.map((r, i) => `+${hs[i] - 24} h: ${f1(r.q)} (${r.inn}/${N})`).join(' · ') + ` · σ_I ${A.map((a) => km(a.sigC[1])).join(' → ')}`, res.every((r) => r.q > 1.5 && r.q < 4.5 && r.inn >= N - 3));
}
/* 13. the consider analysis is linear-exact: its response to the drag error against finite differences of the whole fit */
{
  const fB = createSim({}).truth.fB, T = [24, 48, 72];
  const run = (k) => { const S = createSim({ arcH: 24, estB: false, kTrue: k }); return T.map((t) => { runTo(S, t); const a = analyze(S), sol = S.sol;
    const Sv = [0, 1, 2, 3, 4, 5].map((e) => sol.Pc[e * 9 + 6] / (S.cfg.sB * S.cfg.sB)), F = phi9(S.cur.y, sol.x[6]);
    const r = [0, 1, 2].map((i) => { let s = F[i * 9 + 6]; for (let e = 0; e < 6; e++) s += F[i * 9 + e] * Sv[e]; return s; });
    return { err: a.err.slice(0, 3), lin: [0, 1, 2].map((j) => -dot(a.ax[j], r)), fBk: a.fBt * a.kt }; }); };
  const A = run(1 / fB), B = run(1.01 / fB);
  let worst = 0; const txt = [];
  T.forEach((t, i) => { const dd = B[i].fBk - A[i].fBk, fd = [0, 1, 2].map((j) => (B[i].err[j] - A[i].err[j]) / dd), n = Math.hypot(...fd);
    worst = Math.max(worst, Math.hypot(...fd.map((v, j) => v - A[i].lin[j])) / n); txt.push(`${t} h: FD ${fd.map(f2).join('/')} vs linear ${A[i].lin.map(f2).join('/')} km`); });
  check('B held fixed, true drag equal to the model: response of the RIC error to a 1% drag error, finite differences of the whole simulation (truth, fit, prediction) against the linear consider sensitivity Φ_x S + Φ_c',
    'within 1% (the linear analysis is exact to first order)', txt.join(' · ') + ` · worst ${(100 * worst).toFixed(2)}%`, worst < 0.01);
}
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
