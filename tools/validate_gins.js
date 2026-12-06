// Validation of the E2 estimator (docs/PLAN.md, E2 "Validation"). Runs the Physics section of
// gps-ins-heading-explorer/index.html in Node, so the checks test exactly the code the app ships.
//   node tools/validate_gins.js              body-axis (default) error coordinates
//   FRAME=ned node tools/validate_gins.js    standard NED ψ-angle errors, for comparison
// Takes about a minute. Prints a Markdown table of expected vs simulated values.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'gps-ins-heading-explorer', 'index.html'), 'utf8');
const a = html.indexOf('/* ====', html.indexOf('(function () {')), b = html.indexOf('   Utilities');
if (a < 0 || b < 0) throw new Error('Physics section markers not found');
const src = html.slice(a, html.lastIndexOf('/* ====', b));
const K = new Function(src + '; return { createSim, step, analyze, command, trueError, navError, navP, xformP, nees, expm3, logm3, mm3, tr3, scl, sub, add, cross, dot, nrm, IMU_GRADES, DEG, DPH, MG, G0, DT, NX, IDX_ALL, IDX_ATT };')();
const { createSim, step, analyze, IMU_GRADES, DEG, DPH, MG, G0, DT, NX } = K;
const FRAME = process.env.FRAME || 'body';
const R2D = 180 / Math.PI;

function cfgOf(o = {}) {
  return Object.assign({
    seed: 1, errFrame: FRAME, imu: { ...IMU_GRADES.tactical }, init: { tilt: 0.5, head: 5, pos: 5, vel: 0.2 },
    gps: { on: true, vel: true, sp: 2, sv: 0.05 }, wind: { spd: 10, from: 270 }, ac: { V: 100, alt: 1500, hdg: 0 }, script: [],
  }, JSON.parse(JSON.stringify(o)));
}
function run(S, tEnd, cb) { while (S.t < tEnd - 1e-9) { step(S); if (cb) cb(S); } return S; }
const rows = [];
function check(name, expected, got, pass) { rows.push({ name, expected, got, pass: pass ? 'PASS' : 'FAIL' }); }
const f3 = (x) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 1 ? x.toFixed(2) : x.toPrecision(3));

/* ---- T0: perfect sensors reproduce the truth ---- */
{
  const zero = { bg0: 0, arw: 0, ba0: 0, vrw: 0, rrwG: 0, rwA: 0 };
  const S = createSim(cfgOf({ imu: zero, init: { tilt: 0, head: 0, pos: 0, vel: 0 }, gps: { on: false, vel: true, sp: 2, sv: 0.05 },
    script: [{ t: 10, cmd: { type: 'turn', dir: 1, angle: 270, bank: 60 } }, { t: 120, cmd: { type: 'sturn', amp: 60, cycles: 2, bank: 30 } },
      { t: 300, cmd: { type: 'climb', dh: 300 } }, { t: 320, cmd: { type: 'speed', dv: 30 } }] }));
  let mp = 0, mv = 0, ma = 0;
  run(S, 600, () => { const e = K.navError(S); mp = Math.max(mp, Math.hypot(e[0], e[1], e[2])); mv = Math.max(mv, Math.hypot(e[3], e[4], e[5])); ma = Math.max(ma, Math.hypot(e[6], e[7], e[8])); });
  check('Perfect IMU, no GPS, 600 s of maneuvers: max nav error', '≈ 0 (round-off)', `${mp.toExponential(1)} m, ${mv.toExponential(1)} m/s, ${(ma * R2D).toExponential(1)}°`, mp < 1e-3 && mv < 1e-5 && ma < 1e-8);
}

/* ---- T1: sign check, one-axis error injected into the truth vs the filter's own Φ ----
   P0 = δx₀ δx₀ᵀ with no noise gives P(t) = m mᵀ with m = Φ δx₀; compare m with the actual error. */
