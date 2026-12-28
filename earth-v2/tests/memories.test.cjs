'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const modules=['sky','time','history','future','journey','skies','memories'];
const source=modules.map(f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n;\n');
const {M,C,S,F}=new Function(source+'\nreturn {M:Memories,C:Chrono,S:Skies,F:Future}')();
const city=name=>C.cities.find(p=>p.name===name);
const BJ=city('北京'),SYD=city('悉尼'),NYC=city('纽约');
const day=M.inspect('2000-01-01',BJ,null);
const now=Date.parse('2026-12-28T16:00Z'),zh=cn=>cn;

test('Duet uses mean-radius great circles and independently projects each evening',()=>{
  assert.equal(M.distance(BJ,BJ),0);
  const anti={lat:-BJ.lat,lon:BJ.lon-180};
  assert.ok(Math.abs(M.distance(BJ,anti)-Math.PI*6371.0088)<.001);
  const p=M.inspect('2000-02-14',SYD,null);
  const intersection=M.common(day,p);
  assert.ok(intersection.length>0);
  assert.equal(M.season(zh,day),'冬');
  assert.equal(M.season(zh,p),'夏');
  for(const st of intersection){
    assert.ok(st.alt>0&&p.sky.entries.find(v=>v.id===st.id).alt>0);
  }
  assert.deepEqual(intersection.map(x=>x.id),M.common(p,day).map(x=>x.id));
  assert.equal(C.local(p.plan.evening,SYD.zone).iso,p.iso);
});
test('Leap dates and missing wall times never silently normalise to another day',()=>{
  const leap=M.inspect('2000-02-29',BJ,null);
  const dates=M.anniversaries(leap,now,8);
  assert.deepEqual(dates.map(t=>C.local(t,BJ.zone).iso),['2028-02-29','2032-02-29']);
  const march=M.inspect('2000-03-14',NYC,C.resolve('2000-03-14','02:30',NYC.zone)[0]);
  assert.equal(C.resolve('2027-03-14','02:30',NYC.zone).length,0);
  assert.equal(C.local(M.anniversaries(march,now,3)[0],NYC.zone).iso,'2028-03-14');
  const replacement=M.milestones(march,now,zh).find(r=>r.title==='下一次生日');
  assert.equal(C.local(replacement.ms,NYC.zone).iso,'2027-03-14');
  assert.equal(C.local(replacement.ms,NYC.zone).time,'12:00');
});
test('Letters use future milestones, true phase angles and local totality only',()=>{
  const rows=M.milestones(day,now,zh);
  assert.ok(rows.every((r,i)=>r.ms>now&&(!i||r.ms>=rows[i-1].ms)));
  const date=rows.find(r=>r.title.includes('10,000 个')).ms;
  assert.equal(C.stats(day.day.start,date,BJ).days,9999);
  assert.equal(rows.find(r=>r.title.includes('1,000,000,000')).ms,day.day.start+1e12);
  const full=rows.find(r=>r.title.includes('满月')).ms;
  assert.ok(Math.abs(S.elongation(full)-180)<.001);
  assert.ok(full<Date.parse('2027-02-01'));
  const twin=rows.find(r=>r.title.includes('相近')).ms;
  assert.ok(Math.abs((S.elongation(twin)-S.elongation(day.plan.origin)+540)%360-180)<=15);
  const eclipse=rows.find(r=>r.title.includes('月全食')).ms;
  assert.ok(F.list(day.iso,BJ,now).some(r=>r.focus?.title==='月全食'&&r.focus.best===eclipse));
});
test('Letter reminders are private, escape free text and fold at 75 UTF-8 bytes',()=>{
  const future=Date.parse('2032-11-21T11:00Z');
  const plain=M.invitation(future,'',now,zh);
  assert.match(plain,/DTSTART:20321121T110000Z\r\n/);
  assert.match(plain,/CLASS:PRIVATE\r\n/);
  assert.doesNotMatch(plain,/2000|北京|Asia\/|LOCATION:|生日/);
  const content=M.invitation(future,'文字🌜'.repeat(50)+'，\\;,\r\nBEGIN:VEVENT\r\nEND:VEVENT',now,zh);
  assert.ok(content.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
  assert.equal(content.split('\r\n').filter(l=>l==='BEGIN:VEVENT').length,1);
  assert.equal(content.split('\r\n').filter(l=>l==='END:VEVENT').length,1);
  assert.ok(content.replace(/\r\n /g,'').includes('🌜，\\\\\\;\\,\\nBEGIN:VEVENT\\nEND:VEVENT'));
});
test('Life stars remain separated for identical dates and fingerprints are repeatable',()=>{
  const rows=Array.from({length:16},(_,i)=>({iso:day.iso,label:'星 '+i}));
  const code=M.artCode(day),pts=M.buildLifePoints(rows,code);
  assert.equal(M.artCode({...day}),code);
  assert.notEqual(M.artCode({...day,place:NYC}),code);
  assert.notEqual(M.artCode({...day,birth:day.plan.origin}),code);
  assert.deepEqual(M.buildLifePoints(rows,code),pts);
  assert.ok(pts.every(p=>Math.hypot(p.x,p.y)<1));
  for(let i=0;i<pts.length;i++)for(let j=0;j<i;j++)
    assert.ok(Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y)>.11);
});
test('Film has six precise cuts and regenerates all private sky and globe data',()=>{
  assert.deepEqual([0,5,10,16,22,28,35,36].map(t=>M.shotAt(t).i),[0,1,2,3,4,5,5,5]);
  const a=M.filmSource(day,true),b=M.filmSource(M.inspect('1995-12-11',NYC,null),true);
  assert.equal(a.age,undefined);
  assert.equal(a.place.name,'');
  assert.equal(a.ms,b.ms);
  assert.deepEqual(a.sky.info,b.sky.info);
  assert.deepEqual(a.sky.entries,b.sky.entries);
  assert.equal(M.filmSource(day,false).place,BJ);
  const late=M.inspect('2000-01-01',BJ,C.resolve('2000-01-01','23:59',BJ.zone)[0]);
  assert.equal(M.hometownTime(day,10),day.day.start);
  assert.equal(M.hometownTime(day,12.5),day.ms);
  assert.equal(M.hometownTime(day,14),day.ms);
  assert.equal(M.hometownTime(day,16),day.plan.evening);
  assert.equal(M.hometownTime(late,16),late.ms);
});
