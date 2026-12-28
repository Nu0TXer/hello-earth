'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Astro=require('../src/sky.js');
const source=k=>fs.readFileSync(path.join(__dirname,'../src/'+k+'.js'),'utf8');
const Future=Function(source('future')+'\n;return Future;')();
const K=Function('Astro','Future',source('skies')+'\n;return Skies;')(Astro,Future);
const within=(actual,expected,tol)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected+' ±'+tol);
const j2000=Date.UTC(2000,0,1,12);
const D=86400000;

test('JPL Horizons DE441 at JD 2451545, heliocentric ecliptic, AU',()=>{
  const rows=K.planets(j2000);
  const truth=[
    [0,-.1300936053754522,-.4472876181353563,-.02459830695805179,.00002],
    [2,-.1771587841839055,.9672193524609504,-.000001139275508446145,.00005],
    [4,4.001177161126058,2.938576106966103,-.101785276633744,.015],
    [7,16.81204696805288,-24.99176288928469,.1272228799202476,.012]
  ];
  for(const [i,x,y,z,limit] of truth){
    const b=rows[i];
    assert.ok(Math.hypot(x-b.x,y-b.y,z-b.z)<limit,b.en);
  }
  assert.throws(()=>K.planets(Date.UTC(2050,0,2)),RangeError);
  assert.throws(()=>K.planets(NaN),RangeError);
  for(let year=1900;year<=2050;year+=5){
    const ms=Date.UTC(year,0,1),bodies=K.planets(ms);
    assert.equal(bodies.length,8);
    for(const b of bodies){
      assert.ok(b.r>=b.a*(1-b.e)&&b.r<=b.a*(1+b.e));
      within(Math.hypot(b.x,b.y,b.z),b.r,1e-10);
      assert.ok(b.lon>=0&&b.lon<360&&Math.abs(b.lat)<8);
      assert.ok(b.period>87&&b.period<61000);
    }
    const apparent=K.apparent(ms,Astro.snapshot(ms,{lat:90,lon:-180}));
    assert.equal(apparent.length,7);
    assert.ok(apparent.every(x=>Math.abs(x.alt)<=90&&x.az>=0&&x.az<360));
  }
});

test('NASA GSFC phase table, all 13 full moons in 2026, interval defined as (start, end]',()=>{
  const refs=['01-03T10:03','02-01T22:09','03-03T11:38','04-02T02:12','05-01T17:23',
    '05-31T08:45','06-29T23:57','07-29T14:36','08-28T04:18','09-26T16:49','10-26T04:12',
    '11-24T14:53','12-24T01:28'];
  let t=Date.UTC(2026,0,1);
  for(const token of refs){
    const expected=Date.parse('2026-'+token+'Z');
    const next=K.nextFullMoon(t);
    within(next,expected,5*60000);
    within(K.elongation(next),180,1e-6);
    assert.equal(K.moonCount(t,next),1);
    assert.equal(K.moonCount(t,next-1),0);
    t=next;
  }
  assert.equal(K.moonCount(Date.UTC(2026,0,1),Date.UTC(2027,0,1)),13);
});

test('NASA GSFC central path data for three solar eclipses, WGS84 angular and timing checks',()=>{
  const table=[
    ['2027-08-02','10:00',26+53.3/60,31+.8/60,1.079,81,383.2],
    ['2028-07-22','04:02',-(34+9.9/60),151+34.1/60,1.051,28,227.2],
    ['2035-09-02','02:00',28+17.9/60,159+32/60,1.032,68,173.7]
  ];
  for(const [date,ut,lat,lon,ratio,alt,seconds] of table){
    const t=Date.parse(date+'T'+ut+'Z'),site=K.eclipseAt(date,t);
    within(site.lat,lat,.002);within(site.lon,lon,.002);
    within(site.ratio,ratio,.001);
    const g=K.groundAt(site,site);
    within(g.alt,alt,.65);
    assert.ok(Math.hypot(g.x,g.y)<1e-9&&g.r>1);
    const extent=sign=>{
      let lo=0,hi=300;
      for(let i=0;i<15;i++){
        const mid=(lo+hi)/2,p=K.groundAt(K.eclipseAt(date,t+sign*mid*1000),site);
        if(Math.hypot(p.x,p.y)+1<p.r)lo=mid;else hi=mid;
      }
      return lo;
    };
    within(extent(1)+extent(-1),seconds,2);
    assert.equal(K.eclipseAt(date,t+D),null);
  }
});

test('Moon orientation follows the tangent direction of the Sun at opposite observing sites',()=>{
  const plus={lat:39.9,lon:116.41},minus={lat:-39.9,lon:-63.59},t=Date.UTC(2026,7,17,12);
  const north=Astro.snapshot(t,plus).info,south=Astro.snapshot(t,minus).info;
  within(Math.cos(north.brightLimb-south.brightLimb),-1,.002);
  within(Math.cos(north.moonRoll-south.moonRoll),-1,.002);
  within(Astro.limb(0,30,{az:90,alt:0}),0,1e-12);
  within(Astro.limb(90,0,{az:90,alt:90}),-Math.PI/2,1e-12);
  for(const lat of [-90,-23.5,0,23.5,90]){
    const q=Astro.snapshot(t,{lat,lon:180}).info;
    assert.ok(Number.isFinite(q.brightLimb)&&Number.isFinite(q.moonRoll));
  }
});

test('HYG subset retains the indices used by the original constellation paths',()=>{
  const raw=Buffer.from(source('skies').match(/const hygBytes='([^']+)'/)[1],'base64');
  const entries=JSON.parse(source('sky').split('const stars = ')[1].split(';')[0]);
  assert.equal(raw.length,6*8920);
  entries.forEach(([ra,dec],i)=>{
    const x=raw.readUInt16LE(6*i)*360/65535,y=raw.readUInt16LE(6*i+2)*180/65535-90;
    const gap=Math.hypot((((x-ra+540)%360)-180)*Math.cos(dec*Math.PI/180),y-dec);
    assert.ok(gap<.25,'index '+(i+1));
  });
});
