'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Chrono=require('../src/time.js');
const Sky=require('../src/sky.js');
const Journey=require('../src/journey.js');
const M=60000,H=60*M;
const city=name=>Chrono.cities.find(c=>c.name===name);
const shantou=city('汕头'),london=city('伦敦'),tromso=city('特罗姆瑟');
const local=(t,p)=>Chrono.local(t,p.zone);
const at=(iso,time,p)=>Chrono.resolve(iso,time,p.zone)[0];
const near=(v,w,tolerance=1e-6)=>assert.ok(Math.abs(v-w)<tolerance,v+' ≠ '+w);
function planFor(iso,p,birth=null) {
  const day=Chrono.day(iso,p);
  const plan=Journey.prepare(day,p,iso,birth,Chrono);
  return {day,plan};
}
function checkFrames(day,plan) {
  const {duration,marks,keys,begin,finish,frame,position}=plan;
  assert.ok(12000<=duration&&duration<=18000);
  assert.ok(day.start<=begin&&begin<finish&&finish<day.end);
  assert.equal(frame(0),begin);
  assert.equal(frame(duration),finish);
  assert.equal(frame(duration+1000),finish);
  assert.equal(keys[0],begin);
  assert.equal(keys.at(-1),finish);
  assert.deepEqual(keys,[...new Set(keys)].sort((a,b)=>a-b));
  assert.ok(marks.every(m=>m.label&&keys.includes(m.ms)));
  let previous=begin;
  for(let t=0;t<duration;t+=17) {
    const ms=frame(t);
    assert.ok(previous<=ms&&ms<=finish);
    previous=ms;
  }
  for(const key of keys) {
    assert.ok(position(key)>=0&&position(key)<=duration);
    assert.equal(frame(position(key)),key);
  }
}

test('未填出生时刻仍能从晨光前回放至夜晚，关键画面覆盖全部节点',()=>{
  const iso='2006-08-12',p=shantou,{day,plan}=planFor(iso,p);
  checkFrames(day,plan);
  assert.equal(local(plan.origin,p).iso,iso);
  assert.ok(plan.begin<day.rise&&day.dusk<plan.finish);
  assert.deepEqual(plan.marks.map(m=>m.type),['rise','noon','set','dusk']);
  assert.deepEqual(plan.marks.map(m=>local(m.ms,p).time),['05:48','12:18','18:49','19:12']);
  assert.ok(Sky.snapshot(plan.evening,p).info.sunAlt< -12);
  assert.ok(Sky.snapshot(plan.begin,p).info.sunAlt<-.833);
  assert.equal(plan.span,24*H);
  assert.equal(plan.rounded(day.start-H),day.start);
  assert.equal(plan.rounded(day.end+H),plan.last);
});

test('出生时刻与日出重合、早于黎明或晚于 21 时均可停留和返回',()=>{
  const iso='2006-08-12',p=shantou;
  for(const time of ['00:00','05:48','12:18','17:00','21:00','23:59']) {
    const birth=at(iso,time,p),{day,plan}=planFor(iso,p,birth);
    checkFrames(day,plan);
    assert.equal(plan.origin,birth);
    assert.equal(plan.marks.find(m=>m.type==='birth').ms,birth);
    if(time==='05:48') assert.equal(plan.marks.filter(m=>m.ms===birth).length,2);
    const arrival=plan.position(birth);
    assert.equal(plan.frame(arrival+1000),birth);
    const text=Journey.describe(day,birth,Sky.snapshot(birth,p).info,birth,p.name).join('');
    assert.match(text,/来到|出生/);
    assert.match(text,/汕头/);
  }
});

