# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Interactive teaching apps on uncertainty in aerospace engineering, for the USAFA Department of Astronautics. There is no build, package manager, linter or test suite: every app is one self-contained `index.html` with inline CSS and JS.

The site has three modules (see README.md, "Scope"): 1 reducing uncertainty (estimation and observability), 2 propagating uncertainty, 3 characterizing uncertainty. **`docs/PLAN.md` holds the roadmap and a specification for every planned app. Read the app's section there before building it**, and update its status when you finish.

The look, layout and code template follow the AstroEngr 445 lesson apps (`usafa-dfas/astro-445`). The reference implementation in this repo is `single-vector-attitude-explorer/`: when in doubt, copy its patterns.

This is the private source repo. `tools/publish.sh` (run by hand, because GitHub Actions is disabled in the `usafa-dfas` org) exports the last commit into the public repo `usafa-dfas/uncertainty-quantification-apps`, which serves it on GitHub Pages from `main` / root (`.nojekyll` disables Jekyll, so Pages works without Actions). It copies everything except `README.md`, `CLAUDE.md`, `.gitattributes`, `.gitignore`, `docs/`, `tools/`, `.github` and `.claude`. A new top-level file or folder is therefore published unless you add it to `EXCLUDES` in the script (and to the optional `.github/workflows/publish.yml`, which does the same copy if Actions is ever enabled). Never edit the public repo directly. Don't run `tools/publish.sh` unless the user asks you to publish; `tools/publish.sh --dry-run` is always safe.

- Root `index.html` is the menu, grouped by module. A live app is an `<a class="card">` linking to its folder; a planned app is a `<div class="card planned">` with a `Planned` badge. Finishing an app means converting its planned card (README.md, "Adding an app").
- Each app lives in `<app-name>/index.html`. Folder names are given in `docs/PLAN.md`.
- Debug handles: `window.__sva` (single-vector-attitude-explorer), `window.__gins` (gps-ins-heading-explorer), `window.__aonav` (angles-only-navigation-explorer), `window.__trn` (terrain-navigation-explorer), `window.__mass` (mass-properties-explorer), `window.__gcal` (gyro-calibration-explorer), `window.__pc` (collision-probability-explorer), `window.__nees` (filter-consistency-explorer), `window.__oprop` (orbit-uncertainty-propagation), `window.__od` (orbit-determination-explorer), `window.__allan` (allan-variance-explorer). New apps add theirs here and in PLAN.md.
- Lesson overviews are built from `tools/lesson/` (not published): see "Lesson overview" below. So is the **Common concepts** page, `concepts/index.html`: edit `tools/lesson/concepts.html` (and its figures in `figs.py`) and run `python tools/lesson/build.py concepts`; never edit the generated page. Its widgets are DOM canvases redrawn on theme change; `window.__concepts` exposes `histAdd`, `drawAll` and `track` (the one-state Kalman filter). The **How to use these apps** page, `guide/index.html`, is built the same way from `tools/lesson/guide.html` (`build.py guide`). Its screenshots (`guide/layout-light.webp`, `layout-dark.webp`) and the positions of its 13 numbered markers (`tools/lesson/guide_marks.json`) come from `python tools/lesson/shoot_guide.py`, which drives the reference app; rerun it, then `build.py guide`, whenever the shared layout changes. Each overview's "On the screen" section links to the guide.
- Estimator validation scripts live in `tools/` (not published): `node tools/validate_gins.js` (E2), `node tools/validate_aonav.js` (E6), `node tools/validate_trn.js` (E9) and `node tools/validate_mass.js` (E8), `node tools/validate_gcal.js` (E5), `node tools/validate_pc.js` (P2), `node tools/validate_nees.js` (E10), `node tools/validate_oprop.js` (P1), `node tools/validate_od.js` (E7), `node tools/validate_allan.js` (C1) run each app's Physics section, extracted from its HTML, against its PLAN.md checks.

## Running

Open the file in a browser, or serve the repo root to test relative links: `python3 -m http.server 8000` and visit `http://localhost:8000/`. Apps need internet access, because Three.js and fonts come from CDNs.

## Checking an app

