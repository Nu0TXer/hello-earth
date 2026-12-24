"""Run after building. No connections leave the offline browser context."""
from playwright.sync_api import sync_playwright, Error
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urlparse, parse_qs
import json

target=(Path(__file__).resolve().parents[1]/'dist/index.html').as_uri()


def mock_hourly(url,missing=False):
    params=parse_qs(urlparse(url).query)
    assert params['timezone']==['GMT'] and params['timeformat']==['unixtime']
    def midnight(name):
        return int(datetime.fromisoformat(params[name][0]).replace(tzinfo=timezone.utc).timestamp())
    times=list(range(midnight('start_date'), midnight('end_date')+86400, 3600))
    n=len(times)
    return {
        'latitude':float(params['latitude'][0]),'longitude':float(params['longitude'][0]),
        'timezone':'GMT','utc_offset_seconds':0,
        'hourly_units':{'time':'unixtime','temperature_2m':'°C','precipitation':'mm','weather_code':'wmo code'},
        'hourly':{'time':times,'temperature_2m':[None if missing else 12.5]*n,'precipitation':[1]*n,'weather_code':[1]*n}
    }


def check_requests(browser):
    page=browser.new_page(locale='zh-CN',offline=True,reduced_motion='reduce')
    page.set_default_timeout(5000)
    blocked=[]
    errors=[]
    mode='ok'
    def intercept(route):
        if mode=='pending':
            blocked.append(route)
        else:
            route.fulfill(json=mock_hourly(route.request.url,mode=='null'),headers={'access-control-allow-origin':'*'})
    def finish_old_response(route):
        try:
            route.fulfill(json=mock_hourly(route.request.url),headers={'access-control-allow-origin':'*'})
        except Error as e:
            # A successfully cancelled request may no longer have an active route.
            if not any(x in str(e).lower() for x in ['cancel','interception','aborted']):
                raise
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://archive-api.open-meteo.com/**',intercept)
    page.goto(target)
    page.locator('#where').select_option(label='伦敦')
    for iso,n in [('2024-03-31',23),('2024-10-27',25)]:
        page.locator('#birthday').fill(iso)
        page.locator('#meteo').click()
        page.wait_for_selector('#weather[data-status=result]')
        assert f'{n} 次逐小时采样' in page.inner_text('#weather')
        assert f'降水 {n}.0 mm' in page.inner_text('#weather')
    page.locator('#where').select_option(label='自定义')
    page.locator('#zone').fill('5.75')
    page.locator('#meteo').click()
    page.wait_for_selector('#weather[data-status=result]')
    assert 'UTC+05:45' in page.inner_text('#weather') and '未合计降水' in page.inner_text('#weather')
    mode='null'
    page.locator('#meteo').click()
    page.wait_for_selector('#weather[data-status=error]')
    assert '气温数据缺失' in page.inner_text('#weather')
    mode='pending'
    with page.expect_request('https://archive-api.open-meteo.com/**'):
        page.locator('#meteo').click()
    page.locator('#where').select_option(label='广州')
    mode='ok'
    page.locator('#meteo').click()
    page.wait_for_selector('#weather[data-status=result]')
    finish_old_response(blocked.pop())
    page.wait_for_timeout(80)
    assert '广州' in page.inner_text('#weather') and 'UTC+05:45' not in page.inner_text('#weather')
    mode='pending'
    page.locator('#meteo').click()
    page.wait_for_selector('#weather[data-status=error]',timeout=14000)
    assert '响应超时' in page.inner_text('#weather')
    finish_old_response(blocked.pop())
    mode='ok'
    page.locator('#meteo').click()
    page.wait_for_selector('#weather[data-status=result]')
    assert page.locator('#meteo').is_enabled()
    assert not errors,errors
    print('Mocked offline API: London DST, UTC+05:45, null, rapid switch, 10.5s deadline, retry OK')
    page.close()


with sync_playwright() as p:
    b=p.chromium.launch()
    print("Chromium", b.version)
    for width,height in [(1440,900),(390,844),(320,640)]:
        page=b.new_page(viewport={"width":width,"height":height},has_touch=width<500,is_mobile=width<500,locale="zh-CN",offline=True,reduced_motion="reduce")
        page.set_default_timeout(4000)
        logs=[];errs=[]
        page.on("pageerror",lambda e:errs.append(str(e)))
        page.on("request",lambda r:logs.append(r.resource_type) if r.url.startswith("https:") else None)
        page.goto(target)
        assert page.locator('#birthday').input_value()=='2000-01-01'
        assert '2000-01-01' in page.inner_text('#yearintro')
        assert '北京' in page.inner_text('#yearintro')
        page.locator('#where').select_option(label='汕头')
        page.locator('#birthday').fill('2006-08-12')
        page.locator('#discover .era-day article').first.wait_for()
        assert '06:15' in page.inner_text('#discover .era-day') and '2006-08-11 22:15 UTC' in page.inner_text('#discover .era-day')
        assert 'EC2' in page.inner_text('#technologies')
        assert page.locator('#technologies article').count()==4
        page.locator('#switchTech').click()
        assert page.locator('#technologies article').count()>17
        over=page.locator('#past article,.weather,#past .era-header').evaluate_all('(nodes)=>nodes.filter(el=>el.scrollWidth > el.clientWidth+1||el.getBoundingClientRect().right>innerWidth+1).map(el=>el.className)')
        print(width,'overflow',over,'errors',errs)
        assert not over and not errs and not logs
        page.locator('#switchTech').click()
        assert not page.locator('#raw').get_attribute('href')
        page.locator('#where').select_option(label='广州')
        page.locator('#birthday').fill('1939-12-31')
        assert '1940' in page.inner_text('#weather') and not page.locator('#meteo').is_visible()
        page.locator('#birthday').fill('2000-02-29')
        assert '爱神星' in page.inner_text('#discover .era-day')
        assert not logs
        page.locator('#meteo').click()
        page.wait_for_selector('#weather[data-status=error]')
        assert page.locator('#raw').is_visible()
        page.locator('#paste summary').click()
        page.locator('#weatherjson').fill('{}')
        page.locator('#usejson').click()
        assert '经纬度' in page.inner_text('#weather')
        fake={'latitude':23.13,'longitude':113.26,'utc_offset_seconds':28800,'timezone':'Asia/Shanghai','daily_units':{'temperature_2m_max':'°C','temperature_2m_min':'°C','precipitation_sum':'mm'},'daily':{'time':['2000-02-29'],'temperature_2m_min':[11],'temperature_2m_max':[18],'weather_code':[2],'precipitation_sum':[3.9]}}
        page.locator('#weatherjson').fill(json.dumps(fake))
        page.locator('#usejson').click()
        assert '手动导入' in page.inner_text('#weather')
        page.locator('#observer').select_option(label='悉尼')
        assert '手动导入' in page.inner_text('#weather')
        page.locator('#where').select_option(label='伦敦')
        assert '手动导入' not in page.inner_text('#weather') and '伦敦' in page.inner_text('#weather')
        assert not page.locator('#raw').get_attribute('href') and not page.locator('#weatherjson').input_value()
        print(width,'offline fallbacks, manual import, city switch OK',len(logs),'attempts',errs)
        assert len(logs)==1 and not errs
        page.close()
    check_requests(b)
    b.close()