test('汕头 17 时和 21 时星图、太阳、月相与月龄共同随选择变化',()=>{
  const p=shantou,iso='2006-08-12';
  const states=['17:00','21:00'].map(t=>{
    const ms=at(iso,t,p),{plan}=planFor(iso,p,ms);
    const snap=Sky.snapshot(plan.origin,p);
    assert.equal(snap.info.ms,ms);
    return snap;
  });
  const [a,b]=states.map(s=>s.info);
  assert.ok(a.sunAlt>0&&b.sunAlt< -6);
  assert.ok(a.moonAlt< -45&&b.moonAlt>a.moonAlt+45);
  assert.equal(a.phase,'亏凸月'); assert.equal(b.phase,'亏凸月');
  assert.ok(a.lit>b.lit&&b.lit>.8&&a.lit<.9);
  near(b.age-a.age,4/24,.0001);
  assert.notEqual(a.visible,b.visible);
  assert.ok(states[1].highlights.some(s=>s.name==='织女星'));
  const vega=states[1].entries.find(s=>s.name==='织女星');
  near(vega.alt,73.5,.5); near(vega.az,18.9,.8);
});

test('伦敦月相与中天、月出方向采用 USNO 一日历表独立复核',()=>{
  // Same two USNO API requests as docs/time.md. fracillum is for local noon.
  for(const [iso,percent,rise,upper] of [
    ['2006-07-01',30,'10:53','17:39'],['2006-01-01',3,'09:49','13:33']
  ]) {
    const snapshot=t=>Sky.snapshot(at(iso,t,london),london).info;
    const noon=snapshot('12:00');
    assert.equal(Math.round(noon.lit*100),percent);
    assert.ok(noon.waxing);
    const rising=snapshot(rise);
    // The upper limb is rising, so the geometric center still lies below the horizon.
    near(rising.moonAlt,-.83,.18);
    assert.ok(rising.moonAz>0&&rising.moonAz<180);
    near(snapshot(upper).moonAz,180,.5);
  }
});

test('亮星推荐来自同一星表的地平线上方，覆盖南北半球、极点和所有预设城市',()=>{
  const sites=[...Chrono.cities,{lat:90,lon:0},{lat:-90,lon:0}];
  for(const p of sites) for(const ms of [Date.UTC(1900,0,1),Date.UTC(2006,7,12,13),Date.UTC(2026,11,21,17)]) {
    const {info,entries,highlights}=Sky.snapshot(ms,p);
    assert.equal(entries.length,300);
    assert.equal(info.visible,entries.filter(s=>s.alt>=0).length);
    assert.ok(entries.every(s=>s.az>=0&&s.az<360&&s.alt>=-90&&s.alt<=90));
    assert.ok(highlights.length>=2&&highlights.length<=3);
    assert.equal(new Set(highlights.map(s=>s.id)).size,highlights.length);
    for(const star of highlights) {
      assert.equal(entries[star.id-1],star);
      assert.match(star.name,/[\u4e00-\u9fff]/);
      assert.ok(star.alt>0);
      assert.ok(Journey.direction(star.az));
    }
  }
});

test('天球方位从北向东增加，地球对跖点的天空互补且月相相同',()=>{
  const project=Sky.horizon(0,0);
  near(project({ra:90,dec:0}).az,90);
  near(project({ra:270,dec:0}).az,270);
  near(project({ra:0,dec:0}).alt,90);
  assert.deepEqual([0,45,90,135,180,225,270,315,359.9].map(Journey.direction),
    ['北','东北','东','东南','南','西南','西','西北','北']);
  const ms=Date.UTC(2000,0,1,12),p=shantou;
  const a=Sky.snapshot(ms,p),b=Sky.snapshot(ms,{lat:-p.lat,lon:p.lon-180});
  assert.equal(a.info.visible+b.info.visible,300);
  for(let i=0;i<300;i++) near(a.entries[i].alt,-b.entries[i].alt);
  near(a.info.lit,b.info.lit);
  near(a.info.sunAlt,-b.info.sunAlt);
});