`tools/check_app.py` opens an app in headless Chromium with Playwright, runs a JavaScript expression against the page (usually the debug handle), prints the result as JSON, saves a screenshot and lists console errors:

```
python3 tools/check_app.py single-vector-attitude-explorer \
  --js "(()=>{const h=window.__sva; h.setPlaying(false); h.applyScenario('magPolar'); h.advance(7000); return h.regime().title})()" \
  --theme dark --size 1600x950 --out /tmp/shot.png
```

If the CDNs are blocked (cloud containers often block jsDelivr), the script answers the Three.js URLs from a local copy: `npm pack three@0.147.0` into `tools/vendor/` and unpack it there (`tar xzf three-0.147.0.tgz -C tools/vendor`); `registry.npmjs.org` is usually reachable when jsDelivr is not. Google Fonts requests are aborted and the fallbacks are used, so a `Failed to load resource` error for fonts is expected. `tools/vendor/` is git-ignored.

The script opens apps with `?overview=0`, so the lesson overview does not cover the screenshot; pass `--overview` to see the app as a visitor does. Apps start paused, so call `setPlaying(true)` or `advance(...)` in `--js` before expecting motion.

Check every app in light and dark, at desktop (1600×950), laptop (1100×900) and phone (420×900) widths, and run each preset long enough for its teaching point to show.

## Adding an app

1. Read the app's section in `docs/PLAN.md`.
2. **Build and verify the estimator first, before any UI.** Write the physics and filter as DOM-free functions, run them in Node or through the debug handle, and confirm the numbers in the plan's "Validation" list (which states collapse, which stay at their prior, the size of the steady-state σ, average NEES near the state dimension). Fix the math before styling anything.
3. Create `<name>/index.html` following the shared template below.
4. Write its lesson overview (see "Lesson overview" below) and build it in with `python tools/lesson/build.py <name>`.
5. Convert the planned card in the root `index.html`, add the README row, and mark the app done in PLAN.md.

## Shared app architecture

The apps follow one template. The JS sits in a single IIFE, split into `/* ==== */` banner sections. In the reference app the order is: Physics (pure functions, no DOM: models, truth, filter, `analyze`) → Utilities → State → Simulation driver → 3D scenes → Time-history plot (2D canvas) → Readouts → Theme → Inputs → Boot. Keep the physics section free of DOM access, so it can be tested on its own.

