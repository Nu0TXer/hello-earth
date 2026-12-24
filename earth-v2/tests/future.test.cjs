'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const C=require('../src/time.js');
const source=n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8');
const F=new Function('Chrono',source('history')+'\n;\n'+source('future')+'\n;return Future;')(C);
const city=name=>C.cities.find(c=>c.name===name);
const S=city('汕头'),Y=city('悉尼'),H=city('香港'),L=city('伦敦');
const B='2006-08-12',NOW=Date.parse('2026-12-24T12:00Z');
const rows=(site,date=B,now=NOW,global=false)=>F.list(date,site,now,100,global);
const event=(site,id,now=NOW,date=B)=>rows(site,date,now).find(x=>x.catalogueDate===id);
const se='2028-07-22',le='2028-12-31';

test('保留 27 条原始目录并增加 4 场月食，逐项核对时间顺序、时间尺度、来源',()=>{
  const all=rows(S);
  assert.equal(all.length,31);
  assert.equal(all.filter(r=>r.solar).length,14);
  assert.equal(all.filter(r=>r.lunar).length,12);
  for(const item of all){
    assert.match(item.url,/^https:\/\//);
    if(item.annual){assert.equal(item.start,undefined);continue;}
    assert.ok(item.start<=item.peak&&item.peak<item.end);
    assert.ok(item.scale);
    if(item.times){
      assert.equal(item.scale,'UT1');
      assert.ok(item.times.every((t,i)=>i===0||t>item.times[i-1]));
      assert.equal(new Date(item.peak).toISOString().slice(0,10),item.catalogueDate);
      assert.match(item.source,/eclipsewise\.com/);
      assert.match(item.kind,/食$/);
    }
  }
});

test('NASA 悉尼市表与香港太空馆独立对照，汕头在半影之外',()=>{
  const st=event(S,se),syd=event(Y,se),hk=event(H,se);
  assert.equal(st.status,'当地不可见');assert.equal(st.focus,null);
  assert.equal(F.calendar(st,S,NOW),null);
  assert.equal(syd.status,'当地可见');
  assert.equal(syd.focus.title,'日全食');
  assert.equal(syd.view.contacts.length,5);
  const inMinutes=(t,site)=>C.local(t,site.zone).hour*60;
  // NASA Sydney T:t, 12:40, 14:01 and 15:14 AEST, 29° high, azimuth 328°, duration 03m49s.
  for(const [i,m] of [[0,760],[2,841],[4,914]])assert.ok(Math.abs(inMinutes(syd.view.contacts[i],Y)-m)<1);
  assert.ok(Math.abs((syd.focus.end-syd.focus.start)/1000-229)<3);
  assert.equal(Math.round(syd.focus.az),328);
  assert.equal(Math.round(syd.focus.alt),29);
  assert.equal(C.local(syd.focus.start,Y.zone).offset,10);
  assert.equal(hk.focus.title,'日偏食');
  for(const [i,m] of [[0,583],[1,592],[2,601]])assert.ok(Math.abs(inMinutes(hk.view.contacts[i],H)-m)<1.5);
  assert.ok(Math.abs(hk.focus.az-85.8)<1);
  assert.ok(Math.abs(hk.focus.alt-53.3)<1);
});

test('贝塞尔根数能识别不同经纬度的日全食和日环食，含跨日 t0 与边界保护',()=>{
  const centre=(lat,lon)=>({name:'食甚附近',lat,lon,zone:0});
  const cases=[
    ['2027-08-02',25.503,33.183,'日全食',383],
    ['2030-06-01',56.525,80.062,'日环食',321],
    ['2035-09-02',29.093,158.015,'日全食',174],
    ['2041-10-25',9.933,162.885,'日环食',367],
    ['2057-07-01',71.493,-176.283,'日环食',262],
    ['2088-04-21',35.997,14.835,'日全食',238],
    ['2095-11-27',7.24,169.502,'日环食',527]
  ];
  for(const [date,lat,lon,title,duration] of cases){
    const r=event(centre(lat,lon),date);
    assert.equal(r.focus?.title,title,date);
    assert.ok(Math.abs((r.focus.end-r.focus.start)/1000-duration)<4,date);
  }
  const unavailable=event(S,'2030-06-01');
  assert.equal(unavailable.status,'资料不足');
  assert.match(unavailable.reason,/验证区间/);
  assert.equal(F.calendar(unavailable,S,NOW),null);
});

test('香港天文台跨年月食五项本影时刻，周岁以当地日期判断，月落切断过程',()=>{
  const r=event(S,le,NOW,'2000-01-01');
  assert.equal(r.date,'2029-01-01');
  assert.equal(r.age,'29 周岁');
  assert.equal(event(S,le,NOW,'2000-01-02').age,'28 周岁');
  assert.equal(r.status,'当地可见');
  assert.equal(r.focus.title,'月全食');
  assert.deepEqual(r.times.slice(1,-1).map(t=>C.clock(t,S.zone)),['23:07','00:16','00:52','01:28','02:37']);
  assert.equal(event(Y,le).status,'仅可见部分过程');
  assert.equal(C.local(event(Y,le).focus.start,Y.zone).offset,11);
  assert.equal(event(L,le).status,'仅可见部分过程');
  const below=event(city('纽约'),le);
  assert.equal(below.status,'当地不可见');
  const london=event(L,'2028-07-06');
  assert.equal(london.focus.title,'半影月食');
  assert.equal(london.status,'仅可见部分过程');
  assert.ok(london.focus.start>london.view.contacts.at(-2));
  assert.ok(Math.abs(london.view.direction(london.focus.start).alt)<.001);
  assert.ok(london.focus.alt>0);
});

test('按当地及全球窗口结束分别过期，跨日、跨年及季节时差均按事件日期处理',()=>{
  const syd=event(Y,se);
  assert.equal(event(Y,se,syd.focus.start).focus.title,'日全食');
  assert.equal(event(Y,se,syd.focus.end).focus.title,'日偏食');
  const end=syd.view.visible[0][1];
  assert.ok(event(Y,se,end-1));
  assert.equal(event(Y,se,end),undefined);
  const inGlobal=t=>rows(Y,B,t,true).some(x=>x.catalogueDate===se);
  assert.ok(inGlobal(end));
  assert.ok(inGlobal(syd.end-1));
  assert.equal(inGlobal(syd.end),false);
  assert.ok(event(S,le,Date.parse('2028-12-31T16:00Z')));
  assert.ok(!event(S,le,Date.parse('2028-12-31T19:41Z')));
  assert.equal(C.local(event(L,'2027-08-02').focus.start,L.zone).offset,1);
  const n=event({...S,zone:5.75},le);
  assert.equal(n.date,'2028-12-31');
  assert.equal(n.focus.time,'22:01–23:13');
});

test('不将缺乏站心证据的水星凌日、近地飞掠和彗星预报转为精确提醒',()=>{
  const missing=rows(S).filter(r=>r.annual||r.instant||r.kind==='水星凌日');
  assert.equal(missing.length,5);
  for(const r of missing){
    assert.equal(r.status,'资料不足');
    assert.equal(F.calendar(r,S,NOW),null);
  }
  const comet=missing.find(r=>r.annual);
  assert.match(comet.age,/^约 55 岁$/);
  assert.equal(comet.date,'2061 年');
  assert.equal(missing.find(r=>r.instant).date,'2029-04-14');
  const pick=F.pick(rows(S));
  assert.equal(pick.date,'2028-07-07');assert.equal(pick.focus.title,'月偏食');
  assert.equal(pick.focus.time,'01:09–03:31');
});

test('RFC 5545 日历使用 UTC、保留时区、来源与地点，不含生日或周岁',()=>{
  const row=event(Y,se),ics=F.calendar(row,Y,NOW);
  assert.match(ics,/^BEGIN:VCALENDAR\r\n/);
  assert.match(ics,/\r\nEND:VCALENDAR\r\n$/);
  assert.doesNotMatch(ics,/2006|生日|周岁|出生/);
  assert.match(ics,/Australia\/Sydney/);
  assert.match(ics,/LOCATION:悉尼/);
  assert.match(ics,/DTSTART:20280722T0359\d\dZ/);
  assert.match(ics,/DTEND:20280722T0403\d\dZ/);
  assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line,'utf8')<=75));
  assert.match(ics.replace(/\r\n /g,''),/URL:https:\/\/eclipse.gsfc.nasa.gov\/.*SE2028Jul22Tbeselm.html/);
  assert.equal(ics,F.calendar(event(Y,se,NOW,'1988-11-10'),Y,NOW));
  const uid=site=>F.calendar(event(site,le),site,NOW).replace(/\r\n /g,'').match(/UID:(.*)/)[1];
  assert.notEqual(uid(S),uid(H));
  assert.equal(F.calendar(row,Y,row.focus.end),null);
  const custom={...S,zone:5.75,name:'测,试;\n地点'};
  assert.ok(F.calendar(event(custom,le),custom,NOW).includes('UTC+05:45'));
  assert.ok(F.calendar(event(custom,le),custom,NOW).includes('测\\,试\\;\\n地点'));
});

