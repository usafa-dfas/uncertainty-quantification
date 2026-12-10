# Plan: Uncertainty in Aerospace Engineering apps

This is the roadmap for the site and a working specification for every planned app. Each spec is meant to be enough for Claude Code to build the app without this conversation: the teaching point, the models, the filter, the scenarios, the visuals, and the numbers to check before calling it done.

Numbers marked *(verify)* are first estimates. Confirm them in the estimator before UI work begins (CLAUDE.md, "Adding an app"), and update this file with what the simulation actually shows. References are starting points; check each one before citing it in course material.

## Why the scope is broader than Kalman filters

Uncertainty quantification usually means two things: **forward** problems (propagate input uncertainty through a model) and **inverse** problems (use data to reduce uncertainty in states and parameters). Kalman filters and least squares are the main tools for the inverse side, which is Module 1. The common thread in Module 1 is **observability**: which directions in state space the measurements, through the dynamics, can actually see. That idea applies equally to batch least squares (orbit determination, mass properties), so Module 1 is named for observability, not for one algorithm. Modules 2 and 3 cover the forward problem and the origin of the noise models.

## Status

| ID | App | Folder | Debug handle | Status |
|---|---|---|---|---|
| E1 | Single-Vector Attitude Explorer | `single-vector-attitude-explorer/` | `__sva` | Done |
| E2 | GPS/INS Heading Explorer | `gps-ins-heading-explorer/` | `__gins` | Done |
| E3 | Transfer Alignment Explorer | `transfer-alignment-explorer/` | `__talign` | Planned |
| E4 | Launch Alignment Explorer | `launch-alignment-explorer/` | `__launch` | Planned |
| E5 | Gyro Calibration Explorer | `gyro-calibration-explorer/` | `__gcal` | Done |
| E6 | Angles-Only Navigation Explorer | `angles-only-navigation-explorer/` | `__aonav` | Done |
| E7 | Orbit Determination Explorer | `orbit-determination-explorer/` | `__od` | Done |
| E8 | Mass Properties Explorer | `mass-properties-explorer/` | `__mass` | Done |
| E9 | Terrain Navigation Explorer | `terrain-navigation-explorer/` | `__trn` | Done |
| E10 | Filter Consistency Explorer | `filter-consistency-explorer/` | `__nees` | Done |
| P1 | Orbit Uncertainty Propagation | `orbit-uncertainty-propagation/` | `__oprop` | Done |
| P2 | Collision Probability Explorer | `collision-probability-explorer/` | `__pc` | Done |
| P3 | Entry Dispersion Explorer | `entry-dispersion-explorer/` | `__edl` | Planned |
| C1 | Allan Variance Explorer | `allan-variance-explorer/` | `__allan` | Done |

### Suggested build order and shared cores

Several apps share a core. Build the first app of each family carefully, then copy its physics section into the others.

- **Attitude core** (quaternions, MEKF, gyro model): E1 (done) → E5.
- **INS error-state core** (15-state INS error-state EKF with body-axis errors, GPS updates; ZUPT to add): E2 (done) → E3 → E4. Copy E2's Physics section and rerun `tools/validate_gins.js` style checks.
- **Orbit core** (two-body + J2 + drag + SRP, RK4 with state transition matrix): E7 → P1 → P2.
- **Stand-alone:** E6, E8, E9, E10, P3, C1.

Recommended order: E2, E3, E4, E5, E6, E9, E8, E7, E10, then C1 (it explains the ARW and RRW numbers every filter app uses), P1, P2, P3.

## Learning aids for newcomers

Faculty and students new to the subject should get to the big picture quickly. Four pieces, built in phases (see CLAUDE.md, "Lesson overview", for how the overview is built):

| Phase | Piece | Status |
|---|---|---|
| 1 | Shared shell: Lesson overview pop-up (opens at load, header button, **O**), apps start paused with a "Press Play" prompt, **What is σ?** pop-up, Load buttons for Try-this steps, predict-then-run prompts, check-your-understanding questions, print. Pilot content: E1. | Done (E1) |
| 2 | Common concepts page, `concepts/`, with section anchors the overviews and the σ pop-up link to, and a "Start here" row on the menu. | Done |
| 3 | Overviews for E2, E6, E8 and E9, following the E1 pilot. | Done |
| 4 | "How to use these apps" page, `guide/` (annotated screenshot of the layout, shared controls, a first-five-minutes recipe), replacing its planned card in the menu's "Start here" row (which already links the concepts page and gives the suggested order E1 → E8 → E2 → E6 → E9). | Done |

**Common concepts page (phase 2, done).** Four interactives: samples filling a histogram (68/95/99.7), a 2D covariance with σx, σy and ρ sliders showing the 1–3σ ellipses and principal axes, a prior meeting a measurement, and a one-state Kalman filter shown twice (the loop; then mistuning Q and R with NEES averaged over 50 runs). Checked: correct tuning gives NEES 0.99 with 0.3% of time outside 3σ; Q ÷ 100 gives NEES 35 (overconfident); R × 10 gives NEES 0.52 (conservative); Q × 100 stays nearly honest (NEES 0.87) but its real error nearly doubles. What gets in: a concept used in at least two apps that students need in order to read the screens. Each section: a one-sentence intuition, a figure, at most one or two equations with every symbol defined, and an "In the apps" line. Sections: (1) uncertainty as a distribution: mean, σ, the normal curve, 68/95/99.7 (interactive: samples filling a histogram); (2) covariance and correlation: P, error ellipses and ellipsoids, probability inside 3σ in 1D, 2D and 3D (interactive: correlation slider); (3) eigenvalues of P: principal axes and σ, the weak direction, log-scale σ plots; (4) combining information: prior and measurement as a weighted average, information 1/σ² adds (interactive: two normal curves fuse); (5) the Kalman filter loop: predict (Φ, Q grows P), update (H, R, gain K), the EKF in a paragraph; (6) observability: what measurements can and cannot see, unobservable directions stay at their prior, why maneuvers help; (7) truth, estimate and error, and consistency: error against 3σ, NEES ≈ number of states, overconfident vs conservative; (8) noise models: white noise, random walk, bias, ARW and RRW and their units; (9) Monte Carlo and random draws; plus a notation table (x̂, P, σ, Φ, Q, H, R, K, NEES). Left out on purpose: the Kalman filter derivation, UKF and particle filters, quaternion algebra (in the attitude overviews), orbital mechanics, chi-square testing in depth (E10), Allan variance (C1), least squares (E7).

**Per-app overview checklist.** The question and the big idea; the setup with a schematic; the key idea with a figure; what changes it; 2–4 equations with every symbol defined; what each panel shows; 3–5 Try-this steps (plus optional "Going further" steps), each with a predict question and a Load button, every claim checked against the simulation; three check-your-understanding questions; key terms including σ and 3σ; a closed "For instructors" section (objectives, misconceptions, discussion questions with answers, simplifications, references).

## Spec template

Every app section below uses the same headings:

- **Teaching point.** The one sentence a cadet should leave with.
- **Learning objectives.**
- **Models.** Truth dynamics, sensors, default values.
- **Why observability changes.** The mechanism, with the key equation.
- **Estimator.** States, error definition, process and measurement models, numerics.
- **Scenarios.** Presets with a "Try this" hint each.
- **Lesson overview.** The big idea, the key figure, and the order of Try-this steps with their predict questions (see "Learning aids for newcomers").
- **Controls.** Live and Restart groups.
- **Views and plots.**
- **"What is happening" logic.** Regimes to detect and how.
- **Validation.** Numerical checks before UI work.
- **Pitfalls.**
- **References.**

---

## Module 1: Reducing uncertainty, estimation and observability

### E1. Single-Vector Attitude Explorer (done)

Built and published. Key results worth reusing in lectures and in later apps:

