const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {flyby}=require('../src/flight.js'),{parse,position,sample}=require('../src/survey.js');
const near=(a,b,delta)=>assert.ok(Math.abs(a-b)<delta,a+' vs '+b);
test('双曲线近掠模型的近地点、时间反演、比能与速度',()=>{
  for(const h of [500,32000,120000])for(const v of [1,6,45]){
    const rp=6371+h;
    near(flyby(h,v,0).r,rp,.00001);
    for(const t of [1,400,25000]){
      const p=flyby(h,v,t),q=flyby(h,v,-t),l=flyby(h,v,t-.001),r=flyby(h,v,t+.001);
      near(p.x,q.x,1e-7);near(p.y,-q.y,1e-7);
      assert.ok(p.r>=rp);
      near(.5*p.v**2-398600.4355/p.r,v*v*.5,1e-7);
      near(Math.hypot(r.x-l.x,r.y-l.y)/.002,p.v,1e-5);
    }
  }
});
test('空间站历元、TLE 校验位、轨道速度与两半球地面投影',()=>{
  const data=sample.flat().join('\n'),stations=parse(data);
  assert.throws(()=>parse(data.slice(0,-1)));
  assert.throws(()=>parse(data.replace('26361','26362')));
  assert.throws(()=>parse('unrelated text'));
  for(const [{epoch,rec},degrees] of stations.map((s,i)=>[s,i?41.47:51.63])){
    assert.equal(new Date(epoch).toISOString().slice(0,10),'2026-12-27');
    const now=position(rec,epoch);near(now.lat,0,1e-4);near(now.speed,7.66,.04);
    const rows=Array.from({length:101},(_,j)=>position(rec,epoch+j*60000));
    for(const r of rows){assert.ok(r.lon>=-Math.PI&&r.lon<=Math.PI);assert.ok(r.height>350&&r.height<480)}
    near(Math.max(...rows.map(r=>r.lat))*180/Math.PI,degrees,.32);
    near(Math.min(...rows.map(r=>r.lat))*180/Math.PI,-degrees,.32);
  }
});
test('近邻星目录按距离递增，包含天狼星和牛郎星',()=>{
 const text=fs.readFileSync(path.join(__dirname,'../src/neighbors.js'),'utf8');
 const rows=JSON.parse(text.split('const Nearby=')[1].trim().slice(0,-1));
 assert.equal(rows.length,285);
 rows.forEach(([,d,ra,dec],i)=>assert.ok(d>0&&(!i||d>=rows[i-1][1])&&ra>=0&&ra<24&&Math.abs(dec)<=90));
 near(rows[0][1],4.23,.03);near(rows.find(r=>r[0]==='Sirius')[1],8.6,.06);near(rows.find(r=>r[0]==='Altair')[1],16.8,.15);
});
test('离线版和部署版一致，不含用户路径、私有密钥或开发地址',()=>{
 const live=fs.readFileSync(path.join(__dirname,'../dist/index.html'));
 assert.ok(live.equals(fs.readFileSync(path.join(__dirname,'../../Hello, Earth.html'))));
 const script=live.toString('utf8').replace(/[a-z\d+/=]{200,}/gi,'');
 for(const pattern of [/[a-z]:[\\/]Users[\\/]/i,/BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/,/sediment:\/\//,/gh[pousr]_[0-9A-Za-z]{32,}/,/\{\{(?:DAY|NIGHT|AUDIO)\}\}/])assert.equal(pattern.test(script),false,String(pattern));
});
