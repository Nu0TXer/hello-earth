"""Run from the project root after node build.cjs. Uses a clean Chromium profile."""
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import hashlib
import threading
import time
import re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'.review'
OUT.mkdir(exist_ok=True)
FILE = ROOT.parent/'Hello, Earth.html'
DIST = ROOT/'dist'/'index.html'
assert FILE.read_bytes() == DIST.read_bytes()
ERR, EXTERNAL = [], []
NOW = datetime(2026, 12, 24, 12, tzinfo=timezone.utc)

def setup(width, height, reduced=False, offline=True, scale=1):
    p=browser.new_page(viewport=dict(width=width,height=height),locale="zh-CN",
        timezone_id="America/Los_Angeles", offline=offline,device_scale_factor=scale,
        has_touch=width<=500,is_mobile=width<=500, reduced_motion="reduce" if reduced else "no-preference")
    p.clock.set_fixed_time(NOW)
    p.set_default_timeout(5500)
    p.on('pageerror',lambda e:ERR.append(str(e)))
    p.on('request',lambda r:EXTERNAL.append(r.resource_type) if r.url.startswith('https:') else None)
    p.goto(FILE.as_uri() if offline else BASE)
    p.wait_for_function("document.querySelector('#showHour').textContent==='16:30'")
    p.wait_for_timeout(420)
    assert p.title()=='Hello, Earth · 初见地球'
    assert p.input_value('#birthday')=='2000-01-01' and not p.input_value('#birth')
    assert p.inner_text('#stamp')=='北京 · 2000.01.01 · 星期六'
    assert p.inner_text('#demo').endswith('北京时间') and 'Asia/Shanghai' not in p.inner_text('#demo')
    assert p.inner_text('#point')=='北京' and p.inner_text('#looking').startswith('北京')
    assert '北京' in p.inner_text('#whereWhen') and '北京' in p.inner_text('#weather')
    assert '2000.01.01' in p.inner_text('#whereWhen')
    assert '2000-01-01' in p.inner_text('#weather')
    assert p.inner_text('#rise')=='07:36' and p.inner_text('#set')=='16:59'
    assert p.locator('h1').text_content()=='Hello, Earth'
    assert p.locator('h1 + .subtitle').text_content()=='初见地球'
    if width<=820:
        world=p.locator('#world').bounding_box()
        assert world['y']+world['height']<=height,(width,world)
    assert p.evaluate("""()=>{
      const title=document.querySelector('h1'), sub=document.querySelector('.subtitle');
      const range=document.createRange();
      range.selectNodeContents(title);
      const box=range.getBoundingClientRect(), column=title.parentNode.getBoundingClientRect();
      return box.right<=column.right+1 && box.left>=0 && box.height<1.4*parseFloat(getComputedStyle(title).fontSize)
        && parseFloat(getComputedStyle(title).fontSize)>2*parseFloat(getComputedStyle(sub).fontSize)
        && sub.getBoundingClientRect().top>=box.bottom-1;
    }"""),width
    assert p.evaluate("document.body.scrollWidth<=window.innerWidth")
    assert not ERR,ERR
    return p

def screenshot(p,name):
    p.screenshot(path=OUT/(name+'.png'))

def digest(p,id):
    return p.locator('#'+id).evaluate("""cv=>{
      const c=cv.getContext('2d'),pix=c.getImageData(0,0,cv.width,cv.height).data;
      let x=0;for(let i=0;i<pix.length;i+=92)x=(Math.imul(x,31)+pix[i]+pix[i+1])>>>0;
      return x;
    }""")

def steady(p):
    p.wait_for_timeout(360)
    return [digest(p,x) for x in ('world','chart','moon')]