function inject(idx, val, script, tEnd) {
  const zero = { bg0: 0, arw: 0, ba0: 0, vrw: 0, rrwG: 0, rwA: 0 };
  const S = createSim(cfgOf({ imu: zero, init: { tilt: 0, head: 0, pos: 0, vel: 0 }, gps: { on: false, vel: true, sp: 2, sv: 0.05 }, script }));
  const dx0 = new Float64Array(NX); dx0[idx] = val;
  if (idx >= 6 && idx < 9) S.nav.C = K.mm3(K.expm3(K.scl([dx0[6], dx0[7], dx0[8]], -1)), S.T.C);
  if (idx >= 9 && idx < 12) S.bA[idx - 9] = -val;   // δb_a = b̂ − b with b̂ = 0
  if (idx >= 12) S.bG[idx - 12] = -val;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NX; j++) S.P[i * NX + j] = dx0[i] * dx0[j];
  if (S.body) S.P = K.xformP(S.P, K.tr3(S.nav.C));
  run(S, tEnd);
  const Pn = K.navP(S), e = K.navError(S), ref = Math.sqrt(Pn[idx * NX + idx]) * Math.sign(val);
  const m = [...Array(NX).keys()].map((i) => Pn[i * NX + idx] / ref);
  return { e, m };
}
{
  const sc = [{ t: 5, cmd: { type: 'turn', dir: 1, angle: 90, bank: 30 } }];
  const a = inject(8, 1 * DEG, sc, 60);
  const relV = Math.hypot(a.e[3] - a.m[3], a.e[4] - a.m[4]) / Math.hypot(a.m[3], a.m[4]);
  check('Inject ψ_D = +1°, 90° right turn, 60 s: δv_N, δv_E (truth vs Φ)', 'same sign and size',
    `truth ${f3(a.e[3])}, ${f3(a.e[4])} m/s · Φ ${f3(a.m[3])}, ${f3(a.m[4])} m/s (rel. diff ${(relV * 100).toFixed(2)}%)`, relV < 0.02 && Math.sign(a.e[3]) === Math.sign(a.m[3]));
  // analytic: δv = −ψ × (Δv − gΔt) → for ψ = ψ_D d̂ only the horizontal Δv matters
  const S = createSim(cfgOf({})); const v0 = S.T.v; // heading 0 start, wind same
  const b = inject(9, 1 * MG, [], 30);
  check('Inject δb_a,x = +1 mg, level, 30 s: δv_N', '−(1 mg)·t = −0.294 m/s', `truth ${f3(b.e[3])}, Φ ${f3(b.m[3])} m/s`, Math.abs(b.e[3] + 1 * MG * 30) < 0.01 && Math.abs(b.m[3] - b.e[3]) < 0.01);
  const c = inject(14, 10 * DPH, [], 600);
  check('Inject δb_g,z = +10 °/h, level, 600 s: ψ_D', '+10 °/h × 600 s = +1.667°', `truth ${f3(c.e[8] * R2D)}°, Φ ${f3(c.m[8] * R2D)}°`, Math.abs(c.e[8] * R2D - 10 / 6) < 0.01 && Math.abs(c.m[8] - c.e[8]) < 1e-5);
  const d = inject(6, 0.1 * DEG, [], 30);
  check('Inject ψ_N = +0.1°, level, 30 s: δv_E', '−g ψ_N t = −0.514 m/s ([f×]ψ with f = −g d̂)', `truth ${f3(d.e[4])}, Φ ${f3(d.m[4])} m/s`, Math.abs(d.e[4] + G0 * 0.1 * DEG * 30) < 0.01 && Math.abs(d.m[4] - d.e[4]) < 0.01);
}