test('伦敦夏令时的 23 与 25 小时按真实时间回放，跳过缺口并保留重复分钟',()=>{
  for(const [iso,h,before,after] of [
    ['2006-03-26',23,'00:59','02:00'],['2006-10-29',25,'01:59','01:00']
  ]) {
    const p=london,{day,plan}=planFor(iso,p,at(iso,'00:00',p));
    checkFrames(day,plan);
    assert.equal(plan.span,h*H);
    const transition=Date.parse(iso+'T01:00:00Z');
    const sample=ms=>local(plan.frame(plan.position(ms)),p);
    assert.equal(sample(transition-M).time,before);
    assert.equal(sample(transition).time,after);
    assert.notEqual(sample(transition-M).offset,sample(transition).offset);
    assert.equal(local(plan.finish,p).iso,iso);
    assert.equal(local(plan.marks.find(m=>m.type==='rise').ms,p).time,Chrono.clock(day.rise,p.zone));
  }
  const iso='2006-10-29',fold=Chrono.resolve(iso,'01:30',london.zone);
  const origins=fold.map(t=>planFor(iso,london,t).plan.origin);
  assert.deepEqual(origins,fold);
  const [first,second]=origins.map(ms=>Sky.snapshot(ms,london).info);
  near((second.sidereal-first.sidereal+360)%360,15.041,.001);
});

test('固定 UTC+05:45 的午夜出生保持在用户选定日期，UTC 落在前一日',()=>{
  const p={lat:27.72,lon:85.32,zone:5.75},iso='2000-02-29';
  const birth=at(iso,'00:03',p),{day,plan}=planFor(iso,p,birth);
  checkFrames(day,plan);
  assert.equal(plan.origin,Date.UTC(2000,1,28,18,18));
  assert.equal(local(plan.origin,p).time,'00:03');
  assert.ok(plan.keys.every(ms=>local(ms,p).iso===iso));
});

test('极昼、极夜、只有日出和同日两次日落的回放不会补出不存在的事件',()=>{
  const p=tromso;
  for(const [iso,events] of [
    ['2006-06-21',[]],['2006-12-21',[]],['2006-05-16',['rise']],
    ['2006-07-28',['set','rise','set']]
  ]) {
    const {day,plan}=planFor(iso,p);
    checkFrames(day,plan);
    const crossings=plan.marks.filter(m=>m.type==='rise'||m.type==='set');
    assert.deepEqual(crossings.map(m=>m.type),events);
    assert.ok(plan.keys.every(ms=>local(ms,p).iso===iso));
    if(day.polar) {
      const noon=Sky.snapshot(day.noon,p).info;
      const text=Journey.describe(day,day.noon,noon,null,p.name).join('');
      assert.match(text,day.polar==='极昼'?/没有落下|极昼/:/没有升起|极夜/);
      assert.equal(Sky.snapshot(plan.evening,p).info.sunAlt>0,day.polar==='极昼');
    }
    if(events.length===3) assert.equal(local(crossings.at(-1).ms,p).time,'23:50');
  }
});

test('伦敦夏季 21 时尚未日落，星图切换选择同日稍晚的时刻',()=>{
  const iso='2006-07-01',p=london,{day,plan}=planFor(iso,p);
  const standard=at(iso,'21:00',p);
  assert.ok(standard<day.set&&day.dusk<=plan.evening);
  assert.ok(plan.evening<day.end&&Sky.snapshot(plan.evening,p).info.sunAlt< -6);
});

test('跨午夜日落处于暮色，手动退到回放之前可以从该时刻继续',()=>{
  const {day,plan}=planFor('2006-07-28',tromso);
  const setting=plan.marks.find(m=>m.type==='set');
  assert.match(Journey.describe(day,setting.ms,Sky.snapshot(setting.ms,tromso).info,null,tromso.name)[0],/暮色/);
  const ordinary=planFor('2006-08-12',shantou);
  const early=ordinary.day.start+35*M;
  assert.equal(ordinary.plan.frame(ordinary.plan.position(early)),early);
});

test('含秒的历史偏移发生切换后仍以第二个实际出生分钟为准',()=>{
  const iso='1900-12-31',p=shantou,fold=Chrono.resolve(iso,'23:55',p.zone);
  for(const birth of fold){
    const {plan}=planFor(iso,p,birth);
    assert.equal(plan.origin,birth);
    assert.equal(plan.frame(plan.position(birth)+500),birth);
  }
});
