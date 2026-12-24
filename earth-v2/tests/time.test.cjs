'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/time.js');
const Sky=require('../src/sky.js');
const H=3600000,D=24*H;
const city=name=>C.cities.find(p=>p.name===name);
const shantou=city('汕头'), london=city('伦敦'), tromso=city('特罗姆瑟');
const at=(date,time,p)=>C.resolve(date,time,p.zone)[0];
const eventTimes=(day,p)=>day.events.map(e=>C.clock(e.ms,p.zone));

test('同一 UTC 毫秒驱动太阳与星图，汕头 17 时和 21 时分别在昼夜两侧',()=>{
  for(const [time,utc,alt] of [['17:00',9,23.557],['21:00',13,-28.245]]) {
    const ms=at('2006-08-12',time,shantou);
    assert.equal(ms,Date.UTC(2006,7,12,utc));
    const solar=C.sun(ms,shantou),sky=Sky.snapshot(ms,shantou).info;
    assert.ok(Math.abs(solar.sunAlt-alt)<.01);
    assert.ok(Math.abs(sky.sunAlt-solar.sunAlt)<1e-6);
    assert.ok(Math.abs(sky.sunAz-solar.sunAz)<1e-6);
  }
});

test('按真实边界计数，汕头中午出生忽略当天日出，未发生的日落不入账',async()=>{
  const iso='2006-08-12',d=C.day(iso,shantou),birth=at(iso,'12:00',shantou);
  assert.deepEqual(eventTimes(d,shantou),['05:24','05:48','12:18','18:49','19:12']);
  assert.deepEqual(await C.count(birth,d.set-1,shantou),{rises:0,sets:0});
  assert.deepEqual(await C.count(birth,d.set,shantou),{rises:0,sets:1});
  assert.deepEqual(await C.count(d.start,d.end-1,shantou),{rises:1,sets:1});
  assert.deepEqual(await C.count(d.rise,d.rise,shantou),{rises:1,sets:0});
  assert.deepEqual(await C.count(d.rise+1,d.set,shantou),{rises:0,sets:1});
});

test('伦敦夏冬对照美国海军天文台一日历表中的五个时刻',()=>{
  // USNO /api/rstt/oneday, retrieved at 51.51,-0.13 for tz=1 and tz=0. URLs in docs/time.md.
  for(const [iso,off,ref] of [
    ['2006-07-01',1,['04:00','04:47','13:04','21:21','22:08']],
    ['2006-01-01',0,['07:26','08:06','12:04','16:02','16:42']]
  ]) {
    const d=C.day(iso,london);
    assert.deepEqual(eventTimes(d,london),ref);
    assert.equal(C.local(d.rise,london.zone).offset,off);
    assert.ok(Math.abs(C.sun(d.rise,london).sunAlt+.833)<1e-5);
    assert.ok(Math.abs(C.sun(d.dusk,london).sunAlt+6)<1e-5);
    assert.ok(Math.abs(C.sun(d.noon,london).lon-london.lon)<1e-5);
    assert.equal(d.daylight,d.set-d.rise);
  }
});

test('夏令时跳过一小时与重复一小时，可独立识别两个同名分钟',async()=>{
  const {zone}=london;
  assert.deepEqual(C.resolve('2006-03-26','01:30',zone),[]);
  const repeated=C.resolve('2006-10-29','01:30',zone);
  assert.deepEqual(repeated,[Date.UTC(2006,9,29,0,30),Date.UTC(2006,9,29,1,30)]);
  assert.deepEqual(repeated.map(ms=>C.local(ms,zone).utc),['UTC+01:00','UTC+00:00']);
  for(const [iso,len] of [['2006-03-26',23],['2006-10-29',25]]) {
    const d=C.day(iso,london);
    assert.equal(d.end-d.start,len*H);
    assert.deepEqual(C.stats(d.start,d.end,london),{days:1,full:Math.floor(len/24)});
    assert.deepEqual(await C.count(d.start,d.end-1,london),{rises:1,sets:1});
    assert.notEqual(C.local(d.start,zone).offset,C.local(d.rise,zone).offset);
  }
  assert.equal(C.resolve('2024-11-03','01:30','America/New_York').length,2);
  assert.equal(C.resolve('2024-03-10','02:30','America/New_York').length,0);
  assert.equal(C.local(Date.UTC(1990,6,1),'Asia/Shanghai').offset,9);
});

test('四分之一时区跨日、半小时时区、午夜缺口与日期线整日跳转',()=>{
  const utc=Date.UTC(2006,7,11,18,35);
  for(const zone of [5.75,'Asia/Kathmandu']) {
    assert.deepEqual(C.resolve('2006-08-12','00:20',zone),[utc]);
    assert.equal(C.local(utc,zone).utc,'UTC+05:45');
  }
  assert.equal(C.local(utc,5.5).time,'00:05');
  assert.equal(C.local(utc,-3.5).utc,'UTC-03:30');
  const np=city('加德满都'),d=C.day('1986-01-01',np);
  assert.equal(d.end-d.start,23.75*H);
  assert.equal(C.local(d.start,np.zone).time,'00:15');
  const apia={lat:-13.83,lon:-171.75,zone:'Pacific/Apia'};
  assert.throws(()=>C.day('2011-12-30',apia),RangeError);
  assert.equal(C.day('2011-12-29',apia).end,C.day('2011-12-31',apia).start);
});

