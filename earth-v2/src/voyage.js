// Large scale scenes deliberately mix catalogue data and labelled artistic transitions.
const Voyage=(()=>{
 const {sin,cos,PI,min,max,exp,abs,hypot,sqrt,floor,round,pow}=Math,tau=PI*2,rad=PI/180;
 const clamp=(a,b=0,d=1)=>max(b,min(d,a)),mix=(a,b,x)=>a+(b-a)*x,ease=x=>clamp(x)**2*(3-2*clamp(x));
 const fmt=x=>x.toLocaleString('en-US'),gold='#ffd79b',ink='#bedbff';
 const map=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 function ring(c,x,y,r,ry,color,tilt=0,alpha=1){
   if(r<=0||ry<=0)return;
   c.save();c.globalAlpha*=alpha;c.beginPath();c.ellipse(x,y,r,ry,tilt,0,tau);c.strokeStyle=color;c.stroke();c.restore();
 }
 function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function label(c,x,y,s,size=13,color=ink,align='center',serif=false,limit=10000){
   c.save();c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=size+'px '+(serif?'Georgia,STSong,SimSun,serif':'"Segoe UI","Microsoft Yahei",sans-serif');
   c.shadowColor='#010514';c.shadowBlur=6;c.fillText(s,x,y,limit);c.restore();
 }
 function galaxy(a,seed=65){
   const cv=map(1150,840),b=cv.getContext('2d'),u=a.rng(seed);
   b.globalCompositeOperation='lighter';b.translate(575,420);b.rotate(-.38);
   for(let i=0;i<36000;i++){
     const r=u()**1.3, arm=i%3*tau/3,ang=arm+Math.log(r+.055)*2.8+(u()+u()+u()-1.5)*(.25+.5*r)+(u()<.36?tau*u():0);
     let x=cos(ang)*r*515,y=sin(ang)*r*242+(u()+u()-1)*(24+45*exp(-7*r));
     const hue=r<.25?'#ffcb81':i%18===0?'#ff79b9':i%3===0?'#9b8dff':'#83c5ff';
     if(i<2900)a.glow(x,y,u()*50+9,hue,.036*(1-r*.7),b);
     b.globalAlpha=(1-r**2)*u()*.7;b.fillStyle=hue;const s=.35+u()**6*1.7;b.fillRect(x,y,s,s);
     if(s>1.92)a.glow(x,y,s*4,hue,.44,b);
   }
   b.globalAlpha=1;b.scale(1,.55);
   for(const s of [190,90,40])a.glow(0,0,s,'#ffd193',.63,b);
   return cv;
 }
 function cover(cv,i,a){
   const b=cv.getContext('2d');a.stars(500,524,b);
   if(i===0){
    a.glow(325,95,261,'#4288fc',.77,b);
    a.earth(247,465,344,{ctx:b,res:640,lat:20,lon:124,ms:Date.UTC(2000,0,1,8,30)});
    a.glow(142,132,95,'#ffc599',.56,b);a.glow(142,132,23,'#fffadd',1,b);
   }
   if(i===1){
    const rng=a.rng(13);b.globalCompositeOperation='lighter';
    for(let k=0;k<430;k++){
      const x=rng()*500,y=406-x*.76+(rng()+rng()-1)*180;
      a.glow(x,y,rng()*97,'#5a86ff',rng()*.14,b);dot(b,x,y,rng()*1.6,'#e9f3ff');
    }
    b.globalCompositeOperation='source-over';a.glow(312,145,145,'#ffe9ae',.56,b);dot(b,312,145,62,'#ffe2af');dot(b,292,132,65,'#0c142e');
    for(let j=0;j<4;j++){b.fillStyle=['#192f4b','#132037','#0a1928','#080f1c'][j];b.beginPath();b.moveTo(0,550);
     for(let x=0;x<=510;x+=4)b.lineTo(x,292+42*j+47*sin(x/66+j*2.4)+12*sin(x/17)+rng()*12);
     b.lineTo(512,550);b.fill()}
   }
   if(i===2){const g=galaxy(a);b.drawImage(g,-140,-62,816,596)}
   if(i===3){
    b.save();b.translate(256,230);b.rotate(-.35);
    a.glow(0,0,251,'#ff6634',.45,b);b.globalCompositeOperation='lighter';
    for(let j=0;j<85;j++)ring(b,0,0,96+j,96+j,'#ffae5c',0,.6*exp(-j/15));
    b.globalCompositeOperation='source-over';dot(b,0,0,97,'#02030a');
    for(let j=0;j<220;j++){b.beginPath();b.ellipse(0,0,112+j,11+j*.13,0,0,PI);b.strokeStyle=j%4?'#ff8a4d44':'#fff4afba';b.stroke()}
    b.restore();a.glow(152,259,85,'#ffb059',.8,b);
   }
   if(i===4){b.save();b.rotate(-.48);const g=b.createLinearGradient(33,0,183,0);g.addColorStop(0,'#ffb98500');g.addColorStop(.6,'#fdc7a643');g.addColorStop(1,'#ffbc7300');b.fillStyle=g;b.fillRect(30,-300,190,1200);b.restore();a.glow(245,188,65,'#96cfff',.65,b);a.earth(245,188,11,{res:50,lat:10,lon:60,ms:Date.UTC(2000,0,1,8),ctx:b})}
 }
 function light(a){
  const {panel,c,state,T,signal,canvas}=a,start=state.birth??state.day.start;
  const elapsed=(Date.now()-start)/31557600000,limit=max(6,elapsed*1.23);

  const closest=Nearby.reduce((x,p)=>abs(p[1]-elapsed)<abs(x[1]-elapsed)?p:x);

  let radius=elapsed,turn=.38,tilt=.38,picked=closest,down;
  const size=x=>x<.01?(x*63241.077).toFixed(1)+' AU':x.toFixed(3)+' '+T('光年','ly');
  panel.innerHTML='<div><div class="value">'+size(elapsed)+'</div><small>'+'≈ '+fmt(Number((elapsed*9460730472580).toPrecision(4)))+' km</small></div><label>'+T('光球半径','Light radius')+'<input type="range" min="0" max="'+limit+'" value="'+radius+'" step="any"></label><div class="row"><button data-now>'+T('此刻','Today')+'</button><button data-play>'+T('从零出发','Start at zero')+'</button></div><p class="report"></p><label>'+T('选一颗近邻星','Select a nearby star')+'<select></select></label><p class="note"></p><button class="accent">'+T('继续拉远 ↗','Travel further ↗')+'</button><small>'+T('拖动画面旋转。静止近似，忽略自行与距离误差，范围只计精选样本。','Drag to rotate. Static approximation, no proper motion. Selected sample only.')+(state.birth==null?T(' 出生时间未知，按日初估算。',' Estimated from local midnight.'):'')+' <a href="https://github.com/astronexus/HYG-Database" target="_blank" rel="noreferrer">HYG 4.0 ↗</a></small>';
  const $=s=>panel.querySelector(s),range=$('input'),select=$('select');
  const names={'Proxima Centauri':'比邻星',Vega:'织女星',Sirius:'天狼星',Arcturus:'大角星',Altair:'牛郎星',Procyon:'南河三',Fomalhaut:'北落师门',Capella:'五车二',Aldebaran:'毕宿五',Pollux:'北河三'};
  const name=p=>T(names[p[0]]||p[0],p[0]);
  Nearby.forEach((p,i)=>select.add(new Option(name(p)+' · '+p[1].toFixed(2)+' ly',i)));
  function report(){
   const n=Nearby.filter(p=>p[1]<=radius).length;
   $('.report').textContent=T('你的光已越过 '+Nearby.filter(p=>p[1]<=elapsed).length+' 颗样本星的距离。','Your light has passed the distance of '+Nearby.filter(p=>p[1]<=elapsed).length+' sample stars.');
   select.value=Nearby.indexOf(picked);
   const diff=elapsed-picked[1];
   const relation=diff>=0?T('之后','after'):T('之前','before');
   $('.note').textContent=T('今天抵达地球的这束星光，大约在你出生'+relation+' '+abs(diff).toFixed(1)+' 年从 '+name(picked)+' 出发。','The light arriving from '+name(picked)+' left about '+abs(diff).toFixed(1)+' years '+relation+' your birth.');
   a.info(size(radius)+'　·　'+n+' / '+Nearby.length+T(' 颗样本星',' sample stars'));
  }
  let since=null,time=0;
  select.onchange=()=>{picked=Nearby[+select.value];report()};
  range.oninput=()=>{since=null;radius=+range.value;report()};
  $('[data-now]').onclick=()=>{since=null;range.value=radius=elapsed;report()};
  $('[data-play]').onclick=()=>{since=time;a.play(true)};
  $('.accent').onclick=()=>a.open('zoom');
  let points=[];
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);down=[e.offsetX,e.offsetY,turn,tilt]},{signal});
  canvas.addEventListener('pointermove',e=>{if(down){turn=down[2]+(e.offsetX-down[0])*.009;tilt=clamp(down[3]+(e.offsetY-down[1])*.008,-1.46,1.46)}},{signal});
  canvas.addEventListener('pointerup',e=>{
    if(down&&hypot(e.offsetX-down[0],e.offsetY-down[1])<7){
     const mark=points.map(p=>[hypot(p.x-e.offsetX,p.y-e.offsetY),p.s]).sort((a,b)=>a[0]-b[0])[0];
     if(mark?.[0]<24){picked=mark[1];report()}
    }down=null;
  },{signal});
  canvas.addEventListener('pointercancel',()=>down=null,{signal});
  report();
  return {draw({w,h,t,dt}){
   time=t;
   if(since!==null){const f=(t-since)/7;radius=elapsed*ease(f);range.value=radius;report();if(f>=1)since=null}
   a.stars(w,h);const x=w/2,y=h*.50,m=min(w,h),view=max(6,elapsed*1.16,radius*1.04,picked[1]*1.1),k=m*.415/view,r=max(1,radius*k);
   if(!down)turn+=dt*.041;
   const S=sin(tilt),C=cos(tilt);
   a.glow(x,y,r*1.44,'#166ab9',.4);
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#174da840');g.addColorStop(.75,'#2068bb28');g.addColorStop(.959,'#36affd4a');g.addColorStop(1,'#a5eeffc9');dot(c,x,y,r,g);
   c.lineWidth=.72;
   for(let i=-3;i<=3;i++)ring(c,x,y-r*i/4*C,r*sqrt(1-i*i/16),r*sqrt(1-i*i/16)*abs(S),'#a1dbff36');
   for(let i=0;i<7;i++){const u=turn+i*PI/7;ring(c,x,y,r,max(.1,r*abs(sin(u)*C)),'#a1dbff28',Math.atan2(cos(u),S*sin(u)))}
   ring(c,x,y,r,r,'#ade7ff');a.glow(x,y,r*.43,gold,.22);a.glow(x,y,25,gold,.93);dot(c,x,y,3,'#fff4d7');
   const avoid=[[x,y,42]];points=[];
   for(const p of Nearby){
    const [n,dist,ra,dec,mag]=p;if(dist>view*1.38)continue;
    const u=ra*PI/12+turn,d=dec*rad,xx=x+k*dist*cos(d)*sin(u),yy=y-k*dist*(sin(d)*C-cos(d)*cos(u)*S);
    const on=p===picked,lit=dist<=radius,col=on?gold:lit?'#a1e1ff':'#a1b1cf';
    points.push({x:xx,y:yy,s:p});if(mag<3.8||on)a.glow(xx,yy,on?21:9,col,on?.85:.43);
    dot(c,xx,yy,on?3.4:clamp(2.07-mag*.105,.8,2.8),col);
   }
   for(const {x:X,y:Y,s} of points.sort((p,q)=>p.s===picked?-1:q.s===picked?1:p.s[4]-q.s[4])){
    const on=s===picked,txt=name(s),W=txt.length*4.5+15;
    if(on){
     c.save();c.setLineDash([3,5]);c.strokeStyle='#ffca7699';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.restore();ring(c,X,Y,10+sin(t*2),10+sin(t*2),gold);
    }
    const xx=clamp(X,W,w-W),yy=clamp(Y-19,17,h-18);
    if(!on&&((xx<100&&yy<45)||s[4]>3.2||avoid.length>9||avoid.some(([vx,vy,vw])=>abs(vx-xx)<W+vw&&abs(vy-yy)<24)))continue;
    label(c,xx,yy,txt,on?14:12,on?gold:ink);avoid.push([xx,yy,W])
   }
   label(c,x,y+17,T('地球','Earth'),12,gold);
   label(c,18,20,'c   ×   Δt',12,'#9bbfde','left');
  }};
 }
 function firework(a,w,h,t){
   const u=a.rng(503),c=a.c;c.save();c.globalCompositeOperation='lighter';
   for(let j=0;j<6;j++){
    const f=(t*.45+j*.31)%1,x=w*(.15+u()*.7),y=h*(.17+u()*.53),hue=[gold,'#96daff','#ffa484'][j%3];c.globalAlpha=(1-f)**1.6;
    for(let i=0;i<65;i++){
     const q=i*tau/65,r=min(w,h)*(.14+u()*.14)*f**.72;
     a.glow(x+r*cos(q),y+r*sin(q)+65*f*f,4,hue,.95);
    }
   }c.restore();
 }
 function distanceZoom(a,mode){
  const {T,canvas,c,state,panel,signal}=a;
  const names=T(['故乡','地球','地月系','太阳系','太阳近邻','银河系','本星系群','宇宙网'],['Hometown','Earth','Earth & Moon','Solar system','Solar neighbourhood','Milky Way','Local Group','Cosmic web']);
  const scales=['5,000 km','12,742 km','384,400 km','60 AU','50 ly','100,000 ly','10 Mly','1 Gly'];
  const home=mode==='home',without=mode==='without',art=galaxy(a);
  const birthday=Chrono.local(Date.now(),state.place.zone).iso.slice(5)===state.iso.slice(5);
  let z=home?7:without?1:1.15,az=0,flight=0,rate=0,time=0,missing=false,festive=birthday&&!without,down,lastLabel='';
  panel.innerHTML=without?'<p></p><button class="accent"></button><button data-home>'+T('回家','Home')+'</button>':
   '<div class="value"></div><label>'+T('视野层级','View scale')+'<input type="range" step=".001" min="0" max="7" value="'+z+'"></label>'+
   '<div class="row"><button data-go>'+T('向外飞','Outbound')+'</button><button data-back>'+T('飞回故乡','Fly home')+'</button></div>'+
   '<button class="accent">'+(home?T('触碰蓝点','Touch Earth'):T('开启自动巡航','Auto cruise'))+'</button><button data-party>'+T('生日烟花','Birthday fireworks')+'</button>'+
   '<small>'+T('跨尺度连续转场。各层为示意构图，数值提供量级参考。明亮的蓝点始终标记故乡。','Artistic scale transitions. Numbers indicate typical sizes. The blue beacon always marks home.')+'</small>';
  const $=s=>panel.querySelector(s);
  const set=q=>{z=clamp(q,0,7);rate=0;a.redraw()};
  function fly(dest){flight=z;rate=dest===0?-1:1;time=0;a.play(true)}
  if(without){
    const change=()=>{missing=!missing;$('.accent').textContent=missing?T('让灯光回来','Bring back the light'):T('暂时藏起这束光','Hide this light');
     $('p').textContent=missing?T('地球照常转动。可总有一些人的世界，会因为你而不同。','Earth keeps turning. There are lives you alone can change.'):T('这颗星代表你来到世界的地方。','The light marks the place where your life began.')};
    missing=true;change();$('.accent').onclick=change;$('[data-home]').onclick=()=>a.open('home');
  }else{
    $('input').oninput=e=>set(+e.target.value);$('[data-go]').onclick=()=>fly(7);$('[data-back]').onclick=()=>fly(0);
    $('[data-party]').onclick=()=>{festive=!festive;set(1);a.play(true)};
    $('.accent').onclick=()=>{if(rate)set(z);else if(z<.05)Atlas.close(true);else fly(z>6.95?0:7)};
    canvas.addEventListener('wheel',e=>{e.preventDefault();set(z+clamp(e.deltaY*.0028,-.4,.4))},{passive:false,signal});
    canvas.addEventListener('steer',e=>{az+=e.detail.dx;set(z-e.detail.dy)},{signal});
    canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);down=[e.offsetX,e.offsetY,z,az]},{signal});
    canvas.addEventListener('pointermove',e=>{if(down){az=down[3]+(e.offsetX-down[0])*.009;set(down[2]+(down[1]-e.offsetY)*5/canvas.clientHeight)}},{signal});
    canvas.addEventListener('pointerup',e=>{if(down&&hypot(down[0]-e.offsetX,down[1]-e.offsetY)<6){if(z>.05)fly(0);else Atlas.close(true)}down=null},{signal});
    canvas.addEventListener('pointercancel',()=>down=null,{signal});
    canvas.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();set(z+(e.key==='ArrowUp'?.15:-.15))}},{signal});
  }
  const field=a.rng(7149),web=map(1200,880);
  const wc=web.getContext('2d'),knots=Array.from({length:165},()=>[field()*1200,field()*880]);
  wc.globalCompositeOperation='lighter';
  for(const [x,y] of knots){
   a.glow(x,y,field()*62+8,'#94aeff',.38,wc);
   for(const [u,v] of knots)if(u>x&&hypot(u-x,v-y)<145){
     const bend=field()-.5;
     for(let k=0;k<80;k++){
       const s=field(),d=(field()+field()-1)*13+sin(s*PI)*bend*27;
       wc.fillStyle=k%4?'#84c6fc6b':'#ffbf9556';wc.fillRect(mix(x,u,s)+d,mix(y,v,s)+d,1.4,1.4);
     }
   }
  }
  return {flyHome:()=>fly(0),draw({w,h,t,dt}){
    const x=w/2,y=h/2,m=min(w,h);
    if(rate){
      time+=dt;const f=clamp(time/max(1.8,abs(flight-(rate===1?7:0))*1.75));
      z=mix(flight,rate===1?7:0,ease(f));if(f===1){rate=0}
    }
    if(!without){
     if(rate||Math.abs(+$('input').value-z)>.001)$('input').value=z;
     if(lastLabel!==[round(z),rate,festive,z<.05,z>6.95].join()){
     lastLabel=[round(z),rate,festive,z<.05,z>6.95].join();$('.value').textContent=names[round(z)];
     $('[data-party]').setAttribute('aria-pressed',festive);
     $('.accent').textContent=rate?T('停在这里','Stop here'):z<.05?T('回到初见地球','Return to Earth'):z>6.95?T('触碰蓝点','Touch Earth'):T('继续远航','Cruise outward');
     }

    }
    a.stars(w,h);
    function layer(i,paint){
      const opacity=1-ease(abs(z-i));if(opacity<=0)return;
      c.save();c.translate(x,y);c.globalAlpha=opacity;c.rotate(az);const k=pow(2,(i-z)*1.3);c.scale(k,k);paint();c.restore();
    }
    if(z<2.5){
     const r=m*.365*pow(3.45,1-z),f=clamp(1-z);
     c.save();c.translate(x,y);c.rotate(az);c.globalAlpha=1-ease(z-1.5);
     a.earth(0,0,r,{res:760,ms:state.plan.origin});c.restore();
     if(!missing){
      a.glow(x,y,25+sin(t*2)*6,gold,.91);dot(c,x,y,3.2,'#fff3d0');
      ring(c,x,y,10,10,gold);label(c,x,y+26,state.place.name,15,gold);
     }
     if(festive&&z<1.35)firework(a,w,h,t);
    }
    layer(2,()=>{ring(c,0,0,.4*m,.2*m,'#7eb0e17d',-.45);const q=t*.23,bx=m*.4*cos(q),by=m*.2*sin(q);c.rotate(-.45);dot(c,bx,by,m*.031,'#bfc4ca');dot(c,bx-m*.009,by+m*.003,m*.027,'#303750')});
    layer(3,()=>{for(let i=0;i<8;i++){const r=m*(.065+i*.055),q=t*.65/(1+i)**1.3+i*2.23;ring(c,0,0,r,r*.61,'#8dc7ff66');dot(c,cos(q)*r,sin(q)*r*.61,i===4?6:3,i===2?'#4baafe':gold)}a.glow(0,0,m*.14,'#ff9f35',1);dot(c,0,0,m*.027,'#fff2b1')});
    layer(4,()=>{for(const [,d,ra,dec] of Nearby){if(d>28)continue;const px=m*.019*d*cos(dec*rad)*sin(ra*PI/12+t*.061),py=m*.019*d*sin(dec*rad);a.glow(px,py,10,'#88d5ff',.55);dot(c,px,py,1.55,'#eefeff')}});
    layer(5,()=>{c.rotate(t*.028);c.drawImage(art,-m*.73,-m*.533,m*1.46,m*1.066)});
    layer(6,()=>{for(let i=0;i<14;i++){c.save();c.rotate(i*2.57);c.translate(i?m*.21+sin(i*92)*m*.19:0,0);c.rotate(i*3.84+t*.057);const s=m*(i<2?.41:.14);c.drawImage(art,-s/2,-s*.35,s,s*.7);c.restore()}});
    layer(7,()=>{c.globalAlpha*=home?.28:.87;const s=max(w,h*1.365);c.drawImage(web,-s/2,-s*.367,s,s*.734);
      c.rotate(-.44);const light=c.createLinearGradient(-m*.16,0,m*.16,0);light.addColorStop(0,'#f49f6c00');light.addColorStop(.48,'#ffbd7947');light.addColorStop(.6,'#fee3c318');light.addColorStop(1,'#ffbd7900');c.fillStyle=light;c.fillRect(-m*.16,-w-h,m*.32,2*(w+h))});
    if(z>2.4){
     // Anchor the home beacon to the third orbit and to the disk, away from the galactic nucleus.
     const fade=i=>(1-ease(abs(z-i)))*pow(2,(i-z)*1.3);
     const angle=t*.65/3**1.3+2*2.23,a5=t*.028-.38;
     const sx=m*(fade(3)*.175*cos(angle)+fade(5)*.29*cos(a5));
     const sy=m*(fade(3)*.175*.61*sin(angle)+fade(5)*.29*sin(a5));
     const X=x+sx*cos(az)-sy*sin(az),Y=y+sx*sin(az)+sy*cos(az);
     a.glow(X,Y,27+sin(t*2)*5,'#4fb9ff',1);dot(c,X,Y,2.9,'#effbff');
     if(!rate){ring(c,X,Y,13,13,'#69d4ff88');label(c,X,Y+30,T('你来自这里','You are here'),14,'#d5edff')}
    }
    if(!without&&z>=6.93&&!rate){label(c,x,h*.81,T('你珍爱的一切，都在这一点微光里。','Everything you love, in this speck of light.'),clamp(m*.039,16,26),'#fff1d8','center',true,w-30)}
    if(!without&&z<.03){label(c,x,h*.77,'Hello, Earth.',clamp(m*.075,24,50),'#fff1d5','center',true);label(c,x,h*.866,T('宇宙很大，欢迎回家。','In all this space, welcome home.'),16,'#ffe6c1')}
    a.info(without?(missing?T('若少了你','Without you'):T('幸好，你在这里。','So glad you’re here.')):names[round(z)]+'　·　~ '+scales[round(z)]+T('　/　艺术示意','　/　illustration'));
  }};
 }
 Atlas.add('light',light);for(const id of ['zoom','home','without'])Atlas.add(id,a=>distanceZoom(a,id));
 return {cover,ring,dot,label,map};
})();
