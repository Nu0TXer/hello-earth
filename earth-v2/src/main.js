'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const txt=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const fmt=n=>n.toLocaleString('en-US');
  const coord=({lat,lon})=>Math.abs(lat).toFixed(2)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lon).toFixed(2)+'°'+(lon<0?'W':'E');
  const label=iso=>iso.replaceAll('-','.')+' · 星期'+'日一二三四五六'[new Date(iso).getUTCDay()];
  const mode=window.matchMedia('(prefers-reduced-motion: reduce)');
  const minute=60000;
  let state,controller,edited=false,valid=false,foldKey='',recommendation;
  let story=false,playing=false,ended=false,manualView=null,active=0;
  let frameId,position=0,epoch=0,geometry={},lastFrame=0,starKey='';
  $('observer').add(new Option('同出生地','same'));
  for(const id of ['where','observer']){
    Chrono.cities.forEach(({name},i)=>$(id).add(new Option(name,i)));
    $(id).add(new Option('自定义','custom'));
  }
  function place(observer=false){
    const value=$(observer?'observer':'where').value;
    const panel=$(observer?'obsCustom':'custom');
    panel.hidden=value!=='custom';
    for(const el of panel.querySelectorAll('input'))el.disabled=panel.hidden;
    if(value==='same')return state.place;
    if(panel.hidden)return value==='search'?externalPlace:Chrono.cities[+value];
    const [lat,lon,zone]=[...panel.querySelectorAll('input')].map(el=>{
      if(!el.checkValidity())throw RangeError('请检查纬度、经度和 UTC 时差。时差以 0.25 小时为单位。');
      return el.valueAsNumber;
    });
    return {name:'自选地点',lat,lon,zone};
  }
  function updateFuture(){
    const now=Date.now();
    let obs;
    try{obs=place(true)}catch(error){
      txt('obsError',error.message);$('obsError').hidden=false;$('future').hidden=true;
      txt('looking','');recommendation=null;nextPanel();return;
    }
    $('obsError').hidden=true;$('future').hidden=false;
    txt('looking',obs.name+'　'+coord(obs)+'　当前 '+Chrono.local(now,obs.zone).utc);
    recommendation=Future.render(state.iso,obs,now);
    nextPanel();
  }
  function nextPanel(){
    const r=recommendation;
    $('next').hidden=!story||!ended;
    txt('nextTitle',r?r.place+' · '+r.title:'查看全球精选与当地条件');
    txt('nextTime',r?[r.date,r.time,r.direction].filter(Boolean).join('　'):'当前没有可确认的当地观测窗口');
    $('next').classList.toggle('solar',!!r&&r.title.startsWith('日'));
  }
  function read(){
    const iso=$('birthday').value,requested=$('birth').value,p=place(),now=Date.now();
    const today=Chrono.local(now,p.zone).iso;
    $('birthday').max=today;
    $('disambiguation').hidden=true;
    if(!iso||!$('birthday').validity.valid)throw RangeError(iso&&iso>today?'出生日期不能晚于出生地的今天。':'请填写完整日期，最早支持 1900 年 1 月 1 日。');
    if(!$('birth').checkValidity())throw RangeError('请填写完整的小时和分钟，或清空出生时间。');
    const day=Chrono.day(iso,p);
    const hits=requested?Chrono.resolve(iso,requested,p.zone):[];
    if(requested&&!hits.length)throw RangeError('时钟向前跳过了这个时刻。请改选当天存在的当地时间。');
    if(hits.length>1){
      const k=hits.join('/');
      $('disambiguation').hidden=false;
      if(k!==foldKey){
        foldKey=k;
        $('fold').replaceChildren(new Option('选择第一次或第二次',''));
        hits.forEach((t,i)=>$('fold').add(new Option('第'+(i+1)+'次 · '+Chrono.local(t,p.zone).utc,i)));
      }
      if(!$('fold').value)throw RangeError('夏令时结束时有两个相同钟点，请选择其一。');
    }else foldKey='';
    const birth=hits.length?hits[hits.length===1?0:+$('fold').value]:null;
    if(birth!=null&&birth>now)throw RangeError('出生时刻不能晚于现在。');
    return {iso,place:p,day,birth,plan:Journey.prepare(day,p,iso,birth,Chrono),key:JSON.stringify([iso,p,birth])};
  }
  function refresh(){
    let s;
    try{s=read()}catch(error){
      Almanac.clearWeather();valid=false;$('invalid').hidden=false;txt('invalid',error.message+' 下方保留上次有效结果。');
      $('save').disabled=true;$('look').disabled=true;$('demo').hidden=true;
      return false;
    }
    const recovering=!valid;
    $('invalid').hidden=true;valid=true;
    $('save').disabled=$('look').disabled=$('demo').hidden=false;
    if(!recovering&&s.key===state?.key)return true;
    const prev=state;state=s;active=0;
    const {day,place:p,iso,birth,plan}=s;
    const origin=Chrono.local(plan.origin,p.zone);
    const back=birth==null?'返回当日概览':'返回出生时刻';
    $('return').querySelector('span').textContent=back;
    txt('toOrigin',back);
    txt('demo',(!edited?'示例 · ':'')+(birth==null?'出生时刻未知，默认以 '+origin.time+' 演示':'出生时刻 '+origin.time+' · '+origin.utc)+'　'+Chrono.zoneLabel(p.zone));
    txt('point',p.name);txt('since',label(iso)+'　/　'+p.name);
    txt('sceneDate',p.name+'　'+label(iso));
    for(const id of ['rise','set']){
      const times=day.events.filter(e=>e.type===id).map(e=>Chrono.clock(e.ms,p.zone));
      txt(id,times.join(' / ')||day.polar||(id==='rise'?'无日出':'无日落'));
    }
    txt('length',(day.polar?day.polar+' · ':'')+'白昼 '+Journey.duration(day.daylight)+'钟');
    for(const id of ['hour','skytime'])$(id).max=Math.floor((plan.last-day.start)/minute);
    renderMarks();
    counts();
    display(plan.origin,true);
    if(recovering||!prev||prev.iso!==iso||JSON.stringify(prev.place)!==JSON.stringify(p)){
      Almanac.render(iso,p,Date.now());
      updateFuture();
    }
    return true;
  }
  async function counts(){
    const {place:p,iso,birth,day}=state;
    const now=Date.now(),today=Chrono.local(now,p.zone),start=birth??day.start;
    const {days,full}=Chrono.stats(start,now,p);
    state.age=Chrono.age(iso,today.iso);state.today=today.iso;
    txt('today','截至 '+today.iso+' '+today.time+' · '+today.utc);
    txt('days',fmt(days));
    txt('earthDay','你已满 '+state.age+' 周岁，'+(birth==null?'按当地日初估算，':'从出生时刻起，')+'已度过 '+fmt(full)+' 个完整的 24 小时。');
    txt('footnote','日历天数按出生地日期之差计算。'+(birth==null?'出生时刻未知，从当日开始时 '+Chrono.local(start,p.zone).time:'从出生时刻 '+Chrono.local(birth,p.zone).time)+' 起，假定一直住在'+p.name+'，估算截至此刻已发生的日出与日落。');
    if(controller)controller.abort();
    const ctl=controller=new AbortController();
    if(!state.counted){txt('rises','…');txt('sets','…')}
    try{
      const totals=await Chrono.count(start,now,p,ctl.signal);
      if(controller!==ctl)return;
      state.counted=true;
      for(const id of ['rises','sets'])txt(id,fmt(totals[id]));
    }catch(e){if(!ctl.signal.aborted){txt('rises','—');txt('sets','—')}}
  }
  function renderMarks(){
    const {place:p,plan,day}=state;
    $('marks').replaceChildren();
    for(const mark of plan.marks){
      const b=document.createElement('button');
      b.className=mark.type;b.dataset.ms=mark.ms;
      const time=Chrono.local(mark.ms,p.zone);
      b.innerHTML=icon(({rise:'dawn',set:'dusk',noon:'sun',dusk:'crescent'})[mark.type]||'spark')+
        '<span>'+mark.label+'</span><b>'+time.time+'</b>';
      b.title=mark.label+' '+time.time+' '+time.utc;
      b.onclick=()=>seek(mark.ms);
      $('marks').append(b);
    }
    if(day.polar){
      const tag=document.createElement('span');tag.textContent=day.polar+' · 当日无升落';$('marks').prepend(tag);
    }
    Sketch.path($('path'),state);
  }
  function moonSight(a){
    if(a.moonAlt< -1)return '月亮在地平线下，当地此刻看不到。';
    if(a.moonAlt<0)return '月心在地平线下 '+Math.abs(a.moonAlt).toFixed(1)+'°，折射可能使月缘露出。';
    return a.phase+'在'+Journey.direction(a.moonAz)+'方，仰角约 '+a.moonAlt.toFixed(1)+'°。';
  }
  function syncSky(fast){
    const {snapshot,place:p,ms,iso,local}=state,a=snapshot.info;
    txt('whereWhen',p.name+'　'+coord(p)+'　'+label(iso)+'　'+local.time+' '+local.utc);
    txt('skyHour',local.time);txt('phase',a.phase);
    txt('illum','照亮 '+(a.lit*100).toFixed(1)+'% · 月龄 '+a.age.toFixed(1)+' 天');
    txt('mooninfo',moonSight(a));
    txt('visibility','北上东左 · 太阳高度 '+a.sunAlt.toFixed(1)+'° · 300 颗亮星中，'+a.visible+' 颗在地平线上方。'+(a.sunAlt>-12?'天光可能掩盖星光。':'')+'点击亮星查看方位。');
    if(active&&!snapshot.entries.some(e=>e.id===active&&e.alt>0))active=0;
    const key=snapshot.highlights.map(p=>p.id).join();
    if(key!==starKey){
      for(const box of ['picks','chartStars']){
        $(box).replaceChildren(...snapshot.highlights.map(star=>{
          const b=document.createElement('button');b.dataset.star=star.id;
          b.innerHTML=icon('spark')+star.name;b.onclick=()=>chooseStar(star.id);return b;
        }));
      }
      starKey=key;
    }
    const chosen=snapshot.entries[active-1];
    const msg=chosen?chosen.name+' · '+Journey.direction(chosen.az)+'方 '+chosen.az.toFixed(1)+'° · 仰角 '+chosen.alt.toFixed(1)+'°':'';
    txt('guide',msg||(a.sunAlt> -6?'天光可能遮住星星。点选亮星查看方位。':'点选亮星，看看它在天空的哪个方向。'));
    txt('starDetail',msg);
    for(const button of document.querySelectorAll('[data-star]'))button.setAttribute('aria-pressed',+button.dataset.star===active);
    // The two charts share the same catalogue snapshot. Skip offscreen raster work only during motion.
    const onScreen=$('observations').getBoundingClientRect();
    if(!fast||(onScreen.top<innerHeight&&onScreen.bottom>0)){
      geometry.chart=Astro.sky($('chart'),snapshot,active);Astro.moon($('moon'),a);
    }
    if(story&&skyVisible())geometry.skyHero=Astro.sky($('skyHero'),snapshot,active);
  }
  function skyVisible(){
    return manualView??(ended||state.snapshot.info.sunAlt<=-6&&state.ms>=(state.day.noon??state.day.start));
  }
  function updateStory(){
    const {day,ms,snapshot,place,birth}=state;
    const [title,line]=Journey.describe(day,ms,snapshot.info,birth,place.name);
    const sky=story&&skyVisible();
    $('hero').classList.toggle('stargazing',sky);
    $('skyHero').setAttribute('aria-hidden',!sky);$('world').inert=sky;
    $('reset').hidden=sky;$('view').hidden=!story;
    txt('simulation',sky?'当地星图 · 北上东左，正中是天顶':'拖动旋转 · 按当日天文位置模拟光照，云层和灯光为示意');
    if(!story)return;
    const name=sky?'看地球':'看星图';
    if($('view').textContent!==name)$('view').innerHTML=icon(sky?'globe':'crescent')+name;
    const headline=ended?(snapshot.info.sunAlt> -6?'天色仍亮':'那一晚的星空'):title;
    if($('scene').textContent!==headline){
      txt('scene',headline);
      if(playing&&!$('reduce').checked)$('scene').animate?.(
        [{opacity:.54,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
        {duration:360,easing:'ease-out'});
    }
    txt('narrative',ended?moonSight(snapshot.info):line);
    txt('sceneTime',state.local.time);
    $('hero').classList.toggle('arrival',ms===birth&&!ended);
    $('keyStars').hidden=!sky;
  }
  function display(ms,reset=false,fast=false){
    const {place:p,day,plan}=state;
    ms=plan.rounded(ms);
    const local=Chrono.local(ms,p.zone),snapshot=Astro.snapshot(ms,p);
    Object.assign(state,{ms,local,snapshot});
    const value=Math.round((ms-day.start)/minute);
    $('cursor').style.left=100*value/Number($('hour').max)+'%';
    $('cursor').style.top=100*(90-snapshot.info.sunAlt)/180+'%';
    $('cursor').classList.toggle('below',snapshot.info.sunAlt<-.833);
    for(const id of ['hour','skytime']){
      $(id).value=value;$(id).setAttribute('aria-valuetext',local.time+' '+local.utc);
    }
    for(const el of $('marks').querySelectorAll('button'))el.classList.toggle('current',ms===+el.dataset.ms);
    txt('showHour',local.time);txt('utc',local.utc);
    txt('stamp',p.name+' · '+label(state.iso));
    txt('height','太阳高度 '+snapshot.info.sunAlt.toFixed(1)+'°');
    updateStory();syncSky(fast);
    Orb.update(p,snapshot.info,reset,fast);
  }
  function chooseStar(id){pause();active=active===id?0:id;syncSky(false)}
  for(const id of ['chart','skyHero'])$(id).onclick=e=>{
    const geo=geometry[id];if(!geo)return;
    const {width,left,top}=$(id).getBoundingClientRect(),x=(e.clientX-left)*geo.side/width,y=(e.clientY-top)*geo.side/width;
    const closest=geo.targets.map(p=>{
      const [xx,yy,w,h]=p.label||[0,0,-1,-1];
      const hit=Math.abs(x-xx-geo.side/2)<=w&&Math.abs(y-yy-geo.side/2)<=h;
      return {id:p.id,d:hit?0:Math.hypot(x-p.x,y-p.y)};
    }).sort((a,b)=>a.d-b.d)[0];
    if(closest&&closest.d<Math.max(14,geo.side*.033))chooseStar(closest.id);
  };

  function buttons(){
    const reduced=$('reduce').checked;
    $('hero').classList.toggle('done',ended);
    $('hero').classList.toggle('showStory',story);
    $('story').hidden=!story;$('setup').hidden=story;
    $('skip').hidden=$('toggle').hidden=ended;$('storySave').hidden=!ended;
    $('toggle').innerHTML=reduced?'下一幕':playing?icon('pause')+'暂停':icon('play')+'继续';
    $('replay').innerHTML=icon('again')+(reduced?'从头看':'重播');
    nextPanel();
  }
  function pause(){
    if(!playing)return;
    playing=false;cancelAnimationFrame(frameId);buttons();display(state.ms);
  }
  function seek(ms,fast=false){
    pause();ended=false;manualView=null;active=0;
    position=state.plan.position(ms);
    buttons();display(ms,false,fast);
  }
  function finish(t=state.plan.finish){
    playing=false;cancelAnimationFrame(frameId);
    ended=true;manualView=true;position=state.plan.duration;
    buttons();display(t);
  }
  function tick(now){
    if(!playing)return;
    position=now-epoch;
    if(position>=state.plan.duration){finish(Math.max(state.ms,state.plan.finish));return}
    if(now-lastFrame>=32){
      const ms=state.plan.frame(position);
      if(ms!==state.ms)display(ms,false,true);
      lastFrame=now;
    }
    frameId=requestAnimationFrame(tick);
  }
  function play(){
    if(playing)return;
    playing=true;epoch=performance.now()-position;lastFrame=0;
    manualView=null;active=0;buttons();frameId=requestAnimationFrame(tick);
  }
  function enter(night=false){
    if(!story&&!refresh())return;
    pause();story=true;manualView=null;ended=false;position=0;active=0;
    buttons();
    Orb.reset();
    if(night)finish(state.plan.evening);
    else{
      display(state.plan.begin,true);
      if(!$('reduce').checked)play();
    }
    $(night?'return':'toggle').focus({preventScroll:true});
    const box=$('hero').getBoundingClientRect();
    if(box.top<0||box.bottom>innerHeight)$('hero').scrollIntoView({block:'start',behavior:'instant'});
  }
  function leave(){
    pause();story=ended=false;manualView=null;active=0;buttons();
    display(state.plan.origin,true);$('start').focus({preventScroll:true});
  }
  function motion(reduced){
    if(reduced)pause();$('reduce').checked=reduced;
    document.documentElement.classList.toggle('reduced',reduced);buttons();
  }
  $('toggle').onclick=()=>{
    if(playing){pause();return}
    if($('reduce').checked){
      const next=state.plan.keys.find(k=>k>state.ms);
      if(next==null||(next>=state.plan.finish&&next!==state.birth))finish(Math.max(state.ms,state.plan.finish));else seek(next);
      return;
    }
    if(position>=state.plan.duration){finish(state.ms);return}
    play();
  };
  $('skip').onclick=()=>{finish(Math.max(state.ms,state.plan.finish));$('storySave').focus({preventScroll:true})};
  $('replay').onclick=()=>enter();$('return').onclick=leave;
  $('toOrigin').onclick=()=>{leave();$('hero').scrollIntoView()};
  $('view').onclick=()=>{pause();manualView=!skyVisible();display(state.ms)};
  $('world').addEventListener('takeover',pause);
  $('look').onclick=()=>enter(true);
  $('controls').onsubmit=e=>{e.preventDefault();enter()};
  $('controls').oninput=()=>{edited=true;refresh()};
  $('controls').onchange=refresh;
  $('observer').onchange=updateFuture;
  $('next').onclick=()=>{
    if($('evLocal')?.getAttribute('aria-pressed')==='false')$('evLocal').click();
    if(!$('future').querySelector('.invitation')&&recommendation){
      $('window').value='100';$('window').dispatchEvent(new Event('change'));
    }
  };
  $('obsCustom').oninput=updateFuture;
  for(const id of ['hour','skytime']){
    const adjust=fast=>seek(state.day.start+Number($(id).value)*minute,fast);
    $(id).onpointerdown=pause;
    $(id).oninput=()=>adjust(true);$(id).onchange=()=>adjust(false);
  }
  $('reduce').onchange=()=>motion($('reduce').checked);
  mode.addEventListener('change',e=>motion(e.matches));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  document.addEventListener('keydown',e=>{
    if(!story||$('postcard').open||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape')leave();
    if(e.code==='Space'&&e.target===document.body&&!ended){e.preventDefault();$('toggle').click()}
  });
  async function save(){
    if(!valid)return;
    pause();await Orb.ready;
    if(valid)Card.open(state);
  }
  $('save').onclick=$('storySave').onclick=save;
  let resize;
  addEventListener('resize',()=>{
    clearTimeout(resize);resize=setTimeout(()=>{
      Sketch.backdrop();Sketch.path($('path'),state);display(state.ms);
    },130);
  });
  setInterval(()=>{
    if(!state||!valid)return;
    const yesterday=state.today;
    counts();
    if(state.today!==yesterday)Almanac.render(state.iso,state.place,Date.now());
    if(Date.now()>=Future.refreshAt()||state.today!==yesterday)updateFuture();
  },60000);
  let externalPlace;
  window.Observatory={
    visit(){
      if(!refresh()){$('invalid').scrollIntoView({block:'center'});return null}
      pause();
      return {...state};
    },
    origin(){leave();$('hero').scrollIntoView({block:'start',behavior:'instant'})},
    location(p){
      externalPlace=Object.freeze(p);
      for(const id of ['where','observer']){
        $(id).querySelector('[value="search"]')?.remove();
        $(id).add(new Option(p.name,'search'),$(id).options.length-1);
      }
      $('where').value='search';edited=true;refresh();updateFuture();
    }
  };
  motion(mode.matches);Sketch.backdrop();refresh();
  if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)&&state)syncSky(false);
  }).observe($('observations'));
})();