/* ---- T2: straight and level 300 s ---- */
function seedsAvg(n, cfg, tEnd, sampler) { const out = []; for (let s = 1; s <= n; s++) { const S = createSim(cfgOf({ ...cfg, seed: s })); out.push(sampler(run(S, tEnd), S)); } return out; }
{
  const S = run(createSim(cfgOf({})), 300); const a = analyze(S);
  const im = IMU_GRADES.tactical, t = 300;
  const sBg = im.bg0 * DPH, N = im.arw * DEG / 60, q = im.rrwG * DPH / 60;
  const pred = Math.sqrt((5 * DEG) ** 2 + (sBg * t) ** 2 + N * N * t + q * q * t ** 3 / 3);
  check('Level 300 s: heading σ', `√(σ₀² + (σ_bg t)² + N²t) = ${(pred * R2D).toFixed(5)}°`, `${(a.sigAtt[2] * R2D).toFixed(5)}°`, Math.abs(a.sigAtt[2] / pred - 1) < 0.02);
  const floor = im.ba0 * MG / G0;
  check('Level 300 s: tilt σ (roll, pitch)', `≈ σ_ba/g = ${(floor * R2D).toFixed(4)}°`, `${(a.sigAtt[0] * R2D).toFixed(4)}°, ${(a.sigAtt[1] * R2D).toFixed(4)}°`, a.sigAtt.slice(0, 2).every((s) => Math.abs(s / floor - 1) < 0.15));
  check('Level 300 s: gyro bias σ about down', `prior ${im.bg0} °/h (unobservable)`, `${f3(a.sigBg[2] / DPH)} °/h`, Math.abs(a.sigBg[2] / DPH / im.bg0 - 1) < 0.05);
  check('Level 300 s: accel bias σ N, E / D', `N,E ≈ prior ${im.ba0} mg; D ≪ prior`, `${f3(a.sigBa[0] / MG)}, ${f3(a.sigBa[1] / MG)} / ${f3(a.sigBa[2] / MG)} mg`, a.sigBa[0] / MG > 0.9 && a.sigBa[1] / MG > 0.9 && a.sigBa[2] / MG < 0.3);
  let rmax = 0; run(createSim(cfgOf({})), 300, (S2) => { if (S2.t > 30) rmax = Math.max(rmax, Math.abs(analyze(S2).rho)); });
  check('Level: |ρ(ψ_D, δv⊥)| after 30 s', 'near 0', f3(rmax), rmax < 0.1);
  // consumer grade shows visible growth
  const Sc = run(createSim(cfgOf({ imu: { ...IMU_GRADES.consumer } })), 300); const ac = analyze(Sc);
  check('Level 300 s, consumer MEMS: heading σ', `√(5² + (50 °/h·300 s)²) ≈ ${Math.hypot(5, 50 / 12).toFixed(2)}° (+ARW, RW)`, `${f3(ac.sigAtt[2] * R2D)}°`, ac.sigAtt[2] * R2D > 6.0);
}

/* ---- T3/T4: one 30° bank turn ---- */
function turnRun(bank, angle, seed = 1, tEnd = 200) {
  const S = createSim(cfgOf({ seed, script: [{ t: 20, cmd: { type: 'turn', dir: 1, angle, bank } }] }));
  const rec = [];
  run(S, tEnd, (s) => { if (s.k % 2 === 0) { const a = analyze(s); rec.push({ t: s.t, sh: a.sigAtt[2] * R2D, rho: a.rho, ah: a.ahT, phi: s.T.phi * R2D, chi: s.T.chi * R2D }); } });
  return { S, rec };
}
{
  const { rec } = turnRun(30, 360);
  const s0 = rec.find((r) => r.t >= 20).sh;
  const end = rec.find((r) => r.t > 20 && r.chi >= 359) || rec[rec.length - 1];
  const t10 = rec.find((r) => r.t > 20 && r.sh < s0 / 10);
  const ahMax = Math.max(...rec.map((r) => r.ah));
  check('30° bank turn: a_h', 'g tan 30° = 5.66 m/s²', `${f3(ahMax)} m/s² (turn takes ${f3(end.t - 20)} s)`, Math.abs(ahMax - 5.66) < 0.1);
  check('30° bank turn: heading σ falls > 10× within the turn', '> 10×', `${f3(s0)}° → ${f3(end.sh)}° (${f3(s0 / end.sh)}×); 10× reached ${f3(t10.t - 20)} s after the command`, s0 / end.sh > 10);
  const r10 = Math.max(...rec.filter((r) => r.t > 20 && r.t < 30).map((r) => Math.abs(r.rho)));
  check('30° bank turn: |ρ(ψ_D, δv⊥)| in the first 10 s', '> 0.5', f3(r10), r10 > 0.5);
  global.turnRec = rec;
}

/* ---- T5: gentle vs steep ---- */
{
  const g = turnRun(10, 90, 1, 140).rec, st = turnRun(60, 90, 1, 140).rec;
  const s0 = g.find((r) => r.t >= 20).sh;
  const at = (rec, dt) => rec.find((r) => r.t >= 20 + dt).sh;
  const tFall = (rec, f) => { const r = rec.find((x) => x.t > 20 && x.sh < s0 / f); return r ? r.t - 20 : Infinity; };
  check('10° vs 60° bank: heading σ 10 s after the command', '60° falls faster', `10°: ${f3(at(g, 10))}° · 60°: ${f3(at(st, 10))}°; time to 10×: ${f3(tFall(g, 10))} s vs ${f3(tFall(st, 10))} s`, at(st, 10) < at(g, 10));
}

