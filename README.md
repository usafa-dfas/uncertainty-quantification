# Uncertainty in Aerospace Engineering

Self-contained interactive HTML apps for teaching how uncertainty is characterized, propagated and reduced in aerospace systems. The menu is `index.html` at the repo root.

This repo is the private working copy. On every push to `main`, the workflow in `.github/workflows/publish.yml` copies the apps to the public repo [`usafa-dfas/uncertainty-quantification-apps`](https://github.com/usafa-dfas/uncertainty-quantification-apps), which serves them with GitHub Pages at https://usafa-dfas.github.io/uncertainty-quantification-apps/. Make changes here, never in the public repo.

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

Planned apps appear on the menu as dashed cards. See `docs/PLAN.md`.

## Adding an app
1. Read `docs/PLAN.md` for the app's specification and `CLAUDE.md` for the shared template.
2. Create the folder named in the plan, e.g. `gps-ins-heading-explorer/`, and put the app in `gps-ins-heading-explorer/index.html`.
3. In the root `index.html`, turn the app's dashed `<div class="card planned">` into a live card: change it to `<a class="card" href="gps-ins-heading-explorer/">`, delete the `Planned` badge and add `<span class="go">Open →</span>`.
4. Add a row to the Apps table above, and mark the app done in `docs/PLAN.md`.
5. `git add . && git commit -m "Add GPS/INS heading explorer" && git push` to `main`. The publish workflow copies it to the public repo, and Pages redeploys a minute or two later.

Apps load Three.js and fonts from public CDNs, so viewers need an internet connection.

## Running locally
Open an app's `index.html` in a browser, or serve the repo root so the menu links work:

```
python3 -m http.server 8000
```

then visit http://localhost:8000/.

`tools/check_app.py` drives an app headlessly with Playwright, runs JavaScript against its debug handle, saves screenshots and reports console errors. See `CLAUDE.md`, "Checking an app".

## Publishing
The workflow copies everything except `README.md`, `CLAUDE.md`, `.gitattributes`, the `docs` and `tools` folders, and the `.git`, `.github` and `.claude` folders. It deletes from the public repo anything deleted here, and writes a short README into the public repo. Anyone can read the published apps' source in their browser; keeping this repo private hides only its history, the plan and the files above.

One-time setup:
1. **Create this repo.** Create `usafa-dfas/uncertainty-quantification` as a private repo and push this folder to `main`.
2. **Create the public repo.** Create `usafa-dfas/uncertainty-quantification-apps` as a public repo. It can start empty.
3. **Make a deploy key.** On your own computer run `ssh-keygen -t ed25519 -C "uq publish" -f uq_deploy -N ""`. This makes `uq_deploy` (private) and `uq_deploy.pub` (public).
4. **Give the public repo the public half.** In `uncertainty-quantification-apps`, open Settings → Deploy keys → Add deploy key. Paste the contents of `uq_deploy.pub` and tick **Allow write access**.
5. **Give this repo the private half.** In `uncertainty-quantification`, open Settings → Secrets and variables → Actions → New repository secret. Name it `PUBLIC_DEPLOY_KEY` and paste the whole contents of `uq_deploy`, including the BEGIN and END lines. Then delete both key files from your computer.
6. **Run the first publish.** Push to `main`, or open Actions → "Publish apps to the public site" → Run workflow. Check that `uncertainty-quantification-apps` now holds the apps.
7. **Turn on Pages for the public repo.** In `uncertainty-quantification-apps`, open Settings → Pages → Deploy from a branch → `main` / root.

If the workflow fails, its log says why. The usual causes are a missing secret, a deploy key added without write access, or an organization policy that disables deploy keys or Actions on private repos.

**Simpler alternative.** If you don't need a private source repo, make `uncertainty-quantification` public, delete `.github/workflows/publish.yml`, and turn on Pages for it directly (Settings → Pages → `main` / root). The site is then https://usafa-dfas.github.io/uncertainty-quantification/, and `docs/` and `tools/` are public too.