test('广州闰日为星期二，周岁按月日、日历天数与满 24 小时分别计算',async()=>{
  const p=city('广州'),iso='2000-02-29',birth=at(iso,'12:00',p);
  assert.equal(new Date(iso).getUTCDay(),2);
  assert.equal(C.age(iso,'2023-02-28'),22);
  assert.equal(C.age(iso,'2023-03-01'),23);
  assert.equal(C.age(iso,'2024-02-29'),24);
  const end=at('2026-12-24','08:00',p);
  assert.deepEqual(C.stats(birth,end,p),{days:9795,full:9794});
  assert.deepEqual(await C.count(birth,end,p),{rises:9795,sets:9795});
  assert.deepEqual(C.stats(birth,birth,p),{days:0,full:0});
  assert.throws(()=>C.stats(birth,birth-1,p),RangeError);
});

test('北极圈夏至、冬至与单次跨越地平线的一天',async()=>{
  for(const [iso,kind,daylight] of [['2006-06-21','极昼',D],['2006-12-21','极夜',0]]) {
    const d=C.day(iso,tromso);
    assert.equal(d.polar,kind); assert.equal(d.daylight,daylight);
    assert.equal(d.rise,null); assert.equal(d.set,null);
    assert.deepEqual(await C.count(d.start,d.end-1,tromso),{rises:0,sets:0});
  }
  const d=C.day('2006-05-16',tromso);
  assert.ok(d.rise); assert.equal(d.set,null); assert.equal(d.polar,'');
  assert.equal(d.daylight,d.end-d.rise);
  assert.deepEqual(await C.count(d.start,d.end-1,tromso),{rises:1,sets:0});
});

test('2006-07-28 特罗姆瑟一天两次日落，两段日照分别累计',async()=>{
  const d=C.day('2006-07-28',tromso);
  assert.deepEqual(d.events.map(e=>e.type),['set','rise','noon','set']);
  assert.deepEqual(eventTimes(d,tromso),['00:01','01:41','12:51','23:50']);
  assert.equal(d.daylight,(d.events[0].ms-d.start)+(d.events[3].ms-d.rise));
  assert.deepEqual(await C.count(d.start,d.end-1,tromso),{rises:1,sets:2});
  assert.deepEqual(await C.count(d.noon,d.end-1,tromso),{rises:0,sets:1});
});

test('临界纬度约 17 秒的昼和夜均能检出，整分钟采样会漏掉其中一例',async()=>{
  for(const [iso,lat,day] of [['2006-12-21',67.3957833,true],['2006-06-21',65.7295731,false]]) {
    const p={lat,lon:9.876,zone:1},d=C.day(iso,p);
    assert.equal(d.polar,''); assert.ok(d.rise&&d.set);
    const length=day?d.daylight:D-d.daylight;
    assert.ok(length>15000&&length<19000);
    assert.equal(d.rise<d.set,day);
    assert.deepEqual(await C.count(d.start,d.end-1,p),{rises:1,sets:1});
  }
});

test('长时段分批计数与逐日升落列表一致，可取消过期请求',async()=>{
  const start=Date.UTC(2006,0,1),end=Date.UTC(2007,0,1);
  for(const p of [tromso,{lat:90,lon:0,zone:0},{lat:-64.99,lon:179.8,zone:5.75}]) {
    const expected={rises:0,sets:0};
    for(let ms=start;ms<end;ms+=D) {
      const iso=new Date(ms).toISOString().slice(0,10);
      for(const event of C.day(iso,p).events) {
        if(event.type==='rise') expected.rises++;
        if(event.type==='set') expected.sets++;
      }
    }
    const from=C.day('2006-01-01',p).start,until=C.day('2007-01-01',p).start;
    assert.deepEqual(await C.count(from,until-1,p),expected);
    if(p.lat===90) assert.deepEqual(expected,{rises:1,sets:1});
  }
  const ctl=new AbortController();
  const task=C.count(start,end,tromso,ctl.signal);
  ctl.abort();
  await assert.rejects(task,{name:'AbortError'});
});

test('1900 年以前后的历法边界、无效日期和固定时差验证',()=>{
  for(const iso of ['','2000-02','1900-02-29','2000-04-31','2006-7-1']) {
    assert.deepEqual(C.resolve(iso,'12:00',8),[]);
    assert.throws(()=>C.day(iso,london),RangeError);
  }
  assert.deepEqual(C.resolve('2006-08-12','24:00',8),[]);
  assert.throws(()=>C.local(0,5.6),RangeError);
  assert.throws(()=>C.local(0,-12.25),RangeError);
  for(const p of C.cities) {
    const ms=at('1900-01-01','00:00',p);
    assert.equal(C.local(ms,p.zone).time,'00:00');
    assert.equal(C.local(ms,p.zone).iso,'1900-01-01');
  }
});