/* ---- T6: S-turns and T7: speed change ---- */
{
  const S = createSim(cfgOf({ script: [{ t: 20, cmd: { type: 'sturn', amp: 60, cycles: 2, bank: 30 } }] }));
  run(S, 260); const a = analyze(S);
  check('S-turns (±60°, 2 cycles), t = 260 s: heading σ, horiz. accel bias σ', 'heading ≪ 5°; b_a N,E ≪ 1 mg', `${f3(a.sigAtt[2] * R2D)}°; ${f3(a.sigBa[0] / MG)}, ${f3(a.sigBa[1] / MG)} mg`, a.sigAtt[2] * R2D < 0.2 && a.sigBa[0] / MG < 0.5 && a.sigBa[1] / MG < 0.5);
  const S1 = createSim(cfgOf({})); run(S1, 260); const a1 = analyze(S1);
  check('Turn-free control at 260 s: horiz. accel bias σ', 'stays near 1 mg', `${f3(a1.sigBa[0] / MG)}, ${f3(a1.sigBa[1] / MG)} mg`, a1.sigBa[0] / MG > 0.9);
  const Sp = createSim(cfgOf({ script: [{ t: 20, cmd: { type: 'speed', dv: 30 } }] }));
  let s20 = 0; run(Sp, 80, (s) => { if (Math.abs(s.t - 20) < 1e-6) s20 = analyze(s).sigAtt[2]; }); const ap = analyze(Sp);
  check('Speed change 100 → 130 m/s at 1 m/s²: heading σ', 'falls well below the 5° prior', `${f3(s20 * R2D)}° → ${f3(ap.sigAtt[2] * R2D)}° at t = 80 s`, ap.sigAtt[2] * R2D < 1);
}

/* ---- T8: GPS outage, then a 90° turn. Velocity error picked up during the outage vs −ψ_D d̂ × Δv ---- */
function outage(learn, seed) {
  const sc = [];
  if (learn) sc.push({ t: 20, cmd: { type: 'turn', dir: 1, angle: 180, bank: 30 } });
  const tOff = learn ? 110 : 60;
  sc.push({ t: tOff, gps: { on: false } }, { t: tOff + 30, cmd: { type: 'turn', dir: -1, angle: 90, bank: 30 } });
  const S = createSim(cfgOf({ seed, script: sc }));
  run(S, tOff);
  const e = K.navError(S), psi0 = e[8], v0 = S.T.v.slice(), e0 = e.slice(3, 5), sh0 = analyze(S).sigAtt[2];
  run(S, tOff + 90);
  const e1 = K.navError(S);
  const pred = K.cross([0, 0, -psi0], K.sub(S.T.v, v0));
  return { psi0, sh0, d: [e1[3] - e0[0], e1[4] - e0[1]], pred, pos: Math.hypot(e1[0], e1[1]) };
}
{
  const no = [], yes = [];
  for (let sd = 1; sd <= 30; sd++) { no.push(outage(false, sd)); yes.push(outage(true, sd)); }
  let sxy = 0, sxx = 0, ssr = 0, sst = 0;
  for (const o of no) for (let i = 0; i < 2; i++) { sxy += o.d[i] * o.pred[i]; sxx += o.pred[i] * o.pred[i]; }
  const slope = sxy / sxx;
  for (const o of no) for (let i = 0; i < 2; i++) { ssr += (o.d[i] - slope * o.pred[i]) ** 2; sst += o.d[i] ** 2; }
  const rms = (arr) => Math.sqrt(arr.reduce((t, o) => t + o.pos * o.pos, 0) / arr.length);
  check('Outage, heading never learned, 90° turn in the outage (30 runs): velocity error gained vs −ψ_D d̂ × Δv', 'slope 1, heading term explains most of it',
    `slope ${slope.toFixed(3)}, R² ${(1 - ssr / sst).toFixed(3)}`, Math.abs(slope - 1) < 0.05 && 1 - ssr / sst > 0.9);
  check('Same outage turn, RMS horiz. position error 60 s after the turn', 'learned heading ≪ unknown heading',
    `${f3(rms(no))} m (heading σ ${f3(no[0].sh0 * R2D)}° at outage) vs ${f3(rms(yes))} m (σ ${f3(yes[0].sh0 * R2D)}°)`, rms(yes) < rms(no) / 5);
}

