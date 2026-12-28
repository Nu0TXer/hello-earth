// Planet portraits and flight HUD are artistic. Flyby uses a planar Kepler hyperbola.
const Flight=(()=>{
 const {PI,sin,cos,sqrt,hypot,abs,min,max,atan2,asin,round,floor,exp}=Math;
 const tau=2*PI,mu=398600.4355,R=6371,clamp=(x,l=0,h=1)=>max(l,min(h,x));
 const names=['Moon','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
 const radii=[1737,2440,6052,6371,3390,69911,58232,25362,24622];
 const colors=['#e5e3dc','#bfac95','#ffce84','#88bcff','#e77e4e','#edbb89','#ffdf9e','#9befe7','#4d8fff'];
 const tone=(i,f)=>colors[i].match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)*f);
 function flyby(alt,vInf,seconds){
   const rp=R+alt,a=mu/vInf**2,e=1+rp/a,M=seconds*sqrt(mu/a**3);
   let H=Math.asinh(M/e);
   for(let j=0;j<9;j++)H-=(e*Math.sinh(H)-H-M)/(e*Math.cosh(H)-1);
   const x=a*(e-Math.cosh(H)),y=a*sqrt(e*e-1)*Math.sinh(H),r=hypot(x,y);
   return {x,y,r,v:sqrt(vInf*vInf+2*mu/r)};
 }
 function sphere(api,i){
   const {map}=Voyage,N=680,cv=map(N),b=cv.getContext('2d'),im=b.createImageData(N,N),px=im.data;
   const u=api.rng(i+903),lut=Float32Array.from({length:65536},u);
   function noise(x,y){
     const X=floor(x),Y=floor(y),f=x-X,g=y-Y;
     const k=(X&255)+256*(Y&255),m=(k+256)&65535,right=(X+1&255)+256*(Y&255);
     return (1-g)*((1-f)*lut[k]+f*lut[right])+g*((1-f)*lut[m]+f*lut[(right+256)&65535]);
   }
   let col=tone(i,1);
   for(let row=0;row<N;row++)for(let j=0;j<N;j++){
    const x=(2*j-N+1)/N,y=(2*row-N+1)/N,r=x*x+y*y;if(r>1)continue;
    const z=sqrt(1-r),lat=asin(y),lon=atan2(x,z),q=(row*N+j)*4;
    const light=clamp(-.77*x-.32*y+.52*z),limb=(1-z)**4;
    let f=0,g=0;
    if(i<2||i===4){
     const a=lon*4+7,b=lat*5+5;
     for(let k=1;k<=128;k*=2)f+=(noise(a*k,b*k)-.5)*.55/k**.33;
     f+=.82;
     if(i===4&&abs(y)>.94)g=95;
    }else{
     const d=i===5?hypot((x-.19)*2.15,(y-.33)*4.4):1;
     const Y=lat+sin(lon*3+lat*4)*.017+sin(lon*11+lat*75)*.004+exp(-d*7)*sin(lon*22)*.082;
     f=.8+(.17*sin(22*Y)+.085*cos(94*Y)+sin(244*Y)*.033+(noise(lon*3,Y*63)-.5)*.19)*(i>6?.32:.87);
     if(i===5&&d<.35){f=.92+.17*sin(d*70);g=-68}
    }
    f*=.075+1.03*sqrt(light);
    for(let channel=0;channel<3;channel++)px[q+channel]=2+channel*4+(col[channel]+(channel||g>0?g:0))*f+limb*(light+.12)*92;
    px[q+3]=255;
   }
   b.putImageData(im,0,0);
   if(i<2){
    b.save();b.beginPath();b.arc(N/2,N/2,N/2-1,0,tau);b.clip();
    for(let j=0;j<3000;j++){
     const x=u()*2-1,y=u()*2-1,z=sqrt(1-x*x-y*y);if(!z)continue;
     const d=u()**8*15+1;b.save();b.translate((x+1)*N/2,(y+1)*N/2);b.rotate(atan2(y,x));b.scale(z,1);b.rotate(-atan2(y,x));b.globalAlpha=clamp(-.77*x-.32*y+.52*z)*.57;
     const crater=b.createRadialGradient(0,0,0,0,0,d);crater.addColorStop(0,'#0b111748');crater.addColorStop(.7,'#13151a95');crater.addColorStop(.86,'#ffeeddb4');crater.addColorStop(1,'#ffffff00');
     Voyage.dot(b,0,0,d,crater);b.restore();
    }b.restore();
   }
   return cv;
 }
 function pilot(api){
   const {T,panel,canvas,c,signal}=api,{dot,ring,label}=Voyage;
   const name=i=>T(['月球','水星','金星','地球','火星','木星','土星','天王星','海王星'][i],names[i]);
   panel.innerHTML='<label>'+T('目的地','Target')+'<select>'+names.map((s,i)=>'<option value="'+i+'">'+name(i)+'</option>').join('')+'</select></label><div class="row"><button class="accent">'+T('跃迁','Warp')+'</button><button data-auto></button></div><label>'+T('接近 / 远离','Approach')+'<input type="range" min="0" max="100" value="43"></label><button data-surface></button><p></p><small>'+T('拖动调整航向。距离以目标平均半径换算，速度为表演参数。地貌和云海为程序生成，非探测器影像。','Drag to steer. Distance uses mean radii. Speed is illustrative. Terrain and clouds are procedurally generated.')+'</small>';
   const $=s=>panel.querySelector(s);
   let i=0,texture=sphere(api,0),warp=0,x=0,y=0,auto=true,terrain=false,down;
   const rand=api.rng(555),stars=Array.from({length:550},()=>[rand()*tau,rand(),rand()]);
   function update(){
    $('[data-auto]').textContent=auto?T('自动巡航','Auto'):T('手动驾驶','Manual');$('[data-auto]').setAttribute('aria-pressed',auto);
    $('[data-surface]').textContent=terrain?T('返回轨道','Return to orbit'):i>=5||i===2?T('掠过云顶','Skim clouds'):T('进入地景','Visit terrain');
    $('p').textContent=name(i)+' · '+T('平均半径约 ','Mean radius ~ ')+radii[i].toLocaleString('en-US')+' km';
   }
   function warpTo(){i=+$('select').value;texture=i===3?null:sphere(api,i);x=y=0;warp=1;terrain=false;update();api.play(true)}
   $('select').onchange=warpTo;$('.accent').onclick=warpTo;
   $('[data-auto]').onclick=()=>{auto=!auto;x=y=0;update()};
   $('[data-surface]').onclick=()=>{terrain=!terrain;x=y=0;update()};
   function steer(dx,dy){x=clamp(x+dx,-.82,.82);y=clamp(y+dy,-.75,.75);if(auto){auto=false;update()}}
   canvas.addEventListener('pointerdown',e=>{down=[e.offsetX,e.offsetY];canvas.setPointerCapture(e.pointerId)},{signal});
   canvas.addEventListener('pointermove',e=>{if(down){steer((e.offsetX-down[0])*2/canvas.clientWidth,(e.offsetY-down[1])*2/canvas.clientHeight);down=[e.offsetX,e.offsetY]}},{signal});
   canvas.addEventListener('lostpointercapture',()=>down=null,{signal});
   canvas.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')){e.preventDefault();steer(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0,e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0)}},{signal});
   update();
   function landscape(w,h,t,cx,cy){
    const hue=colors[i],g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#040a1600');g.addColorStop(.55,hue+'ad');g.addColorStop(1,'#120e10');c.fillStyle=g;c.fillRect(0,0,w,h);
    api.glow(cx-w*.16,cy-h*.16,h*.3,'#ffc788',.82);dot(c,cx-w*.16,cy-h*.16,h*.023,'#fffbe5');
    if(i===0)api.earth(cx+w*.18,cy-h*.24,h*.068,{res:180});
    if(i===6)for(let j=0;j<66;j++){c.strokeStyle=j%11===0?'#0000000a':'#ffdfa560';c.beginPath();c.ellipse(cx,cy+h*1.2,1.22*w+j*1.5,1.65*h+j*.87,-.37,PI,tau);c.stroke()}
    for(let k=0;k<30;k++){
     const f=k/29,o=t*.064*(1+5*f)+x*4;
     const col=tone(i,.66-.53*f);c.fillStyle='rgb('+col.map(round).join(',')+')';c.beginPath();c.moveTo(0,h);
     for(let j=0;j<=w+4;j+=3){
       const u=j/w*7+o,dy=.045*sin(u+k*2)+.028*sin(u*3.3+k*.52)+.008*cos(u*26+k);
       c.lineTo(j,cy*.34+h*(.37+f*.48+(i>=5||i===2?.22:1)*dy));
     }
     c.lineTo(w+5,h);c.fill();
    }
   }
   return {draw({w,h,t,dt}){
    api.stars(w,h);const m=min(w,h),cx=w*(.5+x*.45+(auto?sin(t*.22)*.06:0)),cy=h*(.5+y*.44+(auto?cos(t*.29)*.032:0));
    warp=max(0,warp-dt*.68);const z=+$('input').value/100,r=m*(.13+.39*z)*(1-warp*.97);
    if(terrain)landscape(w,h,t,cx,cy);
    else{
     c.save();c.translate(cx,cy);c.rotate(-.22+(auto?sin(t*.16)*.12:0));
     const rings=front=>{if(i!==6&&i!==7)return;
       for(let j=0;j<150;j++){
        if(j>96&&j<105)continue;let d=r*(1.26+j*.0065);c.beginPath();c.strokeStyle=colors[i]+(i===7?'15':j%11?'85':'d9');c.lineWidth=max(.58,r*.004);
        c.ellipse(0,0,d,d*.274,0,front?0:PI,front?PI:tau);c.stroke();
       }};
     rings(false);api.glow(0,0,r*1.28,colors[i],.28);
     if(i===3)api.earth(0,0,r,{res:550});else c.drawImage(texture,-r,-r,2*r,2*r);
     rings(true);c.restore();
    }
    if(warp>0){
     c.save();c.globalAlpha=sin(warp*PI)**.65;c.strokeStyle='#b8dbff';c.lineWidth=1;c.beginPath();
     for(const [q,u,v] of stars){const d=((u+t*1.35)%1)**2*m; c.moveTo(w/2+d*cos(q),h/2+d*sin(q));c.lineTo(w/2+d*(1+v*1.4)*cos(q),h/2+d*(1+v*1.4)*sin(q))}
     c.stroke();api.glow(w/2,h/2,m*.49,'#80ceff',.87);c.restore();
    }
    c.save();c.strokeStyle='#9bd1e3a6';c.lineWidth=1;
    for(let j=-9;j<=9;j++)for(const side of [-1,1]){const X=w/2+side*w*.435,Y=h/2+j*m*.029;c.beginPath();c.moveTo(X,Y);c.lineTo(X-side*(j%3?6:14),Y);c.stroke()}
    ring(c,w/2,h/2,16,16,'#eafaff99');
    for(let j=0;j<4;j++){const q=j*PI/2;c.beginPath();c.moveTo(w/2+9*cos(q),h/2+9*sin(q));c.lineTo(w/2+25*cos(q),h/2+25*sin(q));c.stroke()}
    const m1=terrain?0:round((m*.62/r-1)*radii[i]);label(c,w*.06,27,'TGT  /  '+names[i].toUpperCase(),12,'#cae9f4','left');
    label(c,w*.94,27,warp?'WARP':auto?'AUTO':'MANUAL',12,'#ffce8a','right');
    label(c,w*.06,h-25,'ALT  '+m1.toLocaleString('en-US')+' km',12,'#cae9f4','left');
    label(c,w*.94,h-25,'HDG  '+((round(x*90+360+t*(auto?1:0)))%360)+'°',12,'#cae9f4','right');c.restore();
    api.info(name(i)+'  ·  '+T('虚拟航行','Simulated flight')+'  /  '+(terrain?T('近景','Near view'):T('轨道视角','Orbital view')));
   }};
 }
 function encounter(a){
  const {T,panel,c}=a,{dot,label,ring}=Voyage;
  panel.innerHTML='<label>'+T('最近时距地表','Minimum altitude')+' <b></b><input type="range" min="500" max="120000" step="500" value="32000"></label><label>'+T('无穷远速度','Excess speed')+' <b></b><input type="range" min="1" max="45" step=".5" value="6"></label><button class="accent">'+T('抵达近地点','Closest approach')+'</button><label>'+T('飞行进度','Progress')+'<input type="range" min="-1" max="1" step=".001" value="-.76"></label><button>'+T('重播','Replay')+'</button><small>'+T('地心二体双曲线。默认高度参考 2029 年阿波菲斯近掠的量级，速度自定。小行星与地球光照示意，非预报。','Earth-centred two-body hyperbola. Default altitude inspired by the 2029 Apophis flyby. Speed is adjustable. Artistic scale for the asteroid. No forecast.')+' <a href="https://science.nasa.gov/solar-system/asteroids/apophis-facts/" target="_blank" rel="noreferrer">NASA ↗</a></small>';
  const [alt,v,time]=panel.querySelectorAll('input'),[A,B]=panel.querySelectorAll('b');let z=Number(time.value);
  const buttons=panel.querySelectorAll('button');buttons[0].onclick=()=>{z=0;a.play(false)};buttons[1].onclick=()=>{z=-1;a.play(true)};
  time.oninput=()=>{z=+time.value;a.play(false)};
  return {draw({w,h,t,dt}){
    const d=+alt.value,s=+v.value,X=w/2,Y=h*.52,rp=R+d,m=min(w,h),k=m*.245/rp;
    A.textContent=d+' km';B.textContent=s+' km/s';
    z=min(1,z+dt/17);if(z>=1&&a.playing())a.play(false);time.value=z;
    const seconds=rp*2.1/sqrt(s*s+mu/rp),p=flyby(d,s,z*seconds);
    a.stars(w,h);a.earth(X,Y,R*k,{res:360});
    c.save();c.translate(X,Y);c.rotate(-.64);
    ring(c,0,0,42164*k,42164*k,'#95cfee41');
    c.beginPath();for(let u=-1;u<1.005;u+=.01){const q=flyby(d,s,u*seconds);c.lineTo(q.x*k,q.y*k)}c.strokeStyle='#ffdba176';c.stroke();
    c.setLineDash([3,4]);c.beginPath();c.moveTo(0,0);c.lineTo(p.x*k,p.y*k);c.stroke();c.restore();
    const x=X+(p.x*cos(.64)+p.y*sin(.64))*k,y=Y+(p.y*cos(.64)-p.x*sin(.64))*k;
    a.glow(x,y,24,'#ffb569',.72);dot(c,x,y,4,'#fff4df');ring(c,x,y,10,10,'#ffc887');
    label(c,X,Y+R*k+22,T('地球','Earth'));label(c,X,23,'T '+(z<0?'−':'+')+abs(z*seconds/60).toFixed(1)+' min',14,'#ffdb9c');
    a.info(T('距地表 ','Altitude ')+round(p.r-R).toLocaleString('en-US')+' km   ·   '+p.v.toFixed(2)+' km/s');
  }};
 }
 if(typeof Atlas!=='undefined'){Atlas.add('pilot',pilot);Atlas.add('flyby',encounter)}
 return {flyby};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Flight;