def calendar(p,button):
    with p.expect_download() as request:
        button.click()
    download=request.value
    name=download.suggested_filename
    assert name.startswith('hello-earth-') and name.endswith('.ics') and '2006' not in name
    body=download.path().read_bytes().decode().replace('\r\n ','')
    assert r'PRODID:-//Hello\, Earth//初见地球//ZH' in body
    assert all(k in body for k in ['BEGIN:VEVENT','DTSTART:','DTEND:','URL:https:','LOCATION:'])
    assert all(k not in body for k in ['2006-08-12','20060812','生日','出生','周岁'])
    return body

def png(p):
    with p.expect_download() as request:
        p.locator('#cardLink').click()
    download=request.value
    assert download.suggested_filename in ('hello-earth-globe.png','hello-earth-sky.png')
    assert not re.search(r"\d|汕头|悉尼",download.suggested_filename)
    data=download.path().read_bytes()
    assert data[:8]==bytes.fromhex('89504e470d0a1a0a')
    assert int.from_bytes(data[16:20],'big')==1080 and int.from_bytes(data[20:24],'big')==1500
    return hashlib.sha256(data).hexdigest()

def archive_checks():
    p=setup(1440,900)
    ss=p.inner_text
    assert '出生时刻未知' in ss('#demo')
    assert ss('#showHour')==ss('#skyHour')=='16:30'
    screenshot(p,'desktop')
    p.click('#look')
    p.locator('#picks button').first.click()
    p.wait_for_timeout(1100)
    assert '2000.01.01' in ss('#sceneDate') and ss('#skyHour')=='21:00'
    screenshot(p,'starmap')
    p.click('#return')
    # The summer regression case must be independent of the public demo settings.
    p.select_option('#where',label='汕头')
    p.fill('#birthday','2006-08-12')
    assert ss('#rise')=='05:48' and ss('#set')=='18:49'
    # Observe only text drawn on our disposable test card canvases to verify all privacy combinations.
    p.evaluate("""()=>{const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;
      window.cardLabels=[];
      proto.fillText=function(str,...args){
        if(this.canvas.width===1080&&this.canvas.height===1500)window.cardLabels.push(str);
        return draw.call(this,str,...args)
      }
    }""")
    surfaces=[];saved=set()
    for hour in ('17:00','21:00'):
        p.fill('#birth',hour)
        surfaces.append(steady(p))
        assert ss('#showHour')==ss('#skyHour')==hour and hour in ss('#whereWhen')
        assert 'UTC+08:00' in ss('#whereWhen')
        assert '地平线下' in ss('#mooninfo')
        if hour=='17:00':assert '天光' in ss('#visibility')
        print(hour,ss('#height'),ss('#illum'),ss('#mooninfo'),flush=True)
        p.evaluate('window.cardLabels=[]')
        p.click('#save')
        for kind in ['earthCard','skyCard']:
            p.evaluate('window.cardLabels=[]')
            p.click('#'+kind)
            runs=p.evaluate('window.cardLabels')
            assert ''.join(runs[:3])=='Hello, Earth' and runs[3]=='初见地球',runs
            labels=' '.join(runs)
            assert ('光照模拟' if kind=='earthCard' else '亮星投影') in labels
            assert all(k in labels for k in [hour,'汕头','北京时间','UTC+08:00','2006','20 周岁','出生时刻']),labels
            saved.add(png(p))
        if hour=='21:00':
            p.check('#noAge')
            p.evaluate('window.cardLabels=[]')
            p.check('#noYear')
            assert p.is_checked('#noAge') and p.is_disabled('#noAge')
            p.check('#noPlace')
            for kind in ['skyCard','earthCard']:
                p.evaluate('window.cardLabels=[]')
                p.click('#'+kind)
                labels=' '.join(p.evaluate('window.cardLabels'))
                assert all(k not in labels for k in ['2006','汕头','116.68','周岁','星期','月相','照亮','2026','Asia/Shanghai','北京时间']), labels
                assert all(k in labels for k in [hour,'UTC+08:00','隐私示意'])
                saved.add(png(p))
        p.click('#closeCard')
    assert len(saved)==6
    assert all(x and y and x!=y for x,y in zip(*surfaces))
    p.fill('#birth','12:00')
    known=int(ss('#rises').replace(',',''))
    p.fill('#birth','')
    assert known+1==int(ss('#rises').replace(',',''))
    assert '当地日初' in ss('#earthDay')
    p.fill('#birth','17:00')
    p.press('#skytime','ArrowRight')
    assert ss('#showHour')==ss('#skyHour')=='17:01'
    p.click('#toOrigin')
    assert ss('#showHour')=='17:00'
    p.click('#look');p.wait_for_timeout(1100)
    assert p.is_visible('.wordmark') and ss('.wordmark')=='Hello, Earth'
    assert ss('#showHour')==ss('#skyHour')=='21:00' and p.is_visible('#picks')
    p.locator('#picks button').first.click()
    assert '织女星' in ss('#guide') and '仰角' in ss('#guide')
    p.click('#return')
    assert ss('#showHour')==ss('#skyHour')=='17:00'
    assert not p.is_visible('#story')
    print('A · offline canvas, unknown time, six PNG files and privacy checks OK',flush=True)
    p.fill('#birth','')
    p.select_option('#where',label='伦敦')
    assert ss('#demo').endswith('Europe/London')
    for iso,rise,utc in [('2006-07-01','04:47','+01:00'),('2006-01-01','08:06','+00:00')]:
        p.fill('#birthday',iso)
        assert ss('#rise')==rise and ss('#utc')=='UTC'+utc
    p.fill('#birthday','2006-03-26');p.fill('#birth','01:30')
    assert '跳过' in ss('#invalid') and p.is_disabled('#save')
    p.fill('#birth','00:59');p.press('#hour','ArrowRight')
    assert ss('#showHour')=='02:00' and p.get_attribute('#hour','max')=='1379'
    p.fill('#birthday','2006-10-29');p.fill('#birth','01:30')
    assert p.is_visible('#disambiguation') and p.is_disabled('#save')
    p.select_option('#fold','0')
    assert ss('#utc')=='UTC+01:00' and p.get_attribute('#hour','max')=='1499'
    p.select_option('#fold','1')
    assert ss('#utc')=='UTC+00:00'
    p.select_option('#where',label='自定义');p.fill('#zone','5.75')
    assert ss('#demo').endswith('固定时差')
    p.fill('#birth','00:03')
    assert ss('#utc')=='UTC+05:45' and ss('#showHour')=='00:03'
    print('B · DST transitions and manual offsets OK',flush=True)
    p.select_option('#where',label='广州');p.fill('#birthday','2000-02-29')
    expected= (NOW.date()-datetime(2000,2,29).date()).days
    assert ss('#days')==f'{expected:,}' and '26 周岁' in ss('#earthDay') and '星期二' in ss('#since')
    p.fill('#birthday','1939-08-01')
    assert '1940' in ss('#weather') and not p.is_visible('#meteo')
    p.fill('#birthday','2099-01-01')
    assert p.is_visible('#invalid') and p.is_disabled('#save')
    p.fill('#birthday','')
    assert '完整' in ss('#invalid')
    p.fill('#birthday','2006-08-12')
    p.select_option('#where',label='汕头');p.fill('#birth','17:00')
    print('C · Guangzhou leap-day and invalid/unsupported dates OK',flush=True)
    snap=steady(p)
    before=[ss(i) for i in ['#whereWhen','#weather','#since','#showHour']]
    def event(date):
        return p.locator('.eItem').filter(has=p.locator('.eDate',has_text=date)).first
    assert '当地不可见' in event('2028-07-22').inner_text()
    moon=event('2029-01-01')
    moon.locator('summary').click()
    assert all(x in moon.inner_text() for x in ['月全食','2028-12-31','00:16','00:52','01:28'])
    cal=calendar(p,moon.locator('[data-ical]'))
    assert 'Asia/Shanghai' in cal and 'DTSTART:20281231T1616' in cal
    p.select_option('#observer',label='悉尼')
    solar=event('2028-07-22')
    solar.locator('summary').click()
    assert '当地可见' in solar.inner_text() and '日全食' in solar.inner_text() and '食既' in solar.inner_text()
    assert 'Australia/Sydney' in calendar(p,solar.locator('[data-ical]'))
    p.evaluate("document.querySelector('#later').scrollIntoView({behavior:'instant'})")
    screenshot(p,'upcoming')
    assert before==[ss(i) for i in ['#whereWhen','#weather','#since','#showHour']] and snap==steady(p)
    p.click('#evGlobal');p.select_option('#window','100');p.click('#evMore')
    assert p.locator('.eItem').count()==31 and not p.locator('#events [data-ical]').count()
    p.click('#evLocal')
    p.locator('#evMore').click()
    assert '资料不足' in event('2061').inner_text() and not event('2061').locator('[data-ical]').count()
    print('D · eclipse classification, global catalogue and two ICS downloads OK',flush=True)
    p.select_option('#where',label='自定义');p.fill('#zone','2');p.fill('#latitude','69.65');p.fill('#longitude','18.96')
    for date,phase in [('2006-06-21','极昼'),('2006-12-21','极夜')]:
        p.fill('#birthday',date)
        assert ss('#rise')==ss('#set')==phase
        assert not p.locator('#marks .rise,#marks .set').count()
    p.fill('#birthday','2006-07-28')
    assert p.locator('#marks .set').count()==2
    p.wait_for_function("!['…','—'].includes(document.querySelector('#rises').textContent)")
    p.fill('#zone','15')
    assert p.is_disabled('#save') and p.is_visible('#invalid')
    p.fill('#zone','2')
    assert not p.is_disabled('#save')
    p.fill('#latitude','');assert p.is_visible('#invalid')
    p.fill('#latitude','23.35')
    p.fill('#birthday','2026-12-24');p.fill('#birth','23:59')
    assert '晚于现在' in ss('#invalid')
    print('E · custom latitude, polar day/night and double sunset OK',flush=True)
    assert not ERR and not EXTERNAL,(ERR,EXTERNAL)
    p.close()

