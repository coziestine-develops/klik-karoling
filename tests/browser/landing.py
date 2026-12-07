"""Landing page video check: poster shows and click plays the video. Needs the app on BASE_URL (default http://localhost:4173)."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    results=[]
    for label, vp, mobile in [('desktop',{'width':1440,'height':900},False),('mobile',{'width':390,'height':844},True)]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
        pg = ctx.new_page()
        pg.goto(os.environ.get('BASE_URL','http://localhost:4173')+'/', wait_until='domcontentloaded')
        pg.wait_for_selector('section video', state='attached')
        poster = pg.evaluate("() => document.querySelector('section video').poster")
        results.append((label+': poster set', poster.endswith('.jpg')))
        pg.wait_for_timeout(2000)
        # real user-style play: click the centre of the video
        pg.evaluate("() => document.querySelector('section video').scrollIntoView({block:'center'})"); pg.wait_for_timeout(400)
        box = pg.evaluate("() => { const r=document.querySelector('section video').getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; }")
        pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(1500)
        st = pg.evaluate("() => { const v=document.querySelector('section video'); return {t:v.currentTime, paused:v.paused}; }")
        results.append((label+': click plays video', st['t']>0.5 and not st['paused']))
        pg.screenshot(path=f'/tmp/landing-{label}.png')
        ctx.close()
    for n,ok in results: print('PASS' if ok else 'FAIL', n)
    b.close()
