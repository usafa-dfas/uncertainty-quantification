"""SVG figures for the lesson overviews and the sigma pop-up. Colors come from the app's CSS variables."""
import math, random

def f(x):
    return f'{x:.1f}'.rstrip('0').rstrip('.')

def arrow(x1, y1, x2, y2, col, w=2.2, head=10, dash=None):
    a = math.atan2(y2 - y1, x2 - x1)
    bx, by = x2 - head * math.cos(a), y2 - head * math.sin(a)
    px, py = -math.sin(a) * head * 0.45, math.cos(a) * head * 0.45
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(bx)}" y2="{f(by)}" style="stroke:{col}" stroke-width="{w}"{d}/>'
            f'<polygon points="{f(x2)},{f(y2)} {f(bx + px)},{f(by + py)} {f(bx - px)},{f(by - py)}" style="fill:{col}"/>')

def text(x, y, s, cls='t', anchor='start', extra=''):
    return f'<text x="{f(x)}" y="{f(y)}" class="{cls}" text-anchor="{anchor}"{extra}>{s}</text>'

def sun(cx, cy, r=14):
    rays = ''.join(f'<line x1="{f(cx + (r + 4) * math.cos(t))}" y1="{f(cy + (r + 4) * math.sin(t))}" x2="{f(cx + (r + 10) * math.cos(t))}" y2="{f(cy + (r + 10) * math.sin(t))}" style="stroke:var(--sun)" stroke-width="2"/>' for t in [k * math.pi / 4 for k in range(8)])
    return rays + f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" style="fill:var(--sun)"/>'

def svg(w, h, body, label):
    return f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{body}</svg>'

# ---------------------------------------------------------------- σ: bell curve and a ±3σ band in time
def fig_bell():
    mu, s, base, peak = 160, 32, 150, 112
    def y(x): return base - peak * math.exp(-0.5 * ((x - mu) / s) ** 2)
    def area(a, b):
        xs = [a + (b - a) * i / 60 for i in range(61)]
        return f'M{f(a)},{base} ' + ' '.join(f'L{f(x)},{f(y(x))}' for x in xs) + f' L{f(b)},{base} Z'
    o = []
    for k, op in ((3, .14), (2, .24), (1, .38)):
        o.append(f'<path d="{area(mu - k * s, mu + k * s)}" style="fill:var(--cov)" fill-opacity="{op}"/>')
    xs = [mu - 4.2 * s + 8.4 * s * i / 120 for i in range(121)]
    o.append('<path d="M' + ' L'.join(f'{f(x)},{f(y(x))}' for x in xs) + '" style="stroke:var(--ink);fill:none" stroke-width="2"/>')
    o.append(f'<line x1="{mu - 4.3 * s}" y1="{base}" x2="{mu + 4.3 * s}" y2="{base}" style="stroke:var(--muted)" stroke-width="1"/>')
    for k in range(-3, 4):
        x = mu + k * s
        o.append(f'<line x1="{x}" y1="{base}" x2="{x}" y2="{base + 5}" style="stroke:var(--muted)"/>')
        lab = '0' if k == 0 else (('−' if k < 0 else '') + ('' if abs(k) == 1 else str(abs(k))) + 'σ')
        o.append(text(x, base + 18, lab, 'tm', 'middle'))
    for i, (k, p) in enumerate(((1, '68.3%'), (2, '95.4%'), (3, '99.7%'))):
        yy = base + 32 + 13 * i
        a, b = mu - k * s, mu + k * s
        o.append(f'<path d="M{a},{yy - 4} V{yy} H{b} V{yy - 4}" style="stroke:var(--ink);fill:none" stroke-width="1.2"/>')
        o.append(text(b + 6, yy + 4, f'{p} within ±{"" if k == 1 else k}σ', 'ts'))
    o.append(text(20, 22, 'How often the error falls within kσ', 'tb'))
    # right: a converging filter's error inside its ±3σ band
    x0, x1, yc = 352, 586, 104
    rnd = random.Random(7)
    n = 90
    ts = [x0 + (x1 - x0) * i / (n - 1) for i in range(n)]
    sig = [10 + 50 * math.exp(-i / 22) for i in range(n)]
    z, zs = 0.0, []
    for i in range(n):
        z = 0.86 * z + 0.51 * rnd.gauss(0, 1)
        zs.append(z)
    zs[0] = 1.6
    up = ' L'.join(f'{f(t)},{f(yc - sg)}' for t, sg in zip(ts, sig))
    dn = ' L'.join(f'{f(t)},{f(yc + sg)}' for t, sg in reversed(list(zip(ts, sig))))
    o.append(f'<path d="M{up} L{dn} Z" style="fill:var(--cov)" fill-opacity=".16"/>')
    o.append('<path d="M' + up + '" style="stroke:var(--cov);fill:none" stroke-width="1.2"/>')
    o.append('<path d="M' + ' L'.join(f'{f(t)},{f(yc + sg)}' for t, sg in zip(ts, sig)) + '" style="stroke:var(--cov);fill:none" stroke-width="1.2"/>')
    o.append('<path d="M' + ' L'.join(f'{f(t)},{f(yc - z * sg / 3)}' for t, z, sg in zip(ts, zs, sig)) + '" style="stroke:var(--ink);fill:none" stroke-width="1.6"/>')
    o.append(f'<line x1="{x0}" y1="{yc}" x2="{x1}" y2="{yc}" style="stroke:var(--muted)" stroke-dasharray="3 4"/>')
    o.append(f'<line x1="{x0}" y1="40" x2="{x0}" y2="168" style="stroke:var(--muted)"/>')
    o.append(text(x1, 182, 'time →', 'tm', 'end'))
    o.append(text(x0 - 8, yc + 4, '0', 'tm', 'end'))
    o.append(text(x1, yc - 18, '+3σ', 'ts', 'end', ' style="fill:var(--cov)"'))
    o.append(text(x1, yc + 30, '−3σ', 'ts', 'end', ' style="fill:var(--cov)"'))
    o.append(text(352, 22, 'On the plots', 'tb'))
    o.append('<line x1="400" y1="200" x2="420" y2="200" style="stroke:var(--ink)" stroke-width="1.6"/>')
    o.append(text(426, 205, 'true error', 'ts'))
    o.append('<rect x="500" y="193" width="18" height="14" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".16"/>')
    o.append(text(524, 205, '±3σ band', 'ts'))
    return svg(600, 236, ''.join(o), 'Left: a bell curve with the regions within one, two and three sigma shaded. Right: an estimation error staying inside a shrinking plus or minus three sigma band')

# ---------------------------------------------------------------- E1: the setup
def fig_e1_setup():
    o = []
    o.append('<circle cx="40" cy="470" r="300" style="fill:var(--earth);stroke:var(--earth-line)" stroke-width="1.5"/>')
    o.append(text(26, 236, 'Earth', 'tm'))
    C = (300, 118)
    # field line through the spacecraft
    o.append('<path d="M96,196 C170,150 250,124 300,118 S420,112 520,150" style="stroke:var(--mag);fill:none" stroke-width="1.4" stroke-dasharray="5 5" opacity=".75"/>')
    # spacecraft
    o.append('<rect x="226" y="111" width="56" height="14" style="fill:var(--solar);stroke:var(--hull-edge)" stroke-width="1"/>')
    o.append('<rect x="318" y="111" width="56" height="14" style="fill:var(--solar);stroke:var(--hull-edge)" stroke-width="1"/>')
    o.append('<rect x="282" y="100" width="36" height="36" rx="3" style="fill:var(--hull);stroke:var(--hull-edge)" stroke-width="1.5"/>')
    # sensors' vectors
    o.append(sun(548, 40))
    o.append(arrow(318, 112, 510, 56, 'var(--sun)', 2.6))
    o.append(text(588, 96, 'Sun sensor: <tspan class="sy">ŝ</tspan>', 'tb', 'end', ' style="fill:var(--sun)"'))
    o.append(arrow(318, 122, 452, 128, 'var(--mag)', 2.6))
    o.append(text(460, 152, 'Magnetometer: <tspan class="sy">B̂</tspan>', 'tb', 'start', ' style="fill:var(--mag)"'))
    o.append(arrow(292, 136, 226, 214, 'var(--nad)', 2.6))
    o.append(text(212, 214, 'Horizon sensor: <tspan class="sy">n̂</tspan>', 'tb', 'end', ' style="fill:var(--nad)"'))
    o.append(text(212, 231, '(toward Earth’s center)', 'ts', 'end'))
    # gyro
    o.append('<path d="M262,92 A46,46 0 0 1 338,92" style="stroke:var(--ink);fill:none" stroke-width="1.6"/>')
    o.append('<polygon points="342,97 331,93 339,86" style="fill:var(--ink)"/>')
    o.append(text(300, 60, 'Gyro: rotation rate <tspan class="sy">ω</tspan>', 'tb', 'middle'))
    return svg(600, 250, ''.join(o), 'A spacecraft with three direction sensors pointing to the Sun, along the magnetic field and toward Earth, and a gyro measuring its rotation rate')

# ---------------------------------------------------------------- E1: the filter cycle
def fig_e1_cycle():
    o = []
    for x, title, l1, l2 in ((24, 'Predict', 'Turn the estimate by the gyro rate', 'Uncertainty P grows'), (346, 'Update', 'Compare with the measured direction', 'P shrinks, except along r')):
        o.append(f'<rect x="{x}" y="34" width="230" height="78" rx="8" style="fill:var(--panel);stroke:var(--ink)" stroke-width="1.4"/>')
        o.append(text(x + 14, 58, title, 'tb'))
        o.append(text(x + 14, 80, l1, 'ts'))
        o.append(text(x + 14, 99, l2, 'ts', 'start', ' style="fill:var(--cov)"' if 'grows' in l2 else ' style="fill:var(--good)"'))
    o.append(arrow(258, 56, 342, 56, 'var(--ink)', 1.6, 9))
    o.append(text(300, 48, 'next reading', 'ts', 'middle'))
    o.append('<path d="M461,112 V138 H139 V118" style="stroke:var(--ink);fill:none" stroke-width="1.6"/>')
    o.append('<polygon points="139,113 134,123 144,123" style="fill:var(--ink)"/>')
    o.append(text(300, 132, 'corrected attitude and gyro bias', 'ts', 'middle'))
    o.append(text(24, 20, 'Every second:', 'tm'))
    return svg(600, 150, ''.join(o), 'The Kalman filter cycle: predict with the gyro, then update with the measured direction')

# ---------------------------------------------------------------- E1: what one sensor can and cannot see
def fig_e1_views():
    o = ['<defs>' + ''.join(f'<clipPath id="fv{k}"><rect x="{20 + 195 * k}" y="14" width="170" height="150" rx="6"/></clipPath>' for k in range(3)) + '</defs>']
    for k, (rot, dx, dy, t1, t2, col) in enumerate(((0, 0, 0, 'True attitude', 'Sun at this spot', 'var(--muted)'),
                                                     (40, 0, 0, 'Rolled 40° about the Sun line', 'Same reading: unseen', 'var(--cov)'),
                                                     (0, 34, 16, 'Tilted 10° about another axis', 'Sun moved: detected', 'var(--good)'))):
        x = 20 + 195 * k
        cx, cy = x + 85, 89
        sx, sy = cx + 18 + dx, cy - 22 + dy
        o.append(f'<rect x="{x}" y="14" width="170" height="150" rx="6" style="fill:var(--view);stroke:var(--rule)" stroke-width="1.5"/>')
        g = f'<g clip-path="url(#fv{k})"><g transform="translate({dx},{dy}) rotate({rot} {cx + 18} {cy - 22})">'
        g += f'<circle cx="{cx - 30}" cy="{cy + 170}" r="130" style="fill:var(--earth);stroke:var(--earth-line)" stroke-width="1.2" opacity=".85"/>'
        if k == 0: g += text(cx - 72, cy + 64, 'Earth (not sensed)', 'ts', 'start', ' style="fill:var(--muted)"')
        g += '</g>'
        g += f'<line x1="{cx}" y1="16" x2="{cx}" y2="162" style="stroke:var(--muted)" stroke-dasharray="3 4" opacity=".6"/>'
        g += f'<line x1="{x + 2}" y1="{cy}" x2="{x + 168}" y2="{cy}" style="stroke:var(--muted)" stroke-dasharray="3 4" opacity=".6"/>'
        if k == 2:
            g += f'<circle cx="{cx + 18}" cy="{cy - 22}" r="11" style="fill:none;stroke:var(--muted)" stroke-dasharray="3 3"/>'
        g += sun(sx, sy, 10)
        g += '</g>'
        o.append(g)
        o.append(text(cx, 184, t1, 'tb', 'middle'))
        o.append(text(cx, 203, t2, 'ts', 'middle', f' style="fill:{col}"'))
    return svg(600, 212, ''.join(o), 'Three views through a Sun sensor: rolling about the Sun line leaves the Sun at the same spot, tilting about another axis moves it')