def mobile_checks():
    p=setup(390,844,True,True,2)
    screen=p.inner_text
    screenshot(p,'mobile')
    assert p.is_checked('#reduce')
    p.tap('#start')
    assert screen('#toggle')=='下一幕'
    first=screen('#showHour')
    p.wait_for_timeout(300)
    assert first==screen('#showHour')
    p.tap('#toggle')
    assert screen('#showHour')=='07:36' and '北京' in screen('#sceneDate') and '2000.01.01' in screen('#sceneDate')
    p.tap('#marks .noon')
    assert screen('#showHour')=='12:18'
    p.wait_for_timeout(360)
    rect=p.locator('#world').bounding_box()
    assert 'pan-y' in p.locator('#world').evaluate('el=>getComputedStyle(el).touchAction')
    x=rect['x']+rect['width']/2;y=rect['y']+rect['height']/2
    cdp=p.context.new_cdp_session(p)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
    def swipe(dx,dy):
        touch('touchStart',[dict(x=x,y=y)])
        for i in range(1,7):
            touch('touchMove',[dict(x=x+dx*i/6,y=y+dy*i/6)])
            p.wait_for_timeout(30)
        touch('touchEnd',[])
        p.wait_for_timeout(380)
    before=digest(p,'world')
    swipe(84,0)
    assert digest(p,'world')!=before
    p.tap('#reset');p.wait_for_timeout(300)
    assert digest(p,'world')==before
    scroll=p.evaluate('window.scrollY')
    swipe(0,-94)
    assert p.evaluate('window.scrollY')>scroll
    p.tap('#skip')
    assert p.is_visible('#next') and p.is_visible('#picks')
    p.locator('#picks button').first.tap()
    assert '仰角' in screen('#guide')
    p.tap('#storySave');p.tap('#skyCard')
    assert all(k in p.get_attribute('#memory','alt') for k in ('2000','北京'))
    assert p.locator('#memory').evaluate('img=>img.complete&&img.naturalWidth===1080')
    screenshot(p,'postcard')
    p.tap('#closeCard');p.tap('#return')
    assert screen('#showHour')=='16:30'
    p.close()
    for w,h in [(320,640),(375,667),(428,736),(548,815),(768,1024),(820,900),(821,900),(1024,768),(1280,720)]:
        p=setup(w,h,True)
        for step in ['#look','#replay','#skip','#return']:
            p.click(step)
            assert p.evaluate("document.body.scrollWidth<=innerWidth"),(w,step)
        p.close()
    print('E · horizontal touch, vertical page scroll, reduced motion and responsive widths OK',flush=True)