- One reference vector fixes two of three attitude angles. Rotation about a reference that is fixed in inertial space is unobservable no matter how the spacecraft turns.
- Turning the spacecraft makes the **gyro bias** observable, so the unobservable angle then drifts like √t (angle random walk) instead of like t (bias).
- A reference that moves in inertial space (magnetic field in an inclined orbit, nadir in any orbit) makes all three angles observable over time.
- Nadir pointing with a horizon sensor: yaw is tied to the roll-gyro bias (orbital gyrocompassing). Yaw 3σ settles near 3σ_bias ÷ n.
- The standard body-frame MEKF becomes overconfident when a direction is unobservable (NEES ≈ 28 after 2.5 h in the Sun-only case at the app's default gyro noise). Expressing the attitude error in inertial axes fixes it. The app keeps both behind a toggle.
- Simplifications: magnetic field model and orbit known exactly, no sensor field-of-view limits, 1 Hz updates.
- Lesson overview (pilot for all apps): seven Try-this steps (inertial hold, spinning, polar and equatorial magnetometer, two vectors, then nadir yaw and the body-frame MEKF as "Going further"). Checked: Sun hold, largest 3σ 15.8° → 33.5° over the first hour while the other two settle near 0.05°; spinning, largest 3σ 15.00° → 15.01° over an hour with the bias 3σ down to 0.8 °/h; body-frame MEKF, NEES 156 at 2.5 h with an 81° true error against a 19° 3σ.

Possible follow-ups: field-of-view limits and Sun sensor albedo error; magnetic model error as a consider parameter; star tracker as a fourth sensor; QUEST/TRIAD comparison for the two-vector case.

---

### E2. GPS/INS Heading Explorer (done)

Built. Validation: `node tools/validate_gins.js` (25 checks, all pass; about a minute). Key results worth reusing in lectures and in E3/E4:

- In straight, level, unaccelerated flight heading stays at its prior (5° → 4.97° after 300 s at tactical grade; the analytic drift √(σ₀² + (σ_bg t)² + N²t) is only 5.001°). Tilt converges to the accelerometer-bias floor σ_ba/g = 0.057° within seconds.
- A 30° bank turn (a_h = 5.66 m/s²) cuts heading σ 10× within 3 s of the command and 180× by the end of the 120 s turn. ρ(heading, velocity error ⊥ a_h) reaches 0.99 in the first seconds.
- Any horizontal specific force works: a 1 m/s² speed change takes heading from 5° to 0.10°, and even a 300 m climb (a_h ≤ 0.09 m/s² while V cos γ changes) takes heading 3σ from 15° to 6.5°, because GPS velocity is precise.
- S-turns separate the horizontal accelerometer biases from tilt (1 mg → 0.08 mg 1σ); without a heading change they stay at their prior.
- GPS outage: a heading error costs nothing in straight flight but δv = −ψ × Δv in a maneuver (regression slope 0.99, R² 0.99 over 30 runs). A 90° turn 30 s into an outage gives 600 m RMS position error 60 s later with heading unknown, 16 m with heading learned.
- **Error coordinates matter.** The standard NED ψ-angle EKF (spec below) gains false heading information in straight flight: its Jacobian uses fⁿ = Ĉ f̂, and a 0.5° tilt error makes a phantom 0.09 m/s² horizontal force (heading σ 5° → 4.3° in 300 s; 1 h level-flight NEES 18.8 / attitude 5.4 / heading 3.6). Body-axis (left-invariant) errors make F depend only on the measured ω̂, f̂ and make the GPS H constant; with a deadband that ignores the part of ω̂ perpendicular to f̂ below the gyro error level (twice the per-sample gyro noise plus bias σ, at least 0.02 °/s), 1 h level-flight NEES is 15.7 / 2.8 / 1.3 and 30 min mixed-flight NEES 15.4 / 3.0. Without the deadband, gyro bias and noise rotate the error axes and leak heading information (NEES 16.8 / 3.8 / 2.3). The app keeps the NED version behind a toggle. A right-invariant form failed: with 5° heading error its velocity linearization error ½[ψ×]²v is about 0.4 m/s at 100 m/s.
- Limits of the EKF, shown in the app: with consumer MEMS (50 °/h) in long straight flight the unobservable heading error passes 15° and NEES rises (about 31 in 30 min, even with the true rate in the Jacobian); a turn during an outage with several degrees of heading error makes the second-order term (1 − cos ψ)|Δv| exceed the velocity σ along Δv (NEES ≈ 40–300).
- Simplifications: flat non-rotating Earth, constant gravity, constant wind, coordinated flight with no sideslip, GPS antenna at the IMU, white GPS noise, IMU 10 Hz, GPS 1 Hz.
- Lesson overview: eight Try-this steps (level, 30° turn, gentle turn, speed change, S-turns, outage with heading unknown, outage after a turn, then the NED filter as "Going further"). Checked: level, heading 3σ 14.9° at 300 s with tilt 0.17°; 30° turn, heading 3σ 14.9° → 1.3° 3 s after the bank (ρ 0.9); speed change, 0.43° at 60 s; S-turns, horizontal accel-bias 3σ 0.029 → 0.0023 m/s²; outage with heading unknown (4.5°), velocity error 10 m/s after the turn and 940 m position error at 200 s; after a turn, 36 m at 250 s; NED filter in level flight, heading 3σ 13.5° at 300 s against 14.9° for the body-axis filter.

Possible follow-ups: Earth rate and transport rate (needed for E4); GPS lever arm; time-correlated GPS errors; magnetometer heading aiding as a contrast; an observability Gramian readout.

**Teaching point.** GPS measures position and velocity, not attitude, yet a GPS-aided INS learns heading as soon as the vehicle accelerates horizontally, because the specific force then couples heading error into velocity error.

**Learning objectives.**
1. Explain why heading is unobservable to a GPS-aided INS in straight, level, unaccelerated flight.
2. Show that cross-covariance between velocity and heading error, built by the dynamics, is how an unmeasured state gets corrected.
3. Explain why accelerometer bias and tilt cannot be separated until the attitude changes.
4. Relate maneuver size (bank angle, duration) to how fast heading uncertainty falls.

**Models (as built).**
- Frame: local-level NED over a flat, non-rotating Earth with constant gravity (Earth rate and transport rate omitted).
- Truth: coordinated flight with no sideslip, airspeed 100 m/s, constant wind (default 10 m/s from the west, so heading and GPS track differ by a crab angle of about 5.7°). An autopilot holds heading, airspeed and altitude targets: bank φ_cmd = sat(2(χ_T − χ), ±φ_max), roll rate ≤ 10 °/s, χ̇ = g tan φ / V; speed changes at 1 m/s²; climbs at ≤ 5° flight-path angle. Body x is along the air velocity, lift along −body z. The IMU outputs (ω, f), constant over each 0.1 s step, are solved so that the filter's own strapdown integrator reproduces the truth exactly; with perfect sensors the navigation error stays at round-off.
- IMU grades (gyro bias σ °/h, ARW °/√h, accel bias σ mg, VRW m/s/√h, gyro bias RW °/h/√h, accel bias RW mg/√h): consumer 50, 0.5, 10, 0.2, 5, 1; tactical 1, 0.1, 1, 0.05, 0.1, 0.1; navigation 0.01, 0.002, 0.05, 0.01, 0.001, 0.005.
- GPS at 1 Hz: position σ 2 m, velocity σ 0.05 m/s per axis; position-only toggle.
- Initial errors (also the filter's P₀): tilt σ 0.5°, heading σ 5°, position 5 m, velocity 0.2 m/s, biases at the grade's σ.

**Why observability changes.** With the attitude error defined by Ĉᵇⁿ = (I − [ψ×]) Cᵇⁿ and errors as estimate − truth, δv̇ = fⁿ × ψ − Ĉ δb_a and ψ̇ = Ĉ δb_g (the INS heading minus the true heading is −ψ_D). In level flight fⁿ = [0, 0, −g], so fⁿ × ψ = g[ψ_E, −ψ_N, 0]: tilt shows up in velocity, heading does not. In a turn or a speed change, fⁿ gains a horizontal part a_h û, and a heading error drives velocity error a_h ψ_D (û × d̂), perpendicular to the acceleration. In level flight the horizontal accelerometer bias enters δv̇ exactly like g ψ, so only their sum is observable; changing heading rotates the body-frame bias relative to north and east and separates them. During a GPS outage the velocity error picks up δv = −ψ × Δv, so a heading error matters only when the velocity vector changes.

**Estimator (as built).** 15-state error-state EKF: δp, δv, attitude, δb_a, δb_g, with δp, δv and θ = Cᵀψ in body axes (left-invariant): δṗ_b = −[ω̂×]δp_b + δv_b, δv̇_b = −[ω̂×]δv_b + [f̂×]θ − δb_a, θ̇ = −[ω̂×]θ + δb_g. Φ = I + FΔt + F²Δt²/2 + F³Δt³/6 at 10 Hz; isotropic Q from ARW, VRW and bias random walks. GPS residuals are rotated into estimated body axes (R is isotropic) and applied as 6 sequential scalar Joseph updates; P symmetrized after each step; closed-loop feedback (Ĉ ← Ĉ exp([θ̂×]), p̂ ← p̂ − Ĉδp̂, v̂ ← v̂ − Ĉδv̂, biases). The deadband described above applies to the [ω̂×] terms. Toggle: standard NED ψ-angle errors.

**Scenarios (as built).** Straight and level; one 30° bank 360° turn; gentle 10° bank 90° turn; steep 60° bank 90° turn; S-turns (±60° heading, 30° bank, 2 cycles); speed change 100 → 130 m/s; GPS outage after a turn (180° turn, GPS off at 110 s, 90° turn at 140 s); GPS outage with heading never learned (GPS off at 60 s, 90° turn at 90 s). The outage scenarios use draw #9 (heading error 4.6°, about 1σ). Each has a "Try this" hint.

**Controls.** Live: bank, turn angle, turn left/right, S-turns, straight and level, speed ±30 m/s, climb/descend 300 m, GPS on/off, GPS velocity on/off, GPS σ. Restart: IMU grade and its numbers, error coordinates, initial σ, wind.

**Views and plots (as built).** Flight-path view (km): true and INS paths, GPS fixes, aircraft, heading 3σ wedge, horizontal specific force. Aircraft close-up (m, centred on the truth): true and INS aircraft (×1 or ×10 error magnification), heading 3σ wedge with true and INS heading lines, specific force with its horizontal part, GPS fixes with 1σ/3σ rings, and an inset of the horizontal velocity error with its 3σ ellipse and the heading-induced direction. Plots: (a) heading, roll, pitch 3σ (log) with the tilt floor; (b) heading error ±3σ; (c) ρ(heading error, velocity error ⊥ a_h); (d) accelerometer bias ±3σ; (e) position error ±3σ; a horizontal-specific-force strip and a GPS strip under every plot.

**"What is happening" logic (as built).** From a_h (now and over the last 10 s), the heading σ trend and GPS state: "GPS outage: dead reckoning" / "GPS outage while maneuvering" / "Turning, Changing speed or Climbing: heading becoming observable (ρ = …)" / "Straight flight: heading held from the last maneuver" / "Straight flight: heading is unobservable". Shows a_h, a_h σ_ψ against GPS velocity σ, ρ and crab angle; notes on accelerometer bias vs tilt, position-only GPS, the NED filter's false information, and NEES warnings that name the cause.

**Validation (verified; `tools/validate_gins.js`).**
- Level 300 s: heading σ 4.97° (analytic 5.001°); tilt σ 0.0574° (σ_ba/g = 0.0573°); down gyro bias stays at 1 °/h; horizontal accel bias 0.99 mg; |ρ| < 0.04.
- 30° bank turn: a_h = 5.66 m/s²; heading σ falls 10× within 3 s, 181× in the turn; |ρ| = 0.99 in the first 10 s. 10° vs 60° bank: σ 10 s after the command 0.18° vs 0.03°.
- NEES: 30 runs × 30 min mixed flight 15.4 (attitude 3.0); 30 runs × 1 h straight and level 15.7 (attitude 2.8, heading 1.3).
- Injected one-axis errors match Φ in sign and size (ψ_D in a turn, ψ_N, δb_a, δb_g).

**Pitfalls.** Sign conventions in fⁿ × ψ (test with a one-axis error injected into truth: done). Do not feed truth attitude into the mechanization. Keep IMU integration at 10–100 Hz even if GPS is 1 Hz. Make the truth IMU consistent with the mechanization, or NEES measures integration error. Check long straight-flight NEES for any error formulation: the standard one looks fine in maneuvering flight and fails only there.

**References.** P. D. Groves, *Principles of GNSS, Inertial, and Multisensor Integrated Navigation Systems*, 2nd ed., Artech House, 2013 (ψ-angle error model, chapters 14–16). D. Goshen-Meskin and I. Y. Bar-Itzhack, "Observability analysis of piece-wise constant systems, Parts I and II," IEEE Trans. Aerospace and Electronic Systems, 1992. I. Rhee, M. F. Abdel-Hafez and J. L. Speyer, "Observability of an integrated GPS/INS during maneuvers," IEEE Trans. AES 40(2), 2004 (linear acceleration and steady turn). I. Y. Bar-Itzhack and B. Porat, "Azimuth observability enhancement during inertial navigation system in-flight alignment," Journal of Guidance and Control, 1980. D. H. Titterton and J. L. Weston, *Strapdown Inertial Navigation Technology*, 2nd ed., IET, 2004. A. Barrau and S. Bonnabel, "The invariant extended Kalman filter as a stable observer," IEEE Trans. Automatic Control, 2017 (left- and right-invariant errors; *check before citing*).

---

### E3. Transfer Alignment Explorer

**Teaching point.** A weapon's inertial unit aligns itself to the aircraft's by comparing velocities, but its yaw misalignment only becomes observable when the aircraft accelerates horizontally, so the pilot flies a maneuver for the weapon's benefit.

**Learning objectives.**
1. Formulate velocity matching with a lever arm as a measurement.
2. Compare maneuvers (none, wing rock, S-turn) by how fast and how well each axis aligns.
3. See how unmodeled wing flexure limits attitude matching, and how to model it as colored noise.

**Models.**
- Master INS on the aircraft: assumed perfect (or navigation grade with small errors).
- Slave IMU on a wing pylon at lever arm ℓ (default [0, 4, 0.5] m in aircraft body axes); MEMS/tactical grade (gyro bias 10 °/h, accelerometer bias 2 mg).
- Mounting misalignment between slave and aircraft body: constant, 1σ 2° per axis. Wing flexure: first-order Gauss–Markov angles, σ 0.2°, τ 2 s *(verify reasonable values)*.
- Maneuvers: straight and level; wing rock (roll ±20–30°, period 4–6 s, no heading change); S-turn (heading ±30° over ~40 s); coordinated turn.
- Measurements at 10 Hz: velocity match z = v_slave − (v_master + Cᵇⁿ (ω × ℓ)), σ 0.02 m/s. Optional attitude match: slave vs master attitude, σ 0.05°, corrupted by flexure.

**Why observability changes.** Same mechanism as E2: the slave's misalignment ψ produces velocity error at rate fⁿ × ψ. Level flight gives tilt only. Horizontal acceleration (turns) gives yaw. Wing rock gives smaller, oscillating horizontal specific force at the pylon (from roll acceleration and rate acting on the lever arm, and from gravity rotation in body axes), which aligns more slowly than an S-turn but needs no heading change *(quantify numerically; report the time to reach a target yaw σ for each maneuver)*. Attitude matching measures misalignment directly but cannot tell flexure from misalignment unless flexure is modeled.

**Estimator.** 12 states (δv, ψ, b_g, b_a) plus optional 3 flexure states (Gauss–Markov) when attitude matching is on. Lever-arm term computed from master data. Closed-loop corrections.

**Scenarios.** Straight and level (yaw stuck at prior). Wing rock. S-turn. Coordinated turn. Attitude matching with flexure unmodeled (overconfident: NEES high) vs modeled (consistent).

**Controls.** Live: maneuver buttons, measurement type (velocity / velocity + attitude). Restart: slave IMU grade, lever arm, flexure σ and τ, flexure modeled on/off.

**Views and plots.** 3D aircraft with the pylon store, lever arm drawn, store axes true vs estimated with 3σ cones (reuse E1 cone code). Plots: misalignment error ±3σ per axis; principal 3σ (log); "time to align" bar chart comparing maneuvers run so far.

**"What is happening" logic.** As E2, plus a flexure note when attitude matching is on.

**Validation.** *(verify)* Level flight: roll and pitch misalignment converge in seconds, yaw stays near 2° prior. S-turn: yaw below 0.2° within one S-turn. Wing rock: yaw converges, more slowly than S-turn. Unmodeled flexure with attitude matching: NEES well above 3.

**Pitfalls.** Lever-arm sign and frame. Make sure the flexure truth is not white noise (it must be correlated for the lesson to work).

**References.** J. E. Kain and J. R. Cloutier, "Rapid transfer alignment for tactical weapon applications," AIAA Guidance, Navigation and Control Conference, 1989. Titterton and Weston (2004), chapter on alignment. Groves (2013), transfer alignment section.

---

### E4. Launch Alignment Explorer

**Teaching point.** On the pad, an INS finds level from gravity quickly but finds heading only slowly from the Earth's rotation, and badly near the poles; in powered flight, thrust makes attitude observable except for rotation about the thrust direction, until the pitch program turns it.

**Learning objectives.**
1. Derive the gyrocompassing heading accuracy limit δψ ≈ ε_E / (Ω cos L) and the leveling limit δθ ≈ b_a / g.
2. See why gyrocompassing degrades with latitude.
3. Recognize the single-vector problem (E1) in a different guise during ascent.

**Models.**
- Phase 1, on the pad: stationary vehicle at latitude L (Cape Canaveral 28.5°, Vandenberg 34.7°, Kodiak 57.4°, a slider to 89°). Local-level NED with Earth rate Ω = 15.041 °/h (Ωᴺ = Ω cos L, Ωᴰ = −Ω sin L). Optional wind sway (small random angular motion). Measurement: zero-velocity update δv = 0, σ 0.001 m/s at 10 Hz.
- Phase 2, ascent: GPS-aided (1 Hz position and velocity). Thrust acceleration rising from about 1.3 g to 4 g, along the body roll axis; pitch program from vertical to about 30° above the horizon over ~150 s, then gravity turn. Flat Earth with rotation is adequate for a few minutes.
- IMU grades: navigation (gyro bias 0.01 °/h, accelerometer bias 50 µg) and tactical (1 °/h, 1 mg).

**Why observability changes.** On the pad, specific force is straight up, so accelerometers reveal tilt but not heading (E1 with gravity as the vector). Heading enters only through Earth rate: the attitude error dynamics include ψ̇ = −Ωⁿ × ψ − Cᵇⁿ δω, so a heading error rotates the horizontal Earth-rate component Ω cos L into a tilt rate, which the accelerometers then see. An east gyro bias produces the same tilt rate, which sets the limit δψ ≈ ε_E / (Ω cos L). Near the pole Ω cos L → 0 and heading is lost. In ascent, specific force is mostly along the thrust axis: rotation about it is invisible to GPS-aided velocity until the pitch program turns the thrust direction in inertial space.

**Estimator.** Same 15-state error model as E2, with Earth rate terms added. ZUPT on the pad, GPS in flight. Hand the covariance from the pad phase into ascent.

**Scenarios.** Pad alignment at Cape; same at 80° latitude; tactical vs navigation grade; ascent with an early vs late pitch-over; ascent without GPS (pure inertial).

**Controls.** Live: phase (hold on pad / launch), sway on/off. Restart: latitude, IMU grade, alignment duration, pitch program timing.

**Views and plots.** Globe with launch site and the Earth-rate vector split into its north and down parts; vehicle on the pad with heading uncertainty wedge; ascent trajectory with the thrust vector; vehicle axes with 3σ cones. Plots: heading and tilt 3σ (log) with the analytic limits as dashed lines; σ of the attitude error component along the specific-force direction during ascent.

**"What is happening" logic.** Pad: "leveling" until tilt σ reaches b_a/g, then "gyrocompassing" with the predicted limit shown. Ascent: "rotation about thrust axis unobservable" while the specific force direction has turned less than a few degrees.

**Validation.** *(verify)* Pad at L = 28.5°, navigation grade: heading σ approaches 0.01 / 13.2 rad ≈ 0.04°; tactical grade ≈ 4°. At L = 80°, ~5× worse than at 28.5°. Tilt σ approaches b_a / g. Ascent: attitude error σ along fⁿ stays near its pad value until the pitch program starts.

**Pitfalls.** Earth-rate sign conventions in NED. Time constants: gyrocompassing takes minutes; let the speed slider go high enough.

**References.** Titterton and Weston (2004), chapters on initial alignment and gyrocompassing. Groves (2013), INS alignment. P. G. Savage, *Strapdown Analytics*, Strapdown Associates, 2000.

---

### E5. Gyro Calibration Explorer (done)

Built. Validation: `node tools/validate_gcal.js` (10 checks, all pass; about 15 s). Key results worth reusing:

- **Holding still calibrates only the bias.** 900 s of inertial hold: the bias σ falls to 2% of its prior (8–14% after the first minute), every element of E stays at 100%.
- **One rotation axis, one column.** A +90° slew about b̂₁ at 1 °/s peak: s₁, m₂₁, m₃₁ fall to 5–6% of their prior; the other six stay at 100%. One slew per axis: all nine at about 5% (worst 3σ 80 ppm from a prior of 1500). Out and back (±90°) on each axis: 3% (worst 3σ 47 ppm), for twice the turning.
- **The gyro, not the tracker, limits a single slew.** σ ≈ N √T / θ with T = 2θ/ω_peak (ARW N over the slew against the signal s θ): 27.7 ppm simulated vs 24.8 predicted for 90° at 1 °/s; 21.2 vs 17.6 for 180° at 1 °/s; 18.1 vs 17.6 for 90° at 2 °/s; 36.2 vs 35.1 for 45° at 1 °/s. A tracker six times noisier (30″ / 180″) moves s₁ only from 5.0% to 5.9% of its prior; m₃₁, which shows up as rotation about the boresight, suffers most (5.9% → 14.5%). Tracker at 1 Hz instead of 4: s₁ 5.1%. 180° at 2 °/s takes the same 180 s as 90° at 1 °/s and halves the remaining σ (2.6–3.2%).
- **Consistency.** NEES 15.6 over 20 runs of one slew per axis, 16.0 over 20 runs of hold (ideal 15). A bias-only filter (6 states, E not modelled): NEES 6.6 in the first hold, about 800 over the slews, with attitude errors of 20–30″ against a 3σ of 4–9″.
- Simplifications: constant E, slow bias random walk, no asymmetric or nonlinear scale factors, the tracker frame defines the body frame, white tracker noise, gyro sampled at 4 Hz with the rate held over each 0.25 s step.

**As built.** 15 states: δθ in inertial axes (A = Â(I − [δθ×])), δβ, δE row-major (row = gyro output axis, column = body input axis). Propagation with ω̂ = (I + Ê)⁻¹(ω̃ − β̂); Φ_θβ = −∫Âᵀ, Φ_θe = −∫Âᵀ Ω(ω̂) with Ω(ω)[j][3j + k] = ω_k, the exact integral for a rate held over the step (E1's formula). Star tracker: full attitude, A_m = (I − [v×]) A with v ~ N(0, diag(5″, 5″, 30″)²) in body axes (boresight b̂₃); residual z from Âᵀ A_m = I − [z×], H = [I 0 0], R = Âᵀ R_b Â; Joseph update. The bias-only filter is the same code with the E block of P₀ set to zero. Grades: MEMS (10 °/h, 3000 ppm, 3000 µrad, ARW 0.15), tactical (spec values, default), navigation (0.05 °/h, 50 ppm, 50 µrad, ARW 0.002). Maneuver queue: holds and rest-to-rest slews (ω = (2θ/T) sin²(πt/T) about a body axis, peak rate 2θ/T), editable live; future maneuvers can be removed and the rest re-timed. Views: spacecraft with tracker boresight, magnified 3σ cones and axis-tip traces; an HTML heat map of E and the bias (fill from red at the prior to green at 5% of it; the column being revealed outlined); plots of σ/prior (log), scale factors, misalignments, bias and attitude errors ±3σ, and rates, all over a strip showing the queue. Scenarios: inertial hold, one slew about b̂₁, one slew per axis, out and back on each axis, design your own, bias-only filter. Lesson overview: seven Try-this steps (the last two "Going further") checked against the numbers above.

Possible follow-ups: asymmetric scale factors (only both directions reveal them); estimating the tracker-to-body alignment as well; a Gramian-based "best next maneuver" hint; a thermal model in which E drifts.


**Teaching point.** A star tracker and gyro in inertial hold can only calibrate gyro bias; scale factor and misalignment errors show up only when the spacecraft rotates, one column of the error matrix per rotation axis, so calibration maneuvers are an experiment you design.

**Learning objectives.**
1. Write the gyro error model ω̃ = (I + E) ω + β + η, E = scale factors (diagonal) + misalignments (off-diagonal).
2. Predict which elements of E a slew about a given axis reveals.
3. Trade calibration time and slew angle against final uncertainty.

**Models.**
- Spacecraft attitude from E1's core. Star tracker gives full attitude at 1–4 Hz with anisotropic noise: 5″ about the cross-boresight axes, 30″ about the boresight (1σ) *(adjust to a tracker spec)*.
- Gyro: bias 1 °/h, scale factor errors 500 ppm, misalignments 500 µrad (1σ), ARW 0.01 °/√h, RRW small.
- Maneuver library the user can queue: hold (duration), slew ±90° or ±180° about b̂1, b̂2, b̂3 at a chosen rate (0.5–2 °/s), rest-to-rest profile as in E1.

**Why observability changes.** Rotating about axis j at rate ω_j adds the gyro error ω_j (column j of E): s_j along axis j and the two misalignments m_ij into the other axes. In hold (ω = 0) only β matters. So each axis must be rotated about to calibrate its column, and holds between slews separate bias from scale factor.

**Estimator.** 15 states: δθ (3, inertial axes as in E1), β (3), E (9, full 3×3). Star tracker update with its 3×3 R rotated into the filter's axes.

**Scenarios.** Inertial hold only. Slew about b̂1 only. One slew per axis. A "Hubble-like" sequence with both directions per axis. User-designed sequence with a scorecard (total time, total angle, final worst 3σ of E).

**Controls.** Live: maneuver queue builder, star tracker on/off. Restart: gyro and tracker grades.

**Views and plots.** Spacecraft with tracker boresight and its anisotropic error cone; a 3×3 heat-map grid of E with each cell's 3σ/prior shown as fill (collapsing cells turn from red to green as they become observable); plots of bias and E element 3σ (log); timeline of the maneuver queue.

**"What is happening" logic.** List which E cells are still at their prior and which rotation would reveal them.

**Validation.** *(verify)* Hold: only β converges. Slew about b̂1: s_1, m_21, m_31 converge; the other six stay at prior. All three axes: all 15 states converge. NEES ≈ 15 on average.

**Pitfalls.** Define E's index convention once (row = output axis, column = input axis) and use it in the heat map labels.

**References.** M. E. Pittelkau, "Kalman filtering for spacecraft system alignment calibration," Journal of Guidance, Control, and Dynamics, 2001. F. L. Markley and J. L. Crassidis, *Fundamentals of Spacecraft Attitude Determination and Control*, Springer, 2014.

---

### E6. Angles-Only Navigation Explorer (done)

Built. Validation: `node tools/validate_aonav.js` (15 checks, all pass; about a minute). Key results worth reusing:

- With CW truth the bearings of x(t) and k x(t) agree to machine precision. With no burn, range σ stays at its 20% prior for 10 orbits (NEES 6.0), on the V-bar and on the football alike: a line of sight sweeping 360° does not help.
- A known burn breaks the symmetry. Median time for range 3σ to fall below 5% after a 0.1 m/s burn from the V-bar: radial 116 s, cross-track 86 s, in-track 410 s (in-track is along the LOS there, so the change first runs along the ray). From the football, a burn along the LOS takes 536 s to reach 10% (radial: 35 s) and ends slightly worse (1.9% vs 1.6% 1σ): late and weaker, not blind.
- **Range floor ≈ σ_Δv∥/|Δv|.** With 1% magnitude error, 1 mm/s absolute floor and 0.5° pointing (all 1σ), range σ after a radial burn is 5.4%, 2.4%, 1.5%, 1.1%, 1.0% for 0.02, 0.05, 0.1, 0.5, 1 m/s (prediction 5.1, 2.2, 1.4, 1.0, 1.0%). A purely proportional error, as first specified, gives the same floor for every burn size; the absolute floor is what makes small burns worse. A perfectly known burn gives 0.35%, limited by bearing noise.
- **Filter coordinates matter.** A Cartesian EKF collapses in range with no burn at all (20% → 1.2% within 60 s, NEES ≈ 1100): its prior ellipsoid is long and thin along the nominal LOS, and once the first bearings move the estimate across the LOS (2% of range ≫ the 0.01° bearing σ) its linearized bearing sees motion along the old axis. This is the classic premature covariance collapse of Cartesian bearings-only tracking. Inverse-range (modified spherical) coordinates, y = [az, el, v/ρ, 1/ρ], fix it exactly for CW: the bearings and v/ρ evolve without 1/ρ, the bearing update is linear, and only a burn (v/ρ ← v/ρ + Δv/ρ) couples the scale in. NEES 5.9 with no burn, 6.5 and 6.1 with burns.
- Exact two-body truth breaks the symmetry at second order: with no burn, range σ falls from 20% to 12% in 3 orbits on the football and only to 19.4% on the V-bar (NEES 7.2). Each bearing differs from a ghost's by under 1σ, but over thousands of bearings the histories differ by hundreds.
- Simplifications: circular target orbit, impulsive burns, white unmodeled acceleration (1 × 10⁻⁵ m/s^1.5, about 2.5 m per orbit), no camera field-of-view limits or target extent, 1 Hz bearings, no attitude errors.
- Lesson overview: seven Try-this steps (V-bar, football, radial burn, in-track burn, small burn, then the Cartesian EKF and two-body truth as "Going further"). Checked: no burn, range 3σ 60% after two orbits on both geometries; radial, 7.6% 60 s after the burn and about 5% after; in-track, still 33% 2 min after the burn, 6% after 7 min; small burn, 18%; Cartesian, 7% within 60 s with a 340 m true error (recent-average NEES about 40); two-body football, 60% → 43% in 3 orbits.

Possible follow-ups: a range-parameterized bank of filters or a particle filter as a third estimator; burn planning by maximizing the observability Gramian; camera boresight error as a bias state; elliptical target orbits.

**Teaching point.** A camera measures only the direction to the target. Under linear relative-motion dynamics, every trajectory scaled by a constant gives exactly the same bearings, so range is unobservable until the chaser maneuvers, and then range accuracy is limited by how well the maneuver is known.

**Learning objectives.**
1. Show the scale ambiguity of angles-only navigation under Clohessy–Wiltshire dynamics.
2. See a known Δv break the ambiguity, and find maneuvers that break it slowly.
3. Build a range-error budget: bearing noise vs Δv execution error.

**Models (as built).**
- Target in a 500 km circular orbit (n = 1.107 × 10⁻³ rad/s, period 94.6 min). RIC axes x radial, y in-track, z cross-track. Truth: CW with exact Φ at 1 s, or exact two-body relative motion (RK4) behind a toggle; plus white unmodeled acceleration, PSD (1 × 10⁻⁵ m/s^1.5)².
- Starts: V-bar hold 2 km behind (an equilibrium; on the target's own orbit for two-body truth), football (drift-free 2:1 ellipse, 1 × 2 km), drifting in from 300 m below.
- Camera: LOS unit vector at 1 Hz, σ 0.01° per axis.
- Burns: radial, in-track, cross-track or along the estimated LOS, 0.005–2 m/s. Execution error 1% of |Δv| along the burn, 0.5° pointing across it, plus 1 mm/s per axis.
- Prior (also the truth's distribution): range σ 20% (and 2% along the LOS) as one scale state, 2% of range across the LOS, 5 mm/s velocity.

**Estimator (as built).** 6-state EKF in inverse-range coordinates y = [az, el, v/ρ, 1/ρ], with û = [cos el sin az, −cos el cos az, sin el] (az measured from behind the target toward radial). Prediction propagates y → x → dynamics → y, with Jacobians by central differences; Q maps the Cartesian white-acceleration noise through ∂y/∂x. The bearing update is two scalar Joseph updates on az and el (H constant). Burns: y ← g(y, Δv), with the execution covariance mapped through ∂y/∂Δv. Toggle: Cartesian EKF with tangent-plane bearing residuals, H = −eᵀ/ρ̂.

**Scenarios (as built).** V-bar hold; football; radial 0.1 m/s; in-track 0.1 m/s; along the LOS from the football; cross-track 0.1 m/s; small burn 0.02 m/s; large burn 0.5 m/s; two-body truth (football, no burn); Cartesian EKF (V-bar, no burn). Burns fire at 10 min. Each has a "Try this" hint.

**Controls.** Live: burn direction and magnitude, Fire, camera on/off. Restart: camera σ, burn errors (magnitude %, floor, pointing), start geometry, range, initial range σ, truth dynamics (CW or two-body), filter coordinates (inverse range or Cartesian).

**Views and plots (as built).** RIC view (plane view: radial up, in-track left; or iso) with true and estimated paths, ghost trajectories k = 0.5, 0.75, 1.5, 2 (started as k × truth, same unscaled burns), the LOS ray, the 3σ position ellipsoid and burn arrows. Camera view: bearings relative to the true LOS on a log-radial scale in camera σ, with measurements, the estimate and ghost tracks. Plots: range 3σ/range (log) with the prior and the predicted floor; range error ±3σ; bearing residuals ±3σ; position σ on principal axes (log); bearing-history distance of the nearest ghost, √Σ(Δθ/σ)².

**"What is happening" logic (as built).** Camera off; Cartesian false collapse (range 3σ below half the prior with no burn); "range unobservable: the bearings fit any scale" (no burn, CW); two-body weak observability; "burn fired: waiting for the ghosts to separate" (history distance below 3); "range becoming observable" (falling); "range observable, limited by how well the burn is known" (within 1.6× of the predicted floor).

**Validation (verified; `tools/validate_aonav.js`).** CW Φ vs numerical integration 2 × 10⁻¹¹ m; scale symmetry exact (0″) under CW, 1500″ per orbit under two-body. No burn: range σ 20.1% after 1–10 orbits, NEES 5.9–6.0. Radial 0.1 m/s: 3σ below 5% in 116 s. Floors as above. NEES with burns 6.5 / 6.1. Cartesian toggle collapses (NEES ≈ 1100).

**Pitfalls.** The scale symmetry is exact only for linear dynamics; the app says so when the truth is two-body. In a Cartesian filter the unobservable direction follows the estimate, so check long unmaneuvered runs. Build ghosts so that process noise does not separate them (here k x + (G̃_k − k X̃), with noise-free shadows of the truth and of each ghost).

**References.** D. C. Woffinden and D. K. Geller, "Observability criteria for angles-only navigation," IEEE Trans. Aerospace and Electronic Systems, 2009. D. C. Woffinden and D. K. Geller, "Relative angles-only navigation and pose estimation for autonomous orbital rendezvous," Journal of Guidance, Control, and Dynamics, 2007. V. J. Aidala and S. E. Hammel, "Utilization of modified polar coordinates for bearings-only tracking," IEEE Trans. Automatic Control, 1983. D. V. Stallard, "Angle-only tracking filter in modified spherical coordinates," Journal of Guidance, Control, and Dynamics, 1991 (*check before citing*).

---

### E7. Orbit Determination Explorer (done)

Built. Validation: `node tools/validate_od.js` (13 checks, all pass; about 30 s). Key results worth reusing (400 km circular, i = 51.6°, Colorado Springs, range only, a priori 1 km and 1 m/s per RIC axis and 20% on f_B and f_R, density scale σ 20%, seed 1 unless noted):

- **The orbit core.** Forces: two-body, J2 (gradient by central differences), drag in Vallado's piecewise-exponential atmosphere rotating with the Earth (analytic gradient including ∂ρ/∂r and the ω_E × r term), cannonball solar pressure with a cylindrical shadow. RK4 at 20 s for the truth and the fit alike. The 8×8 STM for [r, v, f_B, f_R] matches central differences of the propagation to 7 × 10⁻⁵ over a day at 300 km (the C_R column limited by the shadow edges); measurement partials to 10⁻⁸. A day of tracking solves in about 0.3 s per fit in the browser.
- **The fit.** Gauss–Newton with the a priori, re-solved over all the data after every pass from the previous solution (2–3 iterations; 3 for the first pass from the a priori). Post-fit RMS of normalized residuals 0.94–1.05 over 10 draws. Consider NEES of the 8 estimated states at epoch over 40 draws: 7.6 (ideal 8); formal NEES median ~10⁶, because f_B absorbs the density error.
- **One pass** (6 min, 20 ranges): RIC 1σ 492 / 236 / 763 m; the data alone do not see cross-track (orbit-plane tilt) at all, so it stays near the 1 km prior. With angles: 106 / 73 / 139 m. The second pass an orbit later brings every 3σ under 200 m. Largest σ: one pass 763 m → three passes 97 m → one day 18 m → one day with Diego Garcia 5 m.
- **Drag.** Formal σ of f_B after a day, as a fraction of its prior: 300 km 1.8%, 400 km 0.9%, 800 km 88% (density 2000 times lower). The estimate lands on f_B·k (0.717 against f_B 0.791, k 0.907), with formal σ 0.2% and consider σ 14.3% (≈ σ_k f̂_B), correlation(B, k) = −1; the orbit's formal and consider σ agree.
- **Prediction.** B estimated: in-track 3σ 55 m at the end of a one-day span, 330 m a day later, 950 m after two; 40 Monte Carlo fits give 3-D position NEES 2.7 / 3.2 / 4.1, all inside 3σ. B held at nominal (true drag 28% weaker): post-fit RMS 16.4; in-track error 1.8 km at the end of the span, 17 km a day later, 49 km after two, while the formal 3σ stays 30–60 m. The consider in-track σ grows as t² counted from the middle of the span (exponent 1.99), and holds 39 of 40 Monte Carlo fits at every time, mean (e/σ)² 0.97–0.98; the formal holds none.
- **The radial caveat.** With a 28% drag error, the consider analysis, linearized along the fit's own orbit, misjudges the small radial error late in a two-day prediction (radial (e/σ)² up to ~5 at 72 h, spikes in the Error ÷ σ plot where the linear radial σ dips toward zero). At zero model error the linear response matches finite differences of the whole simulation to 0.07% (check 13), so this is the size of the model error, not a bug. The error is measured in curvilinear RIC so that orbit curvature (P1's banana) does not add to it; the prediction scenarios show the error panel in-track × cross-track.

**As built.** Physics: `dyn` (forces and their gradients), `rk4Orbit`, `rk4STM` (state + 8×8 Φ), `observe` (range, range rate, azimuth, elevation and partials from a station on a spherical Earth rotating at ω_E), `createSim` (truth on the nominal orbit phased to pass 3° east of the first station 10 min in; a priori offset by a draw from P̄₀; f_B, f_R, k drawn; truth precomputed to the span plus 72 h; measurements every 20 s above a 10° mask; passes), `dataPass` (normal equations, consider cross terms, residuals), `solve` (Gauss–Newton, formal and consider covariance of [x, k] at epoch), `step` / `fitPending` (a fit at each pass end), `analyze` (error in curvilinear RIC of the truth, formal and consider covariances mapped through Φ, with ∂r/∂k = f̂_B ∂r/∂f_B), `dataInformation` (eigen-decomposition of the data-only information in RIC at epoch, scaled by the a priori σ), `mcTrial` (a complete fit of a new draw, growing the arc by doubling). UI: 3D view (rotating Earth, stations with their 10° visibility circles, ground track with tracked stretches, orbit, line of sight, magnified 3σ ellipsoid and error); error panel (formal and consider 3σ ellipses, the true error, 40 Monte Carlo fits from the end of tracking); plots of RIC 3σ (formal solid, consider dashed, passes as bands), error ÷ σ, post-fit residuals by type, and f̂_B with its band against f_B and f_B·k; tables of error and both 3σ, the Monte Carlo counts, the latest fit's iterations and the data-only observability. Regimes: waiting for the first pass; weakly determined (names the direction: radial motion, timing along the track, or tilt of the orbit plane); orbit determined; model error (residual RMS > 2 during tracking); predicting, or predicting with an overconfident covariance (in-track test), with notes on drag observability, the f_B·k absorption, and directions still on the a priori. Nine scenarios (one pass with range or with angles, three passes, two stations, drag at 300 and 800 km, prediction with B estimated, fixed with the formal and with the consider covariance) and nine Try-this steps (the last "Going further"), each checked through `loadStep`.

Possible follow-ups: a sequential EKF beside the batch; a density that changes between the fit and the prediction (a storm), where estimating B stops being enough; station biases and light time; a sliding fit span; Doppler-only or angles-only tracking campaigns.


**Teaching point.** What ground tracking can determine about an orbit depends on geometry and time: a single short pass leaves the orbit poorly known, more passes and stations shrink it, and force-model parameters like drag are observable only where the force is strong, with unmodeled uncertainty (density) inflating the true error.

**Learning objectives.**
1. Form the batch least-squares normal equations and the covariance P = (Hᵀ W H)⁻¹.
2. See the RIC (radial, in-track, cross-track) structure of orbit uncertainty and its in-track growth in prediction.
3. Estimate the ballistic coefficient and see its observability depend on altitude.
4. Compare an estimated vs a consider parameter (density scale) and the resulting covariance realism.

**Models.**
- Dynamics: two-body + J2 + drag with exponential atmosphere (ρ = ρ₀ e^{−(h−h₀)/H}, true density scaled by an unknown factor) + cannonball SRP (no shadow, or cylindrical shadow).
- Satellite: altitude 300–800 km slider, inclination slider, area-to-mass slider.
- Ground stations: pick from a list (e.g. Colorado Springs, Kwajalein, Diego Garcia, Thule, Ascension, Guam) with elevation mask 10°. Measurements: range σ 10 m, range rate σ 1 cm/s, azimuth/elevation σ 0.01°, each type toggleable.
- Earth rotation for station positions.

**Why observability changes.** One pass samples a short arc from one direction, so some combinations of position and velocity (often in-track and timing) are weakly determined. Drag changes the orbit in proportion to ρ B; at high altitude ρ is tiny, so B barely affects the measurements and its σ stays near prior. Density uncertainty and B are strongly correlated (only ρ B appears), which is the case for a consider parameter.

**Estimator.** Batch least squares (Gauss–Newton with the state transition matrix integrated alongside the orbit) over a user-chosen data arc, plus an optional sequential EKF to compare. States: r, v (6), B, C_r. Consider parameter: density scale factor. Show iterations converging.

**Scenarios.** One pass, range only. One pass, range + angles. Three passes, one station. Two stations. 300 km vs 800 km drag estimation. Predict 2 days ahead with B estimated vs fixed at a wrong value vs considered.

**Controls.** Live: prediction span, which covariance to show (formal / consider). Restart: orbit, stations, measurement types, arc length.

**Views and plots.** Globe with ground track, stations, visibility arcs, and the covariance ellipsoid in RIC at the satellite; residual plot per pass; RIC 3σ vs time through the data arc and into prediction (log); σ_B and correlation(B, density).

**"What is happening" logic.** Report the largest RIC σ and its growth rate in prediction; flag "drag not observable at this altitude" when σ_B / B stays above ~0.5.

**Validation.** *(verify)* In-track σ in prediction grows roughly quadratically with time when B is uncertain. σ_B / B at 300 km much smaller than at 800 km for the same tracking. Consider covariance larger than the formal covariance and consistent with Monte Carlo errors.

**Pitfalls.** Units (km vs m), STM accuracy (check against finite differences), and keep the batch numerically stable (scale the states, or use QR / square-root information).

**References.** B. D. Tapley, B. E. Schutz and G. H. Born, *Statistical Orbit Determination*, Elsevier Academic Press, 2004. D. A. Vallado, *Fundamentals of Astrodynamics and Applications*, 4th ed., Microcosm Press, 2013. O. Montenbruck and E. Gill, *Satellite Orbits*, Springer, 2000.

---

### E8. Mass Properties Explorer (done)

Built. Validation: `node tools/validate_mass.js` (13 checks, all pass; about a minute). Key results worth reusing:

- **Torque-free motion is scale-invariant**, exactly: ω(t) for I and 2I agree to 0 °/s over 1200 s. The data-information measure (below) has rank 5 after a 600 s tumble: everything but the size.
- **The choice of parameters decides whether the filter fools itself about the size.** With the six elements of I (or of I⁻¹) as states, the unobservable direction is the filter's own estimate p̂, which moves as the shape is learned; the filter then gains false information about the scale. After a 600 s tumble with a 10 / 4 kg·m² prior, σ along the scale direction is 68% of its prior (20-run mean) with no torque at all. With **scale and shape** parameters, c = 1/trace(I) and the normalized shape I/trace(I) (five free elements), torque-free dynamics do not depend on c, so its σ stays at 100% exactly (1.01). This is the E1 lesson (choose error coordinates whose unobservable subspace does not depend on the estimate) in a parameter problem. The app uses scale and shape by default and keeps I and I⁻¹ behind the Params toggle.
- **Each torque axis from rest gives one column of I⁻¹.** A rest-to-rest maneuver about b̂₁ gives three strong information directions (λ = 300, 100, 80), 97–100% of each inside column 1 of I⁻¹, and three much weaker ones (λ < 0.5, from the small gyroscopic coupling). Three such maneuvers, or one pulse followed by a tumble, or a multi-axis chirp, pin all six elements to about 1% of their prior σ.
- **A known wheel momentum breaks the scale symmetry.** Tumbling with h_w = 5 N·m·s about b̂₃, no torque: σ along the scale direction falls to 1% of its prior in 600 s, because h_w is not scaled with I.
- **Spin about a principal axis teaches almost nothing.** ω is constant, so only the two products of inertia involving the spin axis (that it is principal) are learned (λ 2·10⁷ and 4·10⁶); the other directions stay below 3.
- **Consistency depends on the prior width when torques act.** Average NEES (9 states) over 20 runs (tumble, then chirp at 60 s): 10.1 for scale and shape, 10.8 for I and 11.7 for I⁻¹ with the default 5 / 2 kg·m² prior. With 10 / 4 kg·m², the second-order error of the propagation during a torque is comparable to the gyro noise, and NEES rises (S 10.8, I 14.6, I⁻¹ 41.7; rest-to-rest from rest with scale and shape: 33.8, versus 10.9 at 5 / 2). The default prior is therefore 5 / 2 kg·m² (a CAD estimate good to about 5%); the I-parameters scenario uses 10 / 4 to show the false scale information clearly.
- Spin about a principal axis: NEES drifts up slowly (10 in the first 100 s, 15 by 600 s), the E1 mechanism: the linearization point jitters along the weakly observable directions. The spin scenario needs a rate prior of 1 °/s; a tighter rate prior with the truth spinning about a principal axis the prior does not know put the truth tens of σ out and broke the filter.
- Simplifications: exact torque (thrusters modelled as known), disturbance torque white with σ 2·10⁻⁵ N·m as process noise on ω, no fuel depletion, centre of mass not estimated.
- Lesson overview: six Try-this steps (tumble, spin, rest-to-rest about b̂₁, pulse then tumble, wheel, then I-parameters as "Going further"). Checked: tumble scale σ 100.8% at 600 s with rank-5 information; spin, 2 directions learned; rest-to-rest, λ 350 / 130 / 80 against < 0.5 at 80 s; pulse, all six elements below 6% of prior σ by 300 s; wheel, scale σ 1.1% at 600 s; I-parameters, scale σ 52% at 600 s with no torque.

Possible follow-ups: estimate the centre of mass from thruster torques (Wilson et al.); a slowly varying inertia (fuel) with process noise on the parameters; a batch least-squares comparison; reaction-wheel speed changes as the known torque.

**Teaching point.** Rate measurements can reveal a spacecraft's inertia tensor only through motion that excites it: with no known torque you can find only its shape, never its size, and each torque axis reveals one column of the inverse inertia.

**Learning objectives.**
1. Treat parameters as states (augmented-state EKF).
2. Show the scale invariance of torque-free motion (I and kI give the same ω(t)).
3. Plan excitation to determine products of inertia.
4. See that the parameterization decides whether an EKF stays honest about an unobservable direction.

**Models (as built).**
- Rigid spacecraft, mean inertia [120, 100, 80] kg·m², products 0. The truth is drawn from the prior (σ 5 kg·m² on moments, 2 kg·m² on products by default) and redrawn until physical (positive definite, triangle inequalities). Euler's equation with a known wheel momentum, I ω̇ + ω × (I ω + h_w) = τ + τ_d, integrated by RK4 at 10 Hz with the torque held over each step; the attitude quaternion is integrated for the 3D view.
- Gyro rate measurements at 10 Hz, white noise from ARW (default 0.15 °/√h).
- Known torques from a script or the Maneuver panel: pulse (constant torque for T s), rest-to-rest (+τ for T/2, then −τ), multi-axis chirp (0.005 → 0.05 Hz, a different phase on each axis). Maneuvers queue behind any in progress.

**Estimator (as built).** EKF with states ω (3) and six inertia parameters p. Parameterizations: scale and shape (default; p = [c, c I₁₁, c I₂₂, c I₁₂, c I₁₃, c I₂₃], c = 1/trace(I)), elements of I, elements of I⁻¹. The prior is set in I-space and mapped to the filter's coordinates by the Jacobian. Propagation: RK4 with the filter's own inertia; Φ by central differences; Q on ω from the disturbance torque, (σ_d Δt)² I⁻¹I⁻ᵀ. Three scalar Joseph updates per gyro sample; P symmetrized every step; if the estimated inertia becomes indefinite it is projected back (not triggered in validation runs).

**Data-information measure.** Whiten the posterior by the prior: λ = eig(P₀^{1/2} P⁻¹ P₀^{1/2}) − 1, the information the data added relative to the prior in each direction, ordered most-learned first. λ > 3 counts as learned. It is independent of how fast the filter has converged and shows the rank directly (5 for a torque-free tumble).

**Scenarios (as built).** Torque-free tumble; spin about the major axis (3 °/s, exactly principal); rest-to-rest about b̂₁; pulse, then tumble; rest-to-rest about all axes; multi-axis chirp; tumble with a spinning wheel (5 N·m·s about b̂₃); tumble with I-parameters and a 10 / 4 kg·m² prior. Rest scenarios start the truth within 10⁻⁴ °/s of rest but give the filter a 0.1 °/s rate prior.

**Controls.** Live: maneuver axis, torque (N·m), duration (s), Pulse / Rest-to-rest / Chirp. Restart: parameterization, prior σ of moments and products, gyro ARW, wheel momentum.

**Views and plots (as built).** 3D: the spacecraft in inertial axes with ω, H and τ arrows; the inertia ellipsoid in body axes, true (wireframe), estimate (translucent) and 20 draws from the posterior drawn as principal rings, so a scale-only uncertainty shows as nested rings of one shape. Plots: principal σ on the six whitened directions (% of prior, log, the weakest in red); moments ±3σ error; products ±3σ error; σ along the scale direction (% of prior); rates and torque. Analysis rail: inertia table (estimate, 3σ, error), information bars per direction, principal moments true vs estimated, NEES.

**"What is happening" logic (as built).** From the current torque, |ω|, whether ω is (nearly) principal, the wheel, and the data-information eigenvalues: at rest (nothing to learn); torque applied (the size becomes observable; lists elements still above half their prior σ); steady spin about a principal axis; torque-free tumble (shape yes, size no, with the scale σ); wheel sets the size; all six observable. A warning when the I or I⁻¹ filter has cut its scale σ below 90% with no torque ever applied (false information).

**Validation (verified; `tools/validate_mass.js`).** Energy and |H| drift 10⁻¹⁵; I vs 2I identical. Tumble: scale σ 100%, other whitened σ < 1%, weakest direction 0° from the true p, information rank 5. I-parameters: scale σ 68% (false). Spin: 3rd/2nd λ below 10⁻⁶. Rest-to-rest b̂₁: 3 directions in column 1 of I⁻¹. Pulse then tumble, three rest-to-rests, chirp: all elements ≤ 2% of prior σ. Wheel: scale σ 1%. NEES 10.9 (rest-to-rest from rest) and 10.1 (tumble then chirp), ideal 9.

**Pitfalls.** Positive-definiteness of the estimated inertia (projection in place). Do not differentiate gyro data; the EKF integrates the model. A too-tight rate prior is as harmful as a too-tight inertia prior. The prior must be wide enough to contain the truth but, for the EKF, narrow enough that second-order terms stay below the gyro noise: otherwise use an iterated or unscented filter.

**References.** E. Wilson, C. Lages and R. Mah, "On-line, gyro-based, mass-property identification for thruster-controlled spacecraft using recursive least squares," Proc. 45th IEEE Midwest Symposium on Circuits and Systems, 2002 (identifies the inverse inertia matrix and center of mass with RLS). J. L. Crassidis and J. L. Junkins, *Optimal Estimation of Dynamic Systems*, 2nd ed., CRC Press, 2012.

---

### E9. Terrain Navigation Explorer (done)

Built. Validation: `node tools/validate_trn.js` (12 checks, all pass; about a minute). Key results worth reusing:

- Flat plain: horizontal σ follows the INS model exactly (182 m after 300 s, from 50 m, with a 0.05 m/s/√s velocity-error random walk), while altitude is pinned to 0.1 m.
- Ridge crossing (north–south ridge, 80 m high, 300 m half-width): σ across the ridge falls from 50 m to 7 m in one pass; σ along it is unchanged (52 m).
- **On a uniform slope, sideways position is confused with altitude.** Flying along the ridge's flank (slope 0.23), only z − s·x is observable, so cross-ridge σ stalls at about 33 m, set by the 10 m altitude prior divided by the slope. Along the crest, curvature separates the two (cross-ridge σ 13 m, altitude 0.2 m). The spec's "only cross-ridge observable" holds only when altitude is known.
- Rough hills, 50 m prior: EKF and PF agree, both consistent (NEES 1.9 and 2.0, errors about 3 m).
- **Rough hills, 500 m prior:** the EKF ends outside its own 3σ ellipse in 62% of 50 runs (mean error 2.7 km, often with a 3σ of about 10 m); the regularized PF in 2% (mean error 37 m). A plain bootstrap PF with the same 3000 particles fails in 35% (mean error 466 m): particles about 55 m apart over terrain that changes about 15 m between them commit to chance matches.
- Periodic terrain: ridges every 800 m in x ("washboard"). The EKF ends more than 100 m off in 33% of runs; the PF keeps the true match in 97%, with about half its mass there and the rest on matches one ridge away. An egg-crate (periodic in both x and y) was tried first: about 30 equal modes within the prior, more than 3000 particles can hold.
- Simplifications: constant barometric altitude (330 m) with altitude as a state, straight legs and 3 °/s turns at 250 m/s, white map error (σ 2 m, correlation about 30 m, below the 62 m sample spacing), map = 20 m grid with bilinear interpolation, altimeter σ 1 m at 4 Hz, no beam width.
- Lesson overview: seven Try-this steps (flat, ridge crossing, flank, hills small σ, hills large σ, then washboard and the plain bootstrap PF as "Going further"). Checked: flat, horizontal 3σ 150 → 550 m in 300 s with altitude 3σ 0.3 m; ridge, along-track 3σ 22 m after the crossing with across-track unchanged; flank, east–west 3σ about 100 m; hills small σ, both filters a few meters with NEES 2.6 / 2.9; hills large σ (draw 5), EKF 2–6 km off with a 3σ near 10 m while the PF is within 5 m; bootstrap PF (draw 5), 1.5 km off. On the washboard (draw 11) the PF holds several strips; its mean can sit between them, so its NEES is not meaningful there.

Possible follow-ups: a point-mass (grid) filter as a third estimator; map error with a long correlation length (filters overconfident unless modelled); the lunar descent preset; terrain-aided turns chosen to maximise information.

**Teaching point.** A radar altimeter over a terrain map measures height, but horizontal position enters only through the terrain slope: flat ground gives no horizontal information, a ridge gives it only across the ridge, and rough terrain can mislead an EKF into a wrong match that a particle filter avoids.

**Learning objectives.**
1. Linearize h = z − T(x, y) and see that the information direction is the terrain gradient (the single-vector idea again).
2. Watch the horizontal error ellipse collapse only across the gradient, and see a uniform slope trade sideways position for altitude.
3. See why an EKF fails when the initial uncertainty is larger than the terrain correlation length, and how a particle filter represents several hypotheses.

**Models (as built).**
- Map: four patches around the origin, blended over ±1.5 km: SW flat plain (100 m), SE a north–south ridge at x = 15 km (80 exp(−((x − 15 km)/300 m)²)), NW rough hills (40 sinusoids, wavelengths 400–2000 m, 40 m rms), NE washboard (40 sin(2πx/800 m) (1 + 0.4 sin(2πy/4 km))). Stored as a 20 m grid in 2 km tiles, built lazily; bilinear interpolation is the map. True terrain = map + map error (24 sinusoids, wavelengths 60–150 m, 2 m rms).
- Vehicle: 250 m/s at constant barometric altitude 330 m, heading commands at 3 °/s. INS velocity error a random walk: 0.015 (good), 0.05 (tactical, default) or 0.15 m/s/√s (poor); altitude random walk 0.01 m/√s.
- Radar altimeter: height above the true terrain at 4 Hz, σ 1 m.
- Prior (also the truth's distribution): horizontal σ 50 m or 500 m, velocity error 0.3 m/s, altitude 10 m.

**Estimators (as built).** Both estimate [x, y, z, e_x, e_y] with x⁺ = x + (v_INS − e) Δt (linear) and h = z − T(x, y), R = σ_alt² + σ_map².
- EKF: H = [−∂T/∂x, −∂T/∂y, 1, 0, 0] from the map at the estimate; Joseph-form scalar update.
- Regularized PF (3000 particles by default): each particle is a kernel N(0, h²C) in (x, y, z) with h² = N^(−1/3) and C the particles' covariance, which widens its likelihood by Hᵀh²CH; progressive correction adds 20 m (decaying with τ = 5 s) to the likelihood σ at the start; systematic resampling when ESS < N/10, with kernel jitter and Liu–West shrinkage (keeps mean and covariance). The (x, y, z) kernel keeps the PF consistent on the flank (NEES 3.0; with an (x, y) kernel it collapsed along the z − s·x line). Toggle: plain bootstrap PF (point particles, exact likelihood, resampling at N/2).

**Scenarios (as built).** Flat plain (west); ridge crossing (east); along the ridge flank (north); along the crest (north); rough hills with 50 m and 500 m priors; washboard (500 m); plain bootstrap PF on the 500 m hills. The large-prior scenarios use fixed draws that show the point (hills and bootstrap draw 5, washboard draw 11).

**Controls.** Live: turn 45° or 90° left or right, altimeter on/off. Restart: initial horizontal σ, particle count (500–10 000), PF type, INS grade, initial altitude σ, map error σ.

**Views and plots (as built).** 3D: an 8 km terrain patch around the vehicle (heights ×3), true and EKF paths, the altimeter beam, the EKF 3σ ellipse and the particles draped on the ground, the gradient arrow. Map: shaded relief, top-down, zooming to fit the truth, the EKF ellipse and the particle cloud; true track, gradient arrow, scale bar. Plots: horizontal 3σ along and across track (EKF, PF, log); error from the truth with each filter's 3σ (log); NEES (30 s average, ideal 2); terrain slope along and across track; particle ESS / N.

**"What is happening" logic (as built).** From the information the terrain under the true track has offered over the last 20 s, J = Σ HᵀH/R in (x, y, z), and its horizontal Schur complement after the altitude: altimeter off; flat (no horizontal information); uniform slope (horizontal information that the altitude absorbs); one direction observable (across the gradient only); rich terrain. Notes when the PF holds several matches, when EKF and PF disagree beyond both 3σ, when either NEES runs high, and when few particles carry weight.

**Validation (verified; `tools/validate_trn.js`).** Map grid error 0.07 m rms; flat σ 182 m after 300 s as predicted; ridge crossing 7 m across, 52 m along; flank 33 m across, limited by altitude; small-prior hills NEES 1.9 / 2.0; large-prior hills outside 3σ: EKF 62%, regularized PF 2%, bootstrap PF 35%; washboard: EKF wrong 33%, PF keeps the true match 97%.

**Pitfalls.** Terrain gradient from the map, not the truth terrain, in the filters (done). Particle degeneracy: show the ESS (done). Map error correlated over more than the sample spacing makes both filters overconfident. Keep altitude as a state, or a uniform slope will appear to fix position.

**References.** J. P. Golden, "Terrain contour matching (TERCOM): a cruise missile guidance aid," Proc. SPIE 0238, 1980. N. Bergman, L. Ljung and F. Gustafsson, "Terrain navigation using Bayesian statistics," IEEE Control Systems Magazine 19(3), 1999 (point-mass filter). C. Musso, N. Oudjane and F. Le Gland, "Improving regularised particle filters," in *Sequential Monte Carlo Methods in Practice*, Springer, 2001 (*check before citing*). J. Liu and M. West, "Combined parameter and state estimation in simulation-based filtering," same volume, 2001.

---

### E10. Filter Consistency Explorer (done)

Built. Validation: `node tools/validate_nees.js` (12 checks, all pass; about 10 s). Key results worth reusing (target: q = 0.1 m²/s³, σ_r = 10 m, P₀ = diag(50², 5²), 300 s, N = 100, seed 1):

- **Correct tuning.** Average NEES 2.06, inside its 95% band (1.63–2.41) on 95.7% of the steps; NIS 0.995, 94.0% inside (0.74–1.30); 0.3% of run-states outside ±3σ (ideal 0.27%). 4000 runs at 100 s: each run's NEES has mean 2.04, variance 4.04, 5.1% above χ²₂(0.95), KS distance 0.015 (limit 0.022).
- **Q × 0.01:** NEES 83, NIS 2.5 (both above their bands); velocity RMS error 1.3 m/s against a claimed σ of 0.16. **Q × 100:** NEES 1.1 (below the band 99% of steps), NIS 0.80 (inside 67%): conservative and barely visible in the residuals, with velocity error 2.5 m/s against 0.87 correctly tuned. **R × 10:** NEES 1.03, NIS 0.13. **R × 0.1:** NEES 11.9, NIS 8.9.
- **Unmodeled 30 m measurement bias:** NEES 77, NIS 0.996 and inside its band 94% of the steps: the residuals cannot see it. **Unmodeled +10 m/s velocity jump at 150 s:** peak NEES 194, peak NIS 7.5, NEES back in its band 26 s later.
- **One run, no truth:** NIS averaged over the last 50 measurements, band 0.65–1.43: inside 100% of the time when correctly tuned (5 seeds), 24% with Q × 0.01 (seed 1: above the band 82% of the time), 0% with R × 10.
- **Band width:** n = 2, N = 1, 10, 100, 200: 0.05–7.38, 0.96–3.42, 1.63–2.41, 1.73–2.29.
- **Attitude (E1's Sun-only hold, 6 states, N = 50, 2 h).** Inertial-axes error: NEES 6.28, inside its band (5.08–7.00) 97.4% of the steps, NIS 2.00; RMS attitude error 13.1 / 9.5 / 13.5° against a claimed 12.8 / 9.3 / 13.2°. Body-axes MEKF: NEES 45.5, above the band from the first minutes, with NIS 2.00 still inside its band 94.9% of the time; RMS error 16.4 / 11.9 / 16.9° against a claimed 4.3 / 3.2 / 4.5°. Past 2.5 h the inertial version's NEES creeps toward the top of its band (6.98 at 3 h) as the unobservable angle passes about 30° and the small-angle model weakens, so the run stops at 2 h.

**As built.** Physics: `createMC(cfg)` builds N runs, each with its own seeded RNG (seed·7919 + i·104729 + 17), its own truth and its own filter; `stepMC` advances them in lockstep and `summarize` returns each run's NEES (Cholesky), the averages, RMS error and RMS claimed σ per state, the share outside ±3σ, each run's NIS and whitened innovations. χ² quantiles by bisection on the regularized incomplete gamma function (exact to table precision); bands [χ²_{nN}(0.025), χ²_{nN}(0.975)]/N. Target: exact discrete white-noise-acceleration Q, scalar Joseph update, optional measurement bias and an all-runs velocity jump. Attitude: E1's MEKF copied (body or inertial error axes) for an inertial hold with the Sun fixed at (0.62, 0.45, 0.64); unlike E1, the Sun sensor residual is the 2-vector perpendicular to the predicted Sun line (H = Bᵀ ∂(Âs)/∂δ, R = σ² I₂), so NIS is a true χ²₂. The filter's Q and R are the world's times qScale and rScale. UI: no 3D (a deliberate departure from the template): a runs view (every run's error in one state, claimed ±3σ envelope, runs outside now in orange) and a distribution view (NEES histogram against χ²ₙ, or whitened innovations against N(0, 1)); plots of average NEES and NIS with bands (log), run 1's moving NIS, and real RMS error against claimed σ; a tests table and a per-state error/claim table. Scenarios: correct tuning, Q × 0.01, Q × 100, R × 10, unmodeled bias, unmodeled maneuver, one run with no truth, attitude inertial, attitude body. Lesson overview: nine Try-this steps (the last "Going further"), each checked through `loadStep` against the numbers above. `build.py` now anchors the overview dialogs on the app's script when a page has no Three.js.

Possible follow-ups: an adaptive filter that raises Q while the NIS is high (recovers from maneuvers without the Q × 100 penalty); a χ² test of innovation whiteness (autocorrelation); a bias state that becomes observable with a second sensor; NEES over time for a single run with its correlated-sample band.


**Teaching point.** A filter's covariance is a claim; NEES and NIS tests check the claim, and mistuning, unmodeled errors and false observability make it lie.

**Learning objectives.**
1. Compute NEES and NIS and their chi-square bounds for N Monte Carlo runs.
2. See the effects of process noise too small (overconfident, then divergent) and too large (noisy estimates).
3. Revisit E1's false observability as a consistency failure.

**Models.** Two systems selectable: a 1D constant-velocity target with position measurements (simple, fast), and E1's Sun-only attitude case (body vs inertial error). Truth with adjustable unmodeled effects: a bias, a maneuver, mismatched noise.

**Estimator.** KF/EKF as appropriate; N = 50–200 Monte Carlo runs in a Web Worker if needed.

**Scenarios.** Correct tuning. Q × 0.01. Q × 100. Unmodeled bias. E1 body-frame MEKF.

**Views and plots.** Average NEES and NIS over time with 95% chi-square bands; spaghetti plot of errors with the ±3σ envelope; histogram of final normalized errors vs the expected chi-square density.

**Validation.** Correct tuning: averaged NEES inside the 95% band about 95% of the time. Q × 0.01: NEES rises out of the band.

**References.** Y. Bar-Shalom, X. R. Li and T. Kirubarajan, *Estimation with Applications to Tracking and Navigation*, Wiley, 2001. G. P. Huang, A. I. Mourikis and S. I. Roumeliotis, "Observability-based rules for designing consistent EKF SLAM estimators," International Journal of Robotics Research, 2010.

---

## Module 2: Propagating uncertainty

These specs are shorter; expand each to the full template before building.

### P1. Orbit Uncertainty Propagation (done)

Built. Validation: `node tools/validate_oprop.js` (10 checks, all pass; about 5 s). Key results worth reusing (500 km circular, i = 51.6°, 100 m per RIC axis, seed 1; app default 1000 samples, checks with 2000):

- **The integrator and Φ.** RK4 at 20 s: 5.4 m from the exact two-body solution after 10 circular orbits, 3.8 m after 3 orbits at e = 0.5, energy to 1e−8 (30 s gave 35 m). The state-transition matrix from the variational equations (two-body gradient analytic, J2 gradient by central differences) matches central differences of the full propagation to 6e−6 over 3 orbits.
- **Agreement for small errors.** 0.1 m/s, one orbit: Monte Carlo σ within 2% of LinCov on every axis (in-track 2.5 km), 0.3–0.4% outside the 3σ ellipsoid. In-track σ after 10 orbits from 1 m/s: 170.3 km against 3 σ_v t = 170.4 km.
- **The banana.** 1 m/s, 10 orbits: 69% of the samples outside the LinCov 3σ position ellipsoid in straight RIC axes (ideal 0.27%); 0.4% measured along the orbit (radius, arc, cross arc) and 0.3–0.4% in elements (a, λ). Monte Carlo radial σ 2.9–3.0 km against LinCov's 0.10 km (0.10 km along the orbit). The cloud's mean drops −2.0 to −2.15 km, the UT mean −2.13, the prediction −σ_I²/2r −2.13 km; the UT's own 3σ holds all but 1.5%. 0.1 m/s for 10 orbits: already 4.2–4.8% outside the straight ellipsoid, 0.3% along the orbit.
- **Eccentric orbit** (perigee 500 km, e = 0.5, 1 m/s, 3 orbits): straight 84–85%, along a circle 78%, elements 0.4–0.6%. The tests spike at each perigee pass and fall back near apogee.
- **J2** (1 m/s, 10 orbits): straight 64%, along the orbit 0.5%, osculating elements 1.7% (short-period terms). Nodal regression of the reference within 0.2% of −(3/2) n J2 (R/p)² cos i (−4.76 °/day).
- **Why not 6-D tests.** The 6-D LinCov covariance has razor-thin directions (in-track position and radial velocity almost perfectly correlated), so tiny second-order effects put most samples "outside" even in elements (7% at 20 orbits); the app tests 3-D position (χ²₃) and (a, λ) (χ²₂) instead.

**As built.** Physics: `accel` (two-body + optional J2), `rk4Many` (all samples and sigma points in place), `rk4Ref` (reference + Φ), `rv2el`/`el2rv`/`rv2eq` (equinoctial-type elements [a, eₓ, e_y, i, Ω, λ], well defined for circular orbits), `kepler` (exact two-body, for checking), `createSim` (initial covariance diagonal in RIC, samples by Cholesky, UT with α = 1, β = 2, κ = 0), `analyze` (RIC, curvilinear and element coordinates of every sample, LinCov in RIC and mapped to elements through a central-difference Jacobian, UT mean and covariance, the four 3σ tests by precomputed Cholesky factors, the bend σ_I²/2r). UI: 3D view (Earth, osculating reference orbit, samples as points, LinCov and UT 3σ ellipsoids at true scale; follow-cloud camera from above the orbit plane, or the whole orbit); plane view in straight RIC, along the orbit, or elements with separately scaled axes and the samples outside 3σ in red; plots of the share outside 3σ (four tests, log), RIC σ (LinCov solid, Monte Carlo dashed), the radial mean, and the Mahalanobis histogram against χ². Regimes: still Gaussian; banana (names the coordinates that still hold); eccentric orbit, Gaussian only in elements; non-Gaussian everywhere. Scenarios: one orbit small errors, ten orbits small errors, the banana, along the orbit, elements, unscented transform, eccentric orbit, J2. Lesson overview: eight Try-this steps (the last "Going further"), each checked against the numbers above.

Possible follow-ups: drag with an uncertain ballistic coefficient (quadratic in-track growth, as in P2's Δ² model); Gaussian mixtures that split the banana into several ellipsoids; process noise; a collision-probability readout that compares LinCov and Monte Carlo for a close approach a week out.


**Teaching point.** A Gaussian in Cartesian coordinates stops describing orbit uncertainty after a few orbits: velocity uncertainty turns into along-track spread that curves along the orbit (a "banana"), which a linearized covariance ellipsoid cannot represent, though the same uncertainty stays nearly Gaussian in orbital elements.

**Content.** Initial state with a covariance (e.g. 100 m, 0.1 m/s). Propagate three ways side by side: linear covariance (STM), unscented transform (sigma points), Monte Carlo (500–2000 samples, Web Worker). Show the cloud and ellipsoids in RIC and in orbital-element space; a Mahalanobis-distance histogram against χ²₃ to show where the Gaussian assumption breaks. (Built before E7 with its own orbit core; E7's adds drag, solar pressure and their gradients.)

**Validation.** *(verify)* After several orbits with velocity σ dominant, many more Monte Carlo samples fall outside the LinCov Cartesian 3σ ellipsoid than χ² predicts; in elements the fraction is close to the χ² value.

**References.** J. L. Junkins, M. R. Akella and K. T. Alfriend, "Non-Gaussian error propagation in orbital mechanics," Journal of the Astronautical Sciences, 1996. S. J. Julier and J. K. Uhlmann, "Unscented filtering and nonlinear estimation," Proceedings of the IEEE, 2004.

### P2. Collision Probability Explorer (done)

Built. Validation: `node tools/validate_pc.js` (13 checks, all pass; about 20 s). Key results worth reusing:

- **The integral.** P_c over the hard-body disk: the marginal along the narrower principal axis, integrated across the disk in panels of 16-point Gauss–Legendre (±9σ, clipped to ±R), times the exact normal probability along each chord. Relative error about 1.5 × 10⁻⁵ against 1 − exp(−R²/2σ²) and against the Rice-distribution integral (down to P_c = 3 × 10⁻¹⁴), set by the Numerical Recipes erfc; within 2σ of 2 million Monte Carlo samples for anisotropic, correlated and tiny covariances. The maximum over covariance scale (golden section on log k, started at k = d_M/√2) lands at σ = d/√2 isotropically and at d_M = √2 in general.
- **Dilution and false confidence.** Poor tracking last updated 3 days before TCA (σ 5.1 km × 720 m in the plane): P_c for a direct hit is 5.4 × 10⁻⁵, so on a true 5 m collision course 100% of 20 000 draws are below the 10⁻⁴ threshold. The max-P_c policy catches 18%; one more pass (1 day out) lets the P_c policy catch 97%. Good tracking 12 h out: 0% waved off.
- **The cost of guarding against dilution.** With poor tracking 1 day out, the max-P_c policy catches 100% of collisions but maneuvers for 56% of true 500 m misses, against 2.6% for the P_c policy.
- **Covariance realism.** Fair tracking, decision 24 h out, true 5 m miss: 0.3% of collisions waved off with an honest covariance, 13.9% when the σ used is half the real one (NEES ≈ 7.6 in the single run), 0% when it is double, which costs maneuvers for 0.9% of 300 m misses instead of 0%.
- **Calibration.** 200 000 conjunctions with true misses uniform over ±4σ around the hard body: 150 collisions against ΣP_c = 152.1, also per P_c bin. (With a uniform prior ΣP_c does not depend on the covariance scale, so only the collisions' P_c distribution, not the total, reveals an overconfident σ.)
- **Value of one more pass.** A 200 m radial miss, fair tracking every 12 h: deciding 36 h, 24 h, 12 h before TCA maneuvers for 23%, 1.7%, 0.2% of draws. One conjunction (150 m, passes every 8 h): P_c rises from 2 × 10⁻⁵ to 3 × 10⁻³ one day out (σ 160 m), then falls.
- **Geometry.** Head-on, the along-track axis lies along v_rel and drops out: in-plane σ 36 × 30 m at the deadline with passes 2 days apart, against 160 × 36 m at 90° crossing.
- **Consistency.** Miss-estimate NEES 2.05 over 300 conjunctions at every pass.

**As built.** Short-encounter model, both objects at 7.5 km/s, crossing angle φ. Each object's covariance at TCA is diagonal in its own radial / along / cross axes; the debris's grows from its last pass Δ days before TCA as σ_I = √(σ_I0² + (gΔ²)²), σ_R = √(σ_R0² + (0.1 gΔ²)²) (grades good / fair / poor: σ 10/30/10, 30/100/30, 80/250/80 m and g = 60, 200, 800 m/day²); the primary's along-track σ grows 5 m per day. C = B(P₁ + P₂)Bᵀ with B spanning the plane ⟂ v_rel (x radial, y horizontal). Tracking is statistical rather than filtered: the first estimate is drawn from the 7-day covariance around the truth; each pass draws a new one in information form, C_k⁻¹ m̂_k = C_{k−1}⁻¹ m̂_{k−1} + ΔJ m + w, w ~ N(0, ΔJ), so m̂ − m ~ N(0, C_k) with nested covariances. Realism factor scales the σ the operator uses (not the errors). Decision at a deadline (policy P_c or max P_c over scale, threshold, automatic or by hand); a maneuver raises the miss 1 km radially. Campaigns: 10 000 conjunctions in slices (same true miss, or true misses uniform over a square of half-width max(4σ_major, 10R)). Views: 3D geometry (primary, RIC axes, debris path, 3σ ellipsoid of P₁ + P₂, encounter plane; the camera follows the shrinking ellipsoid until moved) and the encounter plane (hard body, 1/2/3σ ellipses, 600 Monte Carlo samples, truth). Plots: P_c (log, with max over σ, threshold, deadline, passes), miss ±3σ, uncertainty (log), dilution curve P_c(k), campaign histogram. Regimes from the covariance: too uncertain to tell (P_c for a direct hit below the threshold), dilution (d_M < √2), above the threshold, below but within 3σ, robust. Scenarios: clear miss, close and well tracked, looks safe (seed 9: d_M 0.48, P_c 4.8 × 10⁻⁵, max 1.7 × 10⁻⁴, collision), one more pass (seed 6: 1.2 × 10⁻³ at 36 h, 1.7 × 10⁻⁶ at 24 h), head-on, false confidence (campaign), overconfident σ. Lesson overview: ten Try-this steps (the last two "Going further"), each checked through `loadStep` against the numbers above.

Possible follow-ups: covariances from a real orbit determination (P1's propagator) instead of the Δ² model; long encounters where the straight-line assumption fails; a cost-weighted decision (maneuver cost against collision consequence) and a plot of the trade curve as the threshold varies; the Monte Carlo P_c with nonlinear relative motion.


**Teaching point.** Probability of collision depends on the covariance as much as on the miss distance, and more uncertainty can make the computed probability smaller (dilution), so a low P_c is not by itself evidence of safety.

**Content.** Short-encounter 2D model in the encounter plane: miss vector, combined covariance, combined hard-body radius. Integrate P_c numerically. Slider to scale the covariance; plot P_c against the scale factor and mark the maximum. Optional 3D conjunction geometry from two orbits.

**Validation.** For an isotropic covariance σ and small hard-body radius R, P_c ≈ (R² / 2σ²) exp(−d² / 2σ²), which peaks at σ = d / √2. Check the numerical integral against this.

**References.** D. Modenini, G. Curzi and A. Locarini, "Relations between collision probability, Mahalanobis distance, and confidence intervals for conjunction assessment," Journal of Spacecraft and Rockets 59(4), 2022 (dilution of probability). J. R. Foster and H. S. Estes, NASA JSC report on the 2D collision probability, 1992 *(find the exact citation)*. M. S. Balch, R. Martin and S. Ferson, "Satellite conjunction analysis and the false confidence theorem," Proceedings of the Royal Society A, 2019.

### P3. Entry Dispersion Explorer

**Teaching point.** Monte Carlo turns uncertain entry conditions and models into a landing footprint, and a sensitivity analysis shows which uncertainty to spend effort reducing.

**Content.** 3-DOF planar or spherical-Earth ballistic or lifting entry. Dispersed inputs: entry flight-path angle, velocity, ballistic coefficient, L/D, density scale, winds. N runs (Web Worker), footprint with 50/90/99% ellipses, downrange vs crossrange; sensitivity by one-at-a-time and by rank correlation; "reduce this σ by half" buttons to see the footprint shrink.

**Validation.** *(verify)* Footprint elongated downrange; flight-path angle and density dominate downrange spread for a ballistic entry.

**References.** Vallado (2013), reentry chapter. R. D. Braun and R. M. Manning, "Mars exploration entry, descent, and landing challenges," Journal of Spacecraft and Rockets, 2007.

---

## Module 3: Characterizing uncertainty

### C1. Allan Variance Explorer (done)

Built. Validation: `node tools/validate_allan.js` (9 checks, all pass; about 45 s). Key results worth reusing (grades: consumer N 0.5 °/√h, B 15 °/h, K 40 °/h/√h; MEMS 0.15, 3, 10; navigation 0.002, 0.01, 0.003; 100 Hz):

- **The noise model.** Angle random walk is white noise on every 100 Hz sample, and is always on (every gyro has it). Bias instability is 15 first-order Gauss–Markov processes, time constants 0.1 s to 10⁶ s half a decade apart, equal variance scaled so the bank's theoretical Allan deviation is flat at 0.664 B: within ±1% from 3 s to 10⁵ s, 0.97 at 1 s. The four fastest are updated at 10 Hz, the rest and the rate random walk at 1 Hz, all linearly interpolated to 100 Hz; this suppresses those terms only below about 0.3 s, where angle random walk dominates (so it cannot be switched off). Each term alone matches its theoretical Allan variance at every τ within the scatter its EDF allows. Angle drift variance after 10 min matches theory (ratio 0.90 over 200 records). About 0.2 µs per sample in Node; a 6 h record in 0.4 s.
- **The estimator.** θ is kept at 100 Hz and 10 Hz in short rings and at 1 Hz for the whole record; τ = m × stride uses the level with at least 10 samples per τ (overlap nearly full), and the sums of squared second differences accumulate as samples arrive, overlapping and end to end at once. τ on a 1–1.5–2–3–5–7 grid from 0.01 s to T/2.
- **Error bars.** χ² with the equivalent degrees of freedom of NIST SP 1065 (table 12) for the noise type the fit says dominates at each τ (white, flicker or random-walk FM); end to end, the m = 1 formula on the decimated record, capped at the number of differences (the random-walk formula overshoots with three or fewer clusters: 30–45% coverage at τ ≥ 5000 s in 6 h without the cap). Monte Carlo coverage of the 68% bars: 67.7% overlapping, 68.7% end to end (66.7% at τ ≥ 1000 s), 99.7% bars 100%. EDF overlapping ÷ end to end at τ = 1 s: 2.2. Bar width ÷ value in 6 h: 0.8% at 1 s, 8.7% at 100 s, 34% at 1000 s, 79% at 3000 s.
- **The fit.** Weighted least squares on the Allan variance, σ² = a/τ + c + dτ with a, c, d ≥ 0 (active set over the 7 subsets), weights EDF/(2 model²) iterated, points half a decade apart from τ = 1 s. Below 1 s the bank is not yet flat and those points are so precise that the small model error biased N by 0.1% (2–3σ). Neighbouring overlapping points are strongly correlated (all points as independent: spread ÷ σ 1.5–2.7); half a decade apart they still correlate (0.66 between 10 and 30 s, through bias instability), so the covariance is scaled by 1.3, and by χ²/dof when that exceeds 1 (one long-τ outlier otherwise gave K 78 ± 6 against 40). σ of N, B, K from the coefficient's ±1σ interval mapped through the square root (the delta method understates it for weak terms). A term less than 2σ above zero is "not detected" and gets an upper bound (coefficient + 2σ of the unconstrained three-term solve). Average NEES per detected term over Monte Carlo: 0.64–1.32 for MEMS 15 min to 12 h, consumer 1 h and navigation 12 h. Mean of 10 MEMS 12 h fits: N 0.998, K 1.011 of truth.
- **What a record sees** (MEMS, seed 1): 30 min: N ±6% (3σ), B ±62%, K < 26 (detected in 0 of 20 records; B in 20 of 20). 6 h: N ±2%, B ±10%, K ±49%, K detected from about 2.4 h on. 24 h: K ±23%. Navigation 12 h: N ±1%, B ±33%, K < 0.017 (the +½ rise starts near 14 h). 30 Monte Carlo records of 1 h: 71.5% of points inside their 68% bars, fit spread ÷ claimed σ 0.69 (N) and 0.95 (B).
- **Slope lines** (IEEE 952: the −½ line through τ = 1 s, the floor ÷ 0.664, the +½ line touching the rising branch from below; only points with ≥ 9 clusters and τ ≥ 1 s): N reads 2% high, B 17.5% high (mean of 8 records of 6 h; the fit's B 1.5%), K 13% high. With no bias instability the slope lines read B ≈ 2 °/h from the minimum where the −½ and +½ lines cross, while the fit detects B in 0 of 8.

**As built.** Physics: `makeRng`, χ² (`gammaP`, `chi2inv`), `GRADES`, the Gauss–Markov bank (`GM_T`, `gmAvar1`, `gmQ`), `theoryAvar` (per-term theoretical Allan variance), `angleVar`, `tauGrid`, `createRecord` (incremental generator and Allan sums), `edfOverlap`, `adevPoints`, `adevBand`, `fitAllan`, `slopeRead`, `analyze`, `crossovers`, `coverage`. UI: Allan deviation plot (points with 68% or 99.7% bars, hollow below 9 clusters; chips for the true curve, its three terms, the fit, slope lines with their reading points, and the Monte Carlo curves; the region beyond t/2 shaded; hover a point for its clusters and EDF, click to choose the cluster length of the record view); the record view (rate averaged over 1, 10, 100 or 1000 s clusters, with the true bias averaged over the same clusters); plots of estimate ÷ truth with ±3σ (dotted while only an upper bound), 3σ as a percentage of the value (log), and angle drift with its theoretical ±3σ; tables of truth, estimate, error and 3σ, what the record can see (where each term dominates, clusters there, 3σ bar) and the Monte Carlo check (30 records run in the frame loop). Live: estimator, fit or slope lines, bar level. Restarts: grade, N, B, K (log sliders), B and K on or off, record length (1 min to 24 h). The history keeps fit and slope readings for both estimators, so the live switches apply to the whole history. Regimes: recording; only angle random walk; rate random walk not seen yet (with the upper bound); no flat floor; all three seen with one still rough; all three resolved. Eight scenarios (half an hour, six hours, white noise only, consumer, navigation, slope lines, no flat floor, check the bars) and eight Try-this steps (the last "Going further": 24 h), each checked through `loadStep`.

Possible follow-ups: "Use these values" links that open the filter apps with the fitted N and K; quantization noise and a rate ramp (the −1 and +1 slopes); temperature-driven bias drift; the Allan deviation of a filter's own bias model (Gauss–Markov or random walk) laid over the gyro's, to choose filter tuning; the total or modified Allan deviation; three axes with correlated noise.


**Teaching point.** The noise numbers every filter app uses (ARW, bias instability, RRW) come from Allan deviation plots of real sensor data, each term showing up as a distinct slope, and the Allan deviation itself is uncertain when the record is short.

**Content.** Simulate a gyro record (hours, at 100 Hz) from white rate noise (ARW N), bias instability (approximated by a sum of Gauss–Markov processes), and rate random walk (K). Compute the overlapping Allan deviation; overlay the −½, 0 and +½ slope lines; read N at τ = 1 s, K at τ = 3 s, bias instability from the flat region (÷ 0.664). Show confidence bands from the number of clusters. "Use these values" sends the fitted numbers to the filter apps as URL parameters (optional).

**Validation.** *(verify)* Recovered N and K within ~10% of truth for a long enough record; the error bars widen at long τ.

**References.** IEEE Std 952-1997, "IEEE Standard Specification Format Guide and Test Procedure for Single-Axis Interferometric Fiber Optic Gyros" (Annex C, Allan variance). N. El-Sheimy, H. Hou and X. Niu, "Analysis and modeling of inertial sensors using Allan variance," IEEE Trans. Instrumentation and Measurement, 2008.

---

## Ideas backlog

Not yet specified; candidates for later modules or apps.

- Square-root and information filters, and when numerical precision matters.
- Batch vs sequential estimation on the same data (smoothing).
- Multi-sensor fusion and sensor fault detection with NIS (chi-square gating).
- Star tracker and sensor field-of-view constraints in attitude determination (extends E1).
- Polynomial chaos expansion vs Monte Carlo for propagation (extends P1).
- Bayesian calibration of an aerodynamic or thermal model from test data.
- Design margins and reliability: probability of exceeding a structural or thermal limit.
- Covariance analysis for mission design (linear covariance in place of Monte Carlo).
