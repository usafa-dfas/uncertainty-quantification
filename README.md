# Uncertainty in Aerospace Engineering

Self-contained interactive HTML apps for teaching how uncertainty is characterized, propagated and reduced in aerospace systems. The menu is `index.html` at the repo root.

This repo is the private working copy. Running `tools/publish.sh` copies the apps to the public repo [`usafa-dfas/uncertainty-quantification-apps`](https://github.com/usafa-dfas/uncertainty-quantification-apps), which serves them with GitHub Pages at https://usafa-dfas.github.io/uncertainty-quantification-apps/. Make changes here, never in the public repo.

## Scope

The site is organized in three modules. Kalman filters are the main tool in the first one, but the scope is uncertainty in general.

| Module | Question it answers |
|---|---|
| 1. Reducing uncertainty: estimation and observability | Which states can measurements actually pin down, and what motion makes the rest observable? |
| 2. Propagating uncertainty | How does an uncertain state or parameter spread through the dynamics, and when does a covariance stop describing it? |
| 3. Characterizing uncertainty: sensors and models | Where do the noise and error numbers come from? |

The roadmap, with a full specification for every planned app, is in [`docs/PLAN.md`](docs/PLAN.md).

## Apps
| Folder | Module | App |
|---|---|---|
| `single-vector-attitude-explorer/` | 1 | One reference vector (Sun, magnetic field or nadir) fixes two of three attitude angles. Gyro-aided MEKF, 3σ cones, error ellipsoid, observability of attitude and gyro bias under different orbits and motions |
| `angles-only-navigation-explorer/` | 1 | A camera on a chaser spacecraft measures only bearings, so range is unobservable until a known burn. CW relative motion, ghost trajectories at 0.5–2× scale, inverse-range EKF vs a Cartesian EKF that collapses falsely, range floor set by Δv execution error |
| `mass-properties-explorer/` | 1 | Gyro rates reveal a spacecraft's inertia only through motion. A torque-free tumble gives the shape but never the size; each torque axis from rest gives one column of I⁻¹; a wheel's momentum breaks the scale symmetry. Inertia ellipsoid with posterior draws, information per direction, and an EKF whose parameters leak false size information
| `terrain-navigation-explorer/` | 1 | A radar altimeter over a terrain map: flat ground gives no horizontal information, a ridge only across it, a uniform slope trades position for altitude. EKF and regularized particle filter side by side; the EKF locks onto wrong valleys from a large start |
| `gyro-calibration-explorer/` | 1 | A star tracker calibrates a gyro against its own errors. Holding still reveals only the bias; a slew about each body axis reveals one column of the error matrix (scale factor and two misalignments). 15-state EKF, maneuver queue builder with a scorecard, error-matrix heat map, single-slew floor set by the gyro's angle random walk |
| `orbit-determination-explorer/` | 1 | Batch least-squares orbit determination from up to six ground stations (range, range rate, angles) with two-body, J2, drag in an exponential atmosphere with an unknown density scale, and solar pressure. A fit after every pass; one pass leaves the orbit plane unseen, angles and more passes fill it in; B is observable at 300 km and not at 800 km, and only as density × B. Formal against consider covariance in two-day predictions, checked by 40 Monte Carlo fits. 3D tracking view, error panel in RIC, residuals, data-only observability |
| `allan-variance-explorer/` | 3 | A still gyro recorded at 100 Hz for up to 24 h (angle random walk, bias instability from a bank of Gauss–Markov processes, rate random walk, turn-on bias; consumer, MEMS and navigation grades). Overlapping or non-overlapping Allan deviation with χ² error bars from equivalent degrees of freedom, a weighted three-term fit with honest σ and upper bounds, and IEEE 952 slope lines that read high or invent a floor. The record shown in clusters, estimates and their uncertainty as the record grows, angle drift, and 30-record Monte Carlo checks of the bars and the fit |
| `orbit-uncertainty-propagation/` | 2 | An orbit's uncertainty propagated three ways: linear covariance (state-transition matrix), the unscented transform (13 sigma points) and Monte Carlo (up to 2000 samples), two-body with optional J2. The in-track spread bends into a banana that a straight RIC ellipsoid cannot hold; measured along the orbit or in elements (a, λ) the same covariance still fits. 3D view, plane view in three coordinate systems, share of samples outside 3σ against χ² |
| `collision-probability-explorer/` | 2 | Whether to maneuver away from a piece of debris in the week before closest approach. P_c in the encounter plane (exact integral), tracking passes that shrink the uncertainty, the dilution region where a low P_c means "too uncertain to tell", a decision deadline and policy, and 10 000-conjunction campaigns for false confidence, covariance realism and calibration |
| `filter-consistency-explorer/` | 1 | Monte Carlo consistency tests of a Kalman filter: up to 200 runs in lockstep of a target on a line (2 states) or E1's Sun-only attitude filter (6 states). Average NEES and NIS with 95% χ² bands, every run's error against the claimed ±3σ, the NEES histogram against χ²ₙ, one run's moving NIS. Q and R mistuning, an unmodeled bias (NIS cannot see it), an unmodeled maneuver, and the body-frame MEKF's false observability |
| `gps-ins-heading-explorer/` | 1 | GPS sees an aircraft's heading only when it accelerates horizontally. 15-state GPS/INS error-state EKF, heading 3σ wedge, specific force, heading–velocity correlation, accelerometer bias vs tilt, GPS outages |

Planned apps appear on the menu as dashed cards. See `docs/PLAN.md`.

| Folder | Page |
|---|---|
| `guide/` | How to use these apps, the other "Start here" page: an annotated screenshot of the reference app (13 numbered parts), a first-five-minutes recipe, the shared controls and shortcuts, tips and notes for instructors. Generated from `tools/lesson/guide.html` by `python tools/lesson/build.py guide`; its screenshots and marker positions come from `python tools/lesson/shoot_guide.py` |
| `concepts/` | Common concepts, the "Start here" background page: σ, covariance, principal axes, combining information, the Kalman filter, observability, consistency and NEES, noise models, Monte Carlo, notation. Generated from `tools/lesson/concepts.html` by `python tools/lesson/build.py concepts`; edit the source, not the page |

## Adding an app
1. Read `docs/PLAN.md` for the app's specification and `CLAUDE.md` for the shared template.
2. Create the folder named in the plan, e.g. `gps-ins-heading-explorer/`, and put the app in `gps-ins-heading-explorer/index.html`.
3. Write its lesson overview in `tools/lesson/<folder>.html` and run `python tools/lesson/build.py <folder>` (see `CLAUDE.md`, "Lesson overview").
4. In the root `index.html`, turn the app's dashed `<div class="card planned">` into a live card: change it to `<a class="card" href="gps-ins-heading-explorer/">`, delete the `Planned` badge and add `<span class="go">Open →</span>`.
5. Add a row to the Apps table above, and mark the app done in `docs/PLAN.md`.
6. Commit and push the source: `git add . && git commit -m "Add GPS/INS heading explorer" && git push`.
7. Publish: `tools/publish.sh`. Pages updates a minute or two later.

Apps load Three.js and fonts from public CDNs, so viewers need an internet connection.

## Running locally
Open an app's `index.html` in a browser, or serve the repo root so the menu links work:

```
python3 -m http.server 8000
```

then visit http://localhost:8000/.

`tools/check_app.py` drives an app headlessly with Playwright, runs JavaScript against its debug handle, saves screenshots and reports console errors. See `CLAUDE.md`, "Checking an app".

## Publishing

GitHub Actions is disabled in the `usafa-dfas` organization, so publishing is a script you run on your own computer: `tools/publish.sh`. GitHub Pages itself still works without Actions, because the site deploys straight from a branch and `.nojekyll` skips the Jekyll build.

```
tools/publish.sh --dry-run   # list what would change; pushes nothing
tools/publish.sh             # publish
```

The script publishes your **last commit**, not your working folder, so uncommitted edits are never published; it tells you if you have any, or if you haven't pushed the source yet. It leaves out `README.md`, `CLAUDE.md`, `.gitattributes`, `.gitignore`, and the `docs`, `tools`, `.github` and `.claude` folders. It deletes from the public repo anything deleted here, writes a short README there naming the source commit, and does nothing if no app or menu file changed. Anyone can read the published apps' source in their browser; keeping this repo private hides only its history, the plan and the files above.

It needs git and permission to push to the public repo, using whatever GitHub sign-in your git already uses (HTTPS with the credential manager, or SSH with `PUBLIC_REMOTE=git@github.com:usafa-dfas/uncertainty-quantification-apps.git tools/publish.sh`). On Windows, run it from Git Bash. The settings at the top of the script (public repo name, excluded paths, public README text) are all that changes to reuse it for another course, such as the A445 apps.

One-time setup:
1. **Create this repo.** Create `usafa-dfas/uncertainty-quantification` as a private repo and push this folder to `main`.
2. **Create the public repo.** Create `usafa-dfas/uncertainty-quantification-apps` as a public repo. It can start empty.
3. **Publish once.** Run `tools/publish.sh` from this repo. Check that `uncertainty-quantification-apps` now holds `index.html`, the app folders and `.nojekyll`.
4. **Turn on Pages for the public repo.** In `uncertainty-quantification-apps`, open Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / root.

If the script can't clone or push, check that the public repo exists and that your account has write access to it.

**If Actions becomes available** (it is re-enabled for the organization, or the repos move to an account where it runs), `.github/workflows/publish.yml` can publish automatically on every push instead. It does the same copy as the script and needs a deploy key: run `ssh-keygen -t ed25519 -C "uq publish" -f uq_deploy -N ""`; add `uq_deploy.pub` to the public repo under Settings → Deploy keys with **Allow write access**; add the contents of `uq_deploy` to this repo as the Actions secret `PUBLIC_DEPLOY_KEY`; delete both key files. Until then the workflow simply doesn't run. If you change the excluded paths, change them in both the script and the workflow.

**Simpler alternative.** If you don't need a private source repo, make `uncertainty-quantification` public and turn on Pages for it directly (Settings → Pages → `main` / root). The site is then https://usafa-dfas.github.io/uncertainty-quantification/, no publishing step is needed, and `docs/` and `tools/` are public too.