def real_time():
    p=setup(1366,768)
    p.fill('#birth','12:00')
    p.press('#start','Enter');p.wait_for_timeout(640)
    p.click('#toggle')
    value=p.inner_text('#showHour')
    p.wait_for_timeout(320)
    assert p.inner_text('#showHour')==value and '继续' in p.inner_text('#toggle')
    p.click('#toggle');p.wait_for_timeout(350)
    p.press('#world','ArrowLeft');p.wait_for_timeout(300)
    assert '继续' in p.inner_text('#toggle')
    p.click('#skip');p.click('#replay')
    track=p.locator('#hour').bounding_box()
    x=track['x']+track['width']*.45
    y=track['y']+track['height']-6
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+36,y,steps=3);p.mouse.up()
    assert '继续' in p.inner_text('#toggle') and p.inner_text('#showHour')==p.inner_text('#skyHour')
    p.click('#replay')
    p.evaluate("""()=>{
      window.historyFrames=[];
      const out=document.getElementById('showHour');
      new MutationObserver(()=>historyFrames.push([performance.now(),out.textContent]))
       .observe(out,{childList:true,subtree:true})
    }""")
    t0=time.monotonic()
    p.wait_for_timeout(1700)
    screenshot(p,'replay')
    p.locator('#next').wait_for(timeout=19000)
    elapsed=time.monotonic()-t0
    frames=p.evaluate('historyFrames')
    times=[t for _,t in frames]
    assert 12<=elapsed<=18 and len(times)>60 and times==sorted(times),(elapsed,len(times))
    assert all(t in times for t in ['07:36','12:00','12:18','16:59','17:30','21:00'])
    assert p.inner_text('#skyHour')=='21:00'
    p.keyboard.press('Escape')
    assert p.inner_text('#skyHour')=='12:00'
    print(f'E · real playback {elapsed:.2f}s, {len(frames)} distinct updates, pauses, takeover, skip and replay OK',flush=True)
    p.close()

class Static(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path!='/hello-earth/':
            self.send_error(404)
            return
        self.path='/index.html'
        super().do_GET()
    def log_message(self,*args):
        pass

def hosting():
    global BASE
    with ThreadingHTTPServer(('127.0.0.1',0),lambda *args:Static(*args,directory=str(DIST.parent))) as server:
        BASE=f'http://127.0.0.1:{server.server_port}/hello-earth/'
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            p=setup(1280,800,True,False)
            p.reload()
            assert p.inner_text('#point')=='北京'
            assert p.input_value('#birthday')=='2000-01-01'
            p.click('#start');p.click('#skip')
            assert p.url==BASE and p.is_visible('#next')
            assert p.evaluate('localStorage.length===0&&sessionStorage.length===0')
            p.close()
        finally:
            server.shutdown()
    print('F · nested static path, reload, no external requests and clean storage OK',flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    print('Chromium',browser.version,'· clean isolated profiles',flush=True)
    archive_checks()
    mobile_checks()
    real_time()
    hosting()
    assert not ERR and not EXTERNAL,(ERR,EXTERNAL)
    browser.close()
print('All browser checks passed.')

