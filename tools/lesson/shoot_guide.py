#!/usr/bin/env python3
"""Screenshots of the reference app for the "How to use these apps" page, with the positions of the parts it labels.

Usage:  python tools/lesson/shoot_guide.py        (then python tools/lesson/build.py guide)

Writes guide/layout-light.webp, guide/layout-dark.webp and tools/lesson/guide_marks.json. Rerun it when the
reference app's layout changes. Needs Playwright and Pillow; the app loads Three.js from the CDN (or from
tools/vendor, as tools/check_app.py does).
"""
import asyncio, functools, http.server, io, json, os, socketserver, sys, threading
from playwright.async_api import async_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
W, H = 1600, 950
# (number, selector, what the guide calls it); the number is placed at the element's top-left corner
MARKS = [
    (1, '#lessonBtn', 'Lesson overview'),
    (2, '#scenGrid', 'Scenarios'),
    (3, '.controls .group:nth-child(2)', 'Live controls'),
    (4, '#vpO .legend', 'Legend chips'),
    (5, '#vpA .viewbar', 'View buttons'),
    (6, '#pill', 'Status'),
    (7, '.transport', 'Transport'),
    (8, '#plotSeg', 'Plot buttons'),
    (9, '#sigBtn', 'What is σ?'),
    (10, '.plotwrap', 'History plot'),
    (11, '.regime-card', 'What is happening'),
    (12, '#tabP', 'Readout tables'),
    (13, '#keys', 'Shortcuts'),
]
SETUP = """(() => { const h = window.__sva; h.loadStep(0); h.lesson.predict = ''; h.setPlaying(true);
  let n = 0; while (h.sim().t < 1500 && n++ < 1000) h.advance(60); h.setPlaying(false); return h.sim().t; })()"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=REPO))
    threading.Thread(target=h.serve_forever, daemon=True).start()
    return h


async def main():
    httpd = serve()
    port = httpd.server_address[1]
    vendor = os.path.join(REPO, 'tools', 'vendor', 'three', 'package')
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        for theme in ('light', 'dark'):
            ctx = await b.new_context(viewport={'width': W, 'height': H}, color_scheme=theme)
            pg = await ctx.new_page()

            async def route(r):
                u = r.request.url
                if os.path.isdir(vendor) and 'three@' in u and u.endswith('three.min.js'):
                    return await r.fulfill(path=os.path.join(vendor, 'build', 'three.min.js'), content_type='application/javascript')
                if os.path.isdir(vendor) and 'three@' in u and u.endswith('OrbitControls.js'):
                    return await r.fulfill(path=os.path.join(vendor, 'examples', 'js', 'controls', 'OrbitControls.js'), content_type='application/javascript')
                return await r.continue_()
            await pg.route('**/*', route)
            await pg.goto(f'http://127.0.0.1:{port}/single-vector-attitude-explorer/?overview=0')
            await pg.wait_for_timeout(1500)
            await pg.evaluate(SETUP)
            await pg.wait_for_timeout(1200)
            png = await pg.screenshot()
            Image.open(io.BytesIO(png)).convert('RGB').save(os.path.join(REPO, 'guide', f'layout-{theme}.webp'), 'WEBP', quality=82, method=6)
            if theme == 'light':
                for n, sel, name in MARKS:
                    r = await pg.evaluate(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }})()")
                    out[n] = {'name': name, 'box': [round(100 * r[0] / W, 2), round(100 * r[1] / H, 2), round(100 * r[2] / W, 2), round(100 * r[3] / H, 2)]}
            await ctx.close()
        await b.close()
    httpd.shutdown()
    json.dump(out, open(os.path.join(HERE, 'guide_marks.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('guide screenshots and marks written')


if __name__ == '__main__':
    os.makedirs(os.path.join(REPO, 'guide'), exist_ok=True)
    asyncio.run(main())