# ---------------------------------------------------------------- E1: how the reference must move
def fig_e1_motion():
    o = []
    titles = ('Sun sensor, any motion', 'Magnetometer, polar orbit', 'Sun + magnetometer')
    results = ('One rotation unseen', 'All three, over an orbit', 'All three, at once')
    rcols = ('var(--cov)', 'var(--good)', 'var(--good)')
    for k in range(3):
        cx, cy, R = 100 + 200 * k, 96, 62
        o.append(text(cx, 20, titles[k], 'tb', 'middle'))
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" style="fill:var(--view);stroke:var(--muted)" stroke-width="1.3"/>')
        o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{R}" ry="17" style="fill:none;stroke:var(--muted)" stroke-dasharray="3 4" opacity=".7"/>')
        if k in (0, 2):
            px, py = cx + 30, cy - 38
            o.append(arrow(cx, cy, px, py, 'var(--sun)', 1.6, 8))
            for j in range(5):
                o.append(f'<circle cx="{px + 0.6 * j}" cy="{py - 0.4 * j}" r="4.2" style="fill:var(--sun)" opacity=".9"/>')
        if k == 1:
            for j in range(26):
                t = 2 * math.pi * j / 26
                x = cx + 44 * math.sin(t)
                y = cy - 4 + 40 * math.cos(t) * 0.92 - 10 * math.sin(2 * t)
                o.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="3.4" style="fill:var(--mag)" opacity=".9"/>')
        if k == 2:
            o.append(arrow(cx, cy, cx - 40, cy + 26, 'var(--mag)', 1.6, 8))
            o.append(f'<circle cx="{cx - 40}" cy="{cy + 26}" r="4.2" style="fill:var(--mag)"/>')
        # error ellipse below
        ey = 188
        if k == 0:
            o.append(f'<ellipse cx="{cx}" cy="{ey}" rx="52" ry="7" transform="rotate(-38 {cx} {ey})" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".3"/>')
        else:
            o.append(f'<circle cx="{cx}" cy="{ey}" r="{8 if k == 1 else 6}" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".3"/>')
        o.append(text(cx, 236, results[k], 'tb', 'middle', f' style="fill:{rcols[k]}"'))
    o.append(text(8, 170, 'error', 'ts'))
    o.append(text(8, 186, 'ellipsoid', 'ts'))
    return svg(600, 244, ''.join(o), 'Directions measured over time, drawn on a sphere of inertial directions, and the error ellipsoid that results: a fixed Sun direction leaves a long cigar; a sweeping field direction or two directions at once give a small round ellipsoid')

FIGS = {'BELL': fig_bell, 'E1_SETUP': fig_e1_setup, 'E1_CYCLE': fig_e1_cycle, 'E1_VIEWS': fig_e1_views, 'E1_MOTION': fig_e1_motion}


# ================================================================ common concepts page
def fig_c_cycle():
    o = []
    for x, title, l1, l2, l3, good in ((24, 'Predict', 'The model carries the estimate forward', 'x̂⁻ = Φ x̂,  P⁻ = Φ P Φᵀ + Q', 'Uncertainty grows', False),
                                       (330, 'Update', 'Blend in the measurement z', 'x̂ = x̂⁻ + K (z − H x̂⁻)', 'Uncertainty shrinks where H sees', True)):
        o.append(f'<rect x="{x}" y="34" width="246" height="98" rx="8" style="fill:var(--panel);stroke:var(--ink)" stroke-width="1.4"/>')
        o.append(text(x + 14, 58, title, 'tb'))
        o.append(text(x + 14, 79, l1, 'ts'))
        o.append(text(x + 14, 100, l2, 'ts', 'start', ' style="font-family:var(--f-math);font-style:italic;font-size:15px"'))
        o.append(text(x + 14, 121, l3, 'ts', 'start', ' style="fill:var(--good)"' if good else ' style="fill:var(--cov)"'))
    o.append(arrow(270, 56, 326, 56, 'var(--ink)', 1.6, 9))
    o.append(text(298, 48, 'z', 'ts', 'middle', ' style="font-family:var(--f-math);font-style:italic;font-size:16px"'))
    o.append('<path d="M453,132 V156 H147 V138" style="stroke:var(--ink);fill:none" stroke-width="1.6"/>')
    o.append('<polygon points="147,133 142,143 152,143" style="fill:var(--ink)"/>')
    o.append(text(300, 150, 'next time step', 'ts', 'middle'))
    o.append(text(24, 20, 'Each time step:', 'tm'))
    return svg(600, 166, ''.join(o), 'The Kalman filter loop: predict with the model, then update with the measurement, then repeat')