test('跨午夜月食按参考时刻所属的当地日期计算周岁',()=>{
  const site=city('东京'),now=Date.parse('2031-09-01T00:00Z');
  const selected=F.pick(rows(site,'2000-04-26',now));
  assert.equal(selected.focus.date,'2032-04-25');
  assert.equal(selected.date,'2032-04-26');
  assert.equal(selected.age,'32 周岁');
  assert.match(F.calendar(selected,site,now).replace(/\r\n /g,''),/2032-04-26 00:14 方位/);
});

test('所有预设和极区均只在站心地平线以上推荐，未知项不产生窗口',()=>{
  for(const place of [...C.cities,{name:'极北',lat:90,lon:180,zone:14},{name:'极南',lat:-90,lon:-180,zone:-12}]){
    for(const row of rows(place)){
      const f=row.focus;
      if(!f){assert.ok(['资料不足','当地不可见'].includes(row.status));continue;}
      assert.ok(f.start>=row.start&&f.end<=row.end&&f.start<f.end);
      assert.ok(f.best>=f.start&&f.best<=f.end);
      assert.ok(f.az>=0&&f.az<360&&f.alt>=-.001&&f.alt<=90);
      assert.ok(row.view.visible.some(([a,b])=>f.start>=a&&f.end<=b));
    }
  }
});
