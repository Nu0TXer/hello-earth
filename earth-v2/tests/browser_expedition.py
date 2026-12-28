"""Interactive journey, performance sample, permission lifecycle. Uses fakes only for sensors."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
APP=Path(__file__).resolve().parents[1]
OUT=APP/'.review'
OUT.mkdir(exist_ok=True)
remote='--release' in sys.argv
src=sys.argv[sys.argv.index('--release')+1] if remote else (APP.parent/'Hello, Earth.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport={'width':1440,'height':900},offline=not remote)
    p.set_default_timeout(15000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    p.add_init_script("""(()=>{
       const real=CanvasRenderingContext2D.prototype.clearRect;
       window.framesDrawn=0;
       CanvasRenderingContext2D.prototype.clearRect=function(...args){
           if(this.canvas.id==='aCanvas')window.framesDrawn++;
           return real.apply(this,args)
       };
       const fake=document.createElement('canvas');
       const track=()=>{const stream=fake.captureStream(10);window.testStream=stream;
                         fake.getContext('2d').fillRect(0,0,60,60);return stream};
       Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>track()}});
       window.SpeechRecognition=class {
           start(){this.onresult({results:[[{transcript:'带我去月球'}]]});this.onend()}
           abort(){}
       }
    })()""")
    response=p.goto(src,timeout=60000)
    if remote:
        assert response.status==200
        assert response.body()==(APP/'dist/index.html').read_bytes(),'Hosted HTML differs from local build'
        p.wait_for_function('!!navigator.serviceWorker.controller')
        print('Hosted index and service worker match release')
    assert p.input_value('#birthday')=='2000-01-01' and '北京时间' in p.inner_text('#demo')
    assert not p.evaluate('!!window.testStream')
    p.wait_for_timeout(1000)
    p.screenshot(path=OUT/'cover-final.png')
    p.click('.voyage')
    def go(s):
        p.click('#aMenu')
        p.click(f'[data-act="{s}"]')
        p.wait_for_timeout(475)
        assert not errors,errors
    def slide(selector,n):
        p.locator(selector).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",str(n))
    for key in ['light','earth','sky','orbits','hole','worlds','galaxy','pilot','zoom']:
        go(key)
        if key=='pilot':
            p.select_option('#aPanel select','6')
            p.wait_for_timeout(1700)
        if key=='zoom':slide('#aPanel input[type=range]',5)
        assert p.is_visible('#aCanvas')
        p.screenshot(path=OUT/f'final-{key}.png')
        timing=p.evaluate("""async()=>{const t=performance.now(),init=framesDrawn;
              await new Promise(resolve=>setTimeout(resolve,1060));return Math.round((framesDrawn-init)*1000/(performance.now()-t))}""")
        print(key,timing,'draws/sec')
        assert timing>=3 and not errors,(timing,errors)
    p.click('#aPause');p.wait_for_timeout(240)
    paused=p.evaluate('framesDrawn');p.wait_for_timeout(380)
    assert paused==p.evaluate('framesDrawn')
    p.click('#aFocus');p.wait_for_timeout(400)
    assert not p.is_visible('#aRail')
    print('Fullscreen element',p.evaluate("document.fullscreenElement?.id||'CSS fallback'"))
    p.click('#aRestore');p.wait_for_timeout(350)
    p.click('#aExtras');p.click('#aGesture')
    p.wait_for_function("window.testStream && testStream.getVideoTracks()[0].readyState==='live'")
    p.wait_for_timeout(350)
    go('survey')
    assert p.evaluate("testStream.getVideoTracks()[0].readyState==='ended'")
    slide('#aPanel input[type=range]',6000)
    p.wait_for_timeout(200)
    assert p.input_value('#aPanel input[type=range]')=='6000'
    p.click('#aExtras');p.click('#aVoice');p.wait_for_timeout(350)
    assert p.inner_text('#aTitle')=='星际驾驶舱'
    p.click('#aHome');p.wait_for_timeout(300)
    p.wait_for_function("document.querySelector('#aPanel .value').textContent==='故乡'",timeout=22000)
    p.wait_for_function("document.querySelector('#aPanel .accent').textContent.includes('初见地球')",timeout=6000)
    p.click('#aPanel .accent');assert not p.is_visible('#atlas')
    p.click('.voyage');go('flyby');p.click('#aPanel .accent');p.wait_for_timeout(250)
    assert '32,000' in p.inner_text('#aInfo')
    p.keyboard.press('Escape')
    p.locator('#world').hover();p.mouse.down();p.wait_for_timeout(3300);p.mouse.up()
    assert p.inner_text('#aTitle')=='黑洞降临'
    p.click('#aClose')
    if remote:
        p.context.set_offline(True);p.reload();p.click('.voyage')
        assert p.inner_text('#aTitle')=='光的来信'
        print('Offline reload after actual release load passed')
    assert not errors,errors
    print('Pause, fullscreen, mock camera teardown and speech, home, flyby and long press OK')
    browser.close()
