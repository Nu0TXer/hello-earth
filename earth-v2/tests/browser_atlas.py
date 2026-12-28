"""End-to-end tests for standalone and optional network data. No personal inputs."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading

APP = Path(__file__).resolve().parents[1]
OUT = APP / '.review'
OUT.mkdir(exist_ok=True)
URL = (APP.parent / 'Hello, Earth.html').as_uri()
LIVE = '--live' in sys.argv
errors = []

def make_page(width,height,online=False,quiet=False):
    p = browser.new_page(viewport=dict(width=width,height=height), locale='zh-CN', offline=not online,
                         reduced_motion='reduce' if quiet else 'no-preference', has_touch=width<500, is_mobile=width<500)
    p.set_default_timeout(8000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console',lambda msg: errors.append(msg.text[:200]) if msg.type=='error' and 'Failed to load resource' not in msg.text else None)
    return p

def goto(p,scene):
    p.click('#aMenu')
    p.click(f'[data-act="{scene}"]')
    p.wait_for_timeout(230)
    assert p.is_visible('#aTitle') and p.inner_text('#aInfo') and not errors,(scene,errors)

def all_scenes(w,h):
    p=make_page(w,h,quiet=w<500)
    p.goto(URL)
    p.wait_for_timeout(600)
    assert p.evaluate("document.body.scrollWidth<=innerWidth")
    if w>500:
        p.locator('#voyages').screenshot(path=OUT/'atlas-deck.png')
    p.click('.voyage')
    p.wait_for_timeout(450)
    assert p.is_visible('#atlas') and p.inner_text('#aTitle')=='光的来信'
    ids=p.locator('[data-act]').evaluate_all('els=>els.map(b=>b.dataset.act)')
    assert len(ids)==len(set(ids))==20
    for scene in ids:
        goto(p,scene)
        layout=p.evaluate("""()=>{
          const rail=document.querySelector('#aRail'),cv=document.querySelector('#aCanvas');
          const ctx=cv.getContext('2d'),img=ctx.getImageData(0,0,cv.width,cv.height).data;
          let peak=0,n=0;
          for(let i=0;i<img.length;i+=256){peak=Math.max(peak,img[i],img[i+1],img[i+2]);if(img[i+2]>30)n++}
          const hidden=[...rail.querySelectorAll('button')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+2);
          return [rail.scrollWidth-rail.clientWidth,cv.width,cv.height,peak,n,hidden.map(b=>b.textContent)];
        }""")
        print(w,scene,layout)
        if layout[0]>2 or layout[5]:errors.append(('overflow',w,scene,layout))
        assert layout[1]>230 and layout[2]>200 and layout[3]>80
        p.screenshot(path=OUT/f'a-{w}-{scene}.png')
    p.click('#aLang')
    assert p.inner_text('#aTitle')=='Pale blue dot'
    p.click('#aHome')
    assert not p.is_visible('#atlas')
    p.click('#welcomeLang');p.wait_for_timeout(160)
    assert p.evaluate('document.body.scrollWidth<=innerWidth')
    p.click('#welcomeLang')
    p.click('#findCity');p.fill('#cityQuery','伦敦');p.click('#cityResults button')
    assert p.inner_text('#point')=='伦敦'
    p.click('#allActs');p.click('[data-act="zoom"]');p.click('#aFocus')
    p.wait_for_timeout(250);assert not p.is_visible('#aRail')
    p.click('#aRestore');p.wait_for_timeout(250);assert p.is_visible('#aRail')
    p.keyboard.press('Escape')
    assert not p.is_visible('#atlas')
    p.close()

def offline_app():
    class Static(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            assert self.path.startswith('/hello-earth/') or self.path=='/favicon.ico'
            self.path=self.path.removeprefix('/hello-earth')
            super().do_GET()
    with ThreadingHTTPServer(('127.0.0.1',0),lambda *args:Static(*args,directory=str(APP/'dist'))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            p=make_page(1210,780,True)
            p.goto(f'http://127.0.0.1:{server.server_port}/hello-earth/')
            p.wait_for_function('!!navigator.serviceWorker.controller')
            p.context.set_offline(True)
            p.reload()
            p.click('.voyage');p.wait_for_timeout(600);assert p.inner_text('#aTitle')=='光的来信'
            p.click('#aSound');p.wait_for_function("document.querySelector('#aSound').getAttribute('aria-pressed')==='true'")
            p.click('#aSound');p.click('#aExtras');p.click('#aTune')
            assert p.get_attribute('#aTune','aria-pressed')=='true'
            p.click('#aClose')
            assert p.get_attribute('#aSound','aria-pressed')=='false'
            p.close()
            print('PWA offline reload, soundtrack, sonification and disposal passed')
        finally:server.shutdown()

def live():
    p=make_page(1280,812,True)
    p.goto(URL)
    p.click('#findCity');p.fill('#cityQuery','Lisbon');p.click('#cityForm button')
    p.wait_for_selector('#cityResults button',timeout=15000)
    p.locator('#cityResults button').first.click()
    print('GeoNames',p.inner_text('#point'))
    p.click('.voyage');goto(p,'survey')
    p.click('[data-sat] button')
    p.wait_for_function("!document.querySelector('#aPanel .note').textContent.includes('正在')",timeout=21000)
    print('CelesTrak',p.inner_text('#aPanel .note'))
    p.click('[data-pic]');p.click('[data-sample]')
    for i in range(4):
        p.select_option('[data-image] select',str(i));p.click('[data-image] .accent')
        p.wait_for_function("!document.querySelector('#aPanel .note').textContent.includes('正在')",timeout=21000)
        print('NASA',i,p.inner_text('#aPanel .note'))
        p.screenshot(path=OUT/f'a-gibs-{i}.png')
    p.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    if LIVE: live()
    else:
        for size in ((1366,820),(375,812)):all_scenes(*size)
        offline_app()
    browser.close()
assert not errors,errors
print('Atlas browser checks passed')
