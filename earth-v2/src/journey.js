// Pure functions. A day is a half-open interval on the UTC axis, never a list of 24 wall hours.
const Journey=(()=>{
  const minute=60000;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const labels={rise:'日出',noon:'正午',set:'日落',dusk:'入夜',birth:'出生',dawn:'晨光',day:'白昼',night:'夜空',low:'低点',start:'起点'};
  function prepare(day,place,iso,birth,clock){
    const {start,end,rise,dawn,noon}=day;
    const last=end-minute, span=end-start;
    const rounded=t=>{
      const snap=clamp(start+Math.round((t-start)/minute)*minute,start,last);
      // A few historical folds shift the offset by a non-integral number of minutes.
      return birth!=null&&Math.abs(snap-birth)<minute/2?birth:snap;
    };
    const at=h=>clock.resolve(iso,h,place.zone)[0];
    const origin=birth??at('16:30')??rise??noon??start;
    const events=day.events.filter(e=>e.type!=='dawn').map(e=>({...e}));
    if(birth!=null) events.push({type:'birth',ms:birth});
    if(!events.some(e=>e.type!=='birth')) events.push({type:'start',ms:start});
    let evening=at('21:00')??last;
    const alt=t=>clock.sun(t,place).sunAlt;
    // Keep the final viewpoint inside this local date, even if dusk passes midnight.
    if(alt(evening)>-12){
      for(let t=evening;t<end;t+=10*minute)if(alt(t)<alt(evening))evening=t;
      if(alt(last)<alt(evening))evening=last;
    }
    const begin=rounded(Math.min(rise!=null?rise-52*minute:(dawn??start),...events.map(e=>e.ms)));
    const finish=rounded(Math.max(evening,...events.map(e=>e.ms)));
    const marks=events.map(e=>({...e,ms:rounded(e.ms),label:labels[e.type]})).sort((a,b)=>a.ms-b.ms);
    const keys=[...new Set([begin,...marks.map(m=>m.ms),finish])].sort((a,b)=>a-b);
    const duration=15000;
    // Dwell at the selected minute and slow down near each horizon crossing.
    const pauses=marks.filter(e=>e.ms>=begin&&e.ms<=finish).map(e=>({
      ms:e.ms,len:e.type==='birth'?1650:e.type==='rise'||e.type==='set'?490:200
    }));
    const moving=duration-pauses.reduce((n,p)=>n+p.len,0);
    let elapsed=0,prev=begin;
    const stops=[{ms:begin,t:0}];
    for(const p of pauses){
      elapsed+=moving*(p.ms-prev)/Math.max(minute,finish-begin);
      stops.push({ms:p.ms,t:elapsed},{ms:p.ms,t:elapsed+=p.len});
      prev=p.ms;
    }
    stops.push({ms:finish,t:duration});
    // Seeking before the intro or beyond the epilogue must not rewind the clock on resume.
    const msPerTick=Math.max(minute,finish-begin)/moving;
    function frame(t){
      if(t<0)return rounded(begin+t*msPerTick);
      if(t>=duration)return finish;
      const j=stops.findIndex(s=>s.t>t);
      if(j<=0)return begin;
      const a=stops[j-1],b=stops[j];
      return rounded(a.ms+(t-a.t)/(b.t-a.t)*(b.ms-a.ms));
    }
    function position(ms){
      if(ms<begin)return (ms-begin)/msPerTick;
      const j=stops.findIndex(s=>s.ms>=ms);
      if(j===0)return 0;
      if(j<0)return duration;
      const a=stops[j-1],b=stops[j];
      return a.t+(ms-a.ms)/(b.ms-a.ms)*(b.t-a.t);
    }
    return {origin:rounded(origin),begin,finish,evening:rounded(evening),marks,keys,duration,span,frame,position,rounded,last};
  }
  function direction(az){return ['北','东北','东','东南','南','西南','西','西北'][Math.round(az/45)%8]}
  function duration(ms){
    const n=Math.round(ms/minute);
    return Math.floor(n/60)+' 小时 '+n%60+' 分';
  }
  function describe(day,ms,info,birth,city){
    const h=info.sunAlt,morning=info.sunAz<180;
    if(ms===birth)return ['你来到世界的那一刻',city+'的太阳在地平线'+(h>=0?'上':'下')+'方 '+Math.abs(h).toFixed(1)+'°。'];
    if(day.polar==='极昼')return ['太阳没有落下','这一天，'+city+'的太阳整日都在地平线附近或上方。'];
    if(day.polar==='极夜')return ['太阳没有升起','这一天，'+city+'没有日出。'+(h>-6?'此时，地平线附近仍有微光。':'')];
    if(h < -6)return [morning?'天亮之前':'星光接过了夜晚',city+'的地平线上方，星图里有 '+info.visible+' 颗亮星。'];
    if(h < 5)return [morning?'晨光抵达'+city:'暮色漫过'+city,'太阳靠近'+direction(info.sunAz)+'方的地平线，高度约 '+h.toFixed(1)+'°。'];
    const light='白昼约 '+duration(day.daylight)+'钟。';
    if(day.noon!=null&&Math.abs(ms-day.noon)<50*minute)return ['太阳行至中天','太阳高度 '+h.toFixed(1)+'°。'+light];
    return [morning?'阳光照进'+city:'影子渐渐拉长','太阳在'+direction(info.sunAz)+'方，高度 '+h.toFixed(1)+'°。'+light];
  }
  return {prepare,direction,duration,describe};
})();
if(typeof module!=='undefined')module.exports=Journey;