- **Dependencies:** Three.js pinned at `three@0.147.0` (the global `THREE` build plus `examples/js/controls/OrbitControls.js`) from jsDelivr. Fonts are Barlow Semi Condensed (UI), STIX Two Text (math) and IBM Plex Mono (numbers) from Google Fonts. Keep the same version pins across apps, and the same as astro-445.
- **Layout:** three columns on desktop: control rail (Scenarios first, then Live controls, then controls that Restart) | stage (3D viewport(s), transport bar, history plot) | analysis rail ("What is happening" card first, then readout tables, observability, the math). Below 1280 px the analysis rail moves under the stage; below 760 px everything stacks. Viewport overlays: title top-left, legend chips that toggle layers, view buttons top-right, status pill bottom-left.
- **Theming:** colors are CSS custom properties on `:root`, with a dark set under `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` and again under `:root[data-theme="dark"]`, plus `--scheme`. The theme button toggles `data-theme`. `readColors()` lists the variable names and `applyTheme()` pushes them into Three.js materials and the plot. A new color needs a light value, a dark value, and an entry in `readColors()`. Shared semantic colors: `--accent` (play button, current-time marker), `--cov` (uncertainty, unobservable, overconfident), `--good` (observable, consistent), `--c1..--c3` (body axes 1–3), plus one color per sensor or reference vector.
- **State:** a UI object `U` holds the configuration `U.cfg` (the sim reads it) and view toggles. `createSim(cfg)` builds the sim object; `rebuild()` recreates it, clears the history, traces and averages, and refreshes the readouts. Controls marked **Live** change `U.cfg` mid-run (sensors on/off, noise, motion mode, commanded maneuvers). Controls marked **Restarts** (orbit, sensor grade, initial uncertainty, filter formulation) call `rebuild()`. Presets go through `applyScenario(name)`, which sets `U.cfg`, restarts and reframes the views. Each scenario has a "Try this" hint shown in the analysis rail.
- **Time stepping:** a fixed filter step (1 s in the reference app). `advance(simDt)` accumulates real time × speed and runs whole steps, with a cap per frame. Speed is a log slider (1× to ~2000×) with a number box beside it (`speedN`) for typing a value; both stay in sync through `U.speedLog`.
- **History:** preallocated typed arrays (`HCAP`) sampled every `hDt`. When full, keep every other sample and double `hDt`, so the whole run is always kept.
- **Render loop:** `frame()` via `requestAnimationFrame`: advance, update and render only visible 3D views, redraw the plot. Readouts update at about 10 Hz.
- **Robustness:** each 3D view initializes in a try/catch; on failure a `.glfail` message appears and the plots and analysis still work. Guard 3D code with the view object or `HAS3D`. Respect `prefers-reduced-motion` (start paused) and coarse pointers; support fullscreen and keyboard shortcuts (space play/pause, r restart, n new random draw, f fit, 0 iso, v cycle views, plus app-specific keys listed in a Shortcuts popover).
- **Number formatting:** shared helpers `fx`, `fs`, `sci`, `fg`, `fgs` use a true minus sign `−` and superscript exponents. Use them rather than `toFixed` in readouts. Error columns take their decimals from the 3σ beside them (`fpair`).
- **Debug handle:** expose `window.__<short>` with at least `U`, the sim, `advance`, `rebuild`, `applyScenario`, `setPlaying`, the latest analysis and the regime text, so the app can be driven from Playwright. The lesson build adds `openOverview`, `closeOverview`, `loadStep` and `lesson`.
- **Starts paused.** `U.playing` starts `false` in every app. While paused at `t = 0`, a prompt over the 3D views says "Press Play to start" (with the current step's prediction question, if one was loaded), and the regime card says "Paused at t = 0" instead of classifying a filter that has not run.

## Lesson overview

Every app has a "Lesson overview" pop-up (a modal `<dialog id="ovw">`) that opens when the app loads, a **Lesson overview** button in the header and the **O** key to reopen it, and a **What is σ?** button in the plot toolbar (`<dialog id="sigd">`, the same in every app). Closing either leaves the simulation paused. A "Show this when the app opens" checkbox stores `uq-overview-hide:<id>` in localStorage; `?overview=0` skips it for one load.

- **Sources** are in `tools/lesson/`: `<app-folder>.html` holds the app's overview dialog; `figs.py` draws the SVG figures (with `style="fill:var(--sun)"` and friends, so they follow the theme); `shell.css`, `shell.js` and `sigma.html` are shared. `python tools/lesson/build.py <app-folder>` (or `all`) writes them into the app between `<lesson:css>`, `<lesson:dialogs>` and `<lesson:js>` markers, so **edit the overview in `tools/lesson/`, never in the app**, and rebuild. A new app needs an entry in `APPS` in `build.py`.
- **Two hand edits per app:** the "Try this" line in `updateReadouts` passes its scenario hint through `lessonWatch(...)`, and right after `const R = regime();` the card is overridden while `SIM.t === 0` (see the reference app).
- **Sections** (each a `<section data-nav="…">`; the side menu is built from them): The question (the engineering problem, ending in a "The big idea" box) · The setup (system, sensors, filter, what is estimated, truth vs estimate) · The key idea (with a figure) · a section on what changes it · The math (2–4 numbered equations, each with a "where" list defining every symbol, written for a reader with Calc III, DiffEq, linear algebra and basic statistics) · On the screen (what each panel shows) · Try this · Check yourself · Key terms · For instructors.
- **Try this** steps are `li.step` with `data-scen` (a `SCEN` name) and optional `data-cfg` (JSON merged into `U.cfg` for that step only: the loader restores the old values when the next step or scenario loads), `data-plot` and `data-speed`; `.predict .q` holds the prediction question and an optional hidden `.watch` holds what to look for after Play (otherwise the scenario's own hint is used). The build adds a **Load this setup** button that applies the step, closes the overview, and leaves the run paused at `t = 0` with the question shown in the start prompt and in the "Try this" line. Check every claim a step or its `.watch` makes against the simulation before shipping it, through the debug handle (`loadStep(i)`, then `advance`). `advance` caps the steps it runs per call (30 s of sim time in the mass app, 15 s in the terrain app), so loop it until `sim().t` reaches the time you want. Name plots by their button labels in hints ("the Scale plot"), not by letters.
- **Check yourself:** three multiple-choice `.quiz` blocks with `data-ans` (0-based index of the right option) and a hidden `.why` explanation.
- **Key terms** are the rail's "New to this? Key terms" list, copied into the overview at boot: keep one list, in the rail. Every app defines σ and 3σ there.
- **For instructors** is a closed `<details>`: learning objectives, misconceptions (tied to steps), discussion questions with folded answers, simplifications in the model, references.
- Link shared ideas to the concepts page rather than re-explaining them: `../concepts/#sigma`, `#covariance`, `#eigen`, `#fusion`, `#kalman`, `#observability`, `#consistency`, `#noise`, `#montecarlo`, `#notation`, opened with `target="_blank"` so the app keeps its state. The σ pop-up, the overview's Key terms section and the rail's key terms each link there.
- Figures need to work at 600 px wide (the SVG viewBox) and still read at phone width; check the overview in light and dark at all three widths and in print (`Print` button, which prints only the overview).

## Estimation app conventions

These keep the apps honest and consistent. They matter more than the visuals.

- **Truth and filter are separate.** The truth model generates sensor data with its own noise from a seeded RNG (`makeRng(seed)`, mulberry32 + Box–Muller). The filter sees only the sensor data. "New random draw" increments the seed. Truth initial errors and biases are drawn from the same σ the filter starts with, so the filter is correctly initialized.
- **Show three things for every estimated state:** the true error (which the filter never sees), the filter's 3σ, and NEES averaged over recent time (ideal value = number of states in the block). An error outside ±3σ is highlighted.
- **Show observability two ways:** the filter's covariance (principal σ on a log plot, ellipsoids or cones in 3D, cross-correlations where they carry the lesson) and a geometric or Gramian measure of what the measurements could see, so students can connect cause and effect. Name the weak direction in physical terms ("about the Sun line", "along-track", "cross-ridge").
- **The "What is happening" card is driven by the covariance**, not by the preset that was chosen: classify the current regime from eigenvalues, trends and which sensors are measuring, and say in one sentence why.
- **Numerics:** Joseph-form updates, symmetrize P after every step, sequential scalar or small-block updates, exact or second-order discrete-time Φ and Q. Plot σ on a log scale when it spans decades.
- **Error-state choice matters.** In the reference app, the standard body-frame MEKF gains false information about the unobservable rotation (NEES climbs to ~30) because H is relinearized at an estimate that jitters with gyro noise; expressing the attitude error in inertial axes keeps the null space exact. For any problem with an unobservable direction, check NEES over a long run, and prefer a formulation whose unobservable subspace does not depend on the estimate (invariant or observability-constrained EKF). Keep the naive version behind a toggle when the inconsistency itself is worth teaching.
- **Attitude conventions** (Markley & Crassidis): quaternion `[q1 q2 q3 q4]`, scalar last; `A(q)` maps inertial to body; `A(a ⊗ b) = A(a) A(b)`; body rates ω; small-angle error `A = (I − [δα×]) Â` (body) or `A = Â (I − [δθ×])` (inertial). Reuse the reference app's `qmul`, `qA`, `qFromA`, `qprop`, `eigSym3`, `inv3` and 6×6 helpers rather than rewriting them.
- **Units:** angles in degrees in the UI (radians inside), gyro bias in °/h, ARW in °/√h, RRW in °/h/√h, distances in km or m as natural for the app. Label units in every column header and slider.
- **Tooltips:** every control has a `title`: scenario buttons say what the scenario sets up, plot buttons say what is plotted and in what units, legend chips say what they show, slider labels give the quantity and unit (a boot snippet copies a slider label's title to its slider and number box, and a checkbox's to its label). Table headers get one where the column needs explaining.
- **Text:** sentence case labels; short, concrete explanations; every new term goes in the "Key terms" list of the app; equations in STIX math in "The math" section.
