#!/usr/bin/env bash
# Publish the apps from this (private) source repo to the public GitHub Pages repo,
# without GitHub Actions. Run it from anywhere inside this repo:
#
#   tools/publish.sh            # publish the last commit
#   tools/publish.sh --dry-run  # show what would change, push nothing
#
# What it does: exports the committed tree at HEAD (so uncommitted edits and git-ignored
# files are never published), leaves out the private files listed in EXCLUDES, writes a
# short README for the public repo, and commits and pushes that to the public repo's main
# branch. Files deleted here are deleted there too. If nothing changed, it says so and stops.
#
# Needs: git, and push access to the public repo (HTTPS through your normal GitHub sign-in,
# or SSH: PUBLIC_REMOTE=git@github.com:OWNER/REPO.git tools/publish.sh).
# On Windows, run it in Git Bash.
#
# To reuse it for another course repo, change the three settings below.

set -euo pipefail

# ---- settings -------------------------------------------------------------------------
PUBLIC_REPO="${PUBLIC_REPO:-usafa-dfas/uncertainty-quantification-apps}"
PUBLIC_REMOTE="${PUBLIC_REMOTE:-https://github.com/${PUBLIC_REPO}.git}"
# Top-level paths that stay private. Keep in step with .github/workflows/publish.yml.
EXCLUDES=(README.md CLAUDE.md .gitattributes .gitignore docs tools .github .claude)
public_readme() {
  cat <<EOF
# Uncertainty in Aerospace Engineering: apps

Interactive apps on characterizing, propagating and reducing uncertainty in aerospace
systems, served with GitHub Pages from this repo.

This repo is generated: each publish from the private source repo replaces its contents.
Please don't edit it directly.

Last published from source commit ${SRC_SHA}.
EOF
}
# ---------------------------------------------------------------------------------------

DRY=0
case "${1:-}" in
  -n|--dry-run) DRY=1 ;;
  -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
  "") ;;
  *) echo "Unknown option: $1 (use --dry-run or --help)" >&2; exit 2 ;;
esac

ROOT="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$ROOT"

SRC_SHA="$(git rev-parse --short HEAD)"
SRC_SUBJECT="$(git log -1 --format=%s)"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

# Warnings only: the export always uses the last commit.
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Note: you have uncommitted changes. They will NOT be published; only commit ${SRC_SHA} is." >&2
fi
if [ "$BRANCH" != "main" ]; then
  echo "Note: you are on branch '${BRANCH}', not main. Publishing its last commit (${SRC_SHA})." >&2
fi
if git rev-parse --abbrev-ref '@{u}' >/dev/null 2>&1; then
  AHEAD="$(git rev-list --count '@{u}..HEAD')"
  if [ "$AHEAD" != "0" ]; then
    echo "Note: ${AHEAD} local commit(s) not pushed to $(git rev-parse --abbrev-ref '@{u}') yet. Consider 'git push' so the source repo matches the site." >&2
  fi
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "Fetching ${PUBLIC_REMOTE} ..."
if ! git clone --quiet --depth 1 "$PUBLIC_REMOTE" "$WORK/public" 2>"$WORK/clone.err"; then
  cat "$WORK/clone.err" >&2
  echo "Could not clone the public repo. Check that it exists and that you can push to it." >&2
  exit 1
fi
cd "$WORK/public"
git checkout --quiet -B main   # also covers a brand-new empty repo

# Replace everything except .git with the exported tree.
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
SPECS=(.)
for x in "${EXCLUDES[@]}"; do SPECS+=(":(exclude,top)$x"); done
git -C "$ROOT" archive --format=tar HEAD -- "${SPECS[@]}" | tar -xf - -C "$WORK/public"
[ -f .nojekyll ] || touch .nojekyll
public_readme > README.md

git add -A
# The README only records the source commit, so a change to it alone is not worth publishing.
if git diff --cached --quiet -- . ':(exclude,top)README.md'; then
  echo "Nothing to publish: the public repo already has the apps as of commit ${SRC_SHA}."
  exit 0
fi

echo
echo "Changes to publish (source commit ${SRC_SHA}: ${SRC_SUBJECT}):"
git diff --cached --stat | sed 's/^/  /'
echo

if [ "$DRY" = 1 ]; then
  echo "Dry run: nothing was pushed."
  exit 0
fi

git commit --quiet -m "Publish ${SRC_SHA}: ${SRC_SUBJECT}"
git push --quiet origin main
echo "Published to ${PUBLIC_REPO}. GitHub Pages usually updates within a minute or two:"
OWNER="${PUBLIC_REPO%%/*}"; NAME="${PUBLIC_REPO#*/}"
echo "  https://${OWNER}.github.io/${NAME}/"