def fig_c_obs():
    o = []
    titles = ('Before any measurement', 'Measure x, again and again', 'Measure x, then along a diagonal')
    res = (('σ the same in x and y', 'var(--muted)'), ('y never learned: unobservable', 'var(--cov)'), ('Both learned', 'var(--good)'))
    for k in range(3):
        cx, cy = 100 + 200 * k, 112
        o.append(text(cx, 22, titles[k], 'tb', 'middle'))
        o.append(f'<line x1="{cx - 80}" y1="{cy}" x2="{cx + 80}" y2="{cy}" style="stroke:var(--muted)" stroke-width="1"/>')
        o.append(f'<line x1="{cx}" y1="{cy + 66}" x2="{cx}" y2="{cy - 66}" style="stroke:var(--muted)" stroke-width="1"/>')
        o.append(text(cx + 84, cy + 5, 'x', 'ts', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
        o.append(text(cx + 5, cy - 58, 'y', 'ts', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
        if k == 0:
            o.append(f'<circle cx="{cx}" cy="{cy}" r="50" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".18" stroke-width="1.6"/>')
        if k == 1:
            o.append(f'<circle cx="{cx}" cy="{cy}" r="50" style="fill:none;stroke:var(--muted)" stroke-dasharray="3 4"/>')
            o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="9" ry="50" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".18" stroke-width="1.6"/>')
            o.append(arrow(cx - 74, cy + 34, cx - 30, cy + 34, 'var(--mag)', 2.2, 9))
        if k == 2:
            o.append(f'<circle cx="{cx}" cy="{cy}" r="50" style="fill:none;stroke:var(--muted)" stroke-dasharray="3 4"/>')
            o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="8" ry="13" transform="rotate(-20 {cx} {cy})" style="fill:var(--cov);stroke:var(--cov)" fill-opacity=".18" stroke-width="1.6"/>')
            o.append(arrow(cx - 74, cy + 34, cx - 30, cy + 34, 'var(--mag)', 2.2, 9))
            o.append(arrow(cx - 70, cy - 24, cx - 36, cy - 58, 'var(--mag)', 2.2, 9))
        o.append(text(cx, 206, res[k][0], 'tb', 'middle', f' style="fill:{res[k][1]}"'))
    return svg(600, 218, ''.join(o), 'Error ellipses of a 2D position: a round prior; measuring only x shrinks it to a tall thin ellipse; adding a diagonal measurement shrinks it in both directions')


def fig_c_noise():
    rnd = random.Random(11)
    o = []
    n, x0, x1 = 240, 262, 588
    ts = [x0 + (x1 - x0) * i / (n - 1) for i in range(n)]
    rows = (('White noise', 'σ stays the same', 54), ('Random walk', 'its running sum: σ grows like √t', 144), ('Constant bias', 'its running sum: grows like t', 234))
    for title, sub, yc in rows:
        o.append(text(16, yc - 4, title, 'tb'))
        o.append(text(16, yc + 15, sub, 'ts', 'start', ' style="fill:var(--muted)"'))
        o.append(f'<line x1="{x0}" y1="{yc}" x2="{x1}" y2="{yc}" style="stroke:var(--muted)" stroke-dasharray="3 4"/>')
    # white noise
    yc = 54
    o.append(f'<path d="M{x0},{yc - 12} H{x1} M{x0},{yc + 12} H{x1}" style="stroke:var(--cov)" stroke-width="1.2" opacity=".8"/>')
    o.append('<path d="M' + ' L'.join(f'{f(t)},{f(yc - 12 * rnd.gauss(0, 1))}' for t in ts) + '" style="stroke:var(--ink);fill:none" stroke-width="1"/>')
    # random walks
    yc, k = 144, 0.95
    env_u = ' L'.join(f'{f(t)},{f(yc - k * math.sqrt(i) * 1.6)}' for i, t in enumerate(ts))
    env_d = ' L'.join(f'{f(t)},{f(yc + k * math.sqrt(i) * 1.6)}' for i, t in enumerate(ts))
    o.append(f'<path d="M{env_u}" style="stroke:var(--cov);fill:none" stroke-width="1.2"/><path d="M{env_d}" style="stroke:var(--cov);fill:none" stroke-width="1.2"/>')
    for j in range(5):
        s, pts = 0.0, []
        for i, t in enumerate(ts):
            pts.append(f'{f(t)},{f(yc - max(-40, min(40, k * s)))}'); s += rnd.gauss(0, 1.6)
        o.append('<path d="M' + ' L'.join(pts) + f'" style="stroke:var(--ink);fill:none" stroke-width="1" opacity="{0.95 if j == 0 else 0.45}"/>')
    # biases
    yc = 234
    o.append(f'<path d="M{x0},{yc} L{x1},{yc - 30} M{x0},{yc} L{x1},{yc + 30}" style="stroke:var(--cov);fill:none" stroke-width="1.2"/>')
    for j in range(5):
        b = rnd.gauss(0, 1)
        o.append(f'<line x1="{x0}" y1="{yc}" x2="{x1}" y2="{f(yc - max(-40, min(40, 30 * b)))}" style="stroke:var(--ink)" stroke-width="1" opacity="{0.95 if j == 0 else 0.45}"/>')
    o.append(text(x1, 272, 'time →', 'tm', 'end'))
    o.append(text(x1, 20, '±1σ', 'ts', 'end', ' style="fill:var(--cov)"'))
    return svg(600, 280, ''.join(o), 'Three noise models: white noise with constant spread, its running sum (a random walk) whose spread grows like the square root of time, and integrated constant biases that grow linearly')


def fig_c_mc():
    rnd = random.Random(5)
    q, r, P0, N, runs = 1.0, 16.0, 100.0, 120, 20
    paths, sig = [], []
    for j in range(runs):
        x = rnd.gauss(0, math.sqrt(P0)); xh, P = 0.0, P0; e = []
        for k in range(N):
            x += rnd.gauss(0, math.sqrt(q)); P += q
            z = x + rnd.gauss(0, math.sqrt(r)); K = P / (P + r); xh += K * (z - xh); P *= (1 - K)
            e.append(xh - x)
            if j == 0: sig.append(math.sqrt(P))
        paths.append(e)
    x0, x1, yc, sc = 60, 586, 112, 8.0
    ts = [x0 + (x1 - x0) * i / (N - 1) for i in range(N)]
    o = ['<defs><clipPath id="mcclip"><rect x="60" y="12" width="530" height="200"/></clipPath></defs><g clip-path="url(#mcclip)">']
    up = ' L'.join(f'{f(t)},{f(yc - 3 * s * sc)}' for t, s in zip(ts, sig))
    dn = ' L'.join(f'{f(t)},{f(yc + 3 * s * sc)}' for t, s in reversed(list(zip(ts, sig))))
    o.append(f'<path d="M{up} L{dn} Z" style="fill:var(--cov)" fill-opacity=".12"/>')
    for p in paths:
        o.append('<path d="M' + ' L'.join(f'{f(t)},{f(yc - e * sc)}' for t, e in zip(ts, p)) + '" style="stroke:var(--ink);fill:none" stroke-width="1" opacity=".45"/>')
    o.append('<path d="M' + up + '" style="stroke:var(--cov);fill:none" stroke-width="1.6"/>')
    o.append('<path d="M' + ' L'.join(f'{f(t)},{f(yc + 3 * s * sc)}' for t, s in zip(ts, sig)) + '" style="stroke:var(--cov);fill:none" stroke-width="1.6"/></g>')
    o.append(f'<line x1="{x0}" y1="{yc}" x2="{x1}" y2="{yc}" style="stroke:var(--muted)" stroke-dasharray="3 4"/>')
    o.append(f'<line x1="{x0}" y1="14" x2="{x0}" y2="210" style="stroke:var(--muted)"/>')
    o.append(text(x0 - 8, yc + 4, '0', 'tm', 'end'))
    o.append(text(x0 - 8, 30, 'error', 'tm', 'end'))
    o.append(text(x1, 226, 'time step →', 'tm', 'end'))
    o.append(text(x1, yc - 3 * sig[-1] * sc - 8, 'filter ±3σ', 'ts', 'end', ' style="fill:var(--cov)"'))
    return svg(600, 234, ''.join(o), 'Twenty Monte Carlo runs of the same filter, each with its own random noise: the errors spread out inside the filter plus or minus three sigma band')


FIGS.update({'C_CYCLE': fig_c_cycle, 'C_OBS': fig_c_obs, 'C_NOISE': fig_c_noise, 'C_MC': fig_c_mc})


# ================================================================ E8: mass properties
def _euler_rates(I, w0, tau, T, dt=2.0):
    """RK4 for I w' + w x (I w) = tau, diagonal I; returns samples of w (rad/s)."""
    def f(w):
        Iw = [I[i] * w[i] for i in range(3)]
        c = [w[1] * Iw[2] - w[2] * Iw[1], w[2] * Iw[0] - w[0] * Iw[2], w[0] * Iw[1] - w[1] * Iw[0]]
        return [(tau[i] - c[i]) / I[i] for i in range(3)]
    w, out = list(w0), [list(w0)]
    for _ in range(int(T / dt)):
        k1 = f(w); k2 = f([w[i] + dt / 2 * k1[i] for i in range(3)]); k3 = f([w[i] + dt / 2 * k2[i] for i in range(3)]); k4 = f([w[i] + dt * k3[i] for i in range(3)])
        w = [w[i] + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(3)]
        out.append(list(w))
    return out


def fig_e8_setup():
    o = []
    cx, cy = 250, 132
    # body and solar panel
    o.append(f'<rect x="{cx - 42}" y="{cy - 42}" width="84" height="84" rx="4" style="fill:var(--hull);stroke:var(--hull-edge)" stroke-width="1.5"/>')
    o.append(f'<rect x="{cx + 42}" y="{cy - 10}" width="90" height="20" style="fill:var(--hull-edge)" opacity=".75"/>')
    # wheel inside the body
    o.append(f'<ellipse cx="{cx - 8}" cy="{cy + 8}" rx="20" ry="8" style="fill:var(--panel);stroke:var(--ink)" stroke-width="1.4"/>')
    o.append(f'<line x1="{cx - 8}" y1="{cy + 8}" x2="{cx - 8}" y2="{cy - 22}" style="stroke:var(--ink)" stroke-width="1.4"/>')
    # body axes
    o.append(arrow(cx, cy, cx + 168, cy + 42, 'var(--c1)', 2.2, 9)); o.append(text(cx + 172, cy + 58, 'b̂₁', 'tb', 'start', ' style="fill:var(--c1);font-family:var(--f-math);font-style:italic"'))
    o.append(arrow(cx, cy, cx - 120, cy + 64, 'var(--c2)', 2.2, 9)); o.append(text(cx - 134, cy + 82, 'b̂₂', 'tb', 'start', ' style="fill:var(--c2);font-family:var(--f-math);font-style:italic"'))
    o.append(arrow(cx, cy, cx, cy - 112, 'var(--c3)', 2.2, 9)); o.append(text(cx + 8, cy - 104, 'b̂₃', 'tb', 'start', ' style="fill:var(--c3);font-family:var(--f-math);font-style:italic"'))
    # rate vector and torque
    o.append(arrow(cx, cy, cx + 92, cy - 96, 'var(--rate)', 2.6, 10)); o.append(text(cx + 98, cy - 96, 'rate ω (gyro)', 'tb', 'start', ' style="fill:var(--rate)"'))
    o.append(f'<path d="M{cx + 120},{cy + 2} A 22 44 0 1 1 {cx + 132},{cy + 64}" style="stroke:var(--torque);fill:none" stroke-width="2.4"/>')
    o.append(f'<polygon points="{cx + 140},{cy + 70} {cx + 126},{cy + 70} {cx + 133},{cy + 58}" style="fill:var(--torque)"/>')
    o.append(text(cx + 182, cy + 6, 'known torque τ', 'tb', 'start', ' style="fill:var(--torque)"'))
    o.append(text(cx + 182, cy + 24, '(thrusters)', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(cx - 64, cy - 66, 'unknown inertia I', 'tb', 'end'))
    o.append(text(cx - 64, cy - 48, '(what the filter estimates)', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(cx, cy + 62, 'reaction wheel (inside)', 'ts', 'middle'))
    return svg(600, 250, ''.join(o), 'A spacecraft with body axes, its rotation rate vector measured by a gyro, a known thruster torque, and a reaction wheel inside')


def fig_e8_scale():
    o = []
    D = math.pi / 180
    I = [120, 100, 80]
    w0 = [2 * D, 1.5 * D, -1.5 * D]
    a = _euler_rates(I, w0, [0, 0, 0], 300)
    b = _euler_rates([2 * v for v in I], w0, [0, 0, 0], 300)
    titles = ('Same shape, twice the size', 'No torque: identical rates', 'Known torque: different rates')
    for k, t in enumerate(titles):
        o.append(text(100 + 200 * k, 22, t, 'tb', 'middle'))
    # (a) two inertia ellipses (semi-axes ∝ 1/√I)
    for s, dash, lab, ly in ((1.0, None, 'I', 0), (1 / math.sqrt(2), '5 4', '2 I', 0)):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        o.append(f'<ellipse cx="100" cy="116" rx="{f(78 * s)}" ry="{f(50 * s)}" transform="rotate(-18 100 116)" style="fill:var(--est);stroke:var(--est)" fill-opacity="{0.12 if s == 1 else 0.2}" stroke-width="1.8"{d}/>')
    o.append(text(176, 92, 'I', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(118, 128, '2I', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(100, 196, 'inertia ellipsoids', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # (b) rates for I (solid) and 2I (dashed): the same curves
    x0, x1, yc = 216, 386, 112
    sc = 34 / (2.6 * D)
    for comp, col in ((0, 'var(--c1)'), (1, 'var(--c2)'), (2, 'var(--c3)')):
        for arr, dash, wdt in ((a, None, 2.6), (b, '5 4', 1.4)):
            pts = ' L'.join(f'{f(x0 + (x1 - x0) * i / (len(arr) - 1))},{f(yc - sc * arr[i][comp])}' for i in range(len(arr)))
            d = f' stroke-dasharray="{dash}"' if dash else ''
            o.append(f'<path d="M{pts}" style="stroke:{"var(--ink)" if dash else col};fill:none" stroke-width="{wdt}"{d} opacity="{0.9 if dash else 0.75}"/>')
    o.append(f'<line x1="{x0}" y1="{yc}" x2="{x1}" y2="{yc}" style="stroke:var(--muted)" stroke-dasharray="3 4"/>')
    o.append(text(301, 178, 'solid: I · dashed: 2I', 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(text(301, 196, 'ω₁, ω₂, ω₃ over 5 minutes', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # (c) from rest, torque about b1: ω1 = τ t / I11
    x0, x1, y0 = 420, 580, 160
    o.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y0}" style="stroke:var(--muted)"/><line x1="{x0}" y1="{y0}" x2="{x0}" y2="44" style="stroke:var(--muted)"/>')
    o.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="56" style="stroke:var(--c1)" stroke-width="2.6"/>')
    o.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="108" style="stroke:var(--ink)" stroke-width="1.6" stroke-dasharray="5 4"/>')
    o.append(text(x1 - 4, 74, 'I', 'tb', 'end', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(x1 - 4, 126, '2I', 'tb', 'end', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(x0 + 4, 52, 'ω₁', 'ts', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(500, 178, 'ω̇ = I⁻¹ τ: half as fast', 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(text(500, 196, 'time from rest →', 'ts', 'middle', ' style="fill:var(--muted)"'))
    return svg(600, 206, ''.join(o), 'Left: inertia ellipsoids of I and 2I, the same shape at two sizes. Middle: with no torque, the body rates for I and 2I are identical. Right: with a known torque from rest, the larger inertia spins up half as fast')


FIGS.update({'E8_SETUP': fig_e8_setup, 'E8_SCALE': fig_e8_scale})


# ================================================================ E2: GPS/INS heading
def _box(x, y, w, h, title, lines, col='var(--ink)'):
    o = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="7" style="fill:var(--panel);stroke:{col}" stroke-width="1.5"/>', text(x + 12, y + 22, title, 'tb')]
    for i, l in enumerate(lines):
        o.append(text(x + 12, y + 42 + 18 * i, l, 'ts', 'start', ' style="fill:var(--muted)"'))
    return ''.join(o)


def fig_e2_setup():
    o = []
    o.append(_box(16, 30, 150, 74, 'IMU', ['gyros: rate ω', 'accelerometers: f']))
    o.append(_box(220, 30, 170, 74, 'INS', ['integrates ω and f into', 'attitude, velocity, position']))
    o.append(_box(16, 150, 150, 74, 'GPS receiver', ['position, velocity', '(no attitude)'], 'var(--gps)'))
    o.append(_box(220, 150, 170, 74, 'Kalman filter (15 states)', ['compares INS with GPS,', 'estimates the INS errors'], 'var(--est)'))
    o.append(arrow(166, 67, 216, 67, 'var(--ink)', 1.6, 9))
    o.append(arrow(166, 187, 216, 187, 'var(--gps)', 1.6, 9))
    o.append(arrow(305, 104, 305, 146, 'var(--ink)', 1.6, 9))
    o.append(text(312, 130, 'INS solution', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append('<path d="M390,187 H430 V67 H396" style="stroke:var(--est);fill:none" stroke-width="1.6"/>')
    o.append('<polygon points="391,67 400,62 400,72" style="fill:var(--est)"/>')
    o.append(text(438, 112, 'corrections:', 'ts', 'start', ' style="fill:var(--est)"'))
    o.append(text(438, 130, 'attitude (incl. heading),', 'ts', 'start', ' style="fill:var(--est)"'))
    o.append(text(438, 148, 'velocity, position,', 'ts', 'start', ' style="fill:var(--est)"'))
    o.append(text(438, 166, 'gyro and accel biases', 'ts', 'start', ' style="fill:var(--est)"'))
    return svg(600, 240, ''.join(o), 'A GPS-aided inertial navigation system: the IMU feeds the INS, and a Kalman filter compares the INS solution with GPS position and velocity and corrects the INS, including its heading')


def _plane(cx, cy, ang, col, dash=False, s=1.0):
    """Top-view aircraft glyph pointing along ang (radians, 0 = east, measured counterclockwise on screen)."""
    pts = [(26, 0), (-16, -14), (-8, 0), (-16, 14)]
    ca, sa = math.cos(ang), math.sin(ang)
    p = ' '.join(f'{f(cx + s * (x * ca + y * sa))},{f(cy + s * (-x * sa + y * ca))}' for x, y in pts)
    d = ' stroke-dasharray="4 3"' if dash else ''
    return f'<polygon points="{p}" style="fill:{col};stroke:{col}" fill-opacity="{0.15 if dash else 0.55}" stroke-width="1.6"{d}/>'


def fig_e2_key():
    o = []
    psi = math.radians(14)
    # (a) straight and level
    o.append(text(150, 22, 'Straight and level: heading error hidden', 'tb', 'middle'))
    cx, cy = 120, 120
    o.append(_plane(cx, cy, 0, 'var(--ink)'))
    o.append(_plane(cx, cy, psi, 'var(--est)', True))
    o.append(arrow(cx + 34, cy, cx + 120, cy, 'var(--gps)', 2.4, 9))
    o.append(text(cx + 124, cy + 5, 'v', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic;fill:var(--gps)"'))
    o.append(f'<circle cx="{cx - 60}" cy="{cy}" r="9" style="fill:none;stroke:var(--force)" stroke-width="1.6"/><circle cx="{cx - 60}" cy="{cy}" r="2.6" style="fill:var(--force)"/>')
    o.append(text(cx - 60, cy + 30, 'f: straight up', 'ts', 'middle', ' style="fill:var(--force)"'))
    o.append(text(150, 198, 'The INS heading (dashed) is off by ψ, but no', 'ts', 'middle'))
    o.append(text(150, 216, 'horizontal force means no velocity error:', 'ts', 'middle'))
    o.append(text(150, 234, 'GPS velocity agrees with the INS.', 'ts', 'middle', ' style="fill:var(--cov)"'))
    # (b) turn
    o.append(text(450, 22, 'In a turn: heading error becomes velocity error', 'tb', 'middle'))
    cx, cy = 390, 172
    o.append(_plane(cx, cy, 0, 'var(--ink)'))
    o.append(_plane(cx, cy, psi, 'var(--est)', True))
    o.append(arrow(cx, cy - 4, cx, cy - 84, 'var(--force)', 2.6, 10))
    tx, ty = cx - 80 * math.sin(psi), cy - 4 - 80 * math.cos(psi)
    o.append(arrow(cx, cy - 4, tx, ty, 'var(--est)', 2.0, 9, '5 4'))
    o.append(text(cx + 8, cy - 62, 'true a', 'ts', 'start', ' style="fill:var(--force)"'))
    o.append(text(cx + 8, cy - 46, '(toward the turn)', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(tx - 6, ty + 2, 'INS thinks', 'ts', 'end', ' style="fill:var(--est)"'))
    o.append(arrow(cx, cy - 88, tx - 1, ty + 3, 'var(--cov)', 2.0, 8))
    o.append(text(cx - 8, cy - 98, 'δv̇ = a ψ', 'tb', 'middle', ' style="fill:var(--cov);font-family:var(--f-math);font-style:italic"'))
    o.append(text(450, 216, 'The INS resolves the turn’s force in the wrong', 'ts', 'middle'))
    o.append(text(450, 234, 'direction; GPS velocity sees the difference.', 'ts', 'middle', ' style="fill:var(--good)"'))
    o.append('<line x1="300" y1="34" x2="300" y2="240" style="stroke:var(--rule)"/>')
    o.append(text(16, 46, 'N ↑', 'ts', 'start', ' style="fill:var(--muted)"'))
    return svg(600, 246, ''.join(o), 'Top view. Straight and level, a heading error changes nothing GPS can see. In a turn, the INS resolves the horizontal force in the wrong direction, which builds a velocity error perpendicular to the force')


FIGS.update({'E2_SETUP': fig_e2_setup, 'E2_KEY': fig_e2_key})


# ================================================================ E6: angles-only navigation
def _sat(cx, cy, s=1.0):
    return (f'<rect x="{f(cx - 9 * s)}" y="{f(cy - 9 * s)}" width="{f(18 * s)}" height="{f(18 * s)}" rx="2" style="fill:var(--hull);stroke:var(--hull-edge)" stroke-width="1.2"/>'
            f'<rect x="{f(cx - 34 * s)}" y="{f(cy - 4 * s)}" width="{f(24 * s)}" height="{f(8 * s)}" style="fill:var(--hull-edge)" opacity=".7"/>'
            f'<rect x="{f(cx + 10 * s)}" y="{f(cy - 4 * s)}" width="{f(24 * s)}" height="{f(8 * s)}" style="fill:var(--hull-edge)" opacity=".7"/>')


def fig_e6_setup():
    o = []
    o.append('<path d="M0,246 Q300,218 600,246 V256 H0 Z" style="fill:var(--ground);stroke:var(--grid)" stroke-width="1.2"/>')
    o.append(text(20, 252, 'Earth', 'ts', 'start', ' style="fill:var(--muted)"'))
    tx, ty = 400, 100
    o.append(_sat(tx, ty, 1.2))
    o.append(text(tx + 44, ty + 5, 'target', 'tb', 'start'))
    o.append(arrow(tx, ty, tx, ty - 66, 'var(--c1)', 1.8, 8)); o.append(text(tx + 6, ty - 60, 'R (radial, up)', 'ts', 'start', ' style="fill:var(--c1)"'))
    o.append(arrow(tx, ty, tx - 74, ty, 'var(--c2)', 1.8, 8)); o.append(text(tx - 78, ty - 8, 'I (in-track)', 'ts', 'end', ' style="fill:var(--c2)"'))
    o.append(f'<circle cx="{tx}" cy="{ty}" r="5" style="fill:none;stroke:var(--c3)" stroke-width="1.6"/><circle cx="{tx}" cy="{ty}" r="1.6" style="fill:var(--c3)"/>')
    o.append(text(tx + 10, ty + 34, 'C (out of page)', 'ts', 'start', ' style="fill:var(--c3)"'))
    cx, cy = 130, 190
    o.append(_sat(cx, cy, 0.9))
    o.append(text(cx, cy + 30, 'chaser with camera', 'tb', 'middle'))
    o.append(f'<line x1="{cx + 12}" y1="{cy - 4}" x2="{tx - 14}" y2="{ty + 5}" style="stroke:var(--los)" stroke-width="2" stroke-dasharray="6 4"/>')
    o.append(text(214, 136, 'line of sight: measured', 'ts', 'middle', ' style="fill:var(--los)"'))
    o.append(text(300, 182, 'range ρ: not measured', 'ts', 'middle', ' style="fill:var(--cov)"'))
    o.append(text(584, 40, 'target frame (RIC)', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(584, 58, 'turns once per orbit', 'ts', 'end', ' style="fill:var(--muted)"'))
    return svg(600, 256, ''.join(o), 'A chaser spacecraft with a camera a few kilometers from a target: the camera measures the direction of the line of sight, not the range. Axes R radial, I in-track and C cross-track are centred on the target')


def fig_e6_key():
    o = []
    th = math.radians(205)
    o.append(text(150, 22, 'No burn: every ghost shares the bearings', 'tb', 'middle'))
    tx, ty = 150, 124
    ks = ((0.6, 'var(--ghost)', '×0.6'), (1.0, 'var(--ink)', 'truth'), (1.45, 'var(--ghost)', '×1.45'))
    for k, col, lab in ks:
        dash = '' if k == 1 else ' stroke-dasharray="5 4"'
        o.append(f'<ellipse cx="{tx}" cy="{ty}" rx="{f(90 * k)}" ry="{f(45 * k)}" style="fill:none;stroke:{col}" stroke-width="{1.8 if k == 1 else 1.2}"{dash}/>')
    pts = [(tx + 90 * k * math.cos(th), ty - 45 * k * math.sin(th)) for k, _, _ in ks]
    o.append(f'<line x1="{tx}" y1="{ty}" x2="{f(pts[-1][0] - 20)}" y2="{f(pts[-1][1] + 20 * (pts[-1][1] - ty) / (pts[-1][0] - tx))}" style="stroke:var(--los)" stroke-width="1.6"/>')
    for (x, y), (k, col, lab) in zip(pts, ks):
        o.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" style="fill:{col}"/>')
        o.append(text(x - 2, y + 20, lab, 'ts', 'middle', f' style="fill:{col}"'))
    o.append(_sat(tx, ty, 0.6))
    o.append(text(150, 214, 'Scaled copies of the orbit sit on the same ray:', 'ts', 'middle'))
    o.append(text(150, 232, 'the camera sees the target in the same direction.', 'ts', 'middle', ' style="fill:var(--cov)"'))
    # (b) a burn adds the same Δv to every ghost
    o.append(text(450, 22, 'A burn: the ghosts leave the line', 'tb', 'middle'))
    tx, ty = 540, 120
    o.append(_sat(tx, ty, 0.6))
    base = [(tx - 90 * k, ty + 34 * k) for k in (0.6, 1.0, 1.45)]
    d = (18, -62)
    for (x, y), (k, col, lab) in zip(base, ks):
        o.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4" style="fill:{col}" opacity=".35"/>')
        nx, ny = x + d[0], y + d[1]
        o.append(arrow(x, y, nx, ny, 'var(--burn)', 1.8, 8))
        o.append(f'<circle cx="{f(nx)}" cy="{f(ny)}" r="5" style="fill:{col}"/>')
        o.append(f'<line x1="{tx}" y1="{ty}" x2="{f(nx)}" y2="{f(ny)}" style="stroke:{col}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".8"/>')
    o.append(f'<line x1="{tx}" y1="{ty}" x2="{f(base[-1][0] - 14)}" y2="{f(base[-1][1] + 5)}" style="stroke:var(--los)" stroke-width="1.2" opacity=".45"/>')
    o.append(text(350, 186, 'same Δv for all', 'ts', 'start', ' style="fill:var(--burn)"'))
    o.append(text(450, 214, 'The same push moves each copy differently relative', 'ts', 'middle'))
    o.append(text(450, 232, 'to its range, so the bearings now disagree.', 'ts', 'middle', ' style="fill:var(--good)"'))
    o.append('<line x1="300" y1="34" x2="300" y2="236" style="stroke:var(--rule)"/>')
    return svg(600, 244, ''.join(o), 'Left: a chaser on a football orbit around the target, and copies of that orbit scaled by 0.6 and 1.45; all three chasers lie on one ray from the target, so their bearings match. Right: after the same burn on each, the three points no longer line up')


FIGS.update({'E6_SETUP': fig_e6_setup, 'E6_KEY': fig_e6_key})


# ================================================================ E9: terrain navigation
def fig_e9_setup():
    o = []
    xs = [10 + i * 4 for i in range(146)]
    def T(x):
        return 196 - 34 * math.exp(-((x - 330) / 42) ** 2) - 10 * math.sin(x / 23) - 6 * math.sin(x / 9.0 + 1)
    ground = ' L'.join(f'{x},{f(T(x))}' for x in xs)
    o.append(f'<path d="M10,240 L{ground} L590,240 Z" style="fill:var(--ground);stroke:var(--grid)" stroke-width="1.4"/>')
    mp = ' L'.join(f'{x},{f(T(x) + 2.5 * math.sin(x / 3.1))}' for x in xs)
    o.append(f'<path d="M{mp}" style="stroke:var(--est);fill:none" stroke-width="1.2" stroke-dasharray="4 3"/>')
    o.append(text(584, 232, 'stored map T(x, y)', 'ts', 'end', ' style="fill:var(--est)"'))
    zA = 64
    o.append(f'<line x1="10" y1="{zA}" x2="590" y2="{zA}" style="stroke:var(--muted)" stroke-dasharray="2 5"/>')
    ax = 300
    pts = [(ax + 30, zA), (ax - 16, zA - 10), (ax - 10, zA), (ax - 16, zA + 10)]
    o.append('<polygon points="' + ' '.join(f'{f(x)},{f(y)}' for x, y in pts) + '" style="fill:var(--hull);stroke:var(--hull-edge)" stroke-width="1.4"/>')
    o.append(arrow(ax + 60, zA, ax + 120, zA, 'var(--ink)', 1.6, 8))
    o.append(text(ax + 126, zA + 5, '250 m/s', 'ts', 'start'))
    o.append(f'<line x1="{ax}" y1="{zA + 10}" x2="{ax}" y2="{f(T(ax))}" style="stroke:var(--beam)" stroke-width="2.4"/>')
    o.append(text(ax + 8, (zA + T(ax)) / 2 + 4, 'radar altimeter: h', 'tb', 'start', ' style="fill:var(--beam)"'))
    o.append(arrow(40, 236, 40, zA + 3, 'var(--c1)', 1.4, 7))
    o.append(text(48, zA + 18, 'altitude z', 'ts', 'start', ' style="fill:var(--c1)"'))
    o.append(text(ax - 30, zA - 18, 'INS: position, drifting', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(16, 22, 'Side view', 'ts', 'start', ' style="fill:var(--muted)"'))
    return svg(600, 246, ''.join(o), 'Side view: an aircraft at constant altitude above rough terrain; a radar altimeter measures the height above the ground, which is compared with a stored terrain map')


def fig_e9_key():
    o = []
    titles = ('Flat plain', 'Crossing a ridge', 'Rough hills')
    res = (('no horizontal information', 'var(--cov)'), ('fixes only across the ridge', 'var(--accent)'), ('several valleys may fit', 'var(--cov)'))
    for k in range(3):
        x0, cx, cy = 10 + 196 * k, 105 + 196 * k, 118
        o.append(f'<rect x="{x0}" y="34" width="186" height="168" rx="6" style="fill:var(--ground);stroke:var(--grid)"/>')
        o.append(text(cx, 22, titles[k], 'tb', 'middle'))
        o.append(text(cx, 222, res[k][0], 'tb', 'middle', f' style="fill:{res[k][1]}"'))
    # flat: a circle that only grows
    cx, cy = 105, 118
    o.append(f'<circle cx="{cx}" cy="{cy}" r="34" style="fill:none;stroke:var(--est)" stroke-dasharray="4 3"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="52" style="fill:var(--est);stroke:var(--est)" fill-opacity=".12" stroke-width="1.6"/>')
    o.append(text(cx, 192, 'σ grows with the INS drift', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # ridge: a N–S stripe, thin ellipse, gradient arrow
    cx = 301
    o.append(f'<defs><linearGradient id="rdg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" style="stop-color:var(--grid)" stop-opacity="0"/><stop offset=".5" style="stop-color:var(--grid)" stop-opacity="1"/><stop offset="1" style="stop-color:var(--grid)" stop-opacity="0"/></linearGradient></defs>')
    o.append(f'<rect x="{cx - 34}" y="35" width="68" height="166" style="fill:url(#rdg)"/>')
    o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="7" ry="52" style="fill:var(--est);stroke:var(--est)" fill-opacity=".14" stroke-width="1.6"/>')
    o.append(arrow(cx - 70, cy + 40, cx - 20, cy + 40, 'var(--grad)', 2.2, 8))
    o.append(text(cx - 74, cy + 30, 'slope', 'ts', 'start', ' style="fill:var(--grad)"'))
    o.append(text(cx, 192, 'ridge runs north–south', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # hills: blobs, particle clusters, EKF ellipse on a wrong match
    cx = 497
    rnd = random.Random(3)
    for (bx, by, r) in ((cx - 50, 70, 22), (cx + 40, 84, 26), (cx - 20, 150, 28), (cx + 52, 160, 18), (cx + 4, 108, 12)):
        o.append(f'<circle cx="{bx}" cy="{by}" r="{r}" style="fill:var(--grid)" opacity=".55"/>')
    for (mx, my, n) in ((cx - 30, 118, 34), (cx + 30, 132, 18)):
        for _ in range(n):
            o.append(f'<circle cx="{f(mx + rnd.gauss(0, 7))}" cy="{f(my + rnd.gauss(0, 7))}" r="1.8" style="fill:var(--pf)"/>')
    o.append(f'<ellipse cx="{cx + 30}" cy="132" rx="9" ry="7" style="fill:none;stroke:var(--est)" stroke-width="1.8"/>')
    o.append(f'<circle cx="{cx - 30}" cy="118" r="3.5" style="fill:var(--ink)"/>')
    o.append(text(cx - 30, 100, 'truth', 'ts', 'middle'))
    o.append(text(cx + 46, 152, 'EKF', 'ts', 'start', ' style="fill:var(--est)"'))
    o.append(text(cx, 192, 'particles keep both matches', 'ts', 'middle', ' style="fill:var(--pf)"'))
    return svg(600, 232, ''.join(o), 'Top view of the horizontal position uncertainty. Flat plain: the uncertainty circle only grows. Ridge: the ellipse collapses across the ridge only. Rough hills with a poor start: the particles hold two candidate matches while the EKF commits to the wrong one')


FIGS.update({'E9_SETUP': fig_e9_setup, 'E9_KEY': fig_e9_key})


# ================================================================ E5: gyro calibration
def fig_e5_errors():
    o = []
    # (a) scale factor: a true 90° turn read as a little more (exaggerated)
    cx, cy, R = 120, 150, 92
    o.append(text(150, 22, 'Scale-factor error', 'tb', 'middle'))
    def arcp(a0, a1, r):
        x0, y0 = cx + r * math.cos(math.radians(a0)), cy - r * math.sin(math.radians(a0))
        x1, y1 = cx + r * math.cos(math.radians(a1)), cy - r * math.sin(math.radians(a1))
        return f'M{f(x0)},{f(y0)} A{r},{r} 0 0 0 {f(x1)},{f(y1)}'
    o.append(f'<line x1="{cx}" y1="{cy}" x2="{cx + R + 20}" y2="{cy}" style="stroke:var(--muted)" stroke-width="1.2"/>')
    o.append(arrow(cx, cy, cx, cy - R - 16, 'var(--ink)', 1.6, 8))
    o.append(f'<path d="{arcp(0, 90, R - 26)}" style="stroke:var(--ink);fill:none" stroke-width="2.2"/>')
    o.append(text(cx + 10, cy - 14, 'true 90°', 'ts', 'start'))
    a = math.radians(104)
    o.append(arrow(cx, cy, cx + (R + 10) * math.cos(a), cy - (R + 10) * math.sin(a), 'var(--c1)', 1.6, 8, '5 4'))
    o.append(f'<path d="{arcp(0, 104, R - 8)}" style="stroke:var(--c1);fill:none" stroke-width="1.8" stroke-dasharray="5 4"/>')
    o.append(text(cx - 50, cy - R + 4, 'gyro reads', 'ts', 'end', ' style="fill:var(--c1)"'))
    o.append(text(cx - 50, cy - R + 20, '90° × (1 + s)', 'ts', 'end', ' style="fill:var(--c1)"'))
    o.append(text(150, 196, 'A turn reads a little long or short:', 'ts', 'middle'))
    o.append(text(150, 214, '500 ppm makes 90° read as 90.045°', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # (b) misalignment: gyro axis 2 tilted toward b1 (exaggerated)
    cx, cy = 420, 150
    o.append(text(450, 22, 'Misalignment', 'tb', 'middle'))
    o.append(arrow(cx, cy, cx + 130, cy, 'var(--ink)', 2, 9)); o.append(text(cx + 136, cy + 5, 'b̂₁', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(arrow(cx, cy, cx, cy - 112, 'var(--ink)', 2, 9)); o.append(text(cx + 8, cy - 108, 'b̂₂', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    t = math.radians(14)
    gx, gy = cx + 112 * math.sin(t), cy - 112 * math.cos(t)
    o.append(arrow(cx, cy, gx, gy, 'var(--c2)', 1.8, 8, '5 4'))
    o.append(text(gx + 8, gy + 6, 'gyro axis 2', 'ts', 'start', ' style="fill:var(--c2)"'))
    o.append(f'<path d="M{cx},{cy - 60} A60,60 0 0 1 {f(cx + 60 * math.sin(t))},{f(cy - 60 * math.cos(t))}" style="stroke:var(--c2);fill:none" stroke-width="1.4"/>')
    o.append(text(cx + 20, cy - 74, 'm₂₁', 'ts', 'start', ' style="fill:var(--c2);font-family:var(--f-math);font-style:italic"'))
    o.append(f'<ellipse cx="{cx + 96}" cy="{cy}" rx="7" ry="20" style="fill:none;stroke:var(--accent)" stroke-width="1.8"/>')
    o.append(f'<polygon points="{cx + 96},{cy - 22} {cx + 103},{cy - 16} {cx + 93},{cy - 14}" style="fill:var(--accent)"/>')
    o.append(text(cx + 96, cy - 30, 'rotation about b̂₁', 'ts', 'middle', ' style="fill:var(--accent)"'))
    o.append(text(450, 196, 'Part of a turn about b̂₁ shows up on gyro axis 2:', 'ts', 'middle'))
    o.append(text(450, 214, 'the element m₂₁ of E (angle exaggerated)', 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append('<line x1="300" y1="34" x2="300" y2="220" style="stroke:var(--rule)"/>')
    return svg(600, 226, ''.join(o), 'Left: a scale-factor error makes a 90 degree turn read slightly more. Right: a misalignment tilts gyro axis 2 toward body axis 1, so rotation about axis 1 leaks into gyro axis 2')


def fig_e5_columns():
    o = []
    titles = ('Holding still', 'One slew about b̂₁', 'One slew per axis')
    learned = ((), (0,), (0, 1, 2))
    for k in range(3):
        x0, y0, c = 34 + 196 * k, 48, 40
        o.append(text(x0 + 66, 22, titles[k], 'tb', 'middle'))
        for j in range(3):
            o.append(text(x0 + 20 + c * j + c / 2 - 20, 42, f'b̂{"₁₂₃"[j]}', 'ts', 'middle', ' style="fill:var(--muted);font-family:var(--f-math);font-style:italic"'))
        for i in range(4):
            for j in range(3):
                good = (i == 3) or (j in learned[k])
                col = 'var(--good)' if good else 'var(--cov)'
                yy = y0 + i * (c + 2) + (8 if i == 3 else 0)
                o.append(f'<rect x="{x0 + c * j}" y="{yy}" width="{c - 4}" height="{c - 4}" rx="5" style="fill:{col};stroke:{col}" fill-opacity=".28"/>')
                lab = ('β' + '₁₂₃'[j]) if i == 3 else (('s' + '₁₂₃'[i]) if i == j else ('m' + '₁₂₃'[i] + '₁₂₃'[j]))
                o.append(text(x0 + c * j + (c - 4) / 2, yy + (c - 4) / 2 + 5, lab, 'ts', 'middle', ' style="font-family:var(--f-math);font-style:italic"'))
        if k == 1:
            o.append(f'<rect x="{x0 - 3}" y="{y0 - 3}" width="{c + 2}" height="{3 * (c + 2) + 2}" rx="7" style="fill:none;stroke:var(--accent)" stroke-width="2"/>')
    o.append(text(16, 66, 'E', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(16, 196, 'β', 'tb', 'start', ' style="font-family:var(--f-math);font-style:italic"'))
    o.append(text(300, 236, 'green: learned · red: still at its prior', 'ts', 'middle', ' style="fill:var(--muted)"'))
    return svg(600, 246, ''.join(o), 'Three copies of the gyro error matrix and bias: holding still teaches only the bias; a slew about body axis 1 teaches column 1 of E; a slew about each axis teaches all nine elements')


FIGS.update({'E5_ERRORS': fig_e5_errors, 'E5_COLUMNS': fig_e5_columns})


# ---------------------------------------------------------------- P2 Collision probability
def _hb(cx, cy, r):
    return f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" style="fill:var(--hb);stroke:var(--hb)" fill-opacity=".3" stroke-width="2"/>'


def fig_pc_setup():
    o = []
    # (a) the velocities from a common point; v_rel joins their tips; the encounter plane is perpendicular to it
    o.append(text(150, 22, 'The two velocities, seen from above', 'tb', 'middle'))
    ox, oy, L, a = 64, 176, 124, math.radians(50)
    t1 = (ox + L, oy)
    t2 = (ox + L * math.cos(a), oy - L * math.sin(a))
    o.append(arrow(ox, oy, t1[0], t1[1], 'var(--pri)', 2.4))
    o.append(arrow(ox, oy, t2[0], t2[1], 'var(--sec)', 2.4))
    o.append(arrow(t1[0], t1[1], t2[0], t2[1], 'var(--accent)', 2.2, dash='6 4'))
    o.append(f'<circle cx="{ox}" cy="{oy}" r="3.5" style="fill:var(--ink)"/>')
    o.append(text(t1[0], oy + 20, 'v₁ primary', 'ts', 'end', ' style="fill:var(--pri)"'))
    o.append(text(t2[0] - 8, t2[1] - 4, 'v₂ debris', 'ts', 'end', ' style="fill:var(--sec)"'))
    mx, my = (t1[0] + t2[0]) / 2, (t1[1] + t2[1]) / 2
    o.append(text(t1[0] + 6, oy - 20, 'v_rel = v₂ − v₁', 'ts', 'start', ' style="fill:var(--accent)"'))
    vx, vy = t2[0] - t1[0], t2[1] - t1[1]
    n = math.hypot(vx, vy); ux, uy = -vy / n, vx / n
    if ux < 0:
        ux, uy = -ux, -uy
    h = 52
    o.append(f'<line x1="{f(mx - h * ux)}" y1="{f(my - h * uy)}" x2="{f(mx + h * ux)}" y2="{f(my + h * uy)}" style="stroke:var(--muted)" stroke-width="2.2"/>')
    ex, ey = mx + h * ux, my + h * uy
    o.append(text(ex + 6, ey - 2, 'encounter', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(ex + 6, ey + 13, 'plane, edge-on', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(150, 236, 'Error along v_rel only changes when they pass,', 'ts', 'middle'))
    o.append(text(150, 254, 'not how close: only the plane matters.', 'ts', 'middle'))
    # (b) the encounter plane, face-on
    o.append(text(450, 22, 'Looking along v_rel: the encounter plane', 'tb', 'middle'))
    cx, cy = 418, 150
    o.append(f'<line x1="{cx}" y1="44" x2="{cx}" y2="222" style="stroke:var(--rule)"/><line x1="326" y1="{cy}" x2="590" y2="{cy}" style="stroke:var(--rule)"/>')
    o.append(text(cx - 5, 54, 'radial', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(588, cy + 16, 'across v_rel', 'ts', 'end', ' style="fill:var(--muted)"'))
    mx, my, rot = cx + 70, cy - 36, -18
    o.append(f'<ellipse cx="{mx}" cy="{my}" rx="90" ry="33" transform="rotate({rot} {mx} {my})" style="fill:var(--cov)" fill-opacity=".07"/>')
    for k, op, w in ((3, .45, 1.3), (2, .65, 1.3), (1, 1, 1.8)):
        o.append(f'<ellipse cx="{mx}" cy="{my}" rx="{f(30 * k)}" ry="{f(11 * k)}" transform="rotate({rot} {mx} {my})" style="fill:none;stroke:var(--cov)" stroke-width="{w}" opacity="{op}"/>')
    o.append(_hb(cx, cy, 12))
    o.append(f'<circle cx="{mx}" cy="{my}" r="5" style="fill:var(--sec)"/>')
    o.append(f'<line x1="{mx}" y1="{my - 7}" x2="{mx - 4}" y2="{my - 40}" style="stroke:var(--sec)" stroke-width="1"/>')
    o.append(text(mx - 4, my - 45, 'estimated miss m̂', 'ts', 'middle', ' style="fill:var(--sec)"'))
    o.append(text(cx + 14, cy + 34, 'hard body, radius R', 'ts', 'start', ' style="fill:var(--hb)"'))
    o.append(text(590, 52, '1, 2, 3σ', 'ts', 'end', ' style="fill:var(--cov)"'))
    o.append(text(450, 236, 'Pc = the probability that the true miss', 'ts', 'middle'))
    o.append(text(450, 254, 'lies inside the hard-body circle.', 'ts', 'middle'))
    o.append('<line x1="300" y1="34" x2="300" y2="256" style="stroke:var(--rule)"/>')
    return svg(600, 264, ''.join(o), 'Left: the primary and debris velocities drawn from one point, with the relative velocity joining their tips; the encounter plane is perpendicular to it. Right: in the encounter plane, the hard-body circle sits at the primary and the estimated miss lies off to one side inside its 1, 2 and 3 sigma ellipses')


def fig_pc_dilution():
    o = []
    panels = ((100, 0.35, 'σ small', 'a clear miss: Pc ≈ 0'), (300, 0.71, 'σ ≈ d / √2', 'Pc at its largest'), (500, 2.4, 'σ large', 'Pc small again'))
    cy, d, R = 82, 44, 7
    for cx, s, lab, sub in panels:
        o.append(f'<clipPath id="pcd{cx}"><rect x="{cx - 92}" y="30" width="184" height="104"/></clipPath>')
        o.append(f'<rect x="{cx - 92}" y="30" width="184" height="104" rx="6" style="fill:var(--view);stroke:var(--rule)"/>')
        g = [f'<g clip-path="url(#pcd{cx})">']
        mx = cx - d / 2 + d
        hx = cx - d / 2
        g.append(f'<circle cx="{f(mx)}" cy="{cy}" r="{f(3 * s * d)}" style="fill:var(--cov)" fill-opacity=".08"/>')
        for k, op in ((1, 1), (2, .6), (3, .4)):
            g.append(f'<circle cx="{f(mx)}" cy="{cy}" r="{f(k * s * d)}" style="fill:none;stroke:var(--cov)" stroke-width="1.3" opacity="{op}"/>')
        g.append('</g>')
        o.extend(g)
        o.append(_hb(hx, cy, R))
        o.append(f'<circle cx="{f(mx)}" cy="{cy}" r="4" style="fill:var(--sec)"/>')
        o.append(text(cx, 22, lab, 'tb', 'middle'))
        o.append(text(cx, 152, sub, 'ts', 'middle'))
    o.append(f'<line x1="{f(100 - d / 2)}" y1="{cy + 30}" x2="{f(100 + d / 2)}" y2="{cy + 30}" style="stroke:var(--muted)" stroke-width="1.2"/>')
    o.append(text(100, cy + 45, 'miss d', 'ts', 'middle', ' style="fill:var(--muted)"'))
    # Pc against σ/d (small hard body, equal σ): (R²/2σ²) exp(−d²/2σ²), normalized to its peak at σ = d/√2
    x0, x1, y0, y1 = 70, 570, 186, 300
    lo, hi = math.log10(0.15), math.log10(8)
    X = lambda s: x0 + (math.log10(s) - lo) / (hi - lo) * (x1 - x0)
    Y = lambda v: y1 - v * (y1 - y0)
    peak = 2 * math.exp(-1)
    pts = []
    for i in range(161):
        s = 10 ** (lo + (hi - lo) * i / 160)
        pts.append(f'{f(X(s))},{f(Y((1 / s ** 2) * math.exp(-1 / (2 * s * s)) / peak))}')
    xp = X(1 / math.sqrt(2))
    o.append(f'<rect x="{f(xp)}" y="{y0}" width="{f(x1 - xp)}" height="{y1 - y0}" style="fill:var(--cov)" fill-opacity=".07"/>')
    o.append(f'<line x1="{x0}" y1="{y1}" x2="{x1}" y2="{y1}" style="stroke:var(--muted)"/><line x1="{x0}" y1="{y0}" x2="{x0}" y2="{y1}" style="stroke:var(--muted)"/>')
    o.append(f'<polyline points="{" ".join(pts)}" style="fill:none;stroke:var(--ink)" stroke-width="2.2"/>')
    o.append(f'<line x1="{f(xp)}" y1="{y0}" x2="{f(xp)}" y2="{y1}" style="stroke:var(--sec)" stroke-dasharray="4 3"/>')
    for s, lab in ((0.35, ''), (0.71, ''), (2.4, '')):
        v = (1 / s ** 2) * math.exp(-1 / (2 * s * s)) / peak
        o.append(f'<circle cx="{f(X(s))}" cy="{f(Y(v))}" r="4.5" style="fill:var(--cov)"/>')
    o.append(text(x0 - 8, y0 + 8, 'Pc', 'ts', 'end'))
    o.append(text(x1, y1 + 16, 'σ (log scale) →', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(x0 + 8, y0 + 14, 'robust: less σ, less Pc', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(xp + 8, y1 - 8, 'dilution: less σ, more Pc', 'ts', 'start', ' style="fill:var(--cov)"'))
    o.append(text(xp, y0 - 8, 'σ = d / √2', 'ts', 'middle', ' style="fill:var(--sec)"'))
    return svg(600, 318, ''.join(o), 'Top: the same estimated miss next to the hard body with a small, a medium and a large uncertainty circle. Bottom: Pc against sigma on a log scale rises to a peak at sigma equal to the miss over root two and falls again; the region to the right of the peak is the dilution region')


FIGS.update({'PC_SETUP': fig_pc_setup, 'PC_DILUTION': fig_pc_dilution})


# ---------------------------------------------------------------- E10 Filter consistency
def fig_nees_claim():
    o = []
    rnd = random.Random(7)
    pts = [(rnd.gauss(0, 1), rnd.gauss(0, 1)) for _ in range(140)]
    rot = math.radians(-25)
    c, s_ = math.cos(rot), math.sin(rot)
    panels = ((100, 1.0, 'Consistent', 'the errors fill the claimed ellipse', 'var(--good)'),
              (300, 2.6, 'Overconfident', 'P too small: errors spill out', 'var(--cov)'),
              (500, 0.4, 'Conservative', 'P too large: errors huddle inside', 'var(--accent)'))
    cy = 120
    for cx, spread, lab, sub, col in panels:
        o.append(f'<rect x="{cx - 92}" y="34" width="184" height="172" rx="6" style="fill:var(--view);stroke:var(--rule)"/>')
        o.append(f'<clipPath id="ncl{cx}"><rect x="{cx - 92}" y="34" width="184" height="172"/></clipPath><g clip-path="url(#ncl{cx})">')
        # where the errors really fall: spread × the claimed shape
        for x, y in pts:
            px, py = 30 * x * spread, 15 * y * spread
            o.append(f'<circle cx="{f(cx + c * px - s_ * py)}" cy="{f(cy + s_ * px + c * py)}" r="2.1" style="fill:var(--run)" opacity=".75"/>')
        o.append('</g>')
        # the filter's claim: the 3σ ellipse of P
        o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="90" ry="45" transform="rotate(-25 {cx} {cy})" style="fill:none;stroke:{col}" stroke-width="2.2" stroke-dasharray="7 4"/>')
        o.append(f'<circle cx="{cx}" cy="{cy}" r="3" style="fill:var(--ink)"/>')
        o.append(text(cx, 24, lab, 'tb', 'middle', f' style="fill:{col}"'))
        o.append(text(cx, 224, sub, 'ts', 'middle'))
    o.append(text(300, 246, 'dots: each run\u2019s error · dashed: the 3σ ellipse the filter claims (from P)', 'ts', 'middle', ' style="fill:var(--muted)"'))
    return svg(600, 256, ''.join(o), 'Three panels of the same cloud of estimation errors from many runs against a dashed 3 sigma ellipse claimed by the filter: the cloud fills the ellipse (consistent), spills far outside it (overconfident), or huddles in its middle (conservative)')


def fig_nees_band():
    o = []
    x0, x1, y0, y1 = 60, 580, 40, 210
    xmax, k = 6.0, 2
    X = lambda v: x0 + v / xmax * (x1 - x0)
    def dens(y, N):   # density of the average of N χ²_k values: N f_{χ²_{kN}}(N y)
        if y <= 0:
            return 0.0
        kk = k * N
        return N * math.exp((kk / 2 - 1) * math.log(N * y) - N * y / 2 - (kk / 2) * math.log(2) - math.lgamma(kk / 2))
    curves = ((1, 'var(--run)', 'one run'), (10, 'var(--est)', '10 runs'), (100, 'var(--ink)', '100 runs'))
    ymax = max(dens(2 + 0.0, 100), 1.4)
    Y = lambda d: y1 - min(d / ymax, 1.05) * (y1 - y0)
    # the 95% band for 100 runs
    o.append(f'<rect x="{f(X(1.63))}" y="{y0}" width="{f(X(2.41) - X(1.63))}" height="{y1 - y0}" style="fill:var(--band)" fill-opacity=".16"/>')
    o.append(text((X(1.63) + X(2.41)) / 2, y0 - 6, '95% band, 100 runs', 'ts', 'middle', ' style="fill:var(--band)"'))
    o.append(f'<line x1="{x0}" y1="{y1}" x2="{x1}" y2="{y1}" style="stroke:var(--muted)"/>')
    for v in range(0, 7):
        o.append(f'<line x1="{f(X(v))}" y1="{y1}" x2="{f(X(v))}" y2="{y1 + 5}" style="stroke:var(--muted)"/>')
        o.append(text(X(v), y1 + 18, str(v), 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(f'<line x1="{f(X(2))}" y1="{y0}" x2="{f(X(2))}" y2="{y1}" style="stroke:var(--muted)" stroke-dasharray="3 3"/>')
    for N, col, lab in curves:
        pts = ' '.join(f'{f(X(v))},{f(Y(dens(v, N)))}' for v in [0.02 + i * (xmax - 0.02) / 300 for i in range(301)])
        o.append(f'<polyline points="{pts}" style="fill:none;stroke:{col}" stroke-width="2.2"/>')
    o.append(text(X(0.35), Y(dens(0.35, 1)) - 8, 'one run: 0.05 to 7.4', 'ts', 'start', ' style="fill:var(--run)"'))
    o.append(text(X(3.25), Y(dens(3.25, 10)) - 6, '10 runs: 0.96 to 3.4', 'ts', 'start', ' style="fill:var(--est)"'))
    o.append(text(X(2.5) + 6, Y(dens(2.0, 100)) + 14, '100 runs: 1.63 to 2.41', 'ts', 'start', ' style="fill:var(--ink)"'))
    o.append(text(x1, y1 + 34, 'average NEES of N runs (2 states, ideal 2) →', 'ts', 'end', ' style="fill:var(--muted)"'))
    return svg(600, 252, ''.join(o), 'Probability densities of the NEES averaged over 1, 10 and 100 runs of a consistent two-state filter: one run spreads from near 0 to above 7; ten runs from about 1 to 3.4; a hundred runs crowd between 1.63 and 2.41, the shaded 95 percent band')


FIGS.update({'NEES_CLAIM': fig_nees_claim, 'NEES_BAND': fig_nees_band})


# ---------------------------------------------------------------- P1 Orbit uncertainty propagation
def fig_op_three():
    o = []
    rnd = random.Random(3)
    panels = ((100, 'LinCov', 'one orbit and Φ', 'var(--lin)'), (300, 'Unscented transform', '13 sigma points', 'var(--ut)'), (500, 'Monte Carlo', 'hundreds of samples', 'var(--mc)'))
    for cx, lab, sub, col in panels:
        o.append(f'<rect x="{cx - 92}" y="34" width="184" height="168" rx="6" style="fill:var(--view);stroke:var(--rule)"/>')
        # start blob (left) and end (right) along an arc
        sx, sy, ex, ey = cx - 60, 170, cx + 38, 92
        o.append(f'<path d="M {sx} {sy} Q {cx - 30} {98} {ex} {ey}" style="fill:none;stroke:var(--orb)" stroke-width="1.4" stroke-dasharray="4 3"/>')
        o.append(f'<ellipse cx="{sx}" cy="{sy}" rx="10" ry="6" style="fill:none;stroke:var(--muted)" stroke-width="1.2"/>')
        if lab == 'LinCov':
            o.append(f'<circle cx="{sx}" cy="{sy}" r="3" style="fill:var(--orb)"/><circle cx="{ex}" cy="{ey}" r="3" style="fill:var(--orb)"/>')
            o.append(f'<ellipse cx="{ex}" cy="{ey}" rx="42" ry="8" transform="rotate(-8 {ex} {ey})" style="fill:none;stroke:{col}" stroke-width="2"/>')
            o.append(text(cx - 4, 70, 'P = Φ P₀ Φᵀ', 'ts', 'middle', f' style="fill:{col}"'))
        elif lab == 'Unscented transform':
            pts = [(0, 0), (9, 0), (-9, 0), (0, 5), (0, -5), (6, 4), (-6, -4)]
            for dx, dy in pts:
                o.append(f'<circle cx="{sx + dx}" cy="{sy + dy}" r="2.2" style="fill:{col}"/>')
            arc = [(-40, 9), (-26, 4), (-13, 1), (0, 0), (13, 1), (26, 4), (40, 9)]
            for dx, dy in arc:
                o.append(f'<circle cx="{ex + dx}" cy="{ey + dy}" r="2.6" style="fill:{col}"/>')
            o.append(f'<ellipse cx="{ex}" cy="{ey + 3}" rx="44" ry="12" style="fill:none;stroke:{col}" stroke-width="2" stroke-dasharray="6 4"/>')
        else:
            for _ in range(120):
                g, h = rnd.gauss(0, 1), rnd.gauss(0, 1)
                o.append(f'<circle cx="{f(sx + 4 * g)}" cy="{f(sy + 2.5 * h)}" r="1.3" style="fill:{col}" opacity=".7"/>')
                u = 17 * g
                o.append(f'<circle cx="{f(ex + u)}" cy="{f(ey + u * u / 70 + 1.5 * h)}" r="1.4" style="fill:{col}" opacity=".8"/>')
        o.append(text(cx, 24, lab, 'tb', 'middle', f' style="fill:{col}"'))
        o.append(text(cx, 220, sub, 'ts', 'middle'))
    o.append(text(300, 244, 'same initial Gaussian (grey, left of each panel) · propagated along the orbit (dashed)', 'ts', 'middle', ' style="fill:var(--muted)"'))
    return svg(600, 254, ''.join(o), 'Three panels propagating the same small initial uncertainty along a curved orbit: LinCov carries one point and a covariance to a straight ellipse; the unscented transform carries 13 points that end on a curve and fits an ellipse around them; Monte Carlo carries hundreds of samples that end in a curved banana')


def fig_op_banana():
    o = []
    rnd = random.Random(5)
    # (a) along a curved orbit: the samples follow the arc; the straight ellipse cuts across
    o.append(text(150, 22, 'Straight axes: a banana', 'tb', 'middle'))
    cx, cy, R = 150, 340, 250
    o.append(f'<path d="M {f(cx - R * math.sin(0.62))} {f(cy - R * math.cos(0.62))} A {R} {R} 0 0 1 {f(cx + R * math.sin(0.62))} {f(cy - R * math.cos(0.62))}" style="fill:none;stroke:var(--orb)" stroke-width="1.4" stroke-dasharray="5 4"/>')
    for _ in range(260):
        th = rnd.gauss(0, 0.18); dr = rnd.gauss(0, 3)
        o.append(f'<circle cx="{f(cx + (R + dr) * math.sin(th))}" cy="{f(cy - (R + dr) * math.cos(th))}" r="1.5" style="fill:var(--mc)" opacity=".75"/>')
    o.append(f'<ellipse cx="{cx}" cy="{cy - R}" rx="{f(3 * 0.18 * R)}" ry="9" style="fill:none;stroke:var(--lin)" stroke-width="2"/>')
    o.append(f'<circle cx="{cx}" cy="{cy - R}" r="3.5" style="fill:var(--orb)"/>')
    o.append(text(cx, cy - R - 16, 'reference', 'ts', 'middle', ' style="fill:var(--orb)"'))
    o.append(text(255, 150, 'samples bend', 'ts', 'end', ' style="fill:var(--mc)"'))
    o.append(text(255, 166, 'with the orbit', 'ts', 'end', ' style="fill:var(--mc)"'))
    o.append(text(30, 54, 'LinCov 3σ:', 'ts', 'start', ' style="fill:var(--lin)"'))
    o.append(text(30, 70, 'straight', 'ts', 'start', ' style="fill:var(--lin)"'))
    o.append(text(150, 206, 'its ends drop s²/2r below the line', 'ts', 'middle'))
    # (b) in elements: a straight sheared cloud
    o.append(text(450, 22, 'Elements: still an ellipse', 'tb', 'middle'))
    ox, oy = 450, 116
    o.append(f'<line x1="{ox - 130}" y1="{oy}" x2="{ox + 130}" y2="{oy}" style="stroke:var(--rule)"/><line x1="{ox}" y1="{oy - 80}" x2="{ox}" y2="{oy + 80}" style="stroke:var(--rule)"/>')
    for _ in range(260):
        da = rnd.gauss(0, 1); dl = -da * 2.6 + rnd.gauss(0, 0.25)
        o.append(f'<circle cx="{f(ox + 14 * dl)}" cy="{f(oy - 24 * da)}" r="1.5" style="fill:var(--mc)" opacity=".75"/>')
    ang = math.degrees(math.atan2(24, 14 * 2.6))
    o.append(f'<ellipse cx="{ox}" cy="{oy}" rx="{f(3 * math.hypot(14 * 2.6, 24))}" ry="{f(3 * 14 * 0.25 * 24 / math.hypot(14 * 2.6, 24))}" transform="rotate({f(ang)} {ox} {oy})" style="fill:none;stroke:var(--lin)" stroke-width="2"/>')
    o.append(text(ox + 130, oy - 22, 'Δλ (where along the orbit)', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(ox + 6, oy - 70, 'Δa', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(450, 206, 'larger a, slower: falls behind in λ', 'ts', 'middle'))
    o.append('<line x1="300" y1="34" x2="300" y2="214" style="stroke:var(--rule)"/>')
    return svg(600, 222, ''.join(o), 'Left: samples spread along a curved orbit form a banana that follows the arc, while the straight linear-covariance ellipse is tangent to it and misses its drooping ends. Right: the same samples in semi-major axis and mean argument of latitude lie along a straight sheared line that an ellipse fits')


FIGS.update({'OP_THREE': fig_op_three, 'OP_BANANA': fig_op_banana})


# ---------------------------------------------------------------- E7 Orbit determination
# in-track σ of the current fit (km) against hours, one day of range from Colorado Springs at 400 km, B estimated (seed 1)
_OD_A = [[0, 1], [0.2167, 1.362], [0.2167, 0.0907], [0.6667, 2.31], [1.167, 6.905], [1.667, 8.422], [1.811, 8.56], [1.811, 0.02833], [2.333, 0.577], [2.833, 0.3472], [3.333, 0.06373], [3.833, 0.535], [4.333, 0.3986], [4.833, 0.159], [5.044, 0.2064], [5.044, 0.02489], [5.5, 0.3151], [6, 0.04073], [6.5, 0.09719], [6.683, 0.04402], [6.683, 0.005092], [7.167, 0.02491], [7.667, 0.01964], [8.167, 0.01221], [8.256, 0.01115], [8.256, 0.007609], [8.667, 0.01711], [9.167, 0.0205], [9.667, 0.01913], [10.17, 0.02062], [10.67, 0.02901], [11.17, 0.03271], [11.67, 0.03115], [12.17, 0.04113], [12.67, 0.04891], [13.17, 0.04673], [13.67, 0.0566], [14.17, 0.0677], [14.67, 0.06613], [15.17, 0.07525], [15.67, 0.08908], [16.17, 0.08884], [16.67, 0.09699], [17.17, 0.1131], [17.67, 0.1146], [18.17, 0.1218], [18.67, 0.1397], [19.17, 0.1434], [19.67, 0.1496], [20.17, 0.1689], [20.67, 0.175], [21.17, 0.1805], [21.67, 0.2008], [22.17, 0.2095], [22.67, 0.2144], [23.17, 0.2354], [23.28, 0.2398], [23.28, 0.004552], [23.83, 0.01619], [24.33, 0.01555], [24.83, 0.007086], [25.33, 0.01854], [25.83, 0.01801], [26.33, 0.009582], [26.83, 0.02152], [27.33, 0.02134], [27.83, 0.01279], [28.33, 0.02501], [28.83, 0.02543], [29.33, 0.01667], [29.83, 0.02892], [30.33, 0.03017], [30.83, 0.02118], [31.33, 0.0332], [31.83, 0.03548], [32.33, 0.0263], [32.83, 0.03781], [33.33, 0.0413], [33.83, 0.03202], [34.33, 0.04276], [34.83, 0.04757], [35.33, 0.03832], [35.83, 0.04803], [36, 0.05218]]
_OD_PASSES = [[0.106, 0.211], [1.733, 1.806], [4.989, 5.039], [6.578, 6.678], [8.2, 8.25], [23.189, 23.278]]
# B held at nominal (seed 1: true drag 28% weaker): hours, consider in-track σ (km), true in-track error (km); formal σ stays under 0.07 km
_OD_B = [[0, 1, -0.4808], [0.2167, 1.362, 0.003104], [0.2167, 0.0907, -0.05436], [1.5, 8.274, -9.952], [1.811, 8.56, -10.48], [1.811, 0.02833, 0.009565], [3, 0.1524, 0.06989], [4, 0.6199, 0.1505], [5, 0.2339, 0.2387], [5.044, 0.2552, 0.2445], [5.044, 0.07102, -0.08805], [6.5, 0.3598, 0.3563], [6.683, 0.09757, -0.1278], [6.683, 0.007702, -0.0005642], [8, 0.187, 0.1758], [8.256, 0.1617, 0.1653], [8.256, 0.1354, 0.1386], [9.5, 0.374, 0.3833], [10.5, 0.3362, 0.35], [11.5, 0.6253, 0.6304], [12.5, 0.9773, 0.99], [13.5, 1.014, 1.028], [14.5, 1.452, 1.458], [15.5, 1.817, 1.832], [16.5, 1.953, 1.967], [17.5, 2.525, 2.532], [18.5, 2.896, 2.913], [19.5, 3.157, 3.169], [20.5, 3.839, 3.846], [21.5, 4.22, 4.237], [22.5, 4.626, 4.635], [23.28, 5.255, 5.268], [23.28, 0.2867, 0.2854], [24.5, 0.3345, 0.3325], [25.5, 2.445, 2.44], [26.5, 1.975, 1.97], [27.5, 1.687, 1.681], [28.5, 3.856, 3.847], [29.5, 3.02, 3.011], [30.5, 3.371, 3.361], [31.5, 5.414, 5.401], [32.5, 4.354, 4.341], [33.5, 5.363, 5.348], [34.5, 7.116, 7.098], [35.5, 6.008, 5.989], [36.5, 7.631, 7.609], [37.5, 8.97, 8.946], [38.5, 8.004, 7.979], [39.5, 10.14, 10.11], [40.5, 11, 10.96], [41.5, 10.36, 10.32], [42.5, 12.86, 12.82], [43.5, 13.22, 13.18], [44.5, 13.06, 13.02], [45.5, 15.76, 15.72], [46.5, 15.68, 15.63], [47.5, 16.12, 16.07], [48.5, 18.82, 18.77], [49.5, 18.41, 18.35], [50.5, 19.5, 19.44], [51.5, 22.03, 21.96], [52.5, 21.44, 21.37], [53.5, 23.19, 23.11], [54.5, 25.38, 25.3], [55.5, 24.8, 24.72], [56.5, 27.15, 27.06], [57.5, 28.89, 28.79], [58.5, 28.52, 28.42], [59.5, 31.34, 31.24], [60.5, 32.57, 32.46], [61.5, 32.59, 32.48], [62.5, 35.74, 35.62], [63.5, 36.47, 36.34], [64.5, 37.03, 36.89], [65.5, 40.31, 40.18], [66.5, 40.62, 40.47], [67.5, 41.8, 41.65], [68.5, 45.04, 44.89], [69.5, 45.05, 44.89], [70.5, 46.9, 46.73], [71.5, 49.92, 49.74], [72, 49.57, 49.38]]


def fig_od_setup():
    o = []
    cx, cy, R, H = 300, 1120, 960, 56
    o.append(f'<path d="M {f(cx - R * math.sin(0.34))} {f(cy - R * math.cos(0.34))} A {R} {R} 0 0 1 {f(cx + R * math.sin(0.34))} {f(cy - R * math.cos(0.34))} L 600 230 L 0 230 Z" style="fill:var(--earth)"/>')
    sx, sy = cx, cy - R
    # visibility cone: 10 degrees above the local horizon
    for s in (-1, 1):
        a = math.radians(10)
        o.append(f'<line x1="{sx}" y1="{sy}" x2="{f(sx + s * 300 * math.cos(a))}" y2="{f(sy - 300 * math.sin(a))}" style="stroke:var(--sta)" stroke-width="1.2" stroke-dasharray="4 3"/>')
    # orbit: the part the station sees (solid) and the rest (dashed)
    Ro = R + H
    def pt(th): return cx + Ro * math.sin(th), cy - Ro * math.cos(th)
    # where the orbit crosses the 10 degree lines (solve numerically)
    def elev(th):
        x, y = pt(th); return math.degrees(math.atan2(sy - y, abs(x - sx))) if abs(x - sx) > 1e-6 else 90
    lo, hi = 0.0, 0.5
    for _ in range(50):
        m = (lo + hi) / 2
        if elev(m) > 10: lo = m
        else: hi = m
    thv = lo
    x0, y0 = pt(-0.31); x1, y1 = pt(-thv); x2, y2 = pt(thv); x3, y3 = pt(0.31)
    o.append(f'<path d="M {f(x0)} {f(y0)} A {Ro} {Ro} 0 0 1 {f(x1)} {f(y1)}" style="fill:none;stroke:var(--orb)" stroke-width="1.6" stroke-dasharray="6 4"/>')
    o.append(f'<path d="M {f(x2)} {f(y2)} A {Ro} {Ro} 0 0 1 {f(x3)} {f(y3)}" style="fill:none;stroke:var(--orb)" stroke-width="1.6" stroke-dasharray="6 4"/>')
    o.append(f'<path d="M {f(x1)} {f(y1)} A {Ro} {Ro} 0 0 1 {f(x2)} {f(y2)}" style="fill:none;stroke:var(--sta)" stroke-width="4"/>')
    # satellite in the pass, with the line of sight
    qx, qy = pt(0.09)
    o.append(f'<line x1="{sx}" y1="{sy}" x2="{f(qx)}" y2="{f(qy)}" style="stroke:var(--sta)" stroke-width="1.6"/>')
    o.append(f'<rect x="{f(qx - 7)}" y="{f(qy - 5)}" width="14" height="10" rx="2" style="fill:var(--orb)"/><line x1="{f(qx - 17)}" y1="{f(qy)}" x2="{f(qx + 17)}" y2="{f(qy)}" style="stroke:var(--orb)" stroke-width="3"/>')
    # station
    o.append(f'<path d="M {sx - 9} {sy + 2} L {sx} {sy - 12} L {sx + 9} {sy + 2} Z" style="fill:var(--sta)"/>')
    o.append(text(sx, sy + 22, 'ground station', 'ts', 'middle', ' style="fill:var(--ink)"'))
    o.append(text(qx + 14, qy - 40, 'range ρ, range rate ρ̇,', 'ts', 'start', ' style="fill:var(--sta)"'))
    o.append(text(qx + 14, qy - 25, 'azimuth, elevation', 'ts', 'start', ' style="fill:var(--sta)"'))
    o.append(text(300, 22, 'a pass: 3–10 minutes of data, every 20 s', 'tb', 'middle', ' style="fill:var(--sta)"'))
    o.append(text(14, y0 - 62, 'no data: the orbit', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(14, y0 - 46, 'is only predicted', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(sx + 300 * math.cos(math.radians(10)) - 4, sy - 300 * math.sin(math.radians(10)) + 30, '10° mask', 'ts', 'end', ' style="fill:var(--sta)"'))
    o.append(text(560, 214, 'Earth', 'ts', 'end', ' style="fill:var(--muted)"'))
    return svg(600, 226, ''.join(o), 'A ground station on the curved Earth sees the satellite only while it is more than 10 degrees above the horizon: a short arc of the orbit, a pass of a few minutes, during which it measures range, range rate, azimuth and elevation. Outside the pass there is no data and the orbit is only predicted')


def fig_od_key():
    o = []
    # (a) each pass cuts the in-track sigma; between passes and in prediction it grows (log)
    l, t, w, h = 44, 40, 236, 170
    o.append(text(l + w / 2, 20, 'Each pass cuts the uncertainty', 'tb', 'middle'))
    T = 36.0
    X = lambda v: l + v / T * w
    lo, hi = math.log10(0.003), math.log10(30)
    Y = lambda v: t + (hi - math.log10(max(v, 0.003))) / (hi - lo) * h
    for p0, p1 in _OD_PASSES:
        o.append(f'<rect x="{f(X(p0))}" y="{t}" width="{f(max(X(p1) - X(p0), 1.6))}" height="{h}" style="fill:var(--sta)" opacity=".18"/>')
    o.append(f'<rect x="{f(X(24))}" y="{t}" width="{f(X(36) - X(24))}" height="{h}" style="fill:var(--sunken)" opacity=".7"/>')
    for v, s in ((0.01, '10 m'), (0.1, '100 m'), (1, '1 km'), (10, '10 km')):
        o.append(f'<line x1="{l}" y1="{f(Y(v))}" x2="{l + w}" y2="{f(Y(v))}" style="stroke:var(--rule)"/>')
        o.append(text(l - 4, Y(v) + 4, s, 'ts', 'end', ' style="fill:var(--muted)"'))
    d = ' '.join(('M' if i == 0 else 'L') + f' {f(X(p[0]))} {f(Y(3 * p[1]))}' for i, p in enumerate(_OD_A))
    o.append(f'<path d="{d}" style="fill:none;stroke:var(--c2)" stroke-width="2.2"/>')
    o.append(f'<rect x="{l}" y="{t}" width="{w}" height="{h}" style="fill:none;stroke:var(--rule)"/>')
    for v in (0, 12, 24, 36):
        o.append(text(X(v), t + h + 15, str(v), 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(text(l + w, t + h + 30, 'hours', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(X(30), t + 14, 'prediction', 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(text(X(12), t + 14, 'in-track 3σ', 'ts', 'middle', ' style="fill:var(--c2)"'))
    o.append(text(X(1), t + h - 8, 'passes', 'ts', 'start', ' style="fill:var(--sta)"'))
    # (b) holding B at a wrong value: formal vs consider in prediction
    l2 = 352
    o.append(text(l2 + w / 2, 20, 'B held wrong: which 3σ to believe?', 'tb', 'middle'))
    T2 = 72.0
    X2 = lambda v: l2 + v / T2 * w
    ym = 160.0
    Y2 = lambda v: t + h / 2 - v / ym * h / 2
    o.append(f'<rect x="{f(X2(24))}" y="{t}" width="{f(X2(72) - X2(24))}" height="{h}" style="fill:var(--sunken)" opacity=".7"/>')
    for v in (-150, -75, 0, 75, 150):
        o.append(f'<line x1="{l2}" y1="{f(Y2(v))}" x2="{l2 + w}" y2="{f(Y2(v))}" style="stroke:var(--rule)"/>')
        o.append(text(l2 - 4, Y2(v) + 4, str(v).replace('-', '−'), 'ts', 'end', ' style="fill:var(--muted)"'))
    up = ' '.join(('M' if i == 0 else 'L') + f' {f(X2(p[0]))} {f(Y2(3 * p[1]))}' for i, p in enumerate(_OD_B))
    dn = ' '.join(f'L {f(X2(p[0]))} {f(Y2(-3 * p[1]))}' for p in reversed(_OD_B))
    o.append(f'<path d="{up} {dn} Z" style="fill:var(--con)" opacity=".16"/>')
    o.append(f'<path d="{up}" style="fill:none;stroke:var(--con)" stroke-width="1.6" stroke-dasharray="6 4"/>')
    o.append(f'<line x1="{l2}" y1="{f(Y2(0))}" x2="{l2 + w}" y2="{f(Y2(0))}" style="stroke:var(--fml)" stroke-width="2.4"/>')
    e = ' '.join(('M' if i == 0 else 'L') + f' {f(X2(p[0]))} {f(Y2(p[2]))}' for i, p in enumerate(_OD_B))
    o.append(f'<path d="{e}" style="fill:none;stroke:var(--ink)" stroke-width="2.2"/>')
    o.append(f'<rect x="{l2}" y="{t}" width="{w}" height="{h}" style="fill:none;stroke:var(--rule)"/>')
    for v in (0, 24, 48, 72):
        o.append(text(X2(v), t + h + 15, str(v), 'ts', 'middle', ' style="fill:var(--muted)"'))
    o.append(text(l2 + w, t + h + 30, 'hours', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(l2 - 34, t - 6, 'km', 'ts', 'start', ' style="fill:var(--muted)"'))
    o.append(text(X2(4), Y2(16), 'formal ±3σ (60 m)', 'ts', 'start', ' style="fill:var(--fml)"'))
    o.append(text(X2(70), Y2(128), 'consider ±3σ', 'ts', 'end', ' style="fill:var(--con)"'))
    o.append(text(X2(70), Y2(-30), 'true in-track error', 'ts', 'end', ' style="fill:var(--ink)"'))
    o.append(text(X2(48), t + h - 8, 'prediction', 'ts', 'middle', ' style="fill:var(--muted)"'))
    return svg(600, 246, ''.join(o), 'Left: the in-track 3 sigma of the fit on a log scale over 36 hours: it drops at each pass, grows between passes, and grows steadily in prediction after the last data. Right: with B held at a wrong value, the formal 3 sigma stays at about 60 metres while the true in-track error grows to about 50 kilometres in two days of prediction; the consider 3 sigma band grows to about 150 kilometres and contains it')


FIGS.update({'OD_SETUP': fig_od_setup, 'OD_KEY': fig_od_key})


# ---------------------------------------------------------------- C1: Allan variance
def _av_record(n, seed=7):
    """A still gyro's rate: white noise plus a slowly wandering bias (deterministic)."""
    rnd = random.Random(seed)
    b, out = 0.0, []
    for _ in range(n):
        b += rnd.gauss(0, 0.13)
        out.append(b + rnd.gauss(0, 1.0))
    return out


def fig_av_setup():
    o = []
    y = _av_record(240)
    l, w = 40, 250
    for k, (m, x0, ttl) in enumerate(((10, l, 'Short clusters: τ = 10 samples'), (60, l + w + 50, 'Long clusters: τ = 60 samples'))):
        t, h = 40, 150
        X = lambda i: x0 + i / 240 * w
        lo, hi = min(y) - 0.3, max(y) + 0.3
        Y = lambda v: t + (hi - max(lo, min(hi, v))) / (hi - lo) * h
        o.append(text(x0 + w / 2, 20, ttl, 'tb', 'middle'))
        o.append(f'<rect x="{x0}" y="{t}" width="{w}" height="{h}" style="fill:none;stroke:var(--rule)"/>')
        o.append(f'<line x1="{x0}" y1="{f(Y(0))}" x2="{x0 + w}" y2="{f(Y(0))}" style="stroke:var(--rule)" stroke-dasharray="3 3"/>')
        d = ' '.join(('M' if i == 0 else 'L') + f' {f(X(i))} {f(Y(v))}' for i, v in enumerate(y))
        o.append(f'<path d="{d}" style="fill:none;stroke:var(--run)" stroke-width="1" opacity=".55"/>')
        avg = [sum(y[j * m:(j + 1) * m]) / m for j in range(240 // m)]
        for j, a in enumerate(avg):
            if j:
                o.append(f'<line x1="{f(X(j * m))}" y1="{t}" x2="{f(X(j * m))}" y2="{t + h}" style="stroke:var(--muted)" stroke-width=".8" opacity=".6"/>')
            o.append(f'<line x1="{f(X(j * m) + 1)}" y1="{f(Y(a))}" x2="{f(X((j + 1) * m) - 1)}" y2="{f(Y(a))}" style="stroke:var(--ink)" stroke-width="3"/>')
        # the difference between two neighbouring averages
        j = max(range(len(avg) - 1), key=lambda q: abs(avg[q + 1] - avg[q]))
        xa = X((j + 1) * m)
        o.append(arrow(xa, Y(avg[j]), xa, Y(avg[j + 1]), 'var(--accent)', 2.4, 8))
        o.append(text(xa + 6, min(Y(avg[j]), Y(avg[j + 1])) - 6, 'ȳ<tspan baseline-shift="sub" font-size="9">k+1</tspan> − ȳ<tspan baseline-shift="sub" font-size="9">k</tspan>', 'ts', 'start', ' style="fill:var(--accent);font-weight:600"'))
        o.append(text(x0, t + h + 16, 'time →', 'ts', 'start', ' style="fill:var(--muted)"'))
        o.append(text(x0 + w, t + h + 16, f'{240 // m} clusters, {240 // m - 1} differences', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(l - 6, 46, 'rate', 'ts', 'end', ' style="fill:var(--muted)"'))
    return svg(600, 216, ''.join(o), 'The same noisy gyro record cut into clusters of 10 samples (left, 24 clusters) and 60 samples (right, 4 clusters). Each black bar is a cluster average. Short clusters scatter widely because white noise has not averaged out; long clusters agree better, but there are only four of them, so their scatter is itself poorly known')


def fig_av_key():
    o = []
    N, B, K = 0.15, 3.0, 10.0
    bf = math.sqrt(2 * math.log(2) / math.pi)
    l, t, w, h = 62, 26, 380, 196
    x0, x1, y0, y1 = -2, 5, -1.15, 2.3
    X = lambda tau: l + (math.log10(tau) - x0) / (x1 - x0) * w
    Y = lambda v: t + (y1 - math.log10(v)) / (y1 - y0) * h
    for e in range(x0, x1 + 1):
        o.append(f'<line x1="{f(X(10 ** e))}" y1="{t}" x2="{f(X(10 ** e))}" y2="{t + h}" style="stroke:var(--rule)"/>')
        o.append(text(X(10 ** e), t + h + 14, ('10<tspan baseline-shift="super" font-size="8">' + str(e).replace('-', '−') + '</tspan>') if e < 0 or e > 3 else str(10 ** e), 'ts', 'middle', ' style="fill:var(--muted)"'))
    for v in (0.1, 1, 10, 100):
        o.append(f'<line x1="{l}" y1="{f(Y(v))}" x2="{l + w}" y2="{f(Y(v))}" style="stroke:var(--rule)"/>')
        o.append(text(l - 5, Y(v) + 4, f'{v:g}', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(l + w, t + h + 30, 'averaging time τ, s', 'ts', 'end', ' style="fill:var(--muted)"'))
    o.append(text(l - 5, t - 10, 'σ(τ), °/h', 'ts', 'end', ' style="fill:var(--muted)"'))
    # few clusters: the last decade of a 6 h record
    o.append(f'<rect x="{f(X(2400))}" y="{t}" width="{f(X(10 ** x1) - X(2400))}" height="{h}" style="fill:var(--sunken)" opacity=".8"/>')
    o.append(text(X(2400) + 4, t + 14, 'few clusters', 'ts', 'start', ' style="fill:var(--muted)"'))
    pts = [10 ** (x0 + i * (x1 - x0) / 200) for i in range(201)]
    def line(fn, col, wd, dash=''):
        q = [tau for tau in pts if 10 ** y0 <= fn(tau) <= 10 ** y1]
        d = ' '.join(('M' if i == 0 else 'L') + f' {f(X(tau))} {f(Y(fn(tau)))}' for i, tau in enumerate(q))
        return f'<path d="{d}" style="fill:none;stroke:{col}" stroke-width="{wd}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>'
    sN = lambda tau: N * 60 / math.sqrt(tau)
    sB = lambda tau: bf * B
    sK = lambda tau: K * math.sqrt(tau / 10800)
    o.append(line(sN, 'var(--c1)', 1.6, '6 4'))
    o.append(line(sB, 'var(--c2)', 1.6, '6 4'))
    o.append(line(sK, 'var(--c3)', 1.6, '6 4'))
    o.append(line(lambda tau: math.sqrt(sN(tau) ** 2 + sB(tau) ** 2 + sK(tau) ** 2), 'var(--ink)', 2.6))
    # reading points
    for tau, v, col, lab, dx, dy, anc in ((3600, N, 'var(--c1)', 'N: the −½ line at τ = 1 h', -8, 4, 'end'), (10800, K, 'var(--c3)', 'K: the +½ line at τ = 3 h', -10, -12, 'end')):
        o.append(f'<circle cx="{f(X(tau))}" cy="{f(Y(v))}" r="4.5" style="fill:{col}"/>')
        o.append(text(X(tau) + dx, Y(v) + dy, lab, 'ts', anc, f' style="fill:{col}"'))
    o.append(text(X(0.012), Y(bf * B) - 6, '0.664 B: the floor', 'ts', 'start', ' style="fill:var(--c2)"'))
    o.append(text(X(0.05), Y(sN(0.05)) - 8, 'slope −½', 'ts', 'start', ' style="fill:var(--c1)"'))
    o.append(text(X(90000), Y(sK(90000)) + 30, 'slope +½', 'ts', 'end', ' style="fill:var(--c3)"'))
    o.append(f'<rect x="{l}" y="{t}" width="{w}" height="{h}" style="fill:none;stroke:var(--rule)"/>')
    # legend on the right
    lx = l + w + 18
    for k, (col, s1, s2, dash) in enumerate((('var(--c1)', 'Angle random walk', 'white rate noise', '6 4'), ('var(--c2)', 'Bias instability', 'flicker: flat', '6 4'), ('var(--c3)', 'Rate random walk', 'wandering bias', '6 4'), ('var(--ink)', 'The sum', 'what you measure', ''))):
        yy = t + 18 + k * 44
        o.append(f'<line x1="{lx}" y1="{yy}" x2="{lx + 22}" y2="{yy}" style="stroke:{col}" stroke-width="{2.6 if not dash else 1.8}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        o.append(text(lx + 28, yy + 4, s1, 'ts', 'start', f' style="fill:{col};font-weight:600"'))
        o.append(text(lx + 28, yy + 19, s2, 'ts', 'start', ' style="fill:var(--muted)"'))
    return svg(600, 262, ''.join(o), 'Log-log Allan deviation of a MEMS gyro. Three dashed lines: angle random walk falling at slope minus one half, bias instability flat at 0.664 B, rate random walk rising at slope plus one half. Their sum, the solid curve, follows each in turn. N is read where the minus-one-half line crosses one hour, K where the plus-one-half line crosses three hours. The last decade, where few clusters fit in a six-hour record, is shaded')


FIGS.update({'AV_SETUP': fig_av_setup, 'AV_KEY': fig_av_key})
