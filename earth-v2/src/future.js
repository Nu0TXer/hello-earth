// Sources, conventions and validation in docs/future.md.
// Eclipse Predictions by Fred Espenak, NASA's GSFC
// Eclipse Predictions by Fred Espenak, www.EclipseWise.com
const Future = (()=>{
  'use strict';
  const DAY=86400000, HOUR=3600000, RAD=Math.PI/180;
  const NO='当地不可见', PART='仅可见部分过程', YES='当地可见', UNKNOWN='资料不足';
  const safety='https://science.nasa.gov/eclipses/safety/';
  // Solar: key, P1 / greatest / P4 (UT1 seconds from catalogue day), t0 (TD hours),
  // ΔT seconds, tan(f1), tan(f2), then x,y,d,l1,l2,μ polynomial rows of length 6,6,5,2.
  const solar={
    '2027-08-02':["2027Aug02T",27009,36397,45789,10,71.7,0.0046064,0.0045834,-0.019645,0.160063,17.76247,0.530596,-0.015464,328.42249,0.5447105,-0.2111569,-0.010181,0.0000138,0.0000137,15.002093,-0.0000444,-0.0001217,-0.000004,-0.0000128,-0.0000128,-0.0000091,0.0000037],
    '2028-07-22':["2028Jul22T",1651,10526,19389,3,72.1,0.0046016,0.0045786,-0.1543,-0.58638,20.18231,0.535236,-0.010847,223.37866,0.5449941,-0.1746077,-0.007974,-0.0000859,-0.0000854,15.001018,-0.0000226,-0.0001022,-0.000005,-0.0000123,-0.0000122,-0.0000095,0.0000029],
    '2030-06-01':["2030Jun01A",12879,23279,33676,6,76.9,0.004612,0.004589,-0.269346,0.551976,22.0613,0.566149,0.019911,270.53992,0.5056356,0.0210146,0.005582,-0.000013,-0.0000129,14.999707,0.0000191,-0.0001586,-0.000006,-0.0000097,-0.0000097,-0.0000058,-1e-7],
    '2035-09-02':["2035Sep02T",-2671,6930,16541,2,80.6,0.0046328,0.0046097,0.134339,0.348988,8.01771,0.541919,-0.004197,210.02995,0.5377713,-0.1584657,-0.014783,0.0001104,0.0001098,15.004648,-0.0000358,-0.0000595,-0.000002,-0.0000119,-0.0000118,-0.000008,0.0000023],
    '2041-10-25':["2041Oct25A",-4817,5702,16225,2,85.2,0.0047024,0.004679,0.363827,0.282723,-12.1786,0.56585,0.019614,213.98293,0.4645519,-0.2258087,-0.013773,-0.0000939,-0.0000934,15.002359,0.00003,0.0000497,0.000002,-0.0000103,-0.0000102,-0.0000054,0.0000029],
    '2057-07-01':["2057Jul01A",75368,85127,94882,24,88.8,0.0045998,0.0045769,0.1524,0.74862,23.0036,0.56474,0.01849,178.9595,0.50752,0.00984,-0.0032,-0.00004,-0.00004,14.9994,0,-0.00017,0,-0.00001,-0.00001,-0.00001,0],
    '2058-11-16':["2058Nov16P",5047,12098,19161,3,89.7,0.0047273,0.0047038,0.18428,1.12699,-18.7682,0.55308,0.00689,228.8283,0.5136,-0.18608,-0.0099,-0.00011,-0.00011,14.9994,0.00005,0.00006,0,-0.00001,-0.00001,-0.00001,0],
    '2063-08-24':["2063Aug24T",-4438,4838,14119,1,92.9,0.004623,0.0046,-0.07017,0.34423,11.1308,0.53146,-0.01463,194.3683,0.52328,-0.25968,-0.0136,0.00001,0.00001,15.0041,-0.00003,-0.00008,0,-0.00001,-0.00001,-0.00001,0],
    '2064-02-17':["2064Feb17A",14259,25130,35996,7,93.2,0.0047338,0.0047102,-0.16083,0.3217,-12.028,0.57243,0.02615,281.5188,0.45534,0.22246,0.014,0.00005,0.00005,15.0019,-0.00003,0.00005,0,-0.00001,-0.00001,-0.00001,0],
    '2074-01-27':["2074Jan27A",14222,24155,34091,7,100.6,0.0047487,0.0047251,0.07283,0.44235,-18.3395,0.55615,0.00994,281.844,0.53534,0.08635,0.0106,0.00011,0.00011,14.9993,-0.00004,0.0001,0,-0.00001,-0.00001,-0.00001,0],
    '2085-06-22':["2085Jun22A",1164,11966,22773,3,110.1,0.0046016,0.0045786,-0.17791,0.06534,23.42,0.55909,0.01286,224.4417,0.51612,-0.0574,-0.0003,0.0001,0.0001,14.9991,-0.00002,-0.00015,0,-0.00001,-0.00001,-0.00001,0],
    '2088-04-21':["2088Apr21T",28474,37797,47111,11,112.6,0.0046525,0.0046294,0.15702,0.46747,12.2741,0.53791,-0.0082,345.3625,0.55414,0.1427,0.0136,-0.0001,-0.0001,15.0034,0.00003,-0.0001,0,-0.00001,-0.00001,-0.00001,0],
    '2089-10-04':["2089Oct04T",-5304,4409,14131,1,113.9,0.0046728,0.0046496,-0.07392,0.25005,-4.5712,0.54184,-0.0043,197.84,0.53981,-0.16834,-0.0156,0.00011,0.00011,15.0045,0,0.00002,0,-0.00001,-0.00001,-0.00001,0],
    '2095-11-27':["2095Nov27A",-6821,3658,14139,1,119.6,0.0047381,0.0047145,0.1119,0.47802,-21.129,0.56999,0.02372,198.1465,0.49192,-0.1422,-0.0072,-0.00007,-0.00007,14.9979,0.00004,0.00011,0,-0.00001,-0.00001,-0.00001,0]
  };
  // Lunar: key, equatorial horizontal parallax (arcseconds), UT1 contact seconds
  // P1 [U1 [U2]] max [[U3] U4] P4, then sublunar latitude/east longitude at P1, max and P4.
  const lunar={
    '2027-02-20':["2027Feb20N",3621.6,[76309,83573,90810],[10.331667,43.933333,9.788333,14.721667,9.243333,-14.39]],
    '2027-08-17':["2027Aug17N",3247.8,[19432,26025,32594],[-12.785,-81.193333,-12.411667,-107.89,-12.035,-134.49]],
    '2028-01-12':["2028Jan12P",3652,[7644,13486,15181,16899,22730],[23.006667,-30.871667,22.688333,-60.98,22.358333,-91.146667]],
    '2028-07-06':["2028Jul06P",3339.4,[56643,61720,65984,70253,75333],[-23.558333,124.04,-23.288333,86.468333,-23.003333,48.856667]],
    '2028-12-31':["2028Dec31T",3484.3,[50607,54437,58567,60722,62888,67014,70834],[23.591667,148.426667,23.326667,107.89,23.043333,67.361667]],
    '2032-04-25':["2032Apr25T",3405.4,[44512,48455,52824,54816,56794,61173,65110],[-13.45,172.485,-13.835,130.99,-14.21,89.543333]],
    '2033-10-08':["2033Oct08T",3687.1,[29907,33217,36931,39307,41696,45403,48711],[5.311667,-129.145,5.81,-166.825,6.305,155.481667]],
    '2037-01-31':["2037Jan31T",3674.2,[41034,44478,48498,50421,52355,56370,59810],[17.848333,-169.14,17.543333,153.341667,17.223333,115.811667]],
    '2043-03-25':["2043Mar25T",3282.9,[41449,45790,50636,52243,53882,58708,63050],[-0.886667,-172.253333,-1.616667,143.985,-2.345,100.168333]],
    '2051-10-19':["2051Oct19T",3687.1,[59575,62876,66503,69023,71555,75176,78475],[9.453333,106.546667,9.916667,68.701667,10.371667,30.85]],
    '2058-06-06':["2058Jun06T",3616.2,[59521,62833,66315,69257,72198,75682,78989],[-22.518333,110.036667,-22.848333,71.118333,-23.16,32.23]],
    '2066-01-11':["2066Jan11T",3291.2,[43338,47709,52424,54191,55943,60668,65035],[21.73,179.856667,21.356667,136.113333,20.968333,92.401667]]
  };
  const transit={'2032-11-13':['06:41','08:54','11:07'],'2039-11-07':['07:17','08:46','10:15'],'2098-11-10':['04:35','07:16','09:57']};
  const extra=[
    ['2027-02-20','二月的半影月食','月球走进地球的半影，月面一侧亮度略降。亮度变化细微，试着在相同曝光下比较前后的照片。'],
    ['2027-08-17','八月的半影月食','地球的半影只掠过部分月面。肉眼可能分辨不出亮度的变化。'],
    ['2028-01-12','月缘的一小片阴影','本影轻擦月面，缺口很小。留意靠近食甚的几分钟。'],
    ['2028-07-06','七月的月偏食','看地球的弧形影子慢慢移过月面。偏食阶段约 142 分钟，前后的半影较难察觉。']
  ].map(([date,title,text])=>({date,year:+date.slice(0,4),title,text,url:'https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html'}));

  // Reconcile V1's older shadow convention with the contact model actually displayed.
  function catalogue(){
    return Era.events.concat(extra).map(item=>{
      const {date,year}=item, L=lunar[date], S=solar[date];
      if(!L&&!S){
        if(transit[date]){
          const [start,peak,end]=transit[date].map(h=>Date.parse(date+'T'+h+':00Z'));
          return {...item,kind:'水星凌日',start,peak,end,scale:'地心 UT',reason:'只有地心接触时刻，未计算本站的视差、太阳高度及接触时刻。宜看专业直播。'};
        }
        if(date==='2029-04-13'){
          const peak=Date.parse(date+'T21:45Z');
          return {...item,kind:'小行星近地',start:peak,peak,end:peak+60000,scale:'UTC',instant:true,
            source:'https://neo.ssa.esa.int/search-for-asteroids?des=99942+Apophis&tab=closeapp',
            reason:'只给出最接近地球的时刻。当地亮度、轨迹与可见时段需查站心星历。'};
        }
        return {...item,kind:'彗星回归',annual:true,reason:'仅有预计年份，亮度和观测窗口仍待后续星历。'};
      }
      const zero=Date.parse(date+'T00:00:00Z'),key=(L||S)[0];
      const times=(L?L[2]:S.slice(1,4)).map(s=>zero+s*1000);
      const kind=L?({T:'月全食',P:'月偏食',N:'半影月食'}[key[9]]):({T:'日全食',A:'日环食',P:'日偏食'}[key[9]]);
      const nasa=S&&year<=2041;
      const source='https://'+(['2051Oct19T','2066Jan11T','2085Jun22A'].includes(key)?'':'www.')+
        'eclipsewise.com/'+(L?'lunar/LEprime/2001-2100/LE':'solar/SEprime/2001-2100/SE')+key+'prime.html';
      const bessel=nasa?'https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE'+key+'beselm.html':null;
      let {text,title}=item;
      if(L&&times.length===7){
        const minutes=Math.round((times[4]-times[2])/60000);
        text=text.replace(/\d+ 分钟/,minutes+' 分钟');
        if(year===2058) title='持续约 '+minutes+' 分钟的月全食阶段';
      }
      return {...item,title,text,times,start:times[0],peak:times[times.length>>1],end:times.at(-1),
        scale:'UT1',zero,kind,source,bessel,solar:!!S,lunar:!!L};
    }).sort((a,b)=>a.year-b.year||(a.peak||0)-(b.peak||0));
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const wrap=a=>(a%360+360)%360;
  const inside=(ms,intervals)=>intervals.some(([a,b])=>a<=ms&&ms<=b);
  const crop=(ranges,start,end)=>ranges.map(([a,b])=>[Math.max(start,a),Math.min(end,b)]).filter(([a,b])=>a<b);
  // Critical points are included before bisection so a grazing pass is not lost
  // merely because both endpoints of a regular sampling step are below the horizon.
  function maximum(fn,lo,hi){
    for(let i=0;i<47;i++){
      const l=(lo*2+hi)/3,r=(lo+hi*2)/3;
      if(fn(l)>fn(r)) hi=r; else lo=l;
    }
    return (lo+hi)/2;
  }
  function crossing(fn,a,b){
    const rising=fn(a)<0;
    while(b-a>100){
      const m=(a+b)/2;
      if((fn(m)<0)===rising) a=m; else b=m;
    }
    return (a+b)/2;
  }
  function above(fn,start,end){
    const samples=[start,maximum(fn,start,end),maximum(t=>-fn(t),start,end),end].sort((a,b)=>a-b);
    const spans=[];
    let open=fn(start)>=0?start:null;
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1],b=samples[i];
      if((fn(a)<0)===(fn(b)<0)) continue;
      const t=crossing(fn,a,b);
      if(open===null) open=t;
      else {spans.push([open,t]);open=null;}
    }
    if(open!==null) spans.push([open,end]);
    return spans.filter(([a,b])=>b-a>100);
  }
  // WGS84, sea level. Equatorial radii. H is west-positive; azimuth is east from north.
  function observer({lat,lon}){
    const p=lat*RAD,U=Math.atan((1-1/298.257223563)*Math.tan(p));
    const c=Math.cos(p),s=Math.sin(p),r=Math.cos(U),z=(1-1/298.257223563)*Math.sin(U);
    function sky(dec,H,parallax=0){
      const m=Math.cos(dec)*Math.cos(H)-r*parallax,n=Math.sin(dec)-z*parallax;
      const east=-Math.cos(dec)*Math.sin(H),north=c*n-s*m,up=c*m+s*n;
      return {alt:Math.atan2(up,Math.hypot(north,east))/RAD,az:wrap(Math.atan2(east,north)/RAD)};
    }
    return {lon,r,z,sky};
  }
  function lunarView(event,site){
    const [,hp,,xy]=lunar[event.date],{start,peak,end}=event;
    const beta=observer(site),parallax=Math.sin(hp/3600*RAD);
    const [p1,l1,p2,l2,p3,l3]=xy;
    const unwrap=x=>l2+wrap(x-l2+180)-180;
    function direction(t){
      const a=(t-peak)*(t-end)/((start-peak)*(start-end));
      const c=(t-start)*(t-peak)/((end-start)*(end-peak)),b=1-a-c;
      const dec=(a*p1+b*p2+c*p3)*RAD,H=(site.lon-a*unwrap(l1)-b*l2-c*unwrap(l3))*RAD;
      return beta.sky(dec,H,parallax);
    }
    const visible=above(t=>direction(t).alt,start,end);
    const contacts=event.times;
    const names={7:['半影食始','初亏','食既','食甚','生光','复圆','半影食终'],
      5:['半影食始','初亏','食甚','复圆','半影食终'],3:['半影食始','食甚','半影食终']}[contacts.length];
    const phases=[['半影月食',start,end]];
    if(contacts.length>=5) phases.unshift(['月偏食',contacts[1],contacts.at(-2)]);
    if(contacts.length===7) phases.unshift(['月全食',contacts[2],contacts[4]]);
    return {visible,peak,phases,direction,contacts,names,
      reason:visible.length?'月心在地平线上方的时段与食相相交。':'整场月食期间，月心都在当地地平线下。'};
  }
  function solarView(event,site){
    const [,,,,t0,dt,tan1,tan2,...coeff]=solar[event.date];
    const {lon,r,z,sky}=observer(site);
    const tBase=event.zero+t0*HOUR-dt*1000;
    function shadow(ms){
      const t=(ms-tBase)/HOUR;
      const poly=i=>coeff[i]+t*(coeff[i+6]+t*((i<5?coeff[i+12]:0)+(i<2?t*coeff[i+17]:0)));
      const d=poly(2)*RAD,h=(poly(5)+lon-dt*360.98564736629/86400)*RAD;
      const rc=r*Math.cos(h),sd=Math.sin(d),cd=Math.cos(d);
      const xi=r*Math.sin(h),eta=z*cd-rc*sd,zeta=z*sd+rc*cd;
      const axis=Math.hypot(poly(0)-xi,poly(1)-eta);
      const outer=poly(3)-zeta*tan1,inner=poly(4)-zeta*tan2;
      return {outer:outer-axis,inner:Math.abs(inner)-axis,delta:inner,d,h,
        magnitude:(outer-axis)/(outer+inner)};
    }
    const direction=t=>{const {d,h}=shadow(t);return sky(d,h);};
    const gap=t=>shadow(t).outer;
    const top=maximum(gap,event.start,event.end);
    const margin=event.year<2050?.0005:.0015;
    if(Math.abs(gap(top))<margin&&direction(top).alt>-1)
      return {unknown:true,reason:'接近日偏食边界，需以更新的高精度食带图确认。'};
    if(gap(top)<=0) return {visible:[],reason:'当地与月球半影没有交集。'};
    const contact=(fn,from,to)=>(fn(from)>=0?from:crossing(fn,from,to));
    const a=contact(gap,event.start,top);
    const b=gap(event.end)>=0?event.end:crossing(gap,top,event.end);
    const visible=above(t=>direction(t).alt,a,b);
    if(!visible.length) return {visible,reason:'当地日月视圆相交时，太阳中心位于地平线下。'};
    if(event.bessel&&visible.some(([x,y])=>x<tBase-3*HOUR||y>tBase+3*HOUR))
      return {unknown:true,reason:'接触时刻超出本页所用 NASA 根数的验证区间。'};
    const peak=maximum(t=>shadow(t).magnitude,a,b);
    const phases=[['日偏食',a,b]],contacts=[a,peak,b],names=['初亏','食甚','复圆'];
    const core=t=>shadow(t).inner;
    const central=maximum(core,a,b),borderline=Math.abs(core(central))<margin;
    if(core(central)>margin){
      const second=crossing(core,a,central),third=crossing(core,central,b);
      phases.unshift([shadow(central).delta<0?'日全食':'日环食',second,third]);
      contacts.splice(1,1,second,peak,third);
      names.splice(1,1,'食既','食甚','生光');
    }
    if(borderline) phases[0][0]='日食';
    return {visible,peak,phases,direction,contacts,names,
      reason:borderline?'靠近中心食带边界，只确认日食，无法可靠区分全食、环食或偏食。':'按本站坐标求日月视圆相切时刻，只取太阳中心在地平线上方的时段。'};
  }

  function labelDirection({alt,az}){
    if(alt>89.5) return '近天顶';
    const name=['正北','东北','正东','东南','正南','西南','正西','西北'][Math.round(az/45)%8];
    return name+' '+(Math.round(az)%360)+'°';
  }
  function displayRange(start,end,zone,base){
    const a=Chrono.local(start,zone),b=Chrono.local(end,zone);
    const date=base||a.iso,changed=a.offset!==b.offset;
    const label=(t,w)=>(w.iso===date?'':w.iso+' ')+Chrono.clock(t,zone)+(changed?' '+w.utc:'');
    return label(start,a)+'–'+label(end,b);
  }
  function makeView(item,birth,site,now){
    const {zone,name}=site;
    if(item.annual) return {...item,status:UNKNOWN,date:item.year+' 年',age:'约 '+(item.year-Number(birth.slice(0,4)))+' 岁'};
    const view=item.lunar?lunarView(item,site):item.solar?solarView(item,site):{unknown:true,reason:item.reason};
    const pending=(view.visible||[]).filter(([,end])=>end>now);
    const ended=!pending.length&&!!view.visible?.length;
    const status=view.unknown?UNKNOWN:!pending.length?NO:
      view.visible.length===1&&view.contacts[0]===view.visible[0][0]&&view.contacts.at(-1)===view.visible[0][1]?YES:PART;
    let focus=null;
    if(pending.length){
      for(const [title,first,last] of view.phases){
        const spans=crop(pending,first,last).filter(([,b])=>b>now);
        if(!spans.length) continue;
        const [start,end]=spans.find(([a,b])=>a<=view.peak&&view.peak<=b)||spans[0];
        // Keep a point comfortably inside a rising/setting window when the
        // catalogue maximum is below the horizon. A horizon crossing itself is a poor target.
        const remaining=Math.max(start,now);
        const best=view.peak>=remaining&&view.peak<end?view.peak:(remaining+end)/2;
        const pos=view.direction(best);
        const date=Chrono.local(start,zone).iso;
        focus={title,date,time:displayRange(start,end,zone),direction:labelDirection(pos),place:name,
          status,start,end,best,alt:pos.alt,az:pos.az};
        break;
      }
    }
    const ref=focus?focus.best:item.peak;
    const date=Chrono.local(ref,zone).iso;
    const age=Chrono.age(birth,date)+' 周岁';
    return {...item,catalogueDate:item.date,view,status,date,age,focus,ended,
      reason:ended?'当地可见时段已经结束。':view.reason};
  }
  // Calendar cut-off in the selected city. Year-only entries never receive invented timestamps.
  function list(birth,site,now,years=100,global=false){
    const today=Chrono.local(now,site.zone).iso;
    const final=years===100?'2100-12-31':String(+today.slice(0,4)+years)+today.slice(4);
    return catalogue().filter(item=>{
      if(item.annual) return item.year>=+today.slice(0,4)&&item.year<=+final.slice(0,4);
      return item.end>now&&Chrono.local(item.start,site.zone).iso<=final;
    }).map(item=>{
      const row=makeView(item,birth,site,now);
      if(global&&!row.annual){
        row.date=Chrono.local(item.peak,site.zone).iso;
        row.age=Chrono.age(birth,row.date)+' 周岁';
      }
      return row;
    }).filter(row=>global||!row.ended);
  }
  function pick(rows){
    const choices=rows.filter(r=>r.focus);
    return choices.find(r=>r.focus.title!=='半影月食'&&r.focus.alt>=5&&r.focus.end-r.focus.start>=60000)
      ||choices.find(r=>r.focus.title!=='半影月食')||choices[0];
  }
  function escapeText(v){
    return String(v).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,v=>'\\'+v);
  }
  // RFC 5545 folding is measured in UTF-8 octets, not UTF-16 code units.
  function fold(line){
    let output='',bytes=0;
    for(const ch of line){
      const cp=ch.codePointAt(0),n=cp<128?1:cp<2048?2:cp<65536?3:4;
      if(bytes+n>75){output+='\r\n ';bytes=1;}
      output+=ch;bytes+=n;
    }
    return output;
  }
  const icalTime=ms=>new Date(Math.round(ms/1000)*1000).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  function calendar(row,site,now=Date.now()){
    const f=row.focus;
    if(!f||f.end<=now||f.end-f.start<60000||!row.source||!Number.isFinite(f.start+f.end)) return null;
    const zone=Chrono.local(f.start,site.zone).utc;
    const tz=typeof site.zone==='string'?site.zone+' ('+zone+')':zone;
    const source=row.bessel||row.source;
    const where=site.name+(typeof site.zone==='number'?' ('+site.lat.toFixed(3)+', '+site.lon.toFixed(3)+')':'');
    const notes=['观测地时区 '+tz,'当地约 '+f.date+' '+f.time,
      Chrono.local(f.best,site.zone).iso+' '+Chrono.clock(f.best,site.zone)+' 方位 '+f.direction+'，高度约 '+Math.round(f.alt)+'°',
      '理论窗口，须另查天气与现场遮挡。'];
    if(row.solar) notes.push('禁止裸眼直视太阳。请全程使用合规日食眼镜，切勿透过望远镜使用日食眼镜。',safety);
    notes.push('星历 '+source,row.bessel?"Eclipse Predictions by Fred Espenak, NASA's GSFC":
      'Eclipse Predictions by Fred Espenak, www.EclipseWise.com');
    const station=typeof site.zone==='number'?site.lat.toFixed(3)+'_'+site.lon.toFixed(3):encodeURIComponent(site.name);
    // Keep event UIDs stable when importing calendars saved before the project was renamed.
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:'+escapeText('-//Hello, Earth//初见地球//ZH'),'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT','UID:'+icalTime(f.start)+'-'+station+'@earth-journal.invalid',
      'DTSTAMP:'+icalTime(now),'DTSTART:'+icalTime(f.start),'DTEND:'+icalTime(f.end),
      'SUMMARY:'+escapeText(f.title+' · '+site.name),'LOCATION:'+escapeText(where),
      'DESCRIPTION:'+escapeText(notes.join('\n')),'URL:'+source,
      'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
  }
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>';
  function compass(f){
    const steps=Array.from({length:72},(_,i)=>'<path transform="rotate('+i*5+')" d="M0 -49v'+(i%9===0?6:2)+'"/>').join('');
    return '<svg class="bearing" aria-hidden="true" viewBox="-65 -65 130 130">'+
      '<circle r="49"/><circle r="37"/><g>'+steps+'</g><path stroke-dasharray="1 4" d="M-36 0H36M0 -36V36"/>'+
      '<g class="cardinals"><text y="-56">北</text><text x="58" y="3">东</text><text y="62">南</text><text x="-58" y="3">西</text></g>'+
      '<g transform="rotate('+f.az+')"><path class="needle" d="M0 -46L-5 1L0 0L5 1Z"/><path class="counter" d="M0 32L-5 1H5Z"/></g>'+
      '<circle class="pivot" r="4"/></svg>';
  }
  function safeNote(){
    return '<p class="protect">请全程使用合规日食眼镜，勿裸眼直视太阳。不可戴日食眼镜透过光学设备观测。'+external(safety,'NASA 安全指南')+'</p>';
  }
  function calendarButton(row,index){
    const f=row.focus;
    if(!f||f.end-f.start<60000) return '';
    return '<button type="button" class="outline" data-ical="'+index+'" aria-label="导出 '+esc(f.date+' '+f.title)+' 日历文件"><svg aria-hidden="true"><use href="#date"/></svg>存入日历 .ics</button>';
  }
  function feature(row,site,index){
    const f=row.focus;
    const hint=f.title==='半影月食'?'亮度变化很轻微，肉眼可能难以分辨。':
      row.lunar?'找一处视野开阔的地方，看看地球的影子。':'观测前请再次核对站点与食带。';
    const date=row.date.split('-').map(Number);
    const range=displayRange(f.start,f.end,site.zone,row.date);
    return '<div class="invitation">'+compass(f)+'<div class="inviteText">'+
      '<small>'+esc(site.name)+' · 观测精选 &nbsp; / &nbsp; '+row.age+'</small>'+
      '<h3>'+date[0]+' 年 '+date[1]+' 月 '+date[2]+' 日 <span>'+f.title+'</span></h3>'+
      '<p><strong>'+range+'</strong><span>'+Chrono.clock(f.best,site.zone)+' 看向'+f.direction+'，仰角约 '+Math.round(f.alt)+'°</span></p>'+
      '<p class="fine">'+hint+'</p></div><div class="inviteActions">'+calendarButton(row,index)+
      external(row.bessel||row.source,row.bessel?'NASA 星历':'EclipseWise 星历')+'</div>'+
      (row.solar?safeNote():'')+'</div>';
  }
  function sources(row){
    return '<div class="eSources">'+external(row.url,'目录原文')+
      (row.source?external(row.source,row.instant?'ESA 近地星历':'EclipseWise 食相表'):'')+
      (row.bessel?external(row.bessel,'NASA 贝塞尔根数'):'')+'</div>';
  }
  function circumstances(row,site,index,global){
    const {zone}=site, {view:v,focus:f,date}=row;
    const c=t=>Chrono.local(t,zone), clock=t=>Chrono.clock(t,zone);
    const local=t=>(c(t).iso===date?'':c(t).iso+' ')+clock(t);
    const utc=t=>Chrono.clock(t,0);
    let out='<p>'+esc(row.text)+'</p>';
    if(!row.annual){
      const ref=row.instant?'最近时刻':row.kind==='水星凌日'?'凌甚':'全球食甚';
      const origin=Chrono.local(row.peak,0);
      const stamp=row.instant?'':'　·　'+(row.kind==='水星凌日'?'地心过程':'全球过程')+' '+displayRange(row.start,row.end,zone,date);
      out+='<p class="eMeta">'+ref+' '+origin.iso+' '+utc(row.peak)+' '+row.scale+
        '　→　'+esc(site.name)+' '+c(row.peak).iso+' '+clock(row.peak)+' '+c(row.peak).utc+stamp+'</p>';
    }
    if(!global){
      out+='<p class="eWhy">'+row.reason+'</p>';
      if(f){
        out+='<div class="evWindow"><div><h4>'+f.title+' · '+f.date+' '+f.time+'　'+c(f.start).utc+'</h4>'+
          '<p>'+local(f.best)+'　'+f.direction+'　仰角约 '+Math.round(f.alt)+'°'+(f.alt<8?'　接近地平线，需避开遮挡。':'')+'</p></div>'+
          calendarButton(row,index)+'</div>';
        out+='<p class="eMeta">当地可见时段　'+v.visible.map(([a,b])=>displayRange(a,b,zone,date)).join('、')+
          (row.lunar?'（含半影）':'')+'</p>';
      }
      if(v?.contacts?.length){
        out+='<div class="eTimes">'+v.contacts.map((t,i)=>{
          const off=!inside(t,v.visible);
          return '<div'+(off?' class="under"':'')+'><span>'+v.names[i]+'</span><strong>'+clock(t)+'</strong><small>'+
            (c(t).iso===date?'':c(t).iso.slice(5)+' ')+(off?'地平线下':'')+'</small></div>';
        }).join('')+'</div>';
      }
    }
    if(row.solar||row.kind==='水星凌日') out+=safeNote();
    return out+sources(row);
  }
  function itemHTML(row,site,index,global){
    const {focus:f,kind,status,date,age}=row;
    const tag=global?kind:status;
    const title=global?row.title:f?f.title+(kind!==f.title?'（全球为'+kind+'）':''):'全球 · '+kind;
    const line=global?row.annual?'仅有年份':(row.instant?'最接近地球':'全球时段')+' '+
      (row.instant?Chrono.clock(row.peak,site.zone):displayRange(row.start,row.end,site.zone,date)):
      f?displayRange(f.start,f.end,site.zone,date)+'　'+Chrono.clock(f.best,site.zone)+' '+f.direction:
      row.reason;
    const badge=global?'global':status===YES?'yes':status===PART?'part':'';
    return '<details class="eItem"><summary><span class="eDate">'+date+'<small>'+age+'</small></span>'+
      '<span class="evName">'+esc(title)+'<small>'+esc(line)+'</small></span>'+
      '<span class="evStatus '+badge+'">'+tag+'</span></summary><div class="evBody">'+
      circumstances(row,site,index,global)+'</div></details>';
  }
  function download(row,site){
    const text=calendar(row,site);
    if(!text) return false;
    const a=document.createElement('a');
    const url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
    a.download='hello-earth-'+row.focus.title+'-'+row.focus.date+'.ics';a.href=url;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    return true;
  }
  const filters={global:false,years:10,more:false};
  let expiry=Infinity;
  function render(birth,site,now=Date.now()){
    const host=document.getElementById('future');
    const rows=list(birth,site,now,filters.years,filters.global);
    const {global,more}=filters, featured=pick(rows);
    const localEnd=Chrono.day(Chrono.local(now,site.zone).iso,site).end;
    expiry=Math.min(localEnd,...rows.flatMap(r=>[r.end,r.focus?.end,...(r.view?.visible||[]).flat()]).filter(t=>t>now));
    // Keep the original series in the short preview. Expanding the list
    // restores chronological order, including the four additional lunar events.
    const preview=new Set(global?rows.slice(0,4):[featured,...rows.filter(r=>
      !extra.some(e=>e.date===r.catalogueDate))].filter(Boolean).slice(0,4));
    if(preview.size<4) for(const row of rows){if(preview.size===4) break;preview.add(row);}
    const note=global?'以观测地的日期显示全球事件。查看详情可核对原始时标，全球发生不保证当地可见。':
      '优先推荐食甚较高、变化明显的天象。日期按当地主要观测时刻，方位自正北顺时针量起。天气和遮挡另计。';
    host.innerHTML='<div class="evControls"><div role="group" aria-label="天象目录">'+
      '<button type="button" id="evLocal" aria-pressed="'+!global+'">在我的城市看</button>'+
      '<button type="button" id="evGlobal" aria-pressed="'+global+'">全球精选</button></div>'+
      '<select id="window" aria-label="选择天象时间范围"><option value="10">未来 10 年</option><option value="30">未来 30 年</option><option value="100">至 2100 年</option></select></div>'+
      '<p class="eMeta">'+note+'</p>'+
      (!global&&featured?feature(featured,site,rows.indexOf(featured)):'')+
      '<div id="events">'+(rows.length?rows.map((row,i)=>more||preview.has(row)?itemHTML(row,site,i,global):'').join(''):
        '<p class="empty">这段时间暂无收录的天象。可以试试更长的时间范围。</p>')+'</div>'+
      (rows.length>4?'<button type="button" id="evMore" aria-expanded="'+more+'" aria-controls="events" class="textBtn">'+
        (more?'收起列表 ↑':'按时间展开全部 '+rows.length+' 项 ↓')+'</button>':'')+
      '<span class="fine" id="evFeedback" role="status"></span>'+
      '<details class="eMethod"><summary>如何判断可见性与时间</summary>'+
        '<p>日食用贝塞尔根数求本站接触，月食用食相与当地月心高度求交。按海平面几何中心高于 0° 计算，忽略地形、折射和月缘起伏。当地可见表示本站过程完整，可能只见偏食。仅可见部分过程表示升落切断了过程。临界位置请查新版食带图。</p>'+
        '<p>食甚及接触取预报 UT1，日食根数用 TD 与 ΔT 换算。以 UT1 近似 UTC，再转观测地时区。时间按分钟估算，未来地球自转和时区规则会变动。观测年龄按标注日期计算，年份条目仅给约龄。</p>'+
        '<p>日历仅保存推荐食相的当地可见时段、观测地、时区和来源，请在临近时核对。禁止用日历时刻判断何时摘下日食眼镜。'+external(safety,'NASA 安全指南')+'</p>'+
        '<p lang="en">Eclipse Predictions by Fred Espenak, NASA\'s GSFC<br>Eclipse Predictions by Fred Espenak, '+external('https://www.eclipsewise.com/','www.EclipseWise.com')+'</p></details>';
    const find=id=>host.querySelector('#'+id);
    find('window').value=String(filters.years);
    function update(id){
      render(birth,site,Date.now());
      find(id)?.focus({preventScroll:true});
    }
    find('window').onchange=e=>{filters.years=+e.target.value;filters.more=false;update('window');};
    host.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn) return;
      if(btn.dataset.ical!==undefined){
        const ok=download(rows[Number(btn.dataset.ical)],site);
        find('evFeedback').textContent=ok?'已生成 .ics 文件。':'此窗口已结束，请重新选择。';
        return;
      }
      if(btn.id==='evMore'){
        const prev=host.getBoundingClientRect().top;
        filters.more=!filters.more;update('evMore');
        if(!filters.more&&prev<0) host.scrollIntoView({block:'start'});
      } else if(btn.id==='evGlobal'||btn.id==='evLocal'){
        filters.global=btn.id==='evGlobal';filters.more=false;update(btn.id);
      }
    };
    return (featured||pick(list(birth,site,now)))?.focus||null;
  }
  return Object.freeze({render,list,pick,calendar,refreshAt:()=>expiry,solarElements:date=>solar[date]?.slice()});
})();
