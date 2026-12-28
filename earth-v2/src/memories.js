// Memory scenes. Personal records live in this page only, never in URLs or storage.
const Memories=(()=>{
  'use strict';
  const D=86400000, tau=Math.PI*2, rad=Math.PI/180;
  const {sin,cos,abs,min,max,sqrt,pow,round,floor,PI}=Math;
  const gold='#ffd69f', cream='#fff5e1', ice='#dfefff', blue='#92caff';
  const serif='Georgia,"Times New Roman","Songti SC",SimSun,serif';
  const sans='"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const clamp=x=>min(1,max(0,x)), ease=x=>(x=clamp(x),x*x*(3-2*x));
  const date=ms=>new Date(ms).toISOString().slice(0,10);
  const labelDate=iso=>iso.replaceAll('-',' · ');
  const metric=n=>n.toLocaleString('en-US');
  const newCanvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const asText=(v,type='text/plain')=>new Blob([v],{type:type+';charset=utf-8'});
  const drawText=(c,s,x,y,px,color=cream,face=serif,limit=10000,align='center')=>{
    c.font=px+'px '+face;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
    c.fillText(s,x,y,limit);
  };
  const dot=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
  function beam(c,x,y,r,col,alpha=1){
    c.save();c.translate(x,y);c.globalAlpha*=alpha;
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'#fff');g.addColorStop(.06,col);g.addColorStop(.32,col+'54');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
    c.fillStyle=col+'8f';c.fillRect(-.5,-r*.78,1,r*1.56);c.fillRect(-r,-.5,r*2,1);
    dot(c,0,0,max(1,r*.075),'#fff');c.restore();
  }
  function ink(c,w,h){
    c.fillStyle='#030915';c.fillRect(0,0,w,h);
    const g=c.createRadialGradient(w*.5,h*.47,0,w*.5,h*.47,Math.hypot(w,h)*.58);
    g.addColorStop(0,'#173757');g.addColorStop(.58,'#09162a');g.addColorStop(1,'#020511');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  // Use a repeatable generator for the illustrations, separate from ephemeris data.
  function seed(s){
    let h=2166136261;
    for(const ch of s) h=Math.imul(h^ch.codePointAt(0),16777619);
    return h>>>0;
  }
  function random(s){
    return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  }
  function dust(c,w,h,key=101,amount=1600){
    const p=random(key);
    for(let i=0;i<amount;i++){
      let x=w*p(),y=h*p(),v=p()**6;
      if(v>.95)beam(c,x,y,min(w,h)*(.004+.02*p()),i%4?blue:gold,.4);
      else dot(c,x,y,(.45+1.1*v)*max(.75,min(w,h)/800),'rgba(195,226,255,'+(.11+v*.81)+')');
    }
  }
  function exportPNG(a,w,h,name,paint){
    const cv=newCanvas(w,h),c=cv.getContext('2d');
    paint(c,w,h);
    cv.toBlob(b=>{
      if(a.signal.aborted)return;
      if(b)a.download(b,'hello-earth-'+name+'.png');
      else a.info(a.T('图片过大，请试试较小的尺寸。','Try a smaller image size.'));
    },'image/png');
  }
  function frame(c,w,h,title,sub){
    c.strokeStyle='#f1cf975c';c.lineWidth=w*.001;c.strokeRect(w*.033,w*.033,w*.934,h-w*.066);
    drawText(c,title,w/2,h*.11,w*.055,cream,serif,w*.88);
    drawText(c,sub,w/2,h*.17,w*.024,gold,sans,w*.84);
    drawText(c,'Hello, Earth',w/2,h*.917,w*.038,cream);
  }
  function selectOptions(el,entries){
    el.replaceChildren(...entries.map(([v,label])=>new Option(label,String(v))));
  }
  const get=a=>id=>a.panel.querySelector('[data-m="'+id+'"]');
  const checkbox=(name,label,checked=true)=>'<label class="memCheck"><input data-m="'+name+'" type="checkbox" '+(checked?'checked':'')+'><span>'+label+'</span></label>';
  function inspect(iso,p,birth){
    const day=Chrono.day(iso,p),plan=Journey.prepare(day,p,iso,birth,Chrono);
    const ms=plan.origin, at=Astro.snapshot(ms,p).info, sky=Astro.snapshot(plan.evening,p);
    return {iso,place:p,birth,day,plan,ms,at,sky};
  }
  // Mean-radius sphere. Clamp antipodal round-off to avoid asin(NaN).
  function distance(a,b){
    const f=sin((b.lat-a.lat)*rad/2)**2+cos(a.lat*rad)*cos(b.lat*rad)*sin((a.lon-b.lon)*rad/2)**2;
    return 2*6371.0088*Math.asin(sqrt(clamp(f)));
  }
  function common(a,b){
    const second=new Set(b.sky.entries.filter(s=>s.alt>0).map(s=>s.id));
    return a.sky.entries.filter(s=>s.alt>0&&second.has(s.id)).sort((l,r)=>l.mag-r.mag);
  }
  function season(T,{place,iso}){
    if(abs(place.lat)<23.44)return T('热带','Tropics');
    const i=(floor((+iso.slice(5,7)%12)/3)+(place.lat<0?2:0))%4;
    return T(['冬','春','夏','秋'][i],['Winter','Spring','Summer','Autumn'][i]);
  }
  const cityName=(T,p)=>T(p.name,typeof Welcome!=='undefined'?Welcome.city(p.name):p.name);
  function skyName(T,s){return T(s.name||'#'+s.id,typeof Welcome!=='undefined'&&s.name?Welcome.star(s.name):'★ '+s.id)}
  function daylight(T,r){
    const a=r.at.sunAlt;
    return a>=-.833?T('白昼','Day'):a>=-6?T('晨昏','Twilight'):T('夜间','Night');
  }
  function phase(T,x){
    return T(x.phase,['New','Waxing crescent','First quarter','Waxing gibbous','Full','Waning gibbous','Last quarter','Waning crescent'][
      ['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月'].indexOf(x.phase)]||'Moon');
  }
  function duet(a){
    const {state:s,panel,T}=a,$=get(a),people=privateDraft(s,'duet',()=>[inspect(s.iso,s.place,s.birth),inspect('2000-02-14',Chrono.cities.find(p=>p.name==='悉尼')||Chrono.cities[1],null)]);
    const places=[...Chrono.cities];
    if(!places.includes(s.place))places.unshift(s.place);
    let active=1,valid=true,pair,anon;
    panel.innerHTML='<div class="row"><button data-m="first"></button><button data-m="second"></button></div>'+
      '<label>'+T('出生日期','Birth date')+'<input data-m="date" type="date" min="1900-01-01"></label>'+
      '<label>'+T('地点','Place')+'<select data-m="city"></select></label>'+
      '<label>'+T('当地时间 · 选填','Local time · optional')+'<input data-m="time" type="time"></label>'+
      '<label data-m="foldBox" hidden>'+T('这个时间出现两次','Repeated time')+'<select data-m="fold"></select></label>'+
      '<p data-m="err" role="alert" hidden></p><p class="note" data-m="report"></p>'+
      checkbox('anon',T('匿名卡片 · 用示意地球隐藏日期与城市','Anonymous card · illustrative globes'))+
      '<button class="accent" data-m="save">'+T('下载双人纪念卡 ↓','Save our card ↓')+'</button>'+
      '<p class="note">'+T('另一个生日预填悉尼示例。留空采用当日示例时刻。仅在本次画面中调整。','The second profile starts with a Sydney example. Empty times use sample hours. Edits stay in this scene.')+'</p>';
    selectOptions($('city'),places.map((p,i)=>[i,cityName(T,p)]));
    function pack(two){
      const [x,y]=two,stars=common(x,y),named=stars.filter(st=>st.name).slice(0,3);
      return {two,stars,named,km:round(distance(x.place,y.place))};
    }
    const neutral=()=>anon??=pack([inspect('2000-01-01',{lat:24,lon:65,zone:4},null),inspect('2000-03-20',{lat:-12,lon:-60,zone:-4},null)]);
    function report(){
      const {two,stars,named}=pair=pack(people);
      const when=two.map(p=>Chrono.local(p.plan.evening,p.place.zone).time).join(' / ');
      const sun=two.some(p=>p.sky.info.sunAlt>=-6);
      $('report').textContent=two.map((p,i)=>'AB'[i]+'  '+season(T,p)+' · '+daylight(T,p)+' · '+phase(T,p.at)+' '+round(p.at.lit*100)+'%').join('\n')+'\n'+
        T('各自当地 '+when+'，300 颗亮星中有 '+stars.length+' 颗在两地地平线上方。','At '+when+' local respectively, '+stars.length+' of 300 stars are above both horizons. ')+
        named.map(st=>skyName(T,st)).join(' · ')+(sun?T('  天光可能掩盖星星。','  Twilight may obscure stars.'):'');
      for(const i of [0,1]){
        const b=$(i?'second':'first');b.textContent='AB'[i]+'   '+cityName(T,two[i].place);b.setAttribute('aria-pressed',i===active);
      }
    }
    function sync(){
      const iso=$('date').value,place=places[+$('city').value],time=$('time').value;
      const now=Date.now();$('date').max=Chrono.local(now,place.zone).iso;
      $('foldBox').hidden=true;
      try{
        if(!iso||!$('date').checkValidity())throw Error(T('请检查出生日期。','Check the birth date.'));
        const times=time?Chrono.resolve(iso,time,place.zone):[];
        if((time&&!times.length)||!$('time').checkValidity())throw Error(T('没有这个当地时刻。','Invalid local time.'));
        if(times.length>1){
          $('foldBox').hidden=false;
          const prev=$('fold').value;
          selectOptions($('fold'),times.map((ms,i)=>[ms,Chrono.local(ms,place.zone).utc]));
          if(times.includes(+prev))$('fold').value=prev;
        }
        const ms=times.length>1?+$('fold').value:times[0]??null;
        if(ms>now)throw Error(T('时刻晚于现在。','Future time.'));
        people[active]=inspect(iso,place,ms);report();valid=true;
      }catch(e){valid=false;$('err').textContent=e.message}
      $('err').hidden=valid;$('save').disabled=!valid;
    }
    function edit(i){
      active=i;
      const p=people[i];$('date').value=p.iso;$('city').value=places.indexOf(p.place);
      $('time').value=p.birth==null?'':Chrono.local(p.birth,p.place.zone).time;
      selectOptions($('fold'),[[p.birth??'','']]);sync();
    }
    $('first').onclick=()=>edit(0);$('second').onclick=()=>edit(1);
    for(const k of ['date','city','time','fold'])$(k).onchange=sync;
    edit(1);
    const disks=[newCanvas(1),newCanvas(1)],last=['',''];
    function render(c,w,h,t,set,hide=false,card=false){
      const u=min(w,h*1.42),y=h*.446,mid=w/2,r=.186*u;
      const q=set.two.map(({place,ms},i)=>{
        const lat=place.lat*.83,lon=place.lon+(i?1:-1)*(14+sin(t*.23)*12);
        const res=card?620:round(min(620,max(180,2.6*r))), l=round(lon*1.5)/1.5;
        const key=[lat,l,ms,res].join(',');
        const x=mid+(i?1:-1)*u*.26;
        if(last[i]!==key){
          Orb.sphere(disks[i],res,lat,l,ms,1);
          last[i]=key;
        }
        a.glow(x,y,r*1.6,i?'#4f83fc':'#4977e9',.38,c);
        c.drawImage(disks[i],x-r,y-r,2*r,2*r);
        const p=place.lat*rad,phi=lat*rad,L=(place.lon-l)*rad;
        return [x+r*cos(p)*sin(L),y-r*(sin(p)*cos(phi)-cos(p)*sin(phi)*cos(L))];
      });
      const [[x1,y1],[x2,y2]]=q,cy=y-u*.40;
      const gradient=c.createLinearGradient(x1,y1,x2,y2);
      gradient.addColorStop(0,'#ffb059');gradient.addColorStop(.5,'#fffaca');gradient.addColorStop(1,'#b3e1ff');
      c.strokeStyle=gradient;c.lineWidth=max(1,u/670);
      c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(mid,cy,x2,y2);c.stroke();
      const v=(t*.13+.5)%1,f=1-v;
      beam(c,f*f*x1+2*f*v*mid+v*v*x2,f*f*y1+2*f*v*cy+v*v*y2,u*.046,cream);
      if(!hide){
        const small=max(11,u*.019);
        q.forEach(([x,Y],i)=>{
          const p=set.two[i],X=mid+(i?1:-1)*u*.26;
          beam(c,x,Y,u*.04,i?ice:gold);
          drawText(c,cityName(T,p.place),X,y+.235*u,max(15,u*.038),i?ice:gold,serif,u*.44);
          drawText(c,p.iso,X,y+.235*u+small*1.9,small*1.17,ice,sans,u*.46);
          drawText(c,Chrono.local(p.ms,p.place.zone).time+(p.birth==null?T('  示例',' sample'):''),X,y+.235*u+small*3.45,small,blue,sans,u*.46);
        });
        drawText(c,metric(set.km)+' km',mid,y-.232*u,max(15,u*.029),gold);
      }
      if(card){
        drawText(c,hide?T('我们，共享同一片天空。','Two lives beneath one sky.'):set.named.length?set.named.map(st=>skyName(T,st)).join('   ·   '):T('两座城市，同一颗地球','Two places, one Earth'),mid,h*.82,u*.028,ice,serif,w*.83);
      }
    }
    $('save').onclick=()=>{
      if(!valid)return;
      const hide=$('anon').checked;
      exportPNG(a,1500,1880,'duet',(c,w,h)=>{
        ink(c,w,h);dust(c,w,h);render(c,w,h,0,hide?neutral():pair,hide,true);
        frame(c,w,h,'Our Universe',hide?T('两个人的宇宙  ·  示意','Two worlds · illustration'):T('两个人的宇宙  ·  两地相距约','Two worlds · distance ~')+' '+metric(pair.km)+' km');
      });
    };
    return {draw({w,h,t}){
      a.stars(w,h);render(a.c,w,h,t,pair);
      a.info(!valid?T('保留上次有效画面','Last valid pair'):$('anon').checked?T('弧线为示意，距离按球面估算。下载时移除个人资料。','Symbolic arc, spherical distance. Export omits personal data.'):T('卡片将包含两人的日期、地点和时刻。','Card includes both dates, places and times.'));
    }};
  }

  // Use actual civil dates, not repeated additions of 86 400 seconds, for anniversaries.
  function anniversaries(s,now,years=40,allowNoon=false){
    const result=[],p=s.place,today=Chrono.local(now,p.zone).iso;
    const time=Chrono.local(s.plan.origin,p.zone).time;
    for(let year=+today.slice(0,4),i=0;i<years;i++,year++){
      const iso=year+s.iso.slice(4);
      if(iso<=today)continue;
      const ms=Chrono.resolve(iso,time,p.zone)[0]??(allowNoon?Chrono.resolve(iso,'12:00',p.zone)[0]:undefined);
      if(ms!=null)result.push(ms);
    }
    return result;
  }
  function milestones(s,now,T,sky=Skies){
    const p=s.place,today=Chrono.local(now,p.zone).iso,ageDays=(Date.parse(today)-Date.parse(s.iso))/D;
    const elapsed=now-(s.birth??s.day.start), billion=1e12;
    const seconds=floor(elapsed/billion)+1, nDays=(floor((ageDays+1)/10000)+1)*10000;
    const day=date(Date.parse(s.iso)+(nDays-1)*D);
    const out=[
      {ms:now-elapsed+seconds*billion,title:T('第 '+metric(seconds*1e9)+' 秒',metric(seconds*1e9)+' seconds'),note:T('按连续的系统时间估算，未计闰秒。','Elapsed system time without leap seconds.')+
        (s.birth==null?T('起点取当日开始。',' Counted from the start of the day.'):'')}
    ];
    try{
      out.push({ms:Chrono.day(day,p).start,title:T('第 '+metric(nDays)+' 个日历日','Calendar day '+metric(nDays)),note:T('按出生地日历计算，出生当天算第一天。','Civil dates at birthplace. Your birth date counts as day one.')});
    }catch{} // Skipped civil date at the international date line.
    const days=anniversaries(s,now,40,true);
    if(days.length){
      const birth=days[0],before=sky.nextFullMoon(birth-31*D),after=sky.nextFullMoon(before+D);
      const times=[before,after,sky.nextFullMoon(after+D)].filter(ms=>ms>now);
      const full=times.sort((l,r)=>abs(l-birth)-abs(r-birth))[0];
      const birthAngle=sky.elongation(s.plan.origin);
      const originalTime=Chrono.local(s.plan.origin,p.zone).time;
      const twin=days.filter(ms=>Chrono.local(ms,p.zone).time===originalTime)
        .map(ms=>({ms,gap:abs((sky.elongation(ms)-birthAngle+540)%360-180)})).find(v=>v.gap<=15);
      const note=Chrono.local(birth,p.zone).time!==originalTime?T('当地时钟跳过了原时刻，改用 12:00。','Skipped local time. Using noon.'):
        T('采用出生地的同月同日。闰日只取闰年。','Same date at your birthplace. Leap days skip non-leap years.')+
        (s.birth==null?T('采用示例时刻。',' Uses sample time.'):'');
      out.push({ms:birth,title:T('下一次生日','Your next birthday'),note});
      if(full)out.push({ms:full,title:T('最接近下次生日的未来满月','Full moon near your birthday'),note:T('地心日月黄经相差 180° 的估计时刻。满月可能在地平线下。','Estimated geocentric 180° longitude difference. Moon may be below the horizon.')});
      if(twin)out.push({ms:twin.ms,title:T('月相相近的生日','A birthday with a similar Moon'),note:T('日月黄经差与出生时仅差 ','Change in lunar elongation from birth ~')+twin.gap.toFixed(1)+'°'+(s.birth==null?T('。按示例时刻比较。',' at sample time.'):'')});
    }
    const eclipse=Future.list(s.iso,p,now).find(r=>r.focus?.title==='月全食'&&r.focus.best>now);
    if(eclipse)out.push({ms:eclipse.focus.best,title:T('出生地可见的月全食','Total lunar eclipse'),note:T('本站精选中下一次全食阶段在出生地地平线上方的观测时刻。','Next total phase above the horizon at your birthplace in the curated list.')});
    return out.sort((l,r)=>l.ms-r.ms);
  }
  const iStamp=ms=>new Date(floor(ms/1000)*1000).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z';
  function invitation(ms,body,now,T){
    const encode=s=>s.replace(/[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,ch=>'\\'+ch);
    const safeFold=s=>{
      let result='',len=0;
      for(const ch of s){
        const code=ch.codePointAt(0),sz=code<128?1:code<2048?2:code<65536?3:4;
        if(len+sz>75){result+='\r\n ';len=1}
        result+=ch;len+=sz;
      }
      return result;
    };
    const title=encode(T('拆开给自己的信','Read your letter'));
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hello Earth//Letters//EN','BEGIN:VEVENT',
      'UID:'+iStamp(ms)+'-letter@hello-earth.invalid','DTSTAMP:'+iStamp(now),'DTSTART:'+iStamp(ms),'DTEND:'+iStamp(ms+300000),
      'SUMMARY:'+title,'CLASS:PRIVATE','DESCRIPTION:'+encode(body||T('打开保存的信件文件。','Open your saved letter.')),
      'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+title,'END:VALARM','END:VEVENT','END:VCALENDAR',''].map(safeFold).join('\r\n');
  }
  const drafts=new WeakMap();
  function privateDraft(s,k,init){
    if(!drafts.has(s.plan))drafts.set(s.plan,{});
    return drafts.get(s.plan)[k]??=init();
  }
  function letter(a){
    const {state:s,panel,T,c}=a,$=get(a),rows=milestones(s,Date.now(),T);
    const draft=privateDraft(s,'letter',()=>({text:'',ms:0}));
    panel.innerHTML='<label>'+T('拆信的日子','Open on')+'<select data-m="moment"></select></label>'+
      '<p class="note" data-m="why"></p>'+
      '<label>'+T('亲爱的未来的我，','Dear future me,')+'<textarea data-m="body" rows="5" maxlength="3000"></textarea></label>'+
      '<button class="accent" data-m="save">'+T('保存信件 .txt ↓','Save letter .txt ↓')+'</button>'+
      checkbox('include',T('把信的正文写入日历','Include message in calendar'),false)+
      '<button data-m="ics">'+T('下载拆信提醒 .ics ↓','Save reminder .ics ↓')+'</button>'+
      '<p class="note">'+T('请自行保存明文信件，并把提醒导入日历。若勾选正文，导入时可能同步到云端。刷新页面将清空草稿。','Save the plain text letter and import the reminder. If included, your note may sync with your calendar provider. Reloading clears this draft.')+'</p>';
    selectOptions($('moment'),rows.map((r,i)=>[i,r.title]));
    $('moment').value=String(max(0,rows.findIndex(r=>r.ms===draft.ms)));
    $('body').value=draft.text;
    $('body').placeholder=T('那天的你，还会抬头看月亮吗？','Do you still look up at the Moon?');
    let row,when,moon;
    function update(){
      row=rows[+$('moment').value];
      draft.ms=row.ms;when=Chrono.local(row.ms,s.place.zone);
      $('why').textContent=when.iso+'  '+when.time+'  '+when.utc+'\n'+row.note;
      const snap=Astro.snapshot(row.ms,s.place);
      moon=newCanvas(1);Astro.moon(moon,snap.info);
    }
    function write(){
      draft.text=$('body').value;
      $('save').disabled=!draft.text.trim();
      $('ics').disabled=$('include').checked&&!draft.text.trim();
    }
    $('moment').onchange=update;$('body').oninput=write;$('include').onchange=write;
    update();write();
    $('save').onclick=()=>a.download(asText(['Hello, Earth',T('拆信日','Open on')+'  '+when.iso+'  '+when.time+'  '+when.utc,'',T('亲爱的未来的我，','Dear future me,'),draft.text,'',T('写于 ','Written ')+Chrono.local(Date.now(),s.place.zone).iso].join('\r\n')),'hello-earth-letter.txt');
    $('ics').onclick=()=>a.download(asText(invitation(row.ms,$('include').checked?draft.text:'',Date.now(),T),'text/calendar'),'hello-earth-reminder.ics');
    return {draw({w,h,t}){
      a.stars(w,h);
      const u=min(w,h),x=w*.5,y=h*.365,orbit=u*.292;
      a.glow(x,y,u*.61,'#1564a5',.31);
      c.save();c.translate(x,y);c.rotate(-.34);
      for(let i=0;i<4;i++){
        c.beginPath();c.ellipse(0,0,orbit*(1+i*.16),u*(.06+i*.032),i*.07,0,tau);
        c.strokeStyle=i===2?'#ffdaa38c':'#bfdfff37';c.lineWidth=max(.66,u*.0014);c.stroke();
      }
      const p=random(776);
      for(let i=0;i<100;i++){
        const ph=t*(.14+p()*.06)+tau*p(),r=1+p()*.46;
        dot(c,orbit*r*cos(ph),u*(.10+.02*p())*r*sin(ph),max(.4,u*.0014),p()<.4?gold:'#8ebdff80');
      }
      a.glow(0,0,u*.259,'#efad6a',.26);
      c.rotate(.34);c.drawImage(moon,-.164*u,-.164*u,.328*u,.328*u);c.rotate(-.34);
      const q=.24*t-1.2;
      beam(c,orbit*1.32*cos(q),.124*u*sin(q),u*.044,gold);
      c.restore();
      drawText(c,row.title,x,h*.66,max(11,u*.024),gold,sans,w*.93);
      drawText(c,labelDate(when.iso),x,h*.76,u*.079,cream);
      drawText(c,when.time+'    '+when.utc,x,h*.852,max(12,u*.027),ice,sans);
      const line=draft.text.trim().split('\n')[0];
      if(line)drawText(c,Array.from(line).slice(0,24).join('')+(Array.from(line).length>24?'…':''),x,h*.94,max(12,u*.026),gold,serif,w*.87);
      a.info(T('拆信时刻的月相 · 轨道为艺术示意','Lunar phase on opening · decorative orbits'));
    }};
  }

  function buildLifePoints(list,key){
    const result=[],rand=random(key);
    for(const {iso,label} of list){
      // Best-candidate placement keeps adjacent points readable even with repeated dates.
      let pick,best=-1;
      for(let k=0;k<70;k++){
        const angle=tau*rand(),r=.92*sqrt(rand()),x=r*cos(angle),y=.72*r*sin(angle);
        const nearest=result.length?min(...result.map(b=>(x-b.x)**2+((y-b.y)*1.08)**2)):-(x*x+y*y);
        if(nearest>best||!pick){best=nearest;pick={x,y,iso,label}}
      }
      result.push(pick);
    }
    return result;
  }
  function life(a){
    const {state:s,panel,T}=a,$=get(a);
    const list=privateDraft(s,'life',()=>{
      const today=Chrono.local(Date.now(),s.place.zone).iso,points=[{iso:s.iso,label:T('初见地球','First light')}];
      if(Date.parse(s.iso)+1000*D<Date.parse(today))points.push({iso:date(Date.parse(s.iso)+1000*D),label:T('一千天后','1,000 days later')});
      if(today!==s.iso)points.push({iso:today,label:T('今天','Today')});
      return points;
    });
    let chosen=list[0],nodes,coords=[],chart,chartMode=false;
    panel.innerHTML='<label>'+T('选一颗星','Select a star')+'<select data-m="stars"></select></label>'+
      '<div class="row"><button data-m="view"></button><button data-m="remove">'+T('删除','Remove')+'</button></div>'+
      '<label>'+T('新的纪念日','A new moment')+'<input data-m="date" type="date" min="1900-01-01" max="2100-12-31"></label>'+
      '<label>'+T('为它取名','Name it')+'<input data-m="name" type="text" maxlength="20"></label>'+
      '<button data-m="add">'+T('＋ 点亮一颗星','+ Illuminate a star')+'</button>'+
      '<p class="note" data-m="message" role="status"></p>'+
      checkbox('private',T('图中隐藏日期和名称','Hide dates and names on export'))+
      '<button class="accent" data-m="save">'+T('下载人生星图 ↓','Save constellation ↓')+'</button>'+
      '<p class="note">'+T('最多 16 个时刻。星点为艺术构图，点击可看出生地当晚的亮星。刷新页面将清空记录。','Up to 16 dates. Artistic positions. Pick a point to revisit the evening at your birthplace. Reload to clear.')+'</p>';
    $('date').value=Chrono.local(Date.now(),s.place.zone).iso;
    $('name').placeholder=T('比如，第一次看见海','My first glimpse of the sea');
    function select(v){
      chosen=v;
      nodes=buildLifePoints(list,seed([s.place.lat,s.place.lon,...list.map(e=>e.iso)].join(',')));
      selectOptions($('stars'),list.map((v,i)=>[i,v.iso+'   '+v.label]));
      $('stars').value=String(list.indexOf(chosen));$('remove').disabled=list.length<2;
      $('add').disabled=list.length>=16;
      $('view').textContent=chartMode?T('星座连线','Constellation'):T('当晚星空','Night sky');
      const p=inspect(v.iso,s.place,null);
      const names=p.sky.highlights.map(st=>skyName(T,st)).join(' · ');
      $('message').textContent=cityName(T,s.place)+'  '+Chrono.local(p.plan.evening,s.place.zone).time+'  ·  '+phase(T,p.sky.info)+'\n'+names+(p.sky.info.sunAlt>=-6?T('  天光明亮','  Bright sky'):'');
      if(chartMode){
        chart=newCanvas(920);Astro.sky(chart,p.sky,0,920);
      }
    }
    $('stars').onchange=()=>select(list[+$('stars').value]);
    $('view').onclick=()=>{chartMode=!chartMode;select(chosen)};
    $('add').onclick=()=>{
      const iso=$('date').value,label=$('name').value.trim();
      if(!label||!iso||!$('date').checkValidity()){$('message').textContent=T('请填写日期和星名。','Enter a valid date and name.');return}
      try{Chrono.day(iso,s.place)}catch(e){$('message').textContent=e.message;return}
      if(list.length>=16)return;
      const v={label,iso};list.push(v);list.sort((x,y)=>x.iso.localeCompare(y.iso));
      chartMode=false;select(v);$('name').value='';
    };
    $('remove').onclick=()=>{
      if(list.length<2)return;
      list.splice(list.indexOf(chosen),1);select(list[0]);
    };
    select(chosen);
    function render(c,w,h,t,card=false,hide=false){
      const u=min(w,h),cx=w/2,cy=h*.47,r=card?w*.416:min(w*.455,h*.49);
      const pts=nodes.map(({x,y})=>[cx+r*x,cy+r*y]);
      c.strokeStyle='#91c4ff45';c.lineWidth=max(.8,u*.001);
      c.beginPath();c.ellipse(cx,cy,r,r*.78,0,0,tau);c.stroke();
      c.setLineDash([1.5,u*.012]);
      for(let j=1;j<4;j++){
        c.beginPath();c.ellipse(cx,cy,r*j*.25,r*j*.195,0,0,tau);c.stroke();
      }
      c.setLineDash([]);
      const g=c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
      g.addColorStop(0,blue);g.addColorStop(.5,gold);g.addColorStop(1,ice);
      c.strokeStyle=g;c.lineWidth=max(1,u*.0018);
      c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke();
      for(let i=0;i<pts.length;i++){
        const [x,y]=pts[i],on=!card&&list[i]===chosen;
        beam(c,x,y,(.047+.009*sin(i+t*1.7)+(on?.038:0))*u,i%2?ice:gold);
        if(on){
          c.strokeStyle=gold;c.beginPath();c.arc(x,y,u*.046,0,tau);c.stroke();
        }
        const showName=(list.length<=7||on)&&!hide;
        drawText(c,showName?list[i].label:String(i+1).padStart(2,'0'),x,y+max(15,.05*u),max(11,.023*u),on?cream:ice,sans,min(max(.12*u,80),x*1.95,(w-x)*1.95));
      }
      if(card){
        if(!hide)for(let i=0;i<list.length;i++){
          const x=w*(i%2?.53:.08),y=h*(.741+.021*floor(i/2));
          drawText(c,(i+1)+'   '+list[i].iso+'   '+list[i].label,x,y,w*.018,ice,sans,w*.40,'left');
        }
        return;
      }
      coords=pts.map(([x,y])=>[x/w,y/h]);
    }
    a.canvas.addEventListener('click',e=>{
      if(chartMode){chartMode=false;select(chosen);a.redraw();return}
      const box=a.canvas.getBoundingClientRect();
      const dist=coords.map(([x,y])=>Math.hypot(x*box.width+box.left-e.clientX,y*box.height+box.top-e.clientY));
      const near=min(...dist);
      if(near>max(20,box.width*.04))return;
      const i=dist.indexOf(near);
      chartMode=true;select(list[i]);a.redraw();
    },{signal:a.signal});
    $('save').onclick=()=>exportPNG(a,1600,2220,'life',(c,w,h)=>{
      const hide=$('private').checked;
      ink(c,w,h);dust(c,w,h);
      frame(c,w,h,'Constellation',T('人生星座  ·  纪念日连线','A constellation of memories'));
      render(c,w,h,0,true,hide);
    });
    return {draw({w,h,t}){
      a.stars(w,h);const c=a.c,u=min(w,h);
      a.glow(w/2,h*.47,u*.53,'#4878d5',.22);
      if(chartMode)c.drawImage(chart,w*.5-u*.395,h*.438-u*.395,u*.79,u*.79);
      else render(c,w,h,t);
      drawText(c,chosen.label+'    '+chosen.iso,w*.5,h*.926,max(12,u*.031),gold,serif,w*.9);
      a.info(chartMode?T('北上东左 · 点击返回星座','North up · east left · tap to return'):T('点选星星，看看那晚的天空','Select a star to see the night sky'));
    }};
  }

  // Colours express mood, not measured spectral classes. GPU-independent textures.
  const palettes=[
    ['#122544','#186288','#4fd7d0','#ffa667','#ffe6bf'],
    ['#182057','#7152c6','#8dcaff','#ff91a3','#ffe6c7'],
    ['#211945','#bb4559','#ffb671','#99d1fc','#ffffda'],
    ['#0f3047','#2b7898','#9db9f7','#cebfff','#fff7eb'],
    ['#2b2056','#3653b5','#a296ff','#ffb36e','#ffdc9f']
  ];
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  function artCode(s){
    return seed([s.iso,s.birth??'?',s.place.lat,s.place.lon].join('|'));
  }
  function noiseField(id){
    const p=random(id),grid=Float32Array.from({length:65536},()=>p());
    function value(x,y){
      const i=floor(x),j=floor(y),row=(j&255)<<8,next=((j+1)&255)<<8,left=i&255,right=(i+1)&255;
      let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
      return (1-b)*((1-a)*grid[row+left]+a*grid[row+right])+b*((1-a)*grid[next+left]+a*grid[next+right]);
    }
    function nebula(x,y){
      let v=0,amp=.53;
      for(let k=0;k<6;k++){
        v+=amp*value(x,y);
        const X=1.74*x-1.05*y+13.5;
        y=1.05*x+1.74*y-9.8;x=X;amp*=.49;
      }
      return v;
    }
    return {value,nebula};
  }
  function makeCloud(kind,id,colors,n){
    const canvas=newCanvas(n),c=canvas.getContext('2d'),img=c.createImageData(n,n);
    const {value,nebula}=noiseField(id),p=random(id+412);
    const [base,cold,mist,warm,bright]=colors.map(rgb),arms=2+floor(p()*3),pitch=3.9+p()*3;
    const lens=.57+p()*.33;
    for(let i=0;i<n;i++){
      const y=(i+.5-n*.5)*2/n;
      for(let j=0;j<n;j++){
        const x=(j+.5-n*.5)*2/n,r2=x*x+y*y;
        if(r2>=1)continue;
        let g,b,h,f,k;
        const xx=x*3.3+10,yy=y*3.3+5,warp=nebula(xx,yy)-.5;
        if(kind==='galaxy'){
          const Y=y/lens,rr=sqrt(x*x+Y*Y);
          const f1=nebula(15*x+warp,Y*15+warp),v=nebula(38*x,Y*38);
          const theta=Math.atan2(Y,x)+pitch*Math.log(.20+rr)+warp*.98+.22*f1;
          const trace=sin(theta*arms);
          const core=Math.exp(-16*rr*rr),edge=ease((1-.95*rr)*1.86);
          h=core*(.30+.85*f1);
          g=edge*(.16+.94*ease((trace+1)*.5))*pow(v+.19,2)*(.49+f1);
          b=pow(f1+.13,3)*edge*ease(.83+trace)*.83;
          f=1.27*edge*pow(v,3)*(.62+.5*trace)+core*.11;
          k=edge*.68;
        }else{
          const beam1=nebula(xx+10*warp,yy+warp*1.8);
          const beam2=nebula(2*xx+beam1*4.3,yy*2+warp*6.3);
          const veil=pow(1-abs(beam1-.44),6);
          const cloud=pow(beam2+.11,3.2);
          const curl=.66+sin(xx+beam2*8-yy)*.3;
          g=cloud*(1+veil)+.24*beam1;
          b=cloud*curl*2.46+veil*.18;
          h=pow(beam1,.8)*cloud*(1-curl)*3.4;
          f=pow(beam1+.04,3.9)*veil*.78;
          k=warp*.41+.47;
        }
        const fade=ease((1-r2)*1.45)*.82,q=(i*n+j)*4;
        for(let ch=0;ch<3;ch++)img.data[q+ch]=(base[ch]*k+cold[ch]*g+mist[ch]*b+warm[ch]*h+bright[ch]*f)*fade;
        img.data[q+3]=255;
      }
    }
    c.putImageData(img,0,0);
    c.save();c.globalCompositeOperation='lighter';
    for(let k=0;k<16500;k++){
      const r=pow(p(),.88)*.90,a=(k%arms+p()**5*1.15)*tau/arms;
      const angle=a-pitch*Math.log(.20+r)+.19+(p()+p()-1)*.29;
      const jx=(p()+p()+p()-1.5)*.07;
      const x=n*.5*(1+(r+jx)*cos(angle)),y=n*.5*(1+(r+jx)*sin(angle)*(kind==='galaxy'?lens:1));
      const v=p()**5*(1-r)*.9;
      c.globalAlpha=v;
      const col=k%6?colors[2]:colors[3];
      if(k%121===0)beam(c,x,y,n*.014,col);
      else{
        c.fillStyle=col;c.fillRect(x,y,n*.0011,n*.0011);
      }
    }
    if(kind==='galaxy')beam(c,n*.5,n*.5,n*.13,colors[4]);
    c.restore();return canvas;
  }
  // Generate a cylindrical, periodic gas texture once. Pan by changing longitude
  // in the cached orthographic map. Normals and illumination remain fixed.
  function giant(id,colors,hi){
    const size=hi?1140:458,tw=hi?2340:900,th=tw/2;
    const canvas=newCanvas(size),c=canvas.getContext('2d');
    const p=random(id+7389),{value,nebula}=noiseField(id^71),palette=colors.map(rgb);
    const map=new Uint8ClampedArray(tw*th*3),bands=7+p()*13,eye=p()*.37+.25;
    const whirl=.075+.13*p(),density=p()*.33+.77;
    for(let y=0;y<th;y++){
      const v=y/th;
      for(let x=0;x<tw;x++){
        const a=tau*x/tw,dx=cos(a),dz=sin(a);
        const shift=nebula(dx*2+dz+5,v*10+dz*2);
        const tide=nebula(dx*4-dz*2,22*v+shift*1.74);
        const vortex=Math.exp(-11*(dz+.35)**2-180*(v-eye)**2);
        const cy=v+.018*tide+.03*shift+vortex*whirl;
        const l=.5+.5*sin(bands*tau*cy+1.2*sin(44*cy)+shift*3);
        const grain=value(dx*9+dz,cy*th*.26);
        const level=4*clamp(.04+l*.32+shift*.31+grain*.15+.18*cos(cy*29)+.19*sin(cy*213));
        const k=min(3,floor(level)),u=level-k,off=(y*tw+x)*3;
        for(let j=0;j<3;j++)map[off+j]=((1-u)*palette[k][j]+u*palette[k+1][j])*(.65+.78*tide)*density;
      }
    }
    const N=size*size,image=c.createImageData(size,size),img=image.data;
    const A=new Int32Array(N),B=new Uint16Array(N),light=new Float32Array(N),atm=new Float32Array(N);
    const near=sin(.26),up=cos(.26);
    for(let i=0;i<N;i++){
      const x=(i%size+.5)*2/size-1,y=1-(floor(i/size)+.5)*2/size,z2=1-x*x-y*y;
      if(z2<=0){A[i]=-1;continue}
      const z=sqrt(z2),latitude=Math.asin(y*up+z*near),lon=Math.atan2(x,z*up-y*near);
      A[i]=min(th-1,floor((.5-latitude/PI)*th))*tw;
      B[i]=floor((.5+lon/tau)*tw)%tw;
      light[i]=.07+1.07*sqrt(max(0,-.74*x+.57*y+.33*z));
      atm[i]=pow(1-z,3)*(.38+.72*light[i]);
      img[i*4+3]=255*clamp(z2*size*.51);
    }
    let last=-1;
    function render(angle){
      const delta=floor(((angle/tau%1+1)%1)*tw);
      if(last===delta)return canvas;
      last=delta;
      for(let i=0;i<N;i++){
        if(A[i]<0)continue;
        const off=3*(A[i]+(B[i]+delta)%tw),j=4*i,l=light[i],haze=atm[i];
        img[j]=4+l*map[off]+125*haze;img[j+1]=5+l*map[off+1]+185*haze;img[j+2]=12+l*map[off+2]+230*haze;
      }
      c.putImageData(image,0,0);
      return canvas;
    }
    // Optical depth of the ring system is seeded independently from the bands.
    const eyeR=1.18+p()*.11,outer=eyeR+.60+p()*.22;
    const ring=newCanvas(hi?2280:1200,hi?800:422),rc=ring.getContext('2d'),scale=ring.width/4.6;
    rc.translate(ring.width/2,ring.height/2);rc.scale(scale,scale*near);
    for(let i=0;i<690;i++){
      const u=i/690,R=eyeR+(outer-eyeR)*u;
      const alpha=(u>.73&&u<.78?.027:u>.42&&u<.65?.67:u<.21?.16:.38);
      rc.strokeStyle=i%4?colors[4]:colors[2];rc.lineWidth=.0025;
      rc.globalAlpha=alpha*(.55+.42*p())*(.83+.17*cos(u*117));
      rc.beginPath();rc.arc(0,0,R,0,tau);rc.stroke();
    }
    function rings(ctx,r,front){
      ctx.save();ctx.beginPath();ctx.rect(-r*2.4,front?0:-r,r*4.8,r);ctx.clip();
      const width=r*4.6,height=width*ring.height/ring.width;
      ctx.drawImage(ring,-width*.5,-height*.5,width,height);ctx.restore();
    }
    return (ctx,r,angle)=>{
      rings(ctx,r,false);ctx.drawImage(render(angle),-r,-r,r*2,r*2);rings(ctx,r,true);
    };
  }
  // On capable devices export-sized textures run off the animation thread.
  // No personal fields or user text are inserted in the worker source.
  async function posterPattern(kind,col,id,angle,signal){
    if(!globalThis.OffscreenCanvas||!globalThis.Worker||signal.aborted)return;
    const code=[
      'const {sin,cos,abs,min,max,sqrt,pow,round,floor,PI}=Math,tau=2*PI;',
      'const newCanvas=(w,h=w)=>new OffscreenCanvas(w,h);',
      'const clamp='+clamp+',ease='+ease+',dot='+dot+',rgb='+rgb+';',
      random,noiseField,beam,giant,makeCloud,
      'onmessage=({data:{kind,col,id,angle}})=>{',
      ' let image;',
      ' if(kind==="planet"){',
      '   image=newCanvas(2800,1300);const ctx=image.getContext("2d");ctx.translate(1400,650);',
      '   giant(id,col,true)(ctx,586,angle);',
      ' }else image=makeCloud(kind,id,col,1760);',
      ' const out=image.transferToImageBitmap();postMessage(out,[out]);',
      '};'
    ].join('\n');
    let worker,url,stop;
    try{
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      worker=new Worker(url);
      const tex=await new Promise(resolve=>{
        stop=()=>resolve(null);signal.addEventListener('abort',stop,{once:true});
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=e=>{e.preventDefault();stop()};
        worker.postMessage({kind,col,id,angle});
      });
      if(!tex)return;
      const image=kind==='planet'?((c,r)=>c.drawImage(tex,-r*1400/586,-r*650/586,r*2800/586,r*1300/586)):tex;
      return {kind,col,image,close(){tex.close()}};
    }catch{return}
    finally{
      if(stop)signal.removeEventListener('abort',stop);
      worker?.terminate();if(url)URL.revokeObjectURL(url);
    }
  }
  function dna(a){
    const {state:s,panel,T}=a,$=get(a),id=artCode(s),cycle=8;
    let drag=0,hold=0,down=false,elapsed=0,art=null,backdrop,recording=null,saving=false;
    const types=[['planet',T('环形行星','Ringed planet')],['nebula',T('星云','Nebula')],['galaxy',T('螺旋星系','Spiral galaxy')]];
    const crops=[['4k',T('桌面壁纸','Desktop')+' · 3840 × 2160'],['wall',T('手机壁纸','Phone')+' · 2160 × 3840'],['avatar',T('头像','Avatar')+' · 1080 × 1080'],['card',T('宇宙身份卡','ID card')+' · 1440 × 1920']];
    panel.innerHTML='<label>'+T('造物','Formation')+'<select data-m="kind"></select></label>'+
      '<label>'+T('色谱','Palette')+'<select data-m="palette"></select></label>'+
      '<label>'+T('自转角','Rotation')+'<input type="range" min="-180" max="180" value="0" data-m="angle"></label>'+
      '<label>'+T('静态成片','Print size')+'<select data-m="crop"></select></label>'+
      '<button class="accent" data-m="save">'+T('下载壁纸 PNG ↓','Save artwork PNG ↓')+'</button>'+
      '<button data-m="record">'+T('录制 8 秒竖屏壁纸','Record 8s vertical loop')+'</button>'+
      '<p class="note" data-m="status" role="status"></p>'+
      '<p class="note">'+T('艺术生成，按出生日期、时刻与经纬度配色和塑形。作品上没有明文个人资料，但相同输入可以重现画面。','Generative art from your date, time and coordinates. No personal text is printed. The same input can reproduce it.')+'</p>';
    selectOptions($('kind'),types);selectOptions($('crop'),crops);
    selectOptions($('palette'),[T('蓝礁','Reef'),T('暮歌','Vespers'),T('赤焰','Ember'),T('月白','Pearl'),T('星尘','Stardust')].map((n,i)=>[i,n]));
    $('palette').value=String(id%palettes.length);
    const key=()=>[$('kind').value,$('palette').value].join('|');
    function prepare(hi=false){
      const kind=$('kind').value,col=palettes[+$('palette').value];
      const image=kind==='planet'?giant(id,col,hi):makeCloud(kind,id,col,hi?1760:710);
      return {kind,col,image,token:key()};
    }
    function artboard(c,w,h,t,pattern,card=false,poster=false){
      const {kind,col,image}=pattern,u=min(w,h),x=w/2,y=h*(card?.49:.5);
      if(!backdrop||backdrop.width!==w||backdrop.height!==h){
        backdrop=newCanvas(w,h);
        const b=backdrop.getContext('2d');ink(b,w,h);dust(b,w,h,id+1000,2200);
        a.glow(x-u*.37,y-u*.13,u*.73,col[1],.26,b);a.glow(x+u*.27,y+u*.29,u*.53,col[3],.15,b);
      }
      c.drawImage(backdrop,0,0);
      c.save();c.translate(x,y);
      const p=random(id+234),angle=drag*rad,spin=t*tau/cycle;
      const tilt=-.66+p()*.47;
      if(kind==='planet'){
        const r=min(w*.23,h*.32)*(card?.92:1);
        a.glow(0,0,r*1.5,col[2],.31,c);
        c.rotate(tilt);image(c,r,angle+(poster?0:spin));
        const phi=(p()*tau+spin+angle);
        if(sin(phi)>0||abs(cos(phi))>.47){
          const X=r*2.25*cos(phi),Y=r*.58*sin(phi);
          a.glow(X,Y,r*.097,col[4],.62,c);dot(c,X,Y,r*.028,col[4]);
        }
      }else{
        c.rotate(tilt+angle+sin(spin)*.104);c.globalCompositeOperation='lighter';
        const side=min(w*1.22,h*1.39)*(card?.91:1);
        c.drawImage(image,-side*.5,-side*.5,side,side);
      }
      c.restore();
      for(let i=0;i<35;i++){
        const x=p()*w,y=p()*h,r=u*(.003+p()**3*.014);
        if(kind==='planet'&&Math.hypot(x-w/2,y-h/2)<min(w*.27,h*.34))continue;
        beam(c,x,y,r,i%2?col[2]:col[4],.57+.4*sin(spin*2+i));
      }
      if(card){
        frame(c,w,h,'Cosmic DNA',T('宇 宙 身 份 卡','PERSONAL UNIVERSE'));
        drawText(c,'HE  ·  '+id.toString(16).toUpperCase().padStart(8,'0'),x,h*.797,u*.041,col[4]);
        for(let j=0;j<5;j++)dot(c,x+(j-2)*u*.028,h*.844,u*.006,col[j]);
      }
    }
    function adjust(x){
      drag=round((x%360+540)%360-180);$('angle').value=drag;
    }
    $('angle').oninput=()=>adjust(+$('angle').value);
    a.canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||recording||saving)return;
      hold=[e.clientX,drag];down=true;a.canvas.setPointerCapture(e.pointerId);
    },{signal:a.signal});
    a.canvas.addEventListener('pointermove',e=>{
      if(!down||!e.isPrimary||recording||saving)return;
      adjust(hold[1]+(e.clientX-hold[0])*360/a.canvas.clientWidth);a.redraw();
    },{signal:a.signal});
    a.canvas.addEventListener('lostpointercapture',()=>{down=false},{signal:a.signal});
    $('crop').onchange=()=>{$('save').textContent=$('crop').value==='card'?T('下载身份卡 PNG ↓','Save ID card PNG ↓'):T('下载图片 PNG ↓','Save artwork PNG ↓')};
    $('save').onclick=async ()=>{
      const crop=$('crop').value,[w,h]=({wall:[2160,3840],card:[1440,1920],avatar:[1080,1080],'4k':[3840,2160]})[crop];
      const title='art-'+$('kind').value+'-'+crop;
      $('status').textContent=T('正在精绘…','Rendering…');saving=true;
      for(const el of panel.querySelectorAll('select,input,button'))el.disabled=true;
      let still;
      try{
        const col=palettes[+$('palette').value];
        still=await posterPattern($('kind').value,col,id,drag*rad,a.signal);
        if(a.signal.aborted)return;
        still??=prepare(true);
        exportPNG(a,w,h,title,(c,w,h)=>artboard(c,w,h,0,still,crop==='card',true));
        $('status').textContent='';
      }catch{
        if(!a.signal.aborted)$('status').textContent=T('精绘失败，请试小图。','Try a smaller image.');
      }finally{
        still?.close?.();backdrop=null;saving=false;
        if(!a.signal.aborted)for(const el of panel.querySelectorAll('select,input,button'))el.disabled=false;
      }
    };
    const movie=newCanvas(720,1280),mc=movie.getContext('2d');
    const recordTitle=$('record').textContent;
    function recordingState(on){
      $('record').textContent=on?T('取消录制','Cancel recording'):recordTitle;
      for(const el of panel.querySelectorAll('select,input,[data-m=save]'))el.disabled=on;
      $('status').textContent='';
    }
    $('record').onclick=()=>{
      if(recording){recording(false);return}
      if(!art||art.token!==key())art=prepare();
      artboard(mc,720,1280,0,art);
      elapsed=performance.now();
      recording=a.record(movie,cycle,'hello-earth-wallpaper',{onStop(){recording=null;recordingState(false);a.redraw()}});
      if(recording){recordingState(true);a.play(true)}
      else $('status').textContent=T('浏览器不支持录制，请保存 PNG。','Recording unavailable. Try PNG.');
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)recording?.(false)},{signal:a.signal});
    return {draw({w,h,t}){
      if(recording&&!a.playing())recording(false);
      if(!art||art.token!==key())art=prepare();
      if(recording){
        const time=min(cycle,(performance.now()-elapsed)*.001),scale=min(w/720,h/1280);
        artboard(mc,720,1280,time,art);
        a.c.drawImage(movie,(w-720*scale)/2,(h-1280*scale)/2,720*scale,1280*scale);
        $('status').textContent=T('录制中 ','Recording ')+time.toFixed(1)+' / 8 s';
      }else artboard(a.c,round(w),round(h),t,art);
      a.info(T('左右拖动旋转 · 作品编号 ','Drag to rotate · HE ')+id.toString(16).toUpperCase().padStart(8,'0'));
    }};
  }

  // Six shots share one 720p master. Only the canvas is captured. Labels and
  // astronomical imagery are rebuilt from a neutral day in anonymous mode.
  const cuts=[0,5,10,16,22,28,35];
  function shotAt(sec){
    const t=min(35,max(0,sec));
    const i=cuts.findLastIndex?min(5,cuts.findLastIndex(v=>v<=t)):cuts.filter(v=>v<=t).length-(t===35?2:1);
    const d=cuts[i+1]-cuts[i],x=(t-cuts[i])/d;
    return {i,x,t,opacity:min(i===0?.20+.8*ease(t/1.15):ease(x*d/.46),i===5?1:ease((1-x)*d/.45))};
  }
  function filmSource(s,privateView){
    const r=privateView?inspect('2000-01-01',{lat:0,lon:0,zone:0,name:''},null):inspect(s.iso,s.place,s.birth);
    if(!privateView)r.age=max(0,(Date.now()-(s.birth??s.day.start))/(365.25*D));
    return r;
  }
  function hometownTime(source,sec){
    const {day,ms,plan}=source;
    const finish=max(ms,plan.evening);
    if(sec<12.5)return round(day.start+ease((sec-10)/2.5)*(ms-day.start));
    if(sec>14)return round(ms+ease((sec-14)/2)*(finish-ms));
    return ms;
  }
  function film(a){
    const {panel,T,state:s}=a,$=get(a),duration=35;
    const master=newCanvas(1280,720),ctx=master.getContext('2d'),earth=newCanvas(1),chart=newCanvas(1000);
    const previewTitles=[
      T('初见','First light'),T('降临','Arrival'),T('故乡','Home'),T('星夜','Nightfall'),
      T('光程','Light'),T('回望','Look back')];
    panel.innerHTML='<div class="row"><button data-m="wide">'+T('横屏','Landscape')+' 16∶9</button><button data-m="tall">'+T('竖屏','Portrait')+' 9∶16</button></div>'+
      '<label><span data-m="clock"></span><input data-m="time" type="range" min="0" max="35" step=".05" value="0"></label>'+
      '<div data-m="cuts" class="memCuts"></div>'+
      '<button data-m="again">'+T('从头播放','Play from start')+'</button>'+
      checkbox('anon',T('匿名版 · 改用参考日与示例地球','Anonymous · sample day and Earth'))+
      '<p class="note" data-m="privacy"></p>'+
      '<button data-m="record" class="accent">'+T('录制 35 秒短片 ↓','Record 35s film ↓')+'</button>'+
      '<button data-m="still">'+T('保存当前画面 PNG ↓','Save this frame PNG ↓')+'</button>'+
      '<p class="note" data-m="result" role="status"></p>'+
      '<p class="note">'+T('要配乐，请在录制前打开声音。录制时保持此页可见，不要切换章节。分辨率 720p，录制格式由浏览器决定。','Enable sound before recording for music. Keep this page visible and stay in this scene. 720p, codec depends on browser.')+'</p>';
    let seconds=0,tall=false,wordless=true,source,back,key='',section=-1,record=null,start=0,lastClock='',first=true;
    for(let i=0;i<6;i++){
      const b=document.createElement('button');
      b.textContent=previewTitles[i];b.onclick=()=>seek(cuts[i]+(cuts[i+1]-cuts[i])*.5);
      $('cuts').append(b);
    }
    function resetSource(){
      wordless=$('anon').checked;source=filmSource(s,wordless);
      $('privacy').textContent=wordless?
        T('无生日、时刻、地点、年龄。地球光照与星图使用赤道零经度的示例。','No date, time, place or age. Reference light and sky at 0° N, 0° E.'):
        T('短片包含出生日期、地点、时刻、当地星图与年龄光程。未填时刻将标明示例。','Includes date, place, time, local sky and lifetime light travel. Missing times appear as samples.');
      chart.width=chart.height=1000;
      Astro.sky(chart,source.sky,0,1000);key='';
    }
    function resize(vertical){
      tall=vertical;master.width=tall?720:1280;master.height=tall?1280:720;
      $('wide').setAttribute('aria-pressed',!tall);$('tall').setAttribute('aria-pressed',tall);
      back=newCanvas(master.width,master.height);
      const b=back.getContext('2d');
      ink(b,back.width,back.height);dust(b,back.width,back.height,3214,2050);
      for(let i=0;i<24;i++){
        const x=back.width*(1-i/24),y=back.height*(.12+i/32);
        a.glow(x,y,215,i%3?'#478cfb':'#c891f3',.04,b);
      }
    }
    resetSource();resize(false);
    function caption(c,w,h,title,sub,scale=1,fade=1){
      c.save();c.globalAlpha*=fade;
      const y=h*(tall?.759:.849);
      const g=c.createLinearGradient(0,h*.55,0,h);g.addColorStop(0,'#02051300');g.addColorStop(1,'#010510dc');
      c.fillStyle=g;c.fillRect(0,h*.55,w,h*.45);
      drawText(c,title,w/2,y,scale*(tall?48:45),cream,serif,w*.87);
      drawText(c,sub,w/2,y+54,tall?25:24,gold,sans,w*.84);
      c.restore();
    }
    function disk(c,cx,cy,r,lat,lon,ms,quality){
      const token=[lat,lon,ms,quality].join('|');
      if(key!==token){Orb.sphere(earth,quality,lat,lon,ms);key=token}
      a.glow(cx,cy,r*1.44,'#2969cb',.47,c);
      c.drawImage(earth,cx-r,cy-r,r*2,r*2);
    }
    function render(sec){
      const w=master.width,h=master.height,c=ctx,m=w*.5,n=h*(tall?.46:.427);
      const {i,x,t,opacity}=shotAt(sec),v=ease(x),q=round(t*12)/12;
      const {iso,place:p,ms,plan,sky}=source;
      c.fillStyle='#01040c';c.fillRect(0,0,w,h);
      c.save();c.globalAlpha=opacity;
      const zoom=1+.085*v;
      c.drawImage(back,w*(1-zoom)*.5,h*(1-zoom)*.5,w*zoom,h*zoom);
      if(i===0){
        const r=88+122*v;
        const lx=m-r*.84,ly=n-r*.539;
        a.glow(lx,ly,r*2.55,'#ffd191',.31,c);
        disk(c,m,n,r,p.lat*.56,round(p.lon-138+q*9),ms,384);
        beam(c,lx,ly,62+24*v,'#fff5cd');
        caption(c,w,h,T('在星海深处','Somewhere in the starlight'),'I     /     FIRST LIGHT',1,ease((t-.6)/1.2));
      }else if(i===1){
        const phase=ease((q-5)/5),r=230+110*v;
        disk(c,m,n,r,p.lat*.84,round(p.lon-92+phase*89),ms,492);
        caption(c,w,h,wordless?T('有一颗蓝色星球','A blue planet'):labelDate(iso),'II     /     ARRIVAL');
      }else if(i===2){
        const r=(tall?320:370)*(1+.27*v),lat=p.lat*.85,lon=p.lon,placeY=n+.065*r;
        const now=hometownTime(source,q);
        const moment=Chrono.local(now,p.zone),hold=now===ms;
        disk(c,m,placeY,r,lat,lon,now,500);
        if(!wordless){
          const y=placeY-r*sin((p.lat-lat)*rad);
          a.glow(m,y,hold?80:45,'#ffb65d',hold?.62:.27,c);beam(c,m,y,hold?51:23,gold);
          for(let j=0;j<3;j++){
            const k=(x*2+j/3)%1;
            c.save();c.globalAlpha*=(1-k)*.82;c.strokeStyle=gold;c.lineWidth=1.5;
            c.beginPath();c.arc(m,y,6+k*62,0,tau);c.stroke();c.restore();
          }
        }
        caption(c,w,h,wordless?T('晨昏掠过大地','Light crosses the land'):cityName(T,p),
          wordless?'III     /     HOME':(hold?(source.birth==null?T('出生时刻未知 · 示例 ','Example time · '):T('出生时刻 ','Birth time · ')):T('当地时间 ','Local time · '))+moment.time+'   '+moment.utc);
      }else if(i===3){
        const d=(tall?626:474)*(1+.108*v);
        a.glow(m,n,d*.75,'#6d9bfd',.31,c);c.drawImage(chart,m-d/2,n-d/2,d,d);
        caption(c,w,h,wordless?T('星光在远方闪烁','Starlight in the distance'):T('那一晚的天空','That evening'),
          wordless?'IV     /     STARLIGHT':Chrono.local(plan.evening,p.zone).time+'    ·    '+(sky.info.sunAlt>=-6?T('天光尚亮','Sky still bright'):phase(T,sky.info)));
      }else if(i===4){
        const pnt=random(3127);
        const r=270*ease(x);
        a.glow(m,n,282,'#2b71ef',.4,c);
        for(let j=0;j<370;j++){
          const angle=tau*pnt(),r0=(44+460*pnt())*(.38+v*2);
          const X=cos(angle),Y=sin(angle),r1=r0*(1+.24*sin(PI*x));
          c.strokeStyle=j%3?'#bbe1ff83':'#ffddb588';c.lineWidth=pnt()*1.7+.6;c.beginPath();
          c.moveTo(m+X*r0,n+Y*r0);c.lineTo(m+X*r1,n+Y*r1);c.stroke();
        }
        for(let j=1;j<=5;j++){
          c.strokeStyle=j===5?gold:'#ffdda648';c.lineWidth=j===5?2:1;c.beginPath();c.arc(m,n,r*j/5,0,tau);c.stroke();
        }
        beam(c,m,n,56+24*v,cream);
        caption(c,w,h,wordless?T('光向远方奔去','Light travels on'):'≈ '+source.age.toFixed(2)+T(' 光年',' light-years'),
          wordless?'V     /     BEYOND':T('从出生起，光走过的路','The distance light has travelled since birth'));
      }else{
        const r=150-147*ease(x*2);
        disk(c,m,n-60,r,12,100,ms,288);
        beam(c,m,n-60,17,ice,ease(x*2));
        c.save();c.globalAlpha*=ease((x-.23)*3.2);
        drawText(c,'Hello, Earth.',m,n+48,76,cream,'italic '+serif,w*.89);
        drawText(c,T('很高兴，曾与你在宇宙中相遇。','So glad our paths crossed in this universe.'),m,n+132,29,gold,serif,w*.86);
        c.restore();
      }
      c.restore();
      return i;
    }
    function seek(sec){
      if(record)return;
      a.play(false);seconds=sec;a.redraw();
    }
    $('wide').onclick=()=>resize(false);$('tall').onclick=()=>resize(true);
    $('again').onclick=()=>{seconds=0;a.play(true)};
    $('time').oninput=()=>seek(+$('time').value);
    $('anon').onchange=resetSource;
    $('still').onclick=()=>{
      render(seconds);master.toBlob(b=>{if(b&&!a.signal.aborted)a.download(b,'hello-earth-frame.png')});
    };
    const recordLabel=$('record').textContent;
    function finish(){
      record=null;
      if(a.signal.aborted)return;
      $('record').textContent=recordLabel;$('result').textContent='';
      for(const el of panel.querySelectorAll('button,input'))el.disabled=false;
      a.play(false);a.redraw();
    }
    $('record').onclick=()=>{
      if(record){record(false);finish();return}
      render(0);seconds=0;start=performance.now();
      a.music(true);
      record=a.record(master,duration,'hello-earth-film',{audio:true,onStop:finish});
      if(!record){$('result').textContent=T('此浏览器不支持录制，可保存单帧。','Recording unavailable. Save a still frame instead.');return}
      for(const el of panel.querySelectorAll('button,input'))el.disabled=el!==$('record');
      $('record').textContent=T('取消录制','Cancel recording');a.play(true);
      $('result').textContent=T('录制中，请保持播放。','Recording in progress.');
    };
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&record){record(false);finish();$('result').textContent=T('离开页面，已取消录制。','Recording cancelled after leaving the tab.')}
    },{signal:a.signal});
    return {draw({w,h,dt,reduced}){
      if(record&&!a.playing()){record(false);finish();$('result').textContent=T('暂停时已取消录制。','Recording cancelled on pause.')}
      if(record)seconds=min(duration,(performance.now()-start)*.001);
      else if(a.playing())seconds=min(duration,seconds+dt);
      else if(first&&reduced)seconds=2.5;
      first=false;
      if(seconds>=duration&&!record&&a.playing())a.play(false);
      const index=render(seconds);
      const scale=min(w/master.width,h/master.height);
      const DW=master.width*scale,DH=master.height*scale;
      a.c.fillStyle='#01050b';a.c.fillRect(0,0,w,h);
      a.c.drawImage(master,(w-DW)/2,(h-DH)/2,DW,DH);
      if(section!==index){
        section=index;
        Array.from($('cuts').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===section));
      }
      const code='0'+(index+1)+'  /  '+previewTitles[index]+'    ·    '+seconds.toFixed(1)+' / 35 s';
      if(code!==lastClock){
        $('time').value=seconds;$('clock').textContent=code;lastClock=code;
        a.info((record?T('录制中 · ','Recording · '):'')+code);
      }
    }};
  }
  if(typeof Atlas!=='undefined')for(const [id,build] of Object.entries({duet,letter,life,dna,film}))Atlas.add(id,build);
  return {distance,inspect,common,season,anniversaries,milestones,invitation,artCode,buildLifePoints,filmSource,hometownTime,shotAt};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Memories;
