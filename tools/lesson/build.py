#!/usr/bin/env python3
"""Insert or refresh the lesson overview, the "What is sigma?" pop-up and the start prompt in an app.

Usage:  python tools/lesson/build.py <app-folder> [<app-folder> ...]     (or "all")
        python tools/lesson/build.py concepts      writes concepts/index.html from concepts.html ("all" includes it)
        python tools/lesson/build.py guide         writes guide/index.html from guide.html and guide_marks.json
                                                   (run shoot_guide.py first when the reference app's layout changes)

Sources, all in tools/lesson/:
  <app-folder>.html  the app's overview <dialog>: its text, Try-this steps and quiz, with {{FIG_NAME}}
                     placeholders for figures
  figs.py            the SVG figures, drawn with the apps' CSS color variables
  shell.css, shell.js, sigma.html   shared by every app
The CSS, the dialogs and the JS go into the app between <lesson:...> markers and are replaced on every
run, so edit them here, not in the app. The other edits (header button, start prompt, "What is sigma?"
button, start paused, keyboard guard, boot call, debug handle) are made once. Each app also needs two
hand edits (CLAUDE.md, "Lesson overview"): its "Try this" line calls lessonWatch(), and its regime card
says "Paused at t = 0" while SIM.t === 0.
"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from figs import FIGS

REPO = os.path.dirname(os.path.dirname(HERE))
# app folder: (short id used for the stored "show at start" preference, selector for its scenario buttons)
APPS = {
    'single-vector-attitude-explorer': ('sva', '#scenGrid [data-scen]'),
    'mass-properties-explorer': ('mass', '#scenGrid [data-scen]'),
    'gps-ins-heading-explorer': ('gins', '#scenGrid [data-scen]'),
    'angles-only-navigation-explorer': ('aonav', '#scenGrid [data-scen]'),
    'terrain-navigation-explorer': ('trn', '#scenGrid [data-scen]'),
    'gyro-calibration-explorer': ('gcal', '#scenGrid [data-scen]'),
    'collision-probability-explorer': ('pc', '#scenGrid [data-scen]'),
    'filter-consistency-explorer': ('nees', '#scenGrid [data-scen]'),
    'orbit-uncertainty-propagation': ('oprop', '#scenGrid [data-scen]'),
    'orbit-determination-explorer': ('od', '#scenGrid [data-scen]'),
    'allan-variance-explorer': ('allan', '#scenGrid [data-scen]'),
}
BOOK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5C3.8 1.7 6 1.8 7.5 3v10.5C6 12.4 3.8 12.3 2 13.1zM14 2.5c-1.8-.8-4-.7-5.5.5v10.5c1.5-1.1 3.7-1.2 5.5-.4z"/></svg>'
PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>'
CUE = ('      <div class="startcue" id="startCue" hidden>\n'
       '        <span class="lbl" id="cueLbl">Ready</span>\n'
       '        <div class="q" id="cueQ"></div>\n'
       f'        <button class="btn play" type="button" id="cuePlay" title="Run the simulation (Space)">{PLAY} Press Play to start</button>\n'
       '        <span class="sub">or press Space<span> · <button class="linkbtn" type="button" id="cueOvw" title="Open the lesson overview (O)">Lesson overview</button></span></span>\n'
       '      </div>\n')
BOOT = "if (new URLSearchParams(location.search).get('overview') !== '0' && store.get(OVW_HIDE) !== '1') openOverview();\nlessonTick();\n"


def rd(name):
    return open(os.path.join(HERE, name), encoding='utf8').read()


def figs(t):
    return re.sub(r'\{\{FIG_(\w+)\}\}', lambda m: FIGS[m.group(1)](), t)


def put_block(s, tag, body, anchor, html=False):
    """Replace the marked block, or insert it before the (unique) anchor the first time."""
    a, b = ('<!-- ', ' -->') if html else ('/* ', ' */')
    start, end = f'{a}<lesson:{tag}>{b}', f'{a}</lesson:{tag}>{b}'
    blk = f'{start}\n{body.rstrip()}\n{end}\n'
    if start in s:
        i, j = s.index(start), s.index(end) + len(end) + 1
        return s[:i] + blk + s[j:]
    assert s.count(anchor) >= 1, (tag, anchor)
    k = s.index(anchor)
    return s[:k] + blk + s[k:]


def once(s, old, new):
    if new in s:
        return s
    assert s.count(old) == 1, (old[:70], s.count(old))
    return s.replace(old, new)


def build(app):
    ident, scensel = APPS[app]
    p = os.path.join(REPO, app, 'index.html')
    s = open(p, encoding='utf8', newline='').read()
    # generated blocks
    s = put_block(s, 'css', rd('shell.css'), '/* ---------- responsive ---------- */')
    dialogs = figs(rd(app + '.html')) + '\n' + figs(rd('sigma.html'))
    anchor = '<script src="https://cdn.jsdelivr.net/npm/three' if 'cdn.jsdelivr.net/npm/three' in s else '<script>\n(function () {'   # apps without Three.js
    s = put_block(s, 'dialogs', dialogs, anchor, html=True)
    s = put_block(s, 'js', rd('shell.js').replace('__ID__', ident).replace('__SCENSEL__', scensel),
                  '/* =========================================================\n   Boot')
    # one-time edits
    s = once(s, '<div class="top-actions">\n', '<div class="top-actions">\n      <button class="btn lesson" id="lessonBtn" type="button" title="What this lesson teaches, how to use the app, and step-by-step things to try (O)">' + BOOK + ' Lesson overview</button>\n')
    s = once(s, '<dt><kbd>Space</kbd></dt><dd>Play or pause</dd>', '<dt><kbd>O</kbd></dt><dd>Lesson overview</dd>\n            <dt><kbd>Space</kbd></dt><dd>Play or pause</dd>')
    if 'id="startCue"' not in s:
        m = re.search(r'<div class="views" id="views"[^>]*>\n', s)
        s = s[:m.end()] + CUE + s[m.end():]
    s = once(s, '<span class="spacer"></span>\n        <span class="hint2">', '<button class="btn sigbtn" type="button" id="sigBtn" data-sig title="What σ and 3σ mean, and how to read the ±3σ bands and red errors">What is <span class="sym">σ</span>?</button>\n        <span class="spacer"></span>\n        <span class="hint2">')
    s = s.replace('playing: !reduceMotion,', 'playing: false,')
    s = once(s, "  const k = e.key.toLowerCase();\n  if (k === ' ')", "  if (document.querySelector('dialog[open]')) return;\n  const k = e.key.toLowerCase();\n  if (k === 'o') { openOverview(); return; }\n  if (k === ' ')")
    m = re.search(r'\nwindow\.__\w+ = \{', s)
    if 'store.get(OVW_HIDE)' not in s[m.start() - 400:m.start()]:
        s = s[:m.start() + 1] + BOOT + s[m.start() + 1:]
    s = re.sub(r'(window\.__\w+ = \{ U,)(?! openOverview)', r'\1 openOverview, closeOverview, loadStep, lesson: LS,', s)
    for need in ('lessonWatch(', "R.title = 'Paused at t = 0'"):
        if need not in s.split('<lesson:js>')[0] + s.split('</lesson:js>')[-1]:
            print(f'  {app}: hand edit still needed: {need}')
    open(p, 'w', encoding='utf8', newline='').write(s)
    print(app, 'ok')


def build_concepts():
    out = os.path.join(REPO, 'concepts')
    os.makedirs(out, exist_ok=True)
    s = figs(rd('concepts.html')).replace('<!doctype html>\n', '<!doctype html>\n<!-- Generated by tools/lesson/build.py from tools/lesson/concepts.html: edit there, not here. -->\n', 1)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8', newline='').write(s)
    print('concepts ok')


def build_guide():
    import json
    out = os.path.join(REPO, 'guide')
    os.makedirs(out, exist_ok=True)
    marks = json.load(open(os.path.join(HERE, 'guide_marks.json'), encoding='utf8'))
    s = rd('guide.html').replace('{{MARKS_JSON}}', json.dumps(marks, ensure_ascii=False))
    s = s.replace('<!doctype html>\n', '<!doctype html>\n<!-- Generated by tools/lesson/build.py from tools/lesson/guide.html: edit there, not here. -->\n', 1)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8', newline='').write(s)
    print('guide ok')


if __name__ == '__main__':
    targets = list(APPS) + ['concepts', 'guide'] if sys.argv[1:] == ['all'] else sys.argv[1:]
    if not targets:
        sys.exit(__doc__)
    for a in targets:
        build_concepts() if a == 'concepts' else build_guide() if a == 'guide' else build(a)
