'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {ray,critical,advance,worldModel,crossSection}=require('../src/lab.js');
const close=(v,target,eps=1e-10)=>assert.ok(Math.abs(v-target)<=eps,`${v} vs ${target}`);

test('Schwarzschild: photon capture threshold, weak field limit and numerical convergence',()=>{
  const deflect=b=>ray(b,[])-Math.PI;
  assert.equal(ray(.999*critical,[]),0);
  assert.ok(deflect(1.01*critical)>Math.PI);
  assert.ok(deflect(1.05*critical)>deflect(7));
  close(deflect(1000),4/1000,1.3e-5);
  for(const b of [5.3,6,10,20]){
    const fine=ray(b,[],0,Math.PI/1536,1536*3+1);
    close(ray(b,[]),fine,2.5e-5);
  }
});

test('Galaxy: symmetric kicks conserve momentum and remove coincident singularities',()=>{
  const bodies=[{x:1,y:1,vx:0,vy:.1,mu:.05},{x:-1,y:-1,vx:0,vy:-.25,mu:.02}];
  for(let i=0;i<400;i++)advance(bodies,.02);
  for(const coord of ['vx','vy'])close(bodies.reduce((sum,p)=>sum+p.mu*p[coord],0),0);
  assert.equal(bodies.length,2);
  bodies[1].x=bodies[0].x;bodies[1].y=bodies[0].y;
  advance(bodies,.02);
  assert.equal(bodies.length,1);close(bodies[0].mu,.07);
  close(bodies[0].vx,0);close(bodies[0].vy,0);
});

test('Idealized planet: obliquity, phases, irradiance and apparent solar size',()=>{
  const phase=worldModel(23.4,0,1,false);
  close(phase.declination*180/Math.PI,23.4);
  close(worldModel(90,Math.PI,1,false).declination,-Math.PI/2);
  close(worldModel(90,Math.PI/2,1,false).declination,0);
  close(worldModel(0,0,1,false).declination,0);
  close(phase.flux,1361);close(phase.diameter,.533,.001);
  close(worldModel(23.4,0,2,false).flux,phase.flux/4);
  close(worldModel(23.4,0,2,true).flux,phase.flux/2);
  for(let tilt=0;tilt<=90;tilt+=5)for(let day=0;day<365;day+=11){
    const {sun,lat,declination,second}=worldModel(tilt,day*Math.PI*2/365,1,true);
    close(Math.hypot(...sun),1);close(Math.hypot(...second),1);
    close(sun[1]*Math.cos(lat)+sun[2]*Math.sin(lat),Math.sin(declination));
  }
});

test('Earth: cross sections reflect spherical geometry at layer boundaries',()=>{
  assert.deepEqual(crossSection(0),[0,0,0,0]);
  assert.deepEqual(crossSection(6371),[1,6341/6371,3480/6371,1221/6371]);
  for(const [i,d] of [[1,30],[2,2891],[3,5150]]){
    close(crossSection(d)[i],0);
    assert.ok(crossSection(d+1)[i]>0);
  }
  for(let i=1;i<6371;i+=13){
    const current=crossSection(i),previous=crossSection(i-1);
    assert.ok(current.every((r,k)=>r>=previous[k]&&r<=1&&(k===0||r<=current[k-1])));
  }
});
