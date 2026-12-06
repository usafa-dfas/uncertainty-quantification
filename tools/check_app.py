#!/usr/bin/env python3
"""Open an app headlessly, run JavaScript against it, save a screenshot, and report console errors.

Usage:
  python3 tools/check_app.py <app-folder | "."> [--js EXPR] [--theme light|dark]
                             [--size 1600x950] [--wait 800] [--out shot.png] [--offline] [--overview]

Examples:
  python3 tools/check_app.py .                       # the menu page
  python3 tools/check_app.py single-vector-attitude-explorer \
      --js "(()=>{const h=window.__sva; h.setPlaying(false); h.advance(4000); return h.regime().title})()"

Apps open with ?overview=0, so the lesson overview does not cover the screenshot; pass
--overview to load the app as a visitor sees it, with the overview open.
The repo root is served on a local port, so relative links work as on GitHub Pages.
Three.js is answered from tools/vendor/three/package/ when present (see CLAUDE.md,
"Checking an app"); otherwise it loads from the CDN. --offline aborts every other external
request (fonts), which is what a locked-down container does anyway.

Needs: pip install playwright && playwright install chromium (or a system Chrome).
"""
import argparse, asyncio, functools, http.server, json, os, socketserver, sys, threading
from playwright.async_api import async_playwright

if hasattr(sys.stdout, 'reconfigure'):  # Windows consoles default to cp1252, which cannot print σ or subscripts
    sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VENDOR = os.path.join(ROOT, 'tools', 'vendor', 'three', 'package')


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def launch(p):
    args = ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
    try:
        return await p.chromium.launch(args=args)
    except Exception:
        for exe in ('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'):
            if os.path.exists(exe):
                return await p.chromium.launch(executable_path=exe, args=args)
        raise


async def main(a):
    httpd = serve()
    port = httpd.server_address[1]
    app = a.app.strip('/')
    url = f'http://127.0.0.1:{port}/' + ('' if app in ('', '.') else app + '/' + ('' if a.overview else '?overview=0'))
    w, h = (int(x) for x in a.size.lower().split('x'))
    msgs = []
    async with async_playwright() as p:
        b = await launch(p)
        ctx = await b.new_context(viewport={'width': w, 'height': h}, color_scheme=a.theme)
        page = await ctx.new_page()
        page.on('console', lambda m: msgs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None)
        page.on('pageerror', lambda e: msgs.append(f'pageerror: {e}'))

        async def route(r):
            u = r.request.url
            if u.startswith(f'http://127.0.0.1:{port}/'):
                return await r.continue_()
            if os.path.isdir(VENDOR) and 'three@' in u and u.endswith('three.min.js'):
                return await r.fulfill(path=os.path.join(VENDOR, 'build', 'three.min.js'), content_type='application/javascript')
            if os.path.isdir(VENDOR) and 'three@' in u and u.endswith('OrbitControls.js'):
                return await r.fulfill(path=os.path.join(VENDOR, 'examples', 'js', 'controls', 'OrbitControls.js'), content_type='application/javascript')
            if a.offline:
                return await r.abort()
            return await r.continue_()

        await page.route('**/*', route)
        await page.goto(url)
        await page.wait_for_timeout(a.wait)
        if a.js:
            out = await page.evaluate(a.js)
            print(json.dumps(out, indent=2, ensure_ascii=False))
            await page.wait_for_timeout(500)
        await page.screenshot(path=a.out, full_page=a.full)
        print(f'screenshot: {a.out}')
        await b.close()
    httpd.shutdown()
    if a.offline:  # aborted font requests are expected
        msgs = [m for m in msgs if 'Failed to load resource' not in m]
    print('\n'.join(msgs) if msgs else 'no console errors or warnings')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('app', help='app folder name, or "." for the menu page')
    ap.add_argument('--js', help='JavaScript expression to evaluate after load; its value is printed as JSON')
    ap.add_argument('--theme', default='light', choices=['light', 'dark'])
    ap.add_argument('--size', default='1600x950')
    ap.add_argument('--wait', type=int, default=800, help='ms to wait after load')
    ap.add_argument('--out', default='shot.png')
    ap.add_argument('--full', action='store_true', help='full-page screenshot')
    ap.add_argument('--overview', action='store_true', help='leave the lesson overview open at load (default adds ?overview=0)')
    ap.add_argument('--offline', action='store_true', help='abort external requests other than Three.js')
    sys.exit(asyncio.run(main(ap.parse_args())))