/* ---- T9: NEES ---- */
function mixScript(seed) {
  return [
    { t: 60, cmd: { type: 'turn', dir: 1, angle: 360, bank: 30 } },
    { t: 400, cmd: { type: 'sturn', amp: 45, cycles: 2, bank: 20 } },
    { t: 800, cmd: { type: 'speed', dv: 30 } }, { t: 900, cmd: { type: 'climb', dh: 300 } },
    { t: 1100, gps: { on: false } }, { t: 1140, cmd: { type: 'turn', dir: -1, angle: 90, bank: 30 } }, { t: 1220, gps: { on: true } },
    { t: 1500, cmd: { type: 'turn', dir: -1, angle: 180, bank: 60 } }, { t: 1600, cmd: { type: 'speed', dv: -30 } },
  ];
}
function neesMC(nSeeds, tEnd, scriptFn, imu) {
  let s15 = 0, s3 = 0, sH = 0, n = 0; const perSeed = [];
  for (let seed = 1; seed <= nSeeds; seed++) {
    const S = createSim(cfgOf({ seed, script: scriptFn(seed), imu: imu || { ...IMU_GRADES.tactical } }));
    let a15 = 0, a3 = 0, m = 0;
    run(S, tEnd, (s) => {
      if (s.k % 10 !== 0) return;
      const e = K.trueError(s), q15 = K.nees(s.P, e, K.IDX_ALL), q3 = K.nees(s.P, e, K.IDX_ATT), en = K.navError(s), qh = en[8] * en[8] / K.navP(s)[8 * NX + 8];
      s15 += q15; s3 += q3; sH += qh; n++; a15 += q15; a3 += q3; m++;
    });
    perSeed.push([a15 / m, a3 / m]);
  }
  return { n15: s15 / n, n3: s3 / n, nH: sH / n, perSeed };
}
{
  const t0 = Date.now();
  const mc = neesMC(30, 1800, mixScript);
  check('NEES, 15 states, 30 runs × 30 min mixed flight', '≈ 15 (95% band of the mean ≈ 14.8–15.2 if independent)', `${mc.n15.toFixed(2)}`, mc.n15 > 13.5 && mc.n15 < 16.5);
  check('NEES, attitude (3 states), same runs', '≈ 3', `${mc.n3.toFixed(2)}`, mc.n3 > 2.6 && mc.n3 < 3.4);
  const lv = neesMC(30, 3600, () => []);
  check('NEES, 30 runs × 1 h straight and level (false-observability check)', '15 / 3 / heading 1', `${lv.n15.toFixed(2)} / ${lv.n3.toFixed(2)} / ${lv.nH.toFixed(2)}`, lv.n15 > 13.5 && lv.n15 < 16.5 && lv.nH < 1.5);
  if (FRAME === 'body') {
    const lv0 = (() => { let s = 0; for (let sd = 1; sd <= 20; sd++) { const S = run(createSim(cfgOf({ seed: sd })), 300); s += analyze(S).sigAtt[2] * R2D / 20; } return s; })();
    const lvN = (() => { let s = 0; for (let sd = 1; sd <= 20; sd++) { const S = run(createSim(cfgOf({ seed: sd, errFrame: 'ned' })), 300); s += analyze(S).sigAtt[2] * R2D / 20; } return s; })();
    check('Level 300 s, mean heading σ over 20 runs: body-axis vs standard NED errors', 'stays near 5° (unobservable)', `body ${f3(lv0)}° · NED ${f3(lvN)}°`, lv0 > 4.6);
  }
  const cons = neesMC(20, 1800, mixScript, { ...IMU_GRADES.consumer });
  check('NEES, consumer MEMS, 20 runs × 30 min mixed', '≈ 15 / 3', `${cons.n15.toFixed(2)} / ${cons.n3.toFixed(2)}`, cons.n15 > 13.5 && cons.n15 < 17 && cons.n3 < 3.6);
  console.error(`(NEES runs took ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

console.log(`Error coordinates: ${FRAME}`);
console.log('| # | Check | Expected | Simulation | Result |\n|---|---|---|---|---|');
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.name} | ${r.expected} | ${r.got} | ${r.pass} |`));
