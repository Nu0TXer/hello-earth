// UTC milliseconds throughout. A numeric zone is a fixed offset in hours east of UTC.
const Chrono = (() => {
  'use strict';
  const DAY=86400000, HOUR=3600000;
  const cities = [
    ['北京',39.9,116.41], ['汕头',23.35,116.68], ['广州',23.13,113.26],
    ['潮州',23.66,116.62], ['揭阳',23.55,116.37], ['深圳',22.54,114.06],
    ['上海',31.23,121.47], ['南京',32.06,118.8], ['杭州',30.27,120.16],
    ['武汉',30.59,114.31], ['长沙',28.23,112.94], ['西安',34.34,108.94],
    ['成都',30.57,104.07], ['重庆',29.56,106.55], ['福州',26.08,119.3],
    ['厦门',24.48,118.09], ['香港',22.32,114.17,'Asia/Hong_Kong'],
    ['澳门',22.2,113.55,'Asia/Macau'], ['台北',25.04,121.56,'Asia/Taipei'],
    ['拉萨',29.65,91.13], ['乌鲁木齐',43.82,87.62], ['哈尔滨',45.8,126.53],
    ['东京',35.68,139.65,'Asia/Tokyo'], ['新加坡',1.29,103.85,'Asia/Singapore'],
    ['伦敦',51.51,-.13,'Europe/London'], ['纽约',40.71,-74.01,'America/New_York'],
    ['悉尼',-33.87,151.21,'Australia/Sydney'], ['加德满都',27.72,85.32,'Asia/Kathmandu'],
    ['加尔各答',22.53,88.37,'Asia/Kolkata'], ['奥克兰',-36.87,174.77,'Pacific/Auckland'],
    ['巴黎',48.87,2.33,'Europe/Paris'], ['特罗姆瑟',69.65,18.96,'Europe/Oslo'],
    ['开罗',30.05,31.25,'Africa/Cairo'], ['洛杉矶',34.05,-118.24,'America/Los_Angeles'],
    ['布宜诺斯艾利斯',-34.6,-58.45,'America/Argentina/Buenos_Aires']
  ].map(([name,lat,lon,zone='Asia/Shanghai'])=>Object.freeze({name,lat,lon,zone}));

  // Display names only. Calendar exports and time calculations use the original IANA zone.
  function zoneLabel(zone) {
    if(typeof zone==='number') return '固定时差';
    return zone==='Asia/Shanghai'?'北京时间':zone;
  }
  const formats=new Map();
  const pad=n=>String(n).padStart(2,'0');
  const dateAt=t=>new Date(t).toISOString().slice(0,10);
  function validDate(iso) {
    return /^\d{4}-\d\d-\d\d$/.test(iso) && Number.isFinite(Date.parse(iso)) &&
      dateAt(Date.parse(iso))===iso;
  }
  function offsetMs(ms,zone) {
    if(typeof zone==='number') {
      if(!Number.isInteger(zone*4)||zone< -12||zone>14) throw RangeError('请输入 -12 至 +14 的 0.25 小时倍数');
      return zone*HOUR;
    }
    if(!zone) throw RangeError('请选择时区');
    if(!formats.has(zone)) formats.set(zone,new Intl.DateTimeFormat('en-GB',{
      timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',
      minute:'numeric',second:'numeric',hourCycle:'h23',calendar:'gregory',numberingSystem:'latn'
    }));
    const p={};
    for(const {type,value} of formats.get(zone).formatToParts(ms)) if(type!=='literal') p[type]=+value;
    return Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second)-Math.floor(ms/1000)*1000;
  }
  function local(ms,zone) {
    ms=Math.floor(ms);
    const delta=offsetMs(ms,zone), wall=ms+delta, str=new Date(wall).toISOString();
    const sec=Math.abs(delta)/1000;
    const utc='UTC'+(delta<0?'-':'+')+pad(Math.floor(sec/3600))+':'+pad(Math.floor(sec/60)%60)+
      (sec%60?':'+pad(sec%60):'');
    return {iso:str.slice(0,10),time:str.slice(11,16),utc,offset:delta/HOUR,
      hour:((wall%DAY+DAY)%DAY)/HOUR};
  }
  // Round event labels only. Do not put a last-minute event on the following civil day.
  function clock(ms,zone) {
    if(!Number.isFinite(ms)) return '—';
    const exact=local(ms,zone), rounded=local(ms+30000,zone);
    return rounded.iso===exact.iso ? rounded.time : exact.time;
  }
  function resolve(iso,time,zone) {
    if(!validDate(iso)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return [];
    const wall=Date.parse(iso+'T'+time+':00Z');
    if(typeof zone==='number') return [wall-offsetMs(wall,zone)];
    // Try offsets on both sides of a transition and verify the full inverse.
    const offsets=new Set([-36,-12,0,12,36].map(h=>offsetMs(wall+h*HOUR,zone)));
    return [...offsets].map(d=>wall-d).filter(t=>t+offsetMs(t,zone)===wall).sort((a,b)=>a-b);
  }
  function boundary(wall,zone) {
    const times=resolve(dateAt(wall),'00:00',zone);
    if(times.length) return times[0];
    // A midnight gap can skip minutes, hours, or (at the date line) an entire date.
    let a=wall-36*HOUR,b=wall+36*HOUR;
    while(b-a>1) {
      const t=Math.floor((a+b)/2);
      if(t+offsetMs(t,zone)<wall) a=t; else b=t;
    }
    return b;
  }
  function checkPlace({lat,lon}) {
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)
      throw RangeError('请检查经纬度');
  }
  function age(birth,at) {
    if(!validDate(birth)||!validDate(at)) throw RangeError('请检查日期');
    return +at.slice(0,4)-Number(birth.slice(0,4))-Number(at.slice(5)<birth.slice(5));
  }
  function stats(start,now,{zone}) {
    if(start>now) throw RangeError('出生时刻不能晚于现在');
    const from=local(start,zone).iso, to=local(now,zone).iso;
    return {days:(Date.parse(to)-Date.parse(from))/DAY,full:Math.floor((now-start)/DAY)};
  }

  // Self-contained for use in a blob Worker, including when opened directly from disk.
  function solarModel() {
    const R=Math.PI/180, D=86400000, H=3600000;
    const {sin,cos,asin,atan2,abs,floor,round}=Math;
    const horizon=sin(-.833*R), civil=sin(-6*R);
    const wrap=d=>(d%360+360)%360;
    // Same USNO solar coordinates, obliquity and sidereal angle as the sky projection.
    function solar(ms) {
      const d=ms/D-10957.5,t=d/36525;
      const g=(357.529+.98560028*d)*R;
      const l=(280.459+.98564736*d+1.915*sin(g)+.020*sin(2*g))*R;
      const e=(23.43929-.0000003563*d)*R, y=sin(l);
      const gmst=280.46061837+360.98564736629*d+t*t*(.000387933-t/38710000);
      const sd=sin(e)*y, lon=wrap(atan2(cos(e)*y,cos(l))/R-gmst+180)-180;
      return {sd,cd:Math.sqrt(1-sd*sd),lon};
    }
    function sun(ms,{lat,lon}) {
      const s=solar(ms),p=lat*R,h=(lon-s.lon)*R,x=s.cd*cos(h);
      const up=sin(p)*s.sd+cos(p)*x, north=cos(p)*s.sd-sin(p)*x, east=-s.cd*sin(h);
      return {sunAlt:asin(Math.min(1,Math.max(-1,up)))/R,sunAz:wrap(atan2(east,north)/R),
        dec:asin(s.sd)/R,lon:s.lon};
    }
    function altitude({lat,lon}) {
      const a=sin(lat*R),b=cos(lat*R);
      return ms=>{
        const s=solar(ms);
        return a*s.sd+b*s.cd*cos((lon-s.lon)*R);
      };
    }
    function transits(start,end,lon) {
      const events=[];
      for(let i=floor(start/D)-1;i<=floor(end/D)+1;i++) {
        let t=(i+.5-lon/360)*D;
        for(let k=0;k<4;k++) t-=(wrap(lon-solar(t).lon+180)-180)*D/360;
        const ms=round(t);
        if(start<=ms&&ms<end) events.push({type:'noon',ms});
      }
      return events;
    }
    function extremum(f,lo,hi,sign) {
      // Minimize or maximize in a bracket. A short polar window can lie between samples.
      while(hi-lo>50) {
        const w=(hi-lo)/3;
        if(sign*f(lo+w)<sign*f(hi-w)) lo+=w; else hi-=w;
      }
      return (lo+hi)/2;
    }
    function root(f,lo,hi,threshold,up) {
      while(hi-lo>.01) {
        const m=(lo+hi)/2;
        if((f(m)>=threshold)===up) hi=m; else lo=m;
      }
      return round((lo+hi)/2);
    }
    // Half-open interval [start,end) with crossings rounded to the nearest millisecond.
    // The same extrema partition is used for day labels, daylight and lifetime counts.
    function scan(start,end,place,detail) {
      const f=altitude(place),a=start-.5,b=end-.5;
      const step=abs(place.lat)>89.8?H/4:2*H;
      const points=[[a,f(a)],[b,f(b)]];
      let t=floor(a/step)*step, left=f(t-step),mid=f(t);
      for(;t<=b+step;t+=step) {
        const right=f(t+step);
        if(t>a&&t<b) points.push([t,mid]);
        const sign=left<mid&&mid>=right ? 1 : left>mid&&mid<=right ? -1 : 0;
        if(sign && (detail || abs(mid-horizon)<.05)) {
          const peak=extremum(f,t-step,t+step,sign);
          if(peak>a&&peak<b) points.push([peak,f(peak)]);
        }
        left=mid; mid=right;
      }
      points.sort((x,y)=>x[0]-y[0]);
      const events=detail?transits(start,end,place.lon):[];
      let rises=0,sets=0,daylight=0,litFrom=points[0][1]>=horizon?start:null;
      for(let i=1;i<points.length;i++) {
        const [lo,x]=points[i-1], [hi,y]=points[i];
        if((x>=horizon)!==(y>=horizon)) {
          const up=y>=horizon;
          if(up) rises++; else sets++;
          if(detail) {
            const ms=root(f,lo,hi,horizon,up);
            events.push({type:up?'rise':'set',ms});
            if(up) litFrom=ms;
            else {daylight+=ms-litFrom; litFrom=null;}
          }
        }
        if(detail&&(x>=civil)!==(y>=civil)) {
          const up=y>=civil;
          events.push({type:up?'dawn':'dusk',ms:root(f,lo,hi,civil,up)});
        }
      }
      if(!detail) return {rises,sets};
      if(litFrom!==null) daylight+=end-litFrom;
      events.sort((a,b)=>a.ms-b.ms);
      const result={start,end,events,daylight,polar:rises||sets?'':daylight?'极昼':'极夜'};
      for(const key of ['rise','set','noon','dawn','dusk'])
        result[key]=events.find(e=>e.type===key)?.ms??null;
      return result;
    }
    function tally(start,end,place) {
      if(abs(place.lat)<65) {
        // At these latitudes mean solar midnight is below -0.833° even at solstice,
        // and mean solar noon above it. There is one crossing per complete half-cycle.
        const f=altitude(place),shift=place.lon*D/360;
        const i=floor((start-.5+shift)/(D/2)),j=floor((end-.5+shift)/(D/2));
        const initial=Number(f(start-.5)>=horizon),last=Number(f(end-.5)>=horizon);
        const flips=j===i ? abs(last-initial) :
          abs(abs((i+1)%2)-initial)+j-i-1+abs(last-abs(j%2));
        return {rises:(flips+last-initial)/2,sets:(flips+initial-last)/2};
      }
      let rises=0,sets=0;
      for(let t=start;t<end;t+=128*D) {
        const n=scan(t,Math.min(end,t+128*D),place,false);
        rises+=n.rises; sets+=n.sets;
      }
      return {rises,sets};
    }
    return {sun,scan,tally};
  }
  const model=solarModel();
  function day(iso,place) {
    if(!validDate(iso)) throw RangeError('请填写完整、有效的日期');
    checkPlace(place);
    const wall=Date.parse(iso),start=boundary(wall,place.zone),end=boundary(wall+DAY,place.zone);
    if(start>=end||local(start,place.zone).iso!==iso) throw RangeError('当地时区跳过了这一天');
    return model.scan(start,end,place,true);
  }
  async function count(start,now,{lat,lon},signal) {
    checkPlace({lat,lon});
    if(!Number.isFinite(start)||!Number.isFinite(now)||start>now) throw RangeError('请检查出生时刻');
    const site={lat,lon},end=Math.floor(now)+1;
    const abort=()=>signal?.reason??new DOMException('已取消','AbortError');
    if(signal?.aborted) throw abort();
    if(Math.abs(lat)<65||end-start<7*DAY) return model.tally(start,end,site);
    if(typeof Worker==='function') {
      let url,worker,onCancel;
      try {
        const code="'use strict'; const model=("+solarModel.toString()+")(); onmessage=e=>postMessage(model.tally(...e.data));";
        url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        worker=new Worker(url);
        return await new Promise((resolve,reject)=>{
          onCancel=()=>reject(abort());
          signal?.addEventListener('abort',onCancel,{once:true});
          worker.onmessage=e=>resolve(e.data);
          worker.onerror=e=>{e.preventDefault(); reject(Error('Worker 不可用'));};
          worker.postMessage([start,end,site]);
        });
      } catch(error) {
        if(signal?.aborted) throw abort();
        // Some local-file viewers prohibit blob workers. Use short asynchronous batches.
      } finally {
        if(onCancel) signal?.removeEventListener('abort',onCancel);
        worker?.terminate();
        if(url) URL.revokeObjectURL(url);
      }
    }
    let rises=0,sets=0,at=start;
    while(at<end) {
      await new Promise(resolve=>setTimeout(resolve,0));
      if(signal?.aborted) throw abort();
      const until=performance.now()+5;
      do {
        const next=Math.min(end,at+(Math.abs(lat)>89.8?8:64)*DAY);
        const n=model.tally(at,next,site);
        rises+=n.rises; sets+=n.sets; at=next;
      } while(at<end&&performance.now()<until);
    }
    return {rises,sets};
  }
  return Object.freeze({cities:Object.freeze(cities),zoneLabel,resolve,local,clock,day,sun:model.sun,age,stats,count});
})();
if(typeof module!=='undefined'&&module.exports) module.exports=Chrono;
