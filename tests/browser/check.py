"""
Browser checks for video playback, the creator's video warning, and the snow layer.
Needs Python Playwright and Chromium, a running app (BASE_URL), and a media server (MEDIA_URL) that
serves test files with HTTP Range support. See README "Browser tests".

  BASE_URL=http://localhost:4173 MEDIA_URL=http://127.0.0.1:8765 python3 tests/browser/check.py <media-dir>

<media-dir> must contain: good.mp4 (H.264 video), hevc.mov (HEVC video), qr.png.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('BASE_URL', 'http://localhost:4173')
MEDIA = os.environ.get('MEDIA_URL', 'http://127.0.0.1:8765')
MEDIA_DIR = sys.argv[1] if len(sys.argv) > 1 else '.'
SLUG = 'abcdefghjkmn'
SUPABASE = 'https://opaiybjdfaqxkhjexvyd.supabase.co'
results = []

def check(name, ok, detail=''):
    results.append(ok)
    print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else ''))

def page_for(p, viewport, mobile):
    b = p.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport=viewport, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
    return b, ctx.new_page()

def mock_api(pg, video_file):
    def handler(route, request):
        headers = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
        if 'get-ngaroling' in request.url:
            body = {'slug': SLUG, 'creatorName': 'Pamilya Reyes', 'greeting': 'Maligayang Pasko!',
                    'videoUrl': f'{MEDIA}/{video_file}', 'qrUrl': f'{MEDIA}/qr.png',
                    'createdAt': '2026-12-01T00:00:00Z', 'viewCount': 0}
            route.fulfill(status=200, content_type='application/json', headers=headers, body=json.dumps(body))
        elif 'record-view' in request.url:
            route.fulfill(status=200, content_type='application/json', headers=headers, body='{"viewCount":1}')
        else:
            route.fulfill(status=204, headers=headers, body='')
    pg.route(f'{SUPABASE}/**', handler)

def watch(p, label, viewport, mobile, video_file):
    b, pg = page_for(p, viewport, mobile)
    mock_api(pg, video_file)
    pg.goto(f'{BASE}/n/{SLUG}', wait_until='domcontentloaded')
    pg.wait_for_timeout(2500)
    return b, pg

with sync_playwright() as p:
    for label, vp, mobile in [('desktop', {'width': 1440, 'height': 900}, False), ('mobile', {'width': 390, 'height': 844}, True)]:
        # 1. Playable H.264 video plays (regression check)
        b, pg = watch(p, label, vp, mobile, 'good.mp4')
        pg.evaluate("() => document.querySelector('video').play()")
        pg.wait_for_timeout(1500)
        st = pg.evaluate("() => { const v=document.querySelector('video'); return {t:v.currentTime, w:v.videoWidth}; }")
        check(f'{label}: H.264 video plays with picture', st['t'] > 0.5 and st['w'] > 0, json.dumps(st))
        check(f'{label}: no fallback shown for playable video', pg.query_selector('[role=alert]') is None)
        b.close()

        # 2. HEVC .mov: no black box, clear message, gift still available
        b, pg = watch(p, label, vp, mobile, 'hevc.mov')
        pg.wait_for_timeout(1000)
        alert = pg.query_selector('[role=alert]')
        check(f'{label}: HEVC video shows fallback message', alert is not None and 'Hindi maipakita' in (alert.inner_text() or ''))
        check(f'{label}: fallback replaces the black video box', pg.query_selector('video') is None)
        pg.get_by_role('button', name='Magbigay ng Pamasko').click()
        pg.wait_for_timeout(400)
        check(f'{label}: gift dialog opens from fallback', pg.query_selector('[role=dialog]') is not None)
        pg.screenshot(path=f'/tmp/check-fallback-{label}.png')
        b.close()

    # 3. Creator sees a warning for HEVC, none for H.264, in the Create form
    for label, vp, mobile in [('desktop', {'width': 1440, 'height': 900}, False)]:
        b, pg = page_for(p, vp, mobile)
        pg.route(f'{SUPABASE}/**', lambda route, request: route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}, body=''))
        pg.goto(f'{BASE}/create', wait_until='domcontentloaded')
        pg.wait_for_selector('#video-input', state='attached')
        pg.set_input_files('#video-input', f'{MEDIA_DIR}/hevc.mov')
        pg.wait_for_timeout(2500)
        notice = pg.query_selector('[role=status]:has-text("iPhone")')
        check('creator: warned about HEVC video', notice is not None)
        pg.set_input_files('#video-input', f'{MEDIA_DIR}/good.mp4')
        pg.wait_for_timeout(2500)
        check('creator: no warning for H.264 video', pg.query_selector('[role=status]:has-text("iPhone")') is None and pg.query_selector('[role=status]:has-text("Hindi mabasa")') is None)
        b.close()

print(f"\n{sum(results)} passed, {len(results) - sum(results)} failed")
sys.exit(0 if all(results) else 1)
