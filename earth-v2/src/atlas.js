// Five acts share one rendering loop. Scene time is independent of wall time.
const Atlas=(()=>{
'use strict';
const $=id=>document.getElementById(id),dlg=$('atlas'),canvas=$('aCanvas'),panel=$('aPanel'),c=canvas.getContext('2d');
const chapters=[
 ['初见','First Light','earth'],['仰望','Look Up','sky'],['远航','Beyond','light'],['造物','Creation','hole'],['回家','Home','home']
];
const scenes=[
 ['earth',0,'地球剖面','Anatomy of Earth','熄灭城市灯光，切开地球，沿地质年代表回望。','Switch off city lights, slice the planet and explore deep time.'],
 ['survey',0,'卫星之眼','Earth from orbit','跟随空间站，或调取 NASA 按日期归档的地球影像。','Track a space station or request dated NASA Earth imagery.'],
 ['duet',0,'两个人的宇宙','Our universe','选两个生日，两片天空，一段地表弧线。','Two birthdays and the arc between two skies.'],
 ['sky',1,'重返那一夜','Under your sky','用手指转动视野，让星光在天幕上留下轨迹。','Pan around your horizon and trace the movement of stars.'],
 ['eclipse',1,'月影追逐','Eclipse hunter','沿食带追随月影，切换太空与地面视角。','Follow the lunar shadow from space to the ground.'],
 ['storm',1,'太阳风暴','Solar storm','从太阳风到极光，观察带电粒子与地磁场的相遇。','A visual model of solar wind, magnetic fields and aurora.'],
 ['light',2,'光的来信','First photons','从你出生时算起，一束光能走到哪里？','How far has light travelled since your birth?'],
 ['zoom',2,'无限远航','Powers of ten','滚轮或上下滑动，从故乡一路远行到宇宙大尺度结构。','Scroll or swipe up and down to travel across cosmic scales.'],
 ['orbits',2,'时间操纵者','Clockwork planets','让时间倒流，看看你来到地球时行星在哪里。','Wind back the clock to the planets of your first day.'],
 ['pilot',2,'星际驾驶舱','Space pilot','选目的地，拖动瞄准，用方向键驾驶。轨迹与景观为创作。','Pick a destination, drag to steer or use arrow keys. Artistic simulation.'],
 ['flyby',2,'小行星飞掠','Close encounter','用近地点距离与速度，演示一次掠过地球的旅程。','Model an encounter from closest distance and speed.'],
 ['hole',3,'黑洞降临','Into the void','沿弯曲光路，望向非旋转黑洞。','Follow curved rays to a non-spinning black hole.'],
 ['galaxy',3,'徒手创造星系','Galaxy maker','在星云之间播下恒星，用引力雕刻旋臂。','Seed stars and sculpt spiral arms with gravity.'],
 ['worlds',3,'平行地球','Other Earths','如果有两颗太阳，地球上的一天会是什么样子？','Try a world with two suns. Hypothetical experiment.'],
 ['dna',3,'宇宙指纹','Cosmic DNA','同一组出生信息，总能找到同一片专属星云。','The same birth data always leads back to the same artwork.'],
 ['life',4,'人生星座','Constellation of life','把生命中值得珍藏的日子，连成一幅星图。','Thread the days that matter into a personal star map.'],
 ['letter',4,'写给未来','Dear future me','挑一个值得等待的时刻，给那天的自己写封信。','Pick a milestone and write to your future self.'],
 ['film',4,'我的小宇宙','My little universe','把初见地球的故事，收藏成一段短片。','Turn your first day on Earth into a short film.'],
 ['without',4,'少了一颗星','A world without you','试着藏起故乡的那束光。','Try hiding the light of home.'],
 ['home',4,'暗淡蓝点','Pale blue dot','触碰远方的地球，穿过星海，回到故乡。','Touch a distant Earth and find your way home.']
];
let lang='zh',scene,active,state,controller,paused,clock=0,raf,then,dirty=true,w,h,dpr,notice;
let quality=1,frameBudget=0,samples=0,recording=false;
const T=(zh,en)=>lang==='en'?en:zh,registry=new Map(),tau=2*Math.PI;
function add(id,factory){if(registry.has(id))throw Error(id);registry.set(id,factory)}
function rng(seed){let n=seed>>>0;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function glow(x,y,r,hex,alpha=1,ctx=c){
 if(!(r>0&&alpha>0))return;
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,hex);g.addColorStop(.3,hex+'78');g.addColorStop(1,hex+'00');
 ctx.save();ctx.globalAlpha*=Math.min(alpha,1);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}
let backdrop,skyCache;
function stars(width,height,ctx=c){
 if(!backdrop){
   const map=backdrop=document.createElement('canvas');map.width=1920;map.height=1260;
   const b=map.getContext('2d'),random=rng(347);
   // Accumulate gas and dust in floating point to avoid repeated low-opacity dither patterns.
   const tile=document.createElement('canvas');tile.width=960;tile.height=630;
   const ctx=tile.getContext('2d'),img=ctx.createImageData(960,630),pixels=img.data;
   const grid=Float32Array.from({length:65536},random);
   function fog(x,y){
     const ix=Math.floor(x),iy=Math.floor(y),i=(ix&255)+256*(iy&255);
     let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
     return (1-v)*((1-u)*grid[i]+u*grid[(i+1)&65535])+v*((1-u)*grid[(i+256)&65535]+u*grid[(i+257)&65535]);
   }
   for(let j=0,k=0;j<630;j++)for(let i=0;i<960;i++,k+=4){
     const a=fog(i/190,j/160),x=i+95*a,y=j-93*a;
     const dust=.48*fog(x/87,y/75)+.26*fog(x/29,y/24)+.15*fog(x/11,y/9)+.08*fog(x/4,y/3)+.03*random();
     const z=(j-539+i*.49+90*(dust-.5)+100*(a-.5))/171;
     const veil=Math.exp(-z*z)*(dust*dust+.065),noise=1.5*random();
     pixels[k]=2+noise+veil*(10+39*a);pixels[k+1]=5+noise+veil*(18+27*(1-a));
     pixels[k+2]=14+noise+veil*(45+27*dust);pixels[k+3]=255;
   }
   ctx.putImageData(img,0,0);b.drawImage(tile,0,0,1920,1260);b.globalCompositeOperation='lighter';
   for(let i=0;i<6300;i++){
    const x=1920*random(),y=i>5000?1120-.5*x+(random()+random()-1)*220:1260*random(),f=random()**9;
    const color=['#8abaff','#cfe7ff','#ffcd95','#f2fafc'][i%4];
    b.fillStyle=color;b.globalAlpha=random()*.7+.15;
    b.beginPath();b.arc(x,y,.36+f*(i>5000?.6:1.45),0,tau);b.fill();
    if(f>.9&&i%4===0){glow(x,y,7+f*5,color,.3,b);b.fillRect(x-5,y-.34,10,.68);b.fillRect(x-.34,y-5,.68,10)}
   }
 }
 const k=Math.max(width/backdrop.width,height/backdrop.height);
 const draw=b=>b.drawImage(backdrop,(width-backdrop.width*k)/2,(height-backdrop.height*k)/2,backdrop.width*k,backdrop.height*k);
 if(ctx!==c||width!==w||height!==h)return draw(ctx);
 if(!skyCache||skyCache.width!==canvas.width||skyCache.height!==canvas.height){
   skyCache=document.createElement('canvas');skyCache.width=canvas.width;skyCache.height=canvas.height;
   const cached=skyCache.getContext('2d',{alpha:false});cached.scale(dpr,dpr);draw(cached);
 }
 ctx.drawImage(skyCache,0,0,width,height);
}
const spheres=new Map();
function earth(x,y,r,{lat=state.place.lat,lon=state.place.lon,ms=state.ms,lights=1,res=400,ctx=c}={}){
 if(r<=0)return;
 let key=[lat,lon,ms,lights,res].join('/');
 let map=spheres.get(key);
 if(!map){
   if(spheres.size>=5)spheres.delete(spheres.keys().next().value);
   map=document.createElement('canvas');Orb.sphere(map,Math.min(1280,Math.max(8,Math.round(res))),lat,lon,ms,lights);spheres.set(key,map);
 }
 glow(x,y,r*1.35,'#388cff',.39,ctx);ctx.drawImage(map,x-r,y-r,2*r,2*r);
}
function info(text){if($('aInfo').textContent!==text)$('aInfo').textContent=text}
function announce(text){clearTimeout(notice);$('aBanner').textContent=text;$('aBanner').hidden=false;notice=setTimeout(()=>$('aBanner').hidden=true,3900)}
function download(blob,name){
 const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function record(cv,seconds,filename,{audio=false,onStop}={}){
 if(!cv.captureStream||!window.MediaRecorder)return null;
 const stream=cv.captureStream(30),track=stream.getVideoTracks()[0],chunks=[];
 if(audio)for(const t of devices.music()?.getAudioTracks()||[])stream.addTrack(t);
 let recorder,save=true,done=false,timer;const sig=controller.signal;
 try{
  const mimeType=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
  recorder=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:5800000});
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  recorder.onerror=()=>{save=false;announce(T('录制中断','Recording failed'))};
  recorder.onstop=()=>{
    clearTimeout(timer);track.stop();sig.removeEventListener('abort',cancel);
    if(!sig.aborted)recording=false;
    if(save&&chunks.length&&!sig.aborted){
      const type=recorder.mimeType||chunks[0].type;
      download(new Blob(chunks,{type}),filename.replace(/\.(webm|mp4)$/i,'')+(type.includes('mp4')?'.mp4':'.webm'));
    }
    if(!sig.aborted)onStop?.();
  };
  function stop(keep=true){if(done)return;done=true;save=keep;if(recorder.state!=='inactive')recorder.stop()}
  function cancel(){stop(false)}
  recorder.start(500);recording=true;sig.addEventListener('abort',cancel,{once:true});timer=setTimeout(stop,seconds*1000);return stop;
 }catch{track.stop();return null}
}
function redraw(){dirty=true;if(!raf&&dlg.open&&!document.hidden)raf=requestAnimationFrame(render)}
function render(now){
 raf=0;if(!dlg.open||!scene||document.hidden)return;
 if(!dirty&&now-then<1000/60-1.5){raf=requestAnimationFrame(render);return}
 const elapsed=now-then;
 const dt=paused||!then?0:Math.min(.10,elapsed/1000);
 if(!paused&&then&&!recording&&elapsed>12&&elapsed<420&&clock>.25&&quality>.6){
   frameBudget+=elapsed;
   if(++samples>=10){
     if(frameBudget/samples>38){
       quality=quality>.85?.78:.60;
       resize();
     }
     frameBudget=samples=0;
   }
 }
 then=now;clock+=dt;
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.save();dirty=false;
 try{scene.draw({w,h,t:clock,dt,dpr,reduced:$('reduce').checked})}
 catch(e){paused=true;announce(T('渲染暂停，请切换场景','Renderer paused. Try another scene.'));console.error(active,e)}
 finally{c.restore()}
 if(!raf&&(!paused||dirty))raf=requestAnimationFrame(render);
}
function resize(){
 if(!dlg.open)return;
 w=canvas.clientWidth;h=canvas.clientHeight;
 const native=Math.min(2,devicePixelRatio||1,Math.sqrt(2300000/Math.max(1,w*h)));
 dpr=paused?native:Math.max(Math.min(native,Math.max(.64,360/w)),native*quality);
 const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(h*dpr));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;skyCache=null}
 redraw();
}
function play(run){
 paused=!run;then=0;$('aPause').textContent=paused?'▶':'Ⅱ';
 buttonLabel('aPause',paused?T('播放','Play'):T('暂停','Pause'));resize();
}
function buttonLabel(id,t){$(id).title=t;$(id).setAttribute('aria-label',t)}
function caption(row){return T(row[2],row[3])}
function hide(){
 $('aDrawer').hidden=$('aDevice').hidden=true;
 $('aMenu').setAttribute('aria-expanded','false');$('aExtras').setAttribute('aria-expanded','false');
}
function menus(){
 const drawer=$('aDrawer');
 drawer.innerHTML=chapters.map(([cn,en],i)=>'<section><small>0'+(i+1)+'　'+T(cn,en)+'</small>'+scenes.filter(s=>s[1]===i).map(s=>'<button data-act="'+s[0]+'" aria-current="'+(s[0]===active)+'">'+caption(s)+'</button>').join('')+'</section>').join('');
 $('aMenu').querySelector('span').textContent=T('全部场景','Scenes');
 $('aHome').textContent=T('带我回家','Home');
 $('aLang').textContent=T('EN','中文');$('aLang').title=T('English · 宇宙剧场','中文 · Theatre');
 buttonLabel('aPrevious',T('上一幕','Previous'));buttonLabel('aExtras',T('语音、手势和设备','Voice, gestures and devices'));
 buttonLabel('aFocus',T('沉浸模式','Immersive view'));buttonLabel('aRestore',T('显示控件','Show controls'));
 buttonLabel('aSound',T('声音开关','Toggle sound'));devices.menu();
}
function dispose(){
 cancelAnimationFrame(raf);raf=0;
 controller?.abort();scene?.destroy?.();scene=null;
 panel.replaceChildren();spheres.clear();$('aBanner').hidden=true;recording=false;
}
function show(id){
 const idx=scenes.findIndex(r=>r[0]===id);if(idx<0||!registry.has(id))throw Error('Missing scene '+id);
 if(id!=='zoom')devices.cameraOff();
 dispose();hide();quality=1;samples=frameBudget=0;active=id;controller=new AbortController();
 const row=scenes[idx],ch=chapters[row[1]];
 dlg.lang=T('zh-Hans','en');menus();resize();clock=0;then=0;
 $('aTitle').textContent=caption(row);canvas.setAttribute('aria-label',caption(row));
 $('aDesc').textContent=T(row[4],row[5]);
 $('aChapter').textContent='0'+(row[1]+1)+'   /   '+ch[1].toUpperCase();
 const next=caption(scenes[(idx+1)%scenes.length]);
 $('aNext').textContent=next+'  ›';buttonLabel('aNext',T('下一幕 · ','Next · ')+next);
 info('Hello, Earth');play(!$('reduce').checked);
 scene=registry.get(id)({canvas,c,state,panel,signal:controller.signal,lang,T,earth,stars,glow,info,open:show,redraw,play,playing:()=>!paused,quality:()=>paused?1:quality,download,record,music:devices.music,announce,rng});
 $('aRail').scrollTop=0;
 if(!$('reduce').checked)canvas.animate?.([{opacity:.22,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:430,easing:'ease-out'});
 redraw();
}
async function start(id,menu=false){
 const data=Observatory.visit();if(!data)return;await Orb.ready;
 state=data;dlg.showModal();show(id);
 if(menu)$('aMenu').click();
}
function close(origin=false){
 if(!dlg.open)return;dispose();devices.stop();hide();dlg.classList.remove('focusMode');
 if(document.fullscreenElement===$('aFrame'))document.exitFullscreen().catch(()=>{});
 dlg.close();state=null;active=null;skyCache=null;canvas.width=canvas.height=1;if(origin)Observatory.origin();
}
function switchScene(n){show(scenes[(scenes.findIndex(s=>s[0]===active)+n+scenes.length)%scenes.length][0])}
function focusMode(on){
 dlg.classList.toggle('focusMode',on);hide();
 if(on){$('aFrame').requestFullscreen?.().catch(()=>{});canvas.focus({preventScroll:true})}
 else if(document.fullscreenElement===$('aFrame'))document.exitFullscreen().catch(()=>{});
 resize();
}
function flyHome(){
 if(active==='home'){close(true);return}
 show('home');
 if(!$('reduce').checked)scene.flyHome();
}
function command(id){if(id==='back')close(true);else if(id==='home')flyHome();else if(id==='next')switchScene(1);else if(id==='resume')play(true);else if(id==='pause')play(false);else show(id)}
let devices;
function boot(){
 devices=Instruments({T,command,announce,canvas,redraw,active:()=>active});
 document.querySelectorAll('[data-journey]').forEach(b=>b.onclick=()=>start(b.dataset.journey));
 $('aMenu').onclick=()=>{const on=$('aDrawer').hidden;hide();$('aDrawer').hidden=!on;$('aMenu').setAttribute('aria-expanded',on)};
 $('aDrawer').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.act)};
 $('aExtras').onclick=()=>{const on=$('aDevice').hidden;hide();$('aDevice').hidden=!on;$('aExtras').setAttribute('aria-expanded',on)};
 $('aStation').addEventListener('pointerdown',hide);
 $('aLang').onclick=()=>{lang=T('en','zh');show(active)};
 $('aHome').onclick=flyHome;$('aClose').onclick=()=>close();
 $('aPause').onclick=()=>play(paused);$('aPrevious').onclick=()=>switchScene(-1);$('aNext').onclick=()=>switchScene(1);
 $('aFocus').onclick=()=>focusMode(true);$('aRestore').onclick=()=>focusMode(false);
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)dlg.classList.remove('focusMode');resize()});
 $('allActs').onclick=()=>start('light',true);
 dlg.oncancel=e=>{e.preventDefault();if(dlg.classList.contains('focusMode'))focusMode(false);else if(!$('aDrawer').hidden||!$('aDevice').hidden)hide();else close()};
 dlg.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===canvas&&!e.defaultPrevented){e.preventDefault();play(paused)}});
 for(const evt of ['click','input','change','pointermove','pointerup','wheel','keydown'])dlg.addEventListener(evt,redraw,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(!dlg.open)return;then=0;if(document.hidden){cancelAnimationFrame(raf);raf=0;devices.suspend(true)}else{devices.suspend(false);redraw()}});
 new ResizeObserver(resize).observe($('aFrame'));
 let press,x,y;const cancel=()=>clearTimeout(press);
 $('world').addEventListener('pointerdown',e=>{cancel();if(e.isPrimary){x=e.clientX;y=e.clientY;press=setTimeout(()=>start('hole'),3000)}});
 $('world').addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])$('world').addEventListener(event,cancel);
 $('world').addEventListener('contextmenu',e=>e.preventDefault());
 for(const [i,[cn,en,target]] of chapters.entries()){
   const b=document.createElement('button');b.innerHTML='<canvas width="500" height="524"></canvas><i>0'+(i+1)+'</i><b>'+cn+'</b><span>'+en.toUpperCase()+'　↗</span>';
   b.onclick=()=>start(target);$('actCards').append(b);
 }
 Orb.ready.then(()=>{const cards=[...document.querySelectorAll('#actCards canvas')];function next(i){if(i>=cards.length)return;Voyage.cover(cards[i],i,{stars,glow,earth,rng});requestAnimationFrame(()=>next(i+1))}next(0)});
 cities();
 if(location.protocol==='https:'||location.hostname==='127.0.0.1'||location.hostname==='localhost'){
   const m=document.createElement('link');m.rel='manifest';m.href='./manifest.webmanifest';document.head.append(m);
   if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
 }
}
function cities(){
 const dialog=$('citiesDialog'),results=$('cityResults'),field=$('cityQuery');
 let cancel;
 function list(rows,local){
  results.replaceChildren();
  for(const p of rows){
    const b=document.createElement('button');b.textContent=p.name+'　'+(p.region||'')+' · '+Chrono.zoneLabel(p.zone);
    b.onclick=()=>{dialog.close();if(local){$('where').value=Chrono.cities.indexOf(p);$('where').dispatchEvent(new Event('input',{bubbles:true}))}else Observatory.location(p)};
    results.append(b);
  }
  if(!rows.length)results.textContent=local?'没有匹配的内置城市，可选择联网搜索。':'没有找到城市，请更换关键词。';
 }
 field.oninput=()=>{cancel?.abort();list(Chrono.cities.filter(p=>(p.name+' '+p.zone).toLowerCase().includes(field.value.trim().toLowerCase().replace(/ /g,'_'))),true)};
 $('findCity').onclick=e=>{e.preventDefault();field.value='';field.oninput();dialog.showModal();field.focus()};
 $('cityClose').onclick=()=>dialog.close();dialog.onclose=()=>cancel?.abort();
 $('cityForm').onsubmit=async e=>{
  e.preventDefault();cancel?.abort();const ctrl=cancel=new AbortController();
  const timeout=setTimeout(()=>ctrl.abort('timeout'),10000);results.textContent='正在查找…';
  try{
    const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=15&language=zh&name='+encodeURIComponent(field.value.trim()),{signal:ctrl.signal,credentials:'omit',cache:'no-store'});
    if(!response.ok)throw Error();
    const {results:data=[]}=await response.json();
    if(!ctrl.signal.aborted)list(data.filter(p=>{try{new Intl.DateTimeFormat('en',{timeZone:p.timezone});return typeof p.timezone==='string'&&p.timezone&&typeof p.name==='string'&&p.name.trim()&&!/[<>]/.test(p.name)&&Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180}catch{return false}})
      .map(p=>({name:p.name.slice(0,45),zone:p.timezone,lat:p.latitude,lon:p.longitude,region:[p.admin1,p.country].filter(Boolean).join(' · ')})),false);
  }catch{if(!ctrl.signal.aborted||ctrl.signal.reason==='timeout')results.textContent='查询暂不可用，请使用内置城市或手动设置经纬度。'}
  finally{clearTimeout(timeout)}
 };
}
return {add,boot,close,scenes,language(value){lang=value==='en'?'en':'zh';if(dlg.open)show(active)}};
})();
