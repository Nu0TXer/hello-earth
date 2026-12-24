'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const Chrono=require('../src/time.js');
const code=['history','breakthroughs','almanac'].map(name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8')).join('\n;\n');
const {Almanac:A,Era,MoreScience}=new Function('Chrono',code+'\nreturn {Almanac,Era,MoreScience}')(Chrono);
const now=Date.parse('2026-12-01T12:00:00Z');
const city=name=>Chrono.cities.find(c=>c.name===name);
const gz=city('广州'),st=city('汕头'),ldn=city('伦敦');
const day=(s='2000-02-29',site=gz)=>A.weatherDay(s,site,now);
const hour=3600000;

// Synthetic, deterministic fixtures only. Nothing in this test suite goes online.
function sample(q) {
  const hourly={time:[],temperature_2m:[],weather_code:[],precipitation:[]};
  for(let t=q.first-hour;t<=q.last+hour;t+=hour) {
    hourly.time.push(t/1000);
    hourly.temperature_2m.push(t>=q.start&&t<q.end?(t-q.first)/hour:65);
    hourly.precipitation.push(t>q.start&&t<=q.end?1:300);
    hourly.weather_code.push(1);
  }
  return {latitude:q.site.lat,longitude:q.site.lon,utc_offset_seconds:0,timezone:'GMT',
    hourly_units:{time:'unixtime',temperature_2m:'°C',precipitation:'mm',weather_code:'wmo code'},hourly};
}
function legacy(q) {
  return {latitude:q.site.lat,longitude:q.site.lon,utc_offset_seconds:28800,timezone:'Asia/Shanghai',
    daily_units:{temperature_2m_max:'°C',temperature_2m_min:'°C',precipitation_sum:'mm'},
    daily:{time:[q.date],temperature_2m_max:[23.2],temperature_2m_min:[16],precipitation_sum:[5],weather_code:[2]}};
}
const response=data=>({ok:true,json:async()=>data});

test('原年鉴、技术和天象记录保持完整。新增日期与原来源可追溯',()=>{
  const science=Era.science.concat(MoreScience);
  assert.deepEqual([science.length,Era.tech.length,Era.events.length],[142,38,27]);
  const all=[];
  for(let y=1900;y<=2026;y++) {
    const {day,annual}=A.timeline(y+'-01-01',st.zone,now);
    all.push(...day,...annual);
  }
  const tech=A.timeline('1900-01-01',st.zone,now).later;
  assert.equal(all.length,151);
  assert.equal(all.filter(r=>r.date).length,48);
  assert.equal(tech.filter(r=>r.date).length,34);
  for(const r of [...science,...Era.tech])
    assert.ok([...all,...tech].some(x=>x.title===r.title&&x.url===r.url),r.title);
  for(const r of [...all,...tech]) {
    assert.match(r.url,/^https:\/\//);
    if(r.source) assert.match(r.source,/^https:\/\//);
    if(r.date) assert.equal(new Date(r.date).toISOString().slice(0,10),r.date);
  }
});
test('当地日与档案日期分开。ESA 双星发射在中国已过午夜，伦敦仍是前一天',()=>{
  const x=A.timeline('2006-08-12',st.zone,now);
  assert.equal(x.day.length,1);
  assert.equal(x.day[0].time,'06:15');
  assert.equal(x.day[0].utc,'UTC+08:00');
  assert.equal(x.day[0].stamp,'2006-08-11T22:15Z');
  assert.equal(A.timeline('2006-08-11',ldn.zone,now).day[0].time,'23:15');
  assert.equal(A.timeline('2006-08-12',ldn.zone,now).day.length,0);
  assert.equal(x.annual[1].date,'2006-01-20');
  assert.equal(x.annual.at(-1).date,undefined);
  assert.equal(A.timeline('2000-02-29',gz.zone,now).day[0].kind,'拍摄');
  assert.match(A.timeline('2006-07-01',ldn.zone,now).day[0].title,/拉萨/);
});
test('同年更晚的 EC2 和 iPhone 按完整日期比较，只有年份的不虚构月日',()=>{
  const model=b=>A.timeline(b,st.zone,now);
  assert.equal(model('2006-08-12').later[0].date,'2006-08-24');
  assert.ok(model('2006-08-24').day.some(r=>r.kind.includes('EC2')));
  assert.ok(model('2006-08-24').later.every(r=>r.year>2006));
  assert.equal(model('2007-06-28').later[0].title,'第一代 iPhone');
  assert.ok(!model('2007-06-30').later.some(r=>r.title.includes('第一代 iPhone')));
  assert.deepEqual(model('2000-01-01').later.filter(r=>r.year===2000).map(r=>r.title),['能发照片的手机']);
  assert.equal(model('1992-09-18').day.length,1);
  assert.equal(model('1992-09-18').day[0].kind,'T.81 标准获批');
  assert.ok(A.timeline('2026-03-01',st.zone,Date.parse('2026-03-03T15:00Z')).later.length===0);
});
test('广州闰日按出生地切片，降水按前一小时累计，查询仅含必要范围和坐标',()=>{
  const q=day(),url=new URL(A.weatherURL(q)),p=url.searchParams;
  assert.equal(url.host,'archive-api.open-meteo.com');
  assert.equal(p.get('models'),'era5');
  assert.equal(p.get('start_date'),'2000-02-28');
  assert.equal(p.get('end_date'),'2000-02-29');
  assert.equal(p.get('timezone'),'GMT');
  assert.equal(p.get('timeformat'),'unixtime');
  assert.deepEqual([...p.keys()].sort(),['cell_selection','end_date','hourly','latitude','longitude','models','start_date','timeformat','timezone']);
  assert.deepEqual(A.decodeWeather(q,sample(q)),{lo:0,hi:23,rain:24,n:24,clock:'12:00',condition:'大部晴朗'});
  const recent=day('2026-12-01');
  assert.equal(new URL(A.weatherURL(recent)).host,'api.open-meteo.com');
  assert.equal(new URL(A.weatherURL(recent)).searchParams.has('models'),false);
});
test('旧档案、日期线与半小时、四分之一小时手动偏移',()=>{
  for(const s of ['1939-01-01','1940-01-01','2026-12-02']) assert.equal(A.weatherURL(day(s)),null);
  assert.ok(A.weatherURL(day('1940-01-02')));
  for(const zone of [5.5,5.75,-3.5,12.75]) {
    const q=day('2006-08-12',{...st,zone});
    assert.equal(q.aligned,false);
    assert.deepEqual(A.decodeWeather(q,sample(q)),{lo:0,hi:23,rain:null,n:24,
      clock:zone%1===.75?'11:45':'11:30',condition:'大部晴朗'});
  }
  const edge=day('2000-01-01',{lat:0,lon:179.99,zone:12,name:'日期线'});
  const data=sample(edge);data.longitude=-179.99;
  assert.equal(A.decodeWeather(edge,data).n,24);
});
test('伦敦跳时日 23 小时，重复时段日 25 小时。禁止套用固定时差日汇总',()=>{
  for(const [iso,count] of [['2024-03-31',23],['2024-10-27',25]]) {
    const q=day(iso,ldn);
    const r=A.decodeWeather(q,sample(q));
    assert.deepEqual([r.n,r.hi,r.rain,r.clock],[count,count-1,count,'12:00']);
    assert.throws(()=>A.decodeWeather(q,{...legacy(q),timezone:ldn.zone,utc_offset_seconds:iso==='2024-03-31'?0:3600},true),/时差/);
  }
});
test('导入校验时区、单位、坐标、日期、重复值和空值。可用气温不补造降水或天气',()=>{
  const q=day();
  const invalid=[
    data=>data.latitude=null,
    data=>data.latitude+=.55,
    data=>data.longitude=0,
    data=>data.utc_offset_seconds=28800,
    data=>data.timezone='Asia/Shanghai',
    data=>data.hourly.time[1]+=86400*9,
    data=>data.hourly.time[3]=data.hourly.time[4],
    data=>data.hourly.temperature_2m[6]=null,
    data=>data.hourly.temperature_2m=[],
    data=>data.hourly_units.temperature_2m='°F'
  ];
  for(const alter of invalid) {
    const data=sample(q);alter(data);
    assert.throws(()=>A.decodeWeather(q,data,true));
  }
  const data=sample(q);
  data.hourly.weather_code.fill(null);
  data.hourly.precipitation[6]=null;
  const r=A.decodeWeather(q,data);
  assert.equal(r.rain,null);assert.equal(r.condition,undefined);
  const old=legacy(q);
  assert.equal(A.decodeWeather(q,old,true).rain,5);
  assert.throws(()=>A.decodeWeather(q,old),/时区/);
  assert.throws(()=>A.decodeWeather(day(q.date,{...gz,zone:5.75}),old,true),/时差/);
  assert.throws(()=>A.decodeWeather(q,{...old,timezone:'Europe/London'},true),/时差/);
  old.daily.temperature_2m_min[0]=null;
  assert.throws(()=>A.decodeWeather(q,old,true),/气温/);
});
test('用户未点击时不联网。断网、非成功状态、空值、手动导入后可重试',async()=>{
  const q=day(),events=[];
  let n=0;
  const s=A.weatherSession(x=>events.push(x),async(url,opts)=>{
    assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
    switch(++n) {
      case 1: throw TypeError('offline');
      case 2: return {ok:false};
      case 3: return response(null);
      default: return response(sample(q));
    }
  });
  s.select(day('1930-01-01'));await s.lookup();
  s.select(q);s.select(q);
  assert.equal(events.length,2);assert.equal(n,0);
  for(let i=0;i<3;i++) {await s.lookup();assert.equal(events.at(-1).status,'error');}
  s.imported('{');assert.match(events.at(-1).message,/JSON/);
  s.imported(JSON.stringify(legacy(q)));assert.equal(events.at(-1).manual,true);assert.equal(n,3);
  await s.lookup();assert.equal(events.at(-1).result.n,24);
});
test('旧请求延迟返回、连续切换出生地和时区，均不得覆盖新结果',async()=>{
  const q=day(),other=day(q.date,st),events=[];
  let resolve,prior;
  const s=A.weatherSession(x=>events.push(x),(url,{signal})=>{
    if(!prior) {
      prior=signal;
      return new Promise(r=>{resolve=r});
    }
    return response(sample(other));
  });
  s.select(q);const before=s.lookup();
  s.select(other);assert.ok(prior.aborted);
  await s.lookup();
  assert.equal(events.at(-1).day.site.name,'汕头');
  resolve(response(sample(q)));await before;
  assert.equal(events.at(-1).day.site.name,'汕头');
  s.select(day(q.date,{...st,zone:5.75}));assert.equal(events.at(-1).status,'ready');
  s.select(null);assert.equal(events.at(-1).day,null);
});
test('超时确实中止请求，再试和离线导入均可恢复',async()=>{
  const q=day(),events=[];
  let n=0,aborted=false;
  const s=A.weatherSession(x=>events.push(x),(url,{signal})=>{
    if(++n>1) return response(sample(q));
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(Error('aborted'))}));
  },8);
  s.select(q);await s.lookup();
  assert.ok(aborted);assert.match(events.at(-1).message,/超时/);
  s.imported(JSON.stringify(sample(q)));assert.equal(events.at(-1).manual,true);
  await s.lookup();assert.equal(events.at(-1).status,'result');
});
