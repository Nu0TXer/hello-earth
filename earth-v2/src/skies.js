// Sky, eclipse and orrery. No network requests. Reference frames and sources in docs/skies.md.
const Skies = (() => {
  'use strict';
  const {sin,cos,asin,atan2,sqrt,hypot,PI,abs,max,min,round,floor}=Math;
  const R=PI/180, TAU=PI*2, DAY=86400000, J2000=Date.UTC(2000,0,1,12);
  const mod=(a,n)=>(a%n+n)%n, wrap=a=>mod(a,360), clamp=(v,a=0,b=1)=>min(b,max(a,v));
  const startOfModel=Date.UTC(1800,0), endOfModel=Date.UTC(2050,0);
  const obliquity=23.43928*R, se=sin(obliquity),ce=cos(obliquity);
  const AU=149597870.7,year=365.25;
  // JPL "Approximate Positions of the Planets", Table 1. a,e,I,L,long.peri,long.node,
  // followed by linear rates per Julian century. Earth = Earth-Moon barycentre.
  const elements=[
    ['水星','Mercury','#c2b9a7',.2408467,.38709927,.20563593,7.00497902,252.25032350,77.45779628,48.33076593,.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081],
    ['金星','Venus','#fac27e',.61519726,.72333566,.00677672,3.39467605,181.97909950,131.60246718,76.67984255,.00000390,-.00004107,-.00078890,58517.81538729,.00268329,-.27769418],
    ['地球','Earth','#6de2ff',1.0000174,1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0,.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0],
    ['火星','Mars','#fe855b',1.8808476,1.52371034,.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891,.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343],
    ['木星','Jupiter','#f3bc96',11.862615,5.20288700,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],
    ['土星','Saturn','#fadd9c',29.447498,9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-.00125060,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],
    ['天王星','Uranus','#93edec',84.016846,19.18916464,.04725744,.77263783,313.23810451,170.95427630,74.01692503,-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589],
    ['海王星','Neptune','#719fff',164.79132,30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664]
  ];
  function orbit(row,T){
    const [zh,en,color,years]=row;
    const [a,e,I,L,peri,node]=row.slice(4,10).map((v,j)=>v+T*row[10+j]);
    const inclination=I*R,O=node*R,W=(peri-node)*R;
    const co=cos(O),so=sin(O),cw=cos(W),sw=sin(W),ci=cos(inclination),si=sin(inclination);
    const M=wrap(L-peri)*R;
    let E=M;
    for(let i=0;i<6;i++)E-=(E-e*sin(E)-M)/(1-e*cos(E));
    const b=a*sqrt(1-e*e);
    function point(U){
      const u=a*(cos(U)-e),v=b*sin(U),p=u*cw-v*sw,q=u*sw+v*cw;
      return {x:co*p-so*ci*q,y:so*p+co*ci*q,z:si*q,r:a*(1-e*cos(U))};
    }
    const xyz=point(E),{x,y,z,r}=xyz;
    return {...xyz,a,e,E,point,lon:wrap(atan2(y,x)/R),lat:asin(z/r)/R,period:years*year,zh,en,color};
  }
  function planets(ms){
    if(!(ms>=startOfModel&&ms<=endOfModel))throw RangeError('JPL 1800–2050');
    return elements.map(el=>orbit(el,(ms-J2000)/(DAY*36525)));
  }
  function apparent(ms,snapshot){
    if(ms<startOfModel||ms>endOfModel)return [];
    const bodies=planets(ms),earth=bodies[2];
    return bodies.filter((_,i)=>i!==2).map(b=>{
      const x=b.x-earth.x,y=b.y-earth.y,z=b.z-earth.z;
      const ra=atan2(y*ce-z*se,x)/R,dec=asin((y*se+z*ce)/hypot(x,y,z))/R;
      return {...b,...snapshot.project(snapshot.precess(ra,dec))};
    });
  }
  function elongation(ms){
    const d=(ms-J2000)/DAY;
    return wrap(Astro.positionMoon(d).lon-Astro.positionSun(d).lon);
  }
  // Unwrap at the trial date, then Newton-correct the full moon near that lunation.
  const synodic=29.530588853*DAY,refFull=Date.UTC(2000,0,21,4,40);
  function fullAt(n){
    let t=refFull+n*synodic;
    for(let i=0;i<8;i++){
      const err=elongation(t)-180;
      t-=err*DAY/(elongation(t+DAY/2)-elongation(t-DAY/2));
      if(abs(err)<1e-8)break;
    }
    return round(t);
  }
  function nextLunation(ms){
    let n=round((ms-refFull)/synodic);
    return fullAt(n)>ms?n:n+1;
  }
  const nextFullMoon=ms=>fullAt(nextLunation(ms));
  const moonCount=(start,end)=>max(0,nextLunation(end)-nextLunation(start));

  // Besselian fundamental plane x east / y north. Intersect shadow axis with WGS84.
  // Dates use UT1, tabulated polynomials take terrestrial time relative to t0.
  const polarRatio=1-1/298.257223563, q=1/(polarRatio*polarRatio)-1;
  function eclipseAt(date,ms){
    const [,,,,hour,delta,tan1,tan2,...arr]=Future.solarElements(date);
    const t=(ms-Date.parse(date))/3600000-hour+delta/3600;
    if(abs(t)>3)return null;
    const poly=i=>arr[i]+t*(arr[i+6]+t*((i<5?arr[i+12]:0)+(i<2?t*arr[i+17]:0)));
    const x=poly(0),y=poly(1),d=poly(2)*R,mu=poly(5)-delta*360.98564736629/86400;
    const cd=cos(d),sd=sin(d),A=1+q*sd*sd,B=q*y*cd*sd,C=x*x+y*y*(1+q*cd*cd)-1;
    if(B*B<A*C)return null;
    const z=(sqrt(B*B-A*C)-B)/A,zEarth=y*cd+z*sd,equatorial=z*cd-y*sd;
    const lon=wrap(atan2(x,equatorial)/R-mu+180)-180;
    const lat=atan2((1+q)*zEarth,hypot(x,equatorial))/R;
    const core=z*tan2-poly(4),penumbra=poly(3)-z*tan1;
    return {ms,lon,lat,core,penumbra,ratio:(penumbra+core)/(penumbra-core),
      x,y,z,d,mu,l1:poly(3),l2:poly(4),tan1,tan2};
  }
  function groundAt(path,site){
    const {x,y,d,mu,l1,l2,tan1,tan2}=path;
    const H=(site.lon+mu)*R,phi=site.lat*R,U=Math.atan(polarRatio*Math.tan(phi));
    const rc=cos(U)*cos(H),rs=cos(U)*sin(H),z=polarRatio*sin(U);
    const X=x-rs,Y=y-z*cos(d)+rc*sin(d),Z=z*sin(d)+rc*cos(d);
    const outer=l1-Z*tan1,inner=l2-Z*tan2,solar=(outer+inner)/2,lunar=(outer-inner)/2;
    const alt=asin(clamp(sin(phi)*sin(d)+cos(phi)*cos(d)*cos(H),-1,1))/R;
    // Tangent plane, increasing equatorial x to the east (screen left).
    const a=atan2(cos(phi)*sin(H),sin(phi)*cos(d)-cos(phi)*sin(d)*cos(H));
    return {x:(-X*cos(a)+Y*sin(a))/solar,y:(-Y*cos(a)-X*sin(a))/solar,r:lunar/solar,alt};
  }
  const exports={planets,apparent,elongation,nextFullMoon,moonCount,eclipseAt,groundAt};
  if(typeof Atlas==='undefined')return Object.freeze(exports);

  const text=(el,s)=>{if(el.textContent!==s)el.textContent=s};
  function setButton(el,on){el.setAttribute('aria-pressed',String(on))}
  function rng(seed=97){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
  function dot(c,x,y,r,style){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=style;c.fill()}
  function ring(c,x,y,r,style,lw=1){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=style;c.lineWidth=lw;c.stroke()}
  function line(c,x,y,u,v,style,lw=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=style;c.lineWidth=lw;c.stroke()}
  const sans='system-ui, sans-serif';
  function title(c,str,x,y,size=12,color='#c8ddee',align='center'){
    c.font='500 '+size+'px '+sans;c.textAlign=align;c.textBaseline='middle';
    c.fillStyle=color;c.fillText(str,x,y);
  }
  function pointer(api,move,tap){
    const {canvas,signal,redraw}=api;
    let prior;
    function xy(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      const [x,y]=xy(e);prior={id:e.pointerId,x,y,distance:0};canvas.setPointerCapture(e.pointerId);
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(prior?.id!==e.pointerId)return;
      const [x,y]=xy(e),dx=x-prior.x,dy=y-prior.y;
      prior.distance+=hypot(dx,dy);prior.x=x;prior.y=y;
      move(dx,dy,x,y);redraw();
    },{signal});
    canvas.addEventListener('pointerup',e=>{
      if(prior?.id===e.pointerId&&prior.distance<5)tap?.(...xy(e));
      prior=null;redraw();
    },{signal});
    canvas.addEventListener('lostpointercapture',()=>{prior=null},{signal});
  }
  const btn=(id,label)=>'<button data-id="'+id+'">'+label+'</button>';
  const row=(...items)=>'<div class="row">'+items.join('')+'</div>';
  const slider=(id,label,lo,hi,value,step=1)=>'<label>'+label+'<input type="range" data-id="'+id+'" min="'+lo+'" max="'+hi+'" value="'+value+'" step="'+step+'"></label>';
  const get=panel=>id=>panel.querySelector('[data-id="'+id+'"]');
  const box=(id,cls='note')=>'<div class="'+cls+'" data-id="'+id+'"></div>';
  function note(str){return '<div class="note">'+str+'</div>'}
  function skyChip(c,text,x,y,target,clr){
    c.font='12px '+sans;
    const width=round(c.measureText(text).width)+12;
    if(x+width/2>target-4||x<width/2+4)return;
    c.fillStyle='#050e1ad4';c.fillRect(x-width/2,y-10,width,20);
    title(c,text,x,y,12,clr);
  }

  // Project the instantaneous cones onto the visible ellipsoid. Alpha intentionally
  // accentuates the core and is not a photometric prediction of local illuminance.
  function shadowMap(n=308){
    const map=document.createElement('canvas');
    map.width=map.height=n;
    const g=map.getContext('2d'),pixels=g.createImageData(n,n),rgba=pixels.data;
    const plane=[];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const a=(i+.5)*2/n-1,b=1-(j+.5)*2/n,z=1-a*a-b*b;
      if(z>0)plane.push(a,b,sqrt(z),4*(i+j*n)+3);
    }
    const grid=new Float32Array(plane),aux=polarRatio*polarRatio;
    return (p,lat,lon)=>{
      const cd=cos(p.d),sd=sin(p.d),sl=sin(lat*R),cl=cos(lat*R);
      const ch=cos((p.mu+lon)*R),sh=sin((p.mu+lon)*R);
      for(let i=0;i<grid.length;i+=4){
        const east=grid[i],north=grid[i+1],up=grid[i+2];
        const a=up*cl-north*sl,b=north*cl+up*sl,L=1/sqrt(1-(1-aux)*b*b);
        const u=(a*ch-east*sh)*L,v=b*aux*L,Z=u*cd+v*sd;
        const dx=(a*sh+east*ch)*L-p.x,dy=v*cd-u*sd-p.y;
        const r2=dx*dx+dy*dy,maxR=p.l1-Z*p.tan1;
        if(Z<=0||r2>maxR*maxR){rgba[grid[i+3]]=0;continue}
        const core=Z*p.tan2-p.l2,t=clamp((maxR-sqrt(r2))/(maxR-core));
        rgba[grid[i+3]]=t*t*238;
      }
      g.putImageData(pixels,0,0);return map;
    };
  }
  function corona(){
    const r=200,s=3.2*r,b=document.createElement('canvas');b.width=b.height=s*2;
    const c=b.getContext('2d'),rand=rng(2027);
    c.translate(s,s);
    const haze=c.createRadialGradient(0,0,r*.95,0,0,s);
    for(const [pos,col] of [[0,'#fffaf4'],[.044,'#dbebffb9'],[.12,'#b3d7ff59'],[.4,'#96b3e014'],[1,'#26487e00']])haze.addColorStop(pos,col);
    dot(c,0,0,s,haze);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<4300;i++){
      const a=rand()*TAU,x=cos(a),y=sin(a);
      const jet=(.26+.61*x*x+.16*cos(6*a+.7)+.08*sin(11*a+.3)+.06*cos(19*a));
      const size=r*(1.08+1.7*jet*rand()**1.7),u=x*size,v=y*size;
      const g=c.createLinearGradient(x*r,y*r,u,v);
      g.addColorStop(0,'#e6f4ff46');g.addColorStop(.22,'#bfdafc16');g.addColorStop(1,'#91b5dd00');
      c.strokeStyle=g;c.lineWidth=.5+3*rand();c.beginPath();c.moveTo(x*r,y*r);
      c.quadraticCurveTo(x*(r+size)*.5,y*(r+size)*.5,u,v*(1-.30*x*x));c.stroke();
    }
    return b;
  }
  function groundImage(api,w,h,g,halo){
    const {stars,glow,c}=api, x=.5*w,y=.49*h,r=min(w,h)*.205;
    const dr=hypot(g.x,g.y),gap=1+dr-g.r,diamond=clamp(1-abs(gap)*28),total=clamp(.96-gap*4);
    stars(w,h);
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#05234d');sky.addColorStop(.74,'#3076a6');sky.addColorStop(1,'#fdaf71');
    c.globalAlpha=1-.84*total;c.fillStyle=sky;c.fillRect(0,0,w,h);c.globalAlpha=1;
    c.globalCompositeOperation='lighter';
    c.globalAlpha=total*total;c.drawImage(halo,x-3.2*r,y-3.2*r,r*6.4,r*6.4);c.globalAlpha=1;
    glow(x,y,r*3.25,'#f7b875',.62*(1-total));
    c.globalCompositeOperation='source-over';
    const sun=c.createRadialGradient(x,y,0,x,y,r);
    sun.addColorStop(0,'#fffce6');sun.addColorStop(.91,'#fff5bf');sun.addColorStop(1,'#f8ac53');
    dot(c,x,y,r,sun);
    const mx=x+g.x*r,my=y+g.y*r;
    c.save();c.beginPath();c.arc(x,y,r*1.02,0,TAU);c.clip();
    dot(c,mx,my,r*g.r,'#02060c');
    c.restore();
    c.globalAlpha=clamp(1-gap*6);dot(c,mx,my,r*g.r,'#02060c');
    ring(c,mx,my,r*g.r,'#ffd2b972',.8);c.globalAlpha=1;
    if(diamond>0){
      const a=atan2(-g.y,-g.x),dx=x+r*cos(a),dy=y+r*sin(a);
      c.globalCompositeOperation='lighter';
      glow(dx,dy,r*.95,'#fed6a7',diamond*.8);glow(dx,dy,r*.20,'#fff6ed',diamond);
      c.save();c.translate(dx,dy);c.rotate(.25);
      c.globalAlpha=diamond; c.scale(1,.012);glow(0,0,1.6*r,'#e6f6ff',1);
      c.restore();c.globalCompositeOperation='source-over';
    }
  }
  Atlas.add('eclipse',api=>{
    const {c,panel,T,earth,info,glow,stars,play,playing}=api,$=get(panel);
    panel.innerHTML='<label>'+T('日全食 · 贝塞尔根数','Totality · Besselian elements')+
      '<select data-id="date">'+['2027-08-02','2028-07-22','2035-09-02'].map(d=>'<option>'+d+'</option>').join('')+'</select></label>'+
      row(btn('space',T('太空','Space')),btn('moon',T('月球','Moon')),btn('ground',T('地面','Ground')))+
      box('time','value')+slider('phase',T('影轴经过时刻 · UT1','Shadow axis · UT1'),0,10000,5000)+
      row(btn('run',T('播放','Play')),btn('peak',T('食甚','Maximum')))+
      box('site')+box('hint')+box('details')+
      note(T('模拟画面。现实观测须遵循','Simulation. For real observations follow ')+
        '<a href="https://science.nasa.gov/eclipses/safety/" target="_blank" rel="noopener noreferrer">'+T('NASA 日食安全指引','NASA safety guidance')+' ↗</a>')+
      note('<a data-id="ref" target="_blank" rel="noopener noreferrer">NASA · '+T('中心线表','Path table')+' ↗</a>');
    const drawShadow=shadowMap(),diamond=corona();
    const names=['space','moon','ground'];
    let date,path,start,end,peak,ms,view='space',site,lo,hi,shadow,hit,active=false;
    function toggle(v){
      active=v;setButton($('run'),v);text($('run'),v?T('暂停','Pause'):T('播放','Play'));
      if(v)play(true);
    }
    function select(next){
      toggle(false);
      if(next==='ground'){
        if(view!=='ground'){
          site=eclipseAt(date,ms);
        }
        lo=max(start,site.ms-300000);hi=min(end,site.ms+300000);ms=site.ms;
      }else{lo=start;hi=end}
      view=next;
      for(const v of names)setButton($(v),v===view);
      text($('phase').parentElement.firstChild,next==='ground'?T('当地食甚附近 · UT1','Near local maximum · UT1'):T('影轴经过时刻 · UT1','Shadow axis · UT1'));
      text($('hint'),view==='ground'?T('固定在选中的中心线坐标。拖动时刻，看日冕和钻石环。','Fixed on the selected central line site. Scrub to reveal the corona and diamond ring.'):
        T('点击地球上的金色轨迹，选中全食带上的地点，进入地面视角。','Tap the golden track to descend to a point on the central line.'));
      text($('details'),view==='ground'?T('视圆比例与中心距由根数计算。日冕、天光和钻石环为示意。','Disc sizes and separation from elements. Corona, sky and diamond ring are illustrative.'):
        (view==='moon'?T('沿影轴望向地球，忽略月面不同位置的视差。','Looking along the shadow axis, neglecting parallax across the Moon.'):
        T('固定地理视角。','Earth-fixed view. '))+T('金线是中心线，阴影深浅为示意。','Gold marks the central line. Darkness is illustrative.'));
    }
    function generate(){
      date=$('date').value;
      const [,p1,maximum,p4]=Future.solarElements(date),zero=Date.parse(date);
      $('ref').href='https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE'+Future.solarElements(date)[0]+'path.html';
      peak=zero+maximum*1000;path=[];
      for(let s=p1;s<=p4;s+=30){
        const p=eclipseAt(date,zero+s*1000);if(p)path.push(p);
      }
      start=path[0].ms; end=path.at(-1).ms; ms=peak;shadow=eclipseAt(date,ms);
      select('space');
    }
    $('date').onchange=generate;
    names.forEach(v=>$(v).onclick=()=>select(v));
    $('peak').onclick=()=>{toggle(false);ms=view==='ground'?site.ms:peak};
    $('run').onclick=()=>{if(ms>=hi)ms=lo;toggle(!(active&&playing()))};
    $('phase').oninput=()=>{toggle(false);ms=lo+(hi-lo)*Number($('phase').value)/10000};
    pointer(api,()=>{},(x,y)=>{
      if(view==='ground')return;
      let d=26,m;
      for(const [u,v,p] of hit||[]){
        const dx=hypot(x-u,y-v);if(dx<d){d=dx;m=p.ms}
      }
      if(m!=null){ms=m;select('ground')}
    });
    generate();
    return {draw({w,h,dt}){
      if(active&&playing()){
        ms+=dt*(hi-lo)/(view==='ground'?19:30);
        if(ms>=hi){ms=hi;toggle(false)}
      }
      const p=eclipseAt(date,ms)||shadow;
      const stamp=new Date(ms).toISOString().slice(11,19);
      $('phase').value=round(10000*(ms-lo)/(hi-lo));
      const who=view==='ground'?site:p;
      text($('time'),stamp+' UT1');
      text($('site'),abs(who.lat).toFixed(2)+'° '+(who.lat>=0?'N':'S')+'    '+abs(who.lon).toFixed(2)+'° '+(who.lon>=0?'E':'W'));
      if(view==='ground'){
        const g=groundAt(p,site);
        groundImage(api,w,h,g,diamond);
        const total=hypot(g.x,g.y)+1<=g.r;
        info((total?T('全食','Total'):T('偏食','Partial'))+'   ·   '+T('太阳高度','Sun altitude')+' '+g.alt.toFixed(1)+'°   ·   '+T('月日视径比','Diameter ratio')+' '+g.r.toFixed(3));
        return;
      }
      stars(w,h);
      const fromMoon=view==='moon',x=.5*w,y=.5*h,r=min(w,h)*(fromMoon?.318:.446);
      const bucket=active?round(ms/120000)*120000:ms;
      const aligned=eclipseAt(date,bucket)||p;
      const lat=fromMoon?aligned.d/R:shadow.lat,lon=fromMoon?-aligned.mu:shadow.lon;
      glow(x,y,r*1.34,'#2364ae',.47);
      earth(x,y,r,{lat,lon,ms:bucket,res:active?334:640});
      c.drawImage(drawShadow(p,lat,lon),x-r,y-r,r*2,r*2);
      ring(c,x,y,r,'#9fddfbbb',1.1);
      const projection=q=>{
        const a=q.lat*R,d=(q.lon-lon)*R,p=lat*R;
        return [x+r*cos(a)*sin(d),y-r*(sin(a)*cos(p)-cos(a)*cos(d)*sin(p)),q,sin(a)*sin(p)+cos(a)*cos(d)*cos(p)];
      };
      hit=[]; c.beginPath();let drawing=false;
      for(const q of path){
        const coords=projection(q),[u,v,,z]=coords;
        if(z<0){drawing=false;continue}
        hit.push(coords);if(!drawing)c.moveTo(u,v);else c.lineTo(u,v);drawing=true;
      }
      c.strokeStyle='#ffd68db8';c.lineWidth=1.4;c.stroke();
      const [u,v,,z]=projection(p);
      if(z>0){
        ring(c,u,v,max(4,r*p.core),'#000b',2);
        ring(c,u,v,max(4,r*p.core),'#ffd57d',1.25);
        ring(c,u,v,14,'#fff5deaa',.8);
        line(c,u-21,v,u-10,v,'#fff5de');line(c,u+10,v,u+21,v,'#fff5de');
      }
      if(fromMoon){
        // Lunar foreground is a decorative silhouette, not a topographic reconstruction.
        const rand=rng(732);
        for(let layer=0;layer<3;layer++){
          c.beginPath();c.moveTo(0,h);
          for(let i=0;i<=w+2;i+=2){
            const f=i*.008+layer*8;
            c.lineTo(i,h*(.904+layer*.034+.027*sin(f)+.011*sin(3*f)+.006*cos(9*f)+.006*rand()));
          }
          c.lineTo(w,h);c.closePath();
          c.fillStyle=['#434b55','#202533','#0c101a'][layer];c.fill();
          c.strokeStyle='#abbbd754';c.lineWidth=1;c.stroke();
        }
      }
      info((z>0?T('本影中心','Umbra'):T('本影在背面','Umbra out of view'))+'   ·   '+T('月日视径比','Diameter ratio')+' '+p.ratio.toFixed(3)+'   ·   '+date);
    }};
  });

  // Azimuth about z, tilt above ecliptic plane. Orthographic, in actual 3D.
  function rotation(azimuth,tilt){
    const a=cos(azimuth),b=sin(azimuth),s=sin(tilt),u=cos(tilt);
    return ({x,y,z})=>[y*a-x*b,(x*a+y*b)*s-z*u,(x*a+y*b)*u+z*s];
  }
  function bead(c,x,y,r,color,index,pa){
    c.save();c.translate(x,y);c.rotate(pa);
    const g=c.createRadialGradient(.42*r,-.35*r,0,.52*r,0,1.55*r);
    g.addColorStop(0,'#fff8ed');g.addColorStop(.32,color);g.addColorStop(.78,'#172039');g.addColorStop(1,'#070915');
    dot(c,0,0,r,g);ring(c,0,0,r,color+'ab',.7);
    c.restore();
    if(index===5){
      c.save();c.translate(x,y);c.rotate(-.34);c.scale(1,.29);c.beginPath();c.arc(0,0,r*1.84,-.3,PI+.3);
      c.strokeStyle='#eed9afbf';c.lineWidth=.53*r;c.stroke();c.restore();
    }
  }
  function solarSystem(api,w,h,ms,yaw,pitch,sel,ghost,showLabels){
    const {c,T,glow,stars}=api,rot=rotation(yaw,pitch);
    const r=clamp(min(w*.426,h/(.37+2*abs(sin(pitch)))),54,800);
    const u=clamp(r/320,.54,1.35),cx=w/2,cy=h/2;
    stars(w,h);
    function proj(p){
      const [x,y,z]=rot(p),k=r*Math.log1p(5*p.r)/Math.log1p(5*30.4)/p.r;
      return [cx+k*x,cy+k*y,z];
    }
    const bodies=planets(ms),pts=bodies.map(proj);
    const rand=rng(182);
    c.fillStyle='#9eb5d561';
    for(let i=0;i<750;i++){
      const a=rand()*TAU,v=2.14+rand()*1.2;
      const [x,y]=proj({x:v*cos(a),y:v*sin(a),z:v*(rand()-.5)*.16,r:v});
      c.fillRect(x,y,1,1);
    }
    for(let i=7;i>=0;i--){
      const b=bodies[i];c.beginPath();
      for(let j=0;j<160;j++)c.lineTo(...proj(b.point(j*TAU/160)).slice(0,2));
      c.closePath();c.strokeStyle=b.color+(i===sel?'bd':'57');c.lineWidth=i===sel?1.15:.9;c.stroke();
      // Eccentric anomaly trail shows direction only, not a fixed time sampling.
      let old=pts[i];
      for(let j=1;j<=26;j++){
        const next=proj(b.point(b.E-.03*j));
        c.globalAlpha=(1-j/27)**1.45;line(c,old[0],old[1],next[0],next[1],b.color,2*u);
        old=next;
      }
      c.globalAlpha=1;
      if(ghost){
        const [x,y]=proj(ghost[i]);
        ring(c,x,y,4.8,b.color,.95);ring(c,x,y,7,b.color+'54',.8);
      }
    }
    function solar(){
      c.save();c.globalCompositeOperation='lighter';
      glow(cx,cy,175*u,'#ff7d27',.25);glow(cx,cy,51*u,'#ffae43',.95);
      c.translate(cx,cy);c.scale(1,.035);glow(0,0,127*u,'#ffa564',.68);c.restore();
      dot(c,cx,cy,14*u,'#fff6d8');ring(c,cx,cy,15*u,'#ffe09e',2);
    }
    const order=bodies.map((b,i)=>i).sort((i,j)=>pts[i][2]-pts[j][2]);
    let day=false;
    for(const i of order){
      const b=bodies[i],[x,y,z]=pts[i],sz=[4,5,6,5,10,8,7,6][i]*u;
      if(z>0&&!day){day=true;solar()}
      glow(x,y,5.4*sz,b.color,sel===i?.67:.33);
      bead(c,x,y,sz,b.color,i,atan2(cy-y,cx-x));
      if(i===sel){
        ring(c,x,y,sz+6,b.color,1.25);ring(c,x,y,sz+10,b.color+'69',.7);
      }
    }
    if(!day)solar();
    const blockers=[[cx,cy,19*u,19*u],...pts.map(([x,y])=>[x,y,10*u,11*u])];
    const indices=[sel,...order.filter(i=>i!==sel)];
    c.font='12px '+sans;
    for(const i of indices){
      if(i!==sel&&!showLabels)continue;
      const [x,y]=pts[i],b=bodies[i],name=T(b.zh,b.en);
      const boxW=c.measureText(name).width/2+7;
      for(const [a,bias] of [[0,-1],[0,1],[1,-1],[-1,1],[1,0],[-1,0],[1,1],[-1,-1]]){
        const X=x+a*(boxW+18*u),Y=y+bias*(17*u+10);
        if(X-boxW<6||X+boxW>w-6||Y<12||Y>h-12)continue;
        if(blockers.some(([xx,yy,bw,bh])=>abs(X-xx)<bw+boxW&&abs(Y-yy)<bh+10))continue;
        blockers.push([X,Y,boxW,10]);
        skyChip(c,name,X,Y,w,i===sel?b.color:'#dae8f7');break;
      }
    }
    return {pts,b:bodies[sel]};
  }
  function cameraMoon(c,x,y,r,lit,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    dot(c,0,0,r,'#151d2c');ring(c,0,0,r,'#8895ab8c',.7);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'#fff3d6');g.addColorStop(1,'#cbbaa9');
    c.beginPath();c.arc(0,0,r,-PI/2,PI/2);
    for(let j=0;j<=45;j++){const a=j*PI/45;c.lineTo(r*(1-2*lit)*sin(a),r*cos(a))}
    c.fillStyle=g;c.fill();c.restore();
  }
  const celestial=({ra,dec})=>({x:cos(ra*R)*cos(dec*R),y:sin(ra*R)*cos(dec*R),z:sin(dec*R)});
  function earthSystem(api,w,h,ms,yaw,pitch,mode){
    const {c,T,glow,earth,stars}=api,d=(ms-J2000)/DAY;
    const az=yaw+2.5,tilt=pitch,rot=rotation(az,tilt);
    const radius=min(w*.416,h/(.7+2.15*abs(sin(pitch)))),r=.34*radius,x=w/2,y=h/2;
    const moon=Astro.positionMoon(d),sun=Astro.positionSun(d);
    const [lx,ly,lz]=rot(celestial(sun));
    const cameraLon=wrap(az/R-Astro.siderealAt(d,0)+180)-180;
    function at(m){
      const [a,b,z]=rot(celestial(m)),u=radius*(m.distance/390000);
      return [x+a*u,y+b*u,z];
    }
    const [mx,my,z]=at(moon);
    stars(w,h);
    function lunar(){
      glow(mx,my,r*.5,'#e5eaff',.19);
      cameraMoon(c,mx,my,r*.19,(1+lz)*.5,atan2(ly,lx));
      if(my>40&&my<h-40)skyChip(c,T('月球','Moon'),mx,my-r*.19-19,w,'#d0daef');
    }
    const path=[];
    for(let i=-54;i<=54;i++)path.push(at(Astro.positionMoon(d+i*.25)));
    function arc(front){
      c.beginPath();
      for(let i=1;i<path.length;i++){
        const [a,b,Z]=path[i];
        if((Z>0)!==front)continue;
        c.moveTo(path[i-1][0],path[i-1][1]);c.lineTo(a,b);
      }
      c.strokeStyle=front?'#aeddf987':'#98b6ce63';c.lineWidth=1;c.stroke();
    }
    arc(false);if(z<0)lunar();
    glow(x,y,r*1.45,'#559de7',.42);
    earth(x,y,r,{lat:tilt/R,lon:cameraLon,ms,res:mode?246:454});
    ring(c,x,y,r,'#adf0ff94',1);
    arc(true);if(z>=0)lunar();
    const angle=atan2(ly,lx),s=min(w,h)*.395;
    const u=clamp(x+cos(angle)*s,52,w-52),v=clamp(y+sin(angle)*s,42,h-42);
    glow(u,v,44,'#efb46d',.45);dot(c,u,v,4,'#ffde94');
    skyChip(c,T('太阳方向','Sun vector'),u,v+18,w,'#ffe4bf');
    return moon;
  }
  Atlas.add('orbits',api=>{
    const {T,c,panel,state,info,play,playing}=api,$=get(panel);
    const now=Date.now(),start=state.birth??state.day.start,epoch=state.birth??state.plan.origin;
    const days=max(0,(now-start)/DAY),nights=moonCount(start,now);
    const past=planets(clamp(epoch,startOfModel,endOfModel));
    const periods=[1,1000,3600,86400,864000,8640000,31557600,315576000];
    const names=['1 ×','1,000 ×',T('1 时 / 秒','1 h/s'),T('1 天 / 秒','1 d/s'),T('10 天 / 秒','10 d/s'),T('100 天 / 秒','100 d/s'),T('1 年 / 秒','1 yr/s'),T('10 年 / 秒','10 yr/s')];
    let ms=clamp(epoch,startOfModel,endOfModel),sel=2,yaw=-.93,pitch=.708,ghost=false,earth=false,labels=true,rate=0,pts=[];
    panel.innerHTML=row(btn('solar',T('八大行星','Solar system')),btn('moon',T('地月系','Earth–Moon')))+
      box('stamp')+row(btn('origin',T('那一天','Day one')),btn('now',T('今天','Today')),btn('compare',T('叠加','Overlay')))+
      slider('time',T('历表 · 1900 至 2050','Epoch · 1900 to 2050'),Date.UTC(1899,11,31),endOfModel,ms,60000)+
      row(btn('reverse','◀◀'),btn('stop','Ⅱ'),btn('forward','▶▶'))+
      '<label>'+T('时间流速','Time flow')+'<select data-id="speed">'+names.map((n,i)=>'<option value="'+periods[i]+'">'+n+'</option>').join('')+'</select></label>'+
      '<label data-id="pick">'+T('回顾生命航程','Your journey')+'<select data-id="body">'+elements.map(([zh,en],i)=>'<option value="'+i+'">'+T(zh,en)+'</option>').join('')+'</select></label>'+
      box('age','value')+box('length')+box('range')+
      row(btn('reset',T('视角归位','Reset view')),btn('labels',T('星名','Labels')))+
      box('guide')+
      note(T('从出生到今天约 ','Since birth, about ')+nights+T(' 次满月。绕太阳约 ',' full moons. Around the Sun, ~')+
        (days/(year*elements[2][3])*TAU*AU/1e8).toLocaleString('en-US',{maximumFractionDigits:2})+T(' 亿千米。随太阳绕银心约 ',' × 10⁸ km. Around the Galactic Centre, ~')+
        (days*24*720000/1e8).toLocaleString('en-US',{maximumFractionDigits:2})+T(' 亿千米。',' × 10⁸ km.')+
        (state.birth==null?T(' 出生时刻未知，计数从日初估算，行星图用演示时刻。',' Unknown birth time. Counts use local day start, plots use the demo time.'):'')+
        T(' 路程分别按 1 au 圆轨道、平均 72 万千米/时估计。',' Approx. 1 au circular orbit and 720,000 km/h respectively.'))+
      note('<a href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" target="_blank" rel="noopener noreferrer">JPL · '+T('行星近似位置','Keplerian elements')+' ↗</a>');
    $('speed').value=864000;
    $('body').value=sel;
    function speed(v){
      rate=v;if(v)play(true);
      for(const [i,name] of ['reverse','stop','forward'].entries())setButton($(name),i===v+1);
    }
    function gov(v){ms=clamp(v,startOfModel,endOfModel);speed(0)}
    function choose(i){
      sel=i;$('body').value=i;
      const period=year*elements[sel][3],name=T(...elements[sel].slice(0,2));
      text($('age'),(days/period).toLocaleString('en-US',{maximumFractionDigits:3})+' '+name+T('年',' yr'));
      text($('length'),T('恒星公转周期约 ','Sidereal period ≈ ')+period.toLocaleString('en-US',{maximumFractionDigits:2})+T(' 地球日。',' Earth days.'));
    }
    function mode(lunar){
      earth=lunar;speed(0);
      setButton($('solar'),!earth);setButton($('moon'),earth);
      setButton($('compare'),ghost);setButton($('labels'),labels);
      for(const id of ['pick','age','length','labels','compare'])$(id).hidden=earth;
      text($('guide'),earth?T('拖动改变惯性观察方向。月亮轨迹覆盖前后各 13.5 天，地球与月球均放大。','Drag to orbit. The lunar arc spans ±13.5 days. Earth and Moon are enlarged.'):
        T('拖动旋转，点行星查看年龄。轨道半径经对数压缩，星体大小、光迹和小行星带为示意。空心圈标记那一天的位置。','Drag to orbit. Tap a planet for your age. Radius compressed logarithmically. Sizes, trails and belt illustrative. Hollow circles mark day one.'));
    }
    $('body').onchange=()=>choose(+$('body').value);
    $('time').oninput=()=>gov(+$('time').value);
    $('origin').onclick=()=>gov(epoch);$('now').onclick=()=>gov(Date.now());
    $('compare').onclick=()=>{ghost=!ghost;setButton($('compare'),ghost);if(ghost&&ms===epoch)gov(now)};
    $('labels').onclick=()=>{labels=!labels;setButton($('labels'),labels)};
    $('reset').onclick=()=>{yaw=-.93;pitch=.708};
    for(const [i,key] of ['reverse','stop','forward'].entries()){
      $(key).setAttribute('aria-label',[T('倒放','Reverse'),T('暂停时间','Pause time'),T('正放','Forward')][i]);
      $(key).onclick=()=>speed(i-1);
    }
    $('solar').onclick=()=>mode(false);$('moon').onclick=()=>{mode(true);$('speed').value=3600};
    pointer(api,(dx,dy)=>{yaw+=dx*.007;pitch=clamp(pitch+dy*.006,-1.55,1.55)},(x,y)=>{
      if(earth)return;
      let d=25;pts.forEach(([u,v],i)=>{const q=hypot(x-u,y-v);if(q<d){choose(i);d=q}});
    });
    choose(2);mode(false);
    return {draw({w,h,dt}){
      const inMotion=rate!==0&&playing();
      if(inMotion){
        ms+=rate*dt*1000*Number($('speed').value);
        if(ms<=+$('time').min||ms>=endOfModel)gov(clamp(ms,+$('time').min,endOfModel));
      }
      const when=new Date(ms).toISOString().slice(0,19).replace('T',' ');
      $('time').value=round(ms);
      text($('stamp'),when+' UTC');
      if(earth){
        const m=earthSystem(api,w,h,ms,yaw,pitch,inMotion);
        const a=Astro.snapshot(ms,state.place).info;
        text($('range'),T('从地球看，月面照亮 ','From Earth, Moon is ')+(a.lit*100).toFixed(1)+'%'+T('，地心距离 ',' lit at ')+round(m.distance).toLocaleString('en-US')+' km');
        const placeTime=Chrono.local(ms,state.place.zone);
        info(placeTime.iso+' '+placeTime.time+' '+placeTime.utc+'   ·   '+T('太阳','Sun')+' '+a.sunAlt.toFixed(1)+'°   ·   '+T('月球','Moon')+' '+a.moonAlt.toFixed(1)+'°');
      }else{
        const frame=solarSystem(api,w,h,ms,yaw,pitch,sel,ghost?past:null,labels);
        const b=frame.b;pts=frame.pts;
        text($('range'),T('当前图示日心距离约 ','Heliocentric distance ≈ ')+b.r.toFixed(3)+' au');
        info(when.slice(0,10)+'   /   '+T(b.zh,b.en)+'   ·   '+T('J2000 日心黄经','J2000 ecliptic λ')+' '+b.lon.toFixed(1)+'°   ·   '+b.r.toFixed(3)+' au');
      }
    }};
  });

  // Dataset only: David Nash / Astronexus, HYG 4.0, CC BY-SA 4.0.
  // https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT
  // https://creativecommons.org/licenses/by-sa/4.0/
  // V <= 6.50 excluding Sol, reordered to index legacy asterisms first.
  // Little-endian RA and Dec on [0,65535], signed-offset quantized V and B−V.
  const hygBytes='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aNSdtN5mitwRad54ReZVet6B/uo1y94gDuzdnt4i8+4eed4l2e8Qpt6MNPSkv94/CvYCRd5+YwCEpt5f6AAz194jIwhfPN5btAlKm94npwymtd4gBByA3d6l1B3W896QqR9lnd5JjSlz0t43uywMY9410Tatc94jjzoZe96E+EB+Td4qyUn6Yt4s7kvXRd4bME1zet6nu06fzt4iGk/Lyd6phFK2TN5CzFR0lt6P81iBnd6DYlvwfN4pxl8Oad5SImBMKd6JS2eQLt5/NWiKid6rW2xRHt4p+m0zMN5Om3NYc940xnlBkN6WGHplNN5RyXuCp948HIOmy96Sh50SX952N56yqN4sc6dCmt45pK11qd4tfLuijd4rysjZPt5vedXXP95AD9ZGmN5YQ+ypZd4cqu0kc96FR/Ex696oLPR6b94hvREUMN5tgAw0pN6d3xhvMN6mZRnfut4/1hv+it57hSAxPd6QfCVwId4koyhFYt6oxi6ZXN6hkjgz6N4mODwbRt4iwT9fQd59KEh2Nd6km02ASd4du23coN5QVHWyQd4j8o1+sN6VoI7JNd4ui5H1Vd5KxpLbWt4qSqllz952y7yf5t5SDsNKZ96mnsRsqt4to86kf95/cNacy95Mudc+1t6ev+N1it6tnvbpN95P3fjXu96hAfwvv94j6P/2r95TOBDu499PqR9tXt+TcSVpxN8liibVgN9v0igF2t830TNbTt8wQUEzT98d0ESCLd+OjUXaTd9pxUUort83alNbPd8dg1oxQd8bcnk/L98oqoJaYt98dIS/0N+quo1zQd83T4/05t+srpS8Pd+DhqG1o9+Lc6VgaN98DKYER9+wzaYcYt9+0apLht94ubmBYd9zV7/0gN8tHMfrdN+j98dtXN8rFcjSh98rD8kZct9YS8uWgt83z885o99689hOmd+gK/H3Ut9+O/M2td96SfRsud+DQfvxEd9eegcT3t97bwuU199WlROun99j9h0Amt+J8DtKpt8iDUK7ot+BeUKtet9xmUKAed8cp059d99EwlDLhN8n4VXUUd+KUlcTO98cC2NFa998U2OrNt9OD2p4UN+IgHrc199HSH9+0N+ApojJ1d9NQpT5PN8kK5pjPt9BIpzUzN8pX6AXWN819q7hid8pGbFLwt98f7FHQt8kFbqixN8y7LoADd+pY8Efpd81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zcFul+dWX8rcU+eUC87naeearM6rr+d8GNDmhOcm5tfPJedBBtn5aucnWtl3rOeVctpgTecgtdv/HOePf+TjGeeNmPQCU+eV9v3sduecKP+ZUuch2OfgqOdMUwNHvuciQAoxwed6zRRgNudPAiG9z+d88SeQwec/fC87PedOrjRws+dEKTZW6ecpSzasgef/TzkqMOchvju1POeFyDvcw+dA8DtAb+cs/EfUG+eTbUlHt+dI7kv7huce0EwqVOc+xVJUL+dIUV3lYec4MV7RGOc3K2GjMOcdNmLjdec73Ggfnuc9pm+8Oeeg4XAJX+dQknEyQ+ddUHmBQOdyIn2TJucteISJQ+dcA42imueI6o6rtOerE5DMdudD95NNkecrAJhaVucrW5lHO+cezZrc2edKUZ3VLOd5XZ3sMOcj5p+eQudYDqWeNud9UaYcmed2pqorM+cnbqvDUOdDu7OlSucyA7/7Tucs3MJhg+ekQsYBsecfRsc+2ed2LMn3s+cgu9FTsOcwgtTX0ud659kEfOeH29qWaudo/9+dTOdIi+D6tud5quRDMudFieVDkecki+b/UOc6lOeKxud3medL1OeUnuj3tucioOzNYedQb+3HQOd3XPujneesBO88GedM0gDdu+c1hQEAZ+etJgMlyecc7wWlGuc9ZQjYm+c+8Ql/WOeutA3cv+enphBZEOd23RCkUueBahrEU+eACSA7tucjJiDne+e03CGwOueBBSKOkud7PycGpOcwTC6nmudIdS/AXeczvTGAfudz3DMvjuctbDS7LOdLbjSjR+ea7DXwuuc3Hzcyf+eA+Du7jOcaDj9rOeccMkT0cee7s0aIbed45EhQKudNv1BoUOdAklM7ZOeN0VdQTOcZF1nUJOdyllkej+eh7Vk+mOdMJVusF+d0z2WmgudZgmrvXecgQmusPecrPHbBOecmjnewZecoWXjadec5soJVcedONIaiH+ehZYgBkecydInyeudPKIqswed5f5Cgoud2jpHQG+eZ6ZMHU+dON6SLfuc976htP+dADaroauc7Ua7sR+ciUq85kOd9vLXg2+d1MLZoxed/u7vcnec3AsDG8edSLcv2m+eRaMzVY+eEKNCwYecyNdOCbOc3adXIQuerPNi3nud7adt8bOdTp+No1ud43+T61OeyfecWweeZNewNwedl9OxB6Od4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j7VB1ul4GLs/T+lFQb2rg+kySsRK9uks69OJkOlbrdSe0OkvINaXxOkrZdmxlOlQsObbzOl3POcKzumBmut7wumpm+26fek4i++euOkdc/ZWmulPqQJbTumUDQ+6aelyFA/ye+l1SxAuP+ktAxlJw+kgsxnqRelcwxrvX+mmkRugiul8XR9+2+nIbCKcVel72SKVd+kn1yi5oekkpzf21+krHjptsumcLj1u1+lwPUAl+emlM0XDg+mjikUAkOkfskbYg+l+rEsIy+kw1k6ioOkoU1JEgOl8slOphOmASV5MV+kkfV9hmOl4ZW0QTOl9rHTJn+mkanxcaOmm1X4gTukvXI1FTOl1x47MUOmsyI/5HOknPpTGTel5wJ8+R+mJOrGz2emi7bEIKulPobUW6+lAOLgbg+k7y7mFXemAH7oeNuklw75/cOmBfsMjJelXa8m+Peksbck4O+ky5tFDvemlONX1gemC8ti4lOly6twv1ukrvN+lu+kiFuO0vOkgl+XWyulwH+aGyekn6+YED+lNd+iVd+k61umG1+mo/umnLek5/OvQy+lHr+0XX+l86/Tnt+kcBfWXfOlkAvmZd+l/3lM8bOlcFwC01Ol7dQGEfOmVIQJ7xOmdagXGRelBfwWJ7elvlgWa3ukgmQYnoumGjweP0+koNw9woelMMxEgLempixLU0ekyEhObROmkZSFrWOk1AieEl+l4ligoyOkqESohcuk+wC7J1OkxHTAprukmWjJCoulU7DINWOk36zm9gOkaGzpOr+mELDqzlekvtTprB+ko1TySVOkqtj3naOlvDz5T2ekyNUAjrOkwFkJdeeki8kWTNel/qkdQhOmVolFzoukqTFPpoOlWSFYvPekd7Vi0fulZ51r/tOkl/Vv7eOl8eWaqOuk+iWa0NOl87mdr3OlKImq5HekgM2tpKuk2W21P1emqEG/MFukuKW+aQ+l4U3Wa7ul1HnyijOl+1X/BgOmNnoL+y+l974kzauko94ztKulX+I0PN+kou47QO+k2/481iumexZKTaeksyJXGjels35XwUulObpa3Qul31ZiLgOk4NJpLd+kvZp6if+mYaaEqI+me6KFl4OkzlqK6ZuknUqOdU+mIXKyRUelnrK1geulCTrIzz+kvdbO3aek7f7PEvemNurTwRek6XbZGQek+NL1+lOk50r0IYOmcsb5Dd+mMF7+bXOkoSMBgr+mk+sDJnumLF8NAV+k3usedzOkwTMiamumogs23p+lb8tLGrumGaNXQOel8P9a5tulc2NawcekqbeCzv+mvYOEsZ+klBOLTGOl/hOKGqumA4+ZDpOl6Xuh0mOlExOgk1+mvI+pRSulCf+zlm+lfYu6ki+lMwe540ekf6u7ctulPyPWmdumn2/ZYF+man/lsZel6g/sTtumnaP81oOmrHWBsu+lcNwEiX+pHKgNmgupz0gnsouqkUhuNY+qAJByntepPAicncep6NirKouqWtjoUJeo6UDseneolZTy66uqouj2wMuqYgkXPReqYV0emj+quNkhGSuoeMkxBteqJ4U0GrOomN1sBXeo+l19Zjep38F+uZOpNxWHtNep6tGRmRuo89GXks+qNBnC8IOooZHRApOo/MnWwB+owoIXQeOp784xFQ+p9k5OjVuoncJSJdOpS6JYtQuokapj4yOoup5l/i+qJaqJrtuqJeKM9S+p1qaafWuon/KYvEeqJOqt+1Oqm9LVdsuqdKrbfm+opOLzVYOpqWb79kOqMu75FROpS08OQXOq698SvZuoolMhxoepPP8nck+on1M3jguoqL89uo+pSf9GJLep2SNYg0OpLftru9uo1htu/yepBptt/aOo5qOaRv+o5tOZpieosMOmDZepGxOtawOou9+yOWuo2CO63teo+SfP8cOo+YPOF4epLbvcupupzr/rgxeqdTAFFZ+oz/gl70uqWdgsuqupLjA3w++qBJhFLxeqLAhKdpOpNCRLESepIeRI4eeqjhxpgoeo0YiDDdupYJCTqdOpgCSbMU+pP1jUJ3+pRHDZCnuqSjDZnvepMDjkunOqKnDqCqepOdEBha+p0uUmAfepPc0oXpepSAEsVfuqP/E5pX+ohhFHYSOp5SlIvLep8Q1vRs+pIWV17LOohA17f3uogNmAUWuqD9GTO6uox92obNOodBGtvLuqB32v7h+pzoW0tN+qbLHAjdeqWDHlu3+p5en+eUOokiYJlJOouo4NbIuole4V8y+pVZYbOYupDx4ohmupNEYwwp+qVmI1K4eokU479KupJEZVrIup7XJY/Muo66Jt/bupN/J9JFeolcKWFYuo3Lqnma+p5TLd4ouo6JrgIVeomI7o0bupRisgIhuqhBcpwfeokcsraueocsMx/ueovQ9XF7OqpidcoQ+qKy9jMkuqsaNkhvep1XNothOpw59plyup5Gt5ZZuqYN97ih+p3teJkRuqDSeT/o+oqG+eINepXFOk6uOoj3u6mnepRXfTAdeqPffrScuqbvLp8fupMikXXmOpMiwEXtOpQsA50guqf8Q6cdOo7vhgXwuo11BotmepxMxzlhOp4Nx2+UeorPCXBwuoygCimTOogdinIZeptqzHdo+o2FTbo6Oqpujr6heqOrjwPzOprrj+WfuqDDUCnbepFDkBrv+qCr0fUtOp6mVCba+oj3FTjO+ogLVbMmuolVVYnp+op9laTTepvf1xtrepI+lyzwup2lV2CReokF2B7teqmNWRJPeohwnXXWepBa3xsa+onz3wjY+p0DoD98uqp6oK6GOoo8YM7o+onDYUdKOqMV4VLyepTfI5IZOow0pEarOp1n5K7W+qWyZyiLOpMEJ5oL+qBWaAiT+o71qMLRuotSKccPOqqhqnclupJ3qnKU+qW06p+Ruop36x+3+p3crKFReozhrdrG+p9IsbHNOqMYMYkmOpTiMZ4veo8C8tlROoontMoKeodYtQAKeo11tpOneoz19qHtOp29tsjgOoi+tuCtup5GeBFeepbgu0ojOoqvvZW2+p/Iv5xaeqJY+8waOparXIdK+pMPAAVx+t2fwI5r+spKwlYyesrtg9Si+uBahnlZetz9B6mN+umcB/nyOulDCcse+t7QilTrOs45C3uu+siBzCrbOt4ejXRd+t80jc5a+tGpziMueuXjjz7e+sYvzw2aOsdtD1FV+sdvj5h4et0oT+9geudZkPJc+sl+EQmnesrQkrWWOscqVWtjOtWSVfOlOspKFgEVOtmiF1YcOupUV5Wr+tUKmhiLOtNhW3OKus4NXXJyeuU+3fNQeuoKXyJfOuCcn+J1+t0foF2KeuzT4YMKOti6YZwIOspZIfUjus35JHqp+uRXZiRZet3cZkJpOtJf5lXb+t3XJp6s+uGtKDA3esst6XVluslJKckket1fan1JuudXKvVXOuXUrJ6PutqVbpZJusiy7pP0uuYCr1UlOtKc73OrOsp7L1pheszbr9/wOuc/78SY+uYccCZoOshRsGAYeswGMS7l+uJ3sVDR+tKcMcaXus6EcgaL+uXLMnvqOuHYcrfiOtOGczcnutLgc7i7Ov+INI/ues3ytNhw+tIUdTzXet57tgKuOstEtz7meuFa9yIJuuATObGouszreZxf+ssw+bOI+sqC/GtLes5cfVDgOtvKPqqOOsiIf8OiusjYAqtKeswGAyHretIsw2RIessBxHZlOsl7hvHrutRDh0eIetT0R4TxeuGeC/1gut/+TnAl+sh6Dp1dusakTxlrevPCT0AoesihUBqrutM/UDIr+si3kZLgusvlkkZXespL0qATetNb0roPusoU0xIcesneUxsZetKok7De+tfyU99lesl61GVk+uXdlMCbesikFRdsus+H1uKy+t5sWkEYOssj2sFN+skImzyrOtOrGyYdesqCW2PWetBSnqVfet7rnvWKOsyDoE8TesiIIFdHuuLDIL0NutpS4MFq+tB84RveetKipXzpus3rpcmWut+5JcMu+t+ZaVhROsos6USSes5RrIJJ+uiJs5VzesqjtXDtOuR+tg5zOukBdqgmOt4Vdr/i+t+qton5+uUTdyRfOshCd/bN+sgVt/n0Osa7uIXvOuMrucYZOs+RO0lRetcfPHEdOtnlfMSyOuClPX1deuZPf2sWutQ0P6KXes3nACC2utDlAE2pOt2YgJhputesARpZeuqTgzK8ety+gzBqut2WxGgcutS/hX1meuaXRfWrOsxXRtVN+tRVSCWh+t7fCG6muulFC2GjusqoTCfmesucTKYReudSDfLfOt39jkmeOskYzuGfusbnzu1eeschT3teet8kj8A3uuWBEPDoetMUkPdjOtuRkSijOsjiEQhTuuUD0UYl+twcknFv+s7m0kFOOt3FU/1ZOs/JlCReOuH3l8IV+t4k2Tv2uud+mgthutOb2zMbus34G5VROtvOXIgbOujenfpLOugZHjvSesw/HpzYutT731VcetXgoASdeufwYJkROt4ZoQkReuGAYZ6r+t8hYtpReusCJb4hutIz5wg1+tJT6hLd+uGsa4KfestSLj/Feso+b7Uj+tOOMPJmesoKsimN+si0cgwgesrjsnB0euLuNGaP+s/1NGbMut4+dOOmusmLNbd2uswTNcOnutwWdccn+skcth0qet5HNrOSut1y9zrmOtzGN4yf+uYiuAtgutOtOlOe+tNeOrHeet2mfU30eugYfiOV+uk9/qbYetCkPw5tOtKyPxv0et6TwBBvOwlhwB9Y+xS4QDmpeyVqAKxn+wo/QMsk+yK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';
  const hygNames=['','Sirius','Canopus','Rigil Kentaurus','Arcturus','Vega','Capella','Rigel','Procyon','Achernar','Betelgeuse','Hadar','Altair','Acrux','Aldebaran','Spica','Antares','Pollux','Fomalhaut','','Deneb','Regulus','','Castor'];
  hygNames[46]='Polaris';
  const starColors=['#99c8ff','#badbff','#dceeff','#fff6ec','#ffe5bb','#ffc791','#fe9c6e'];
  function hyg(){
    const b=atob(hygBytes),word=i=>b.charCodeAt(i)+256*b.charCodeAt(i+1),rows=[];
    for(let i=0;i<b.length;i+=6)rows.push({
      ra:word(i)*360/65535,dec:word(i+2)*180/65535-90,
      mag:b.charCodeAt(i+4)/30-1.6,ci:b.charCodeAt(i+5)/80-.5
    });
    return rows;
  }
  const enu=(az,alt)=>[sin(az*R)*cos(alt*R),cos(az*R)*cos(alt*R),sin(alt*R)];
  function catalogueAt(rows,ms,p,snap){
    const mt=(ms-J2000)/DAY,angle=Astro.siderealAt(mt,p.lon)*R;
    const u=sin(p.lat*R),v=cos(p.lat*R);
    return rows.map(({ra,dec,mag,ci},i)=>{
      const equ=snap.precess(ra,dec);
      const l=angle-equ.ra*R,d=equ.dec*R,X=cos(l)*cos(d),Y=-sin(l)*cos(d),Z=sin(d);
      return {mag,id:i+1,color:starColors[clamp(round(2.8*ci+1.5),0,6)],v:[Y,v*Z-u*X,u*Z+v*X],X,Y,Z};
    });
  }
  // Stereographic projection. Camera x points to increasing azimuth, y to zenith.
  function lens(w,h,az,el,F){
    const a=az*R,b=el*R,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    const f=max(.64*w,.75*h,(w*.75+h*.78)*.66)*F;
    const cx=w*.5,cy=h*.48;
    function view([x,y,z]){
      const m=x*sa+y*ca,depth=cb*m+sb*z;
      if(depth<-.56)return null;
      const k=f/(1+depth);
      return [cx+k*(x*ca-y*sa),cy-k*(cb*z-sb*m),k];
    }
    function horizon(x){
      const v=(x-cx)/f;
      return cy+f*sb*(1-v*v)/(cb+sqrt(max(0,1-v*v*sb*sb)));
    }
    return {view,horizon,f};
  }
  // Convert Galactic longitude/latitude to J2000 and then local horizontal vectors.
  // Density, dust and color are visualizations, not images or photometry.
  function galacticBand(snap){
    const rand=rng(437),items=[];
    for(let k=0;k<1800;k++){
      const l=rand()*TAU,core=.48+.52*(.5+.5*cos(l))**4;
      const layer=k<220?0:k<520?1:k<740?2:k<870?3:4;
      const spread=[21,12,5,3.5,6][layer];
      const b=(spread*(rand()+rand()+rand()-1.5)+2*sin(l*4)+sin(l*9))*R;
      const x=cos(b)*cos(l),y=cos(b)*sin(l),z=sin(b);
      const ra=atan2(-.87343709*x-.44482963*y-.19807637*z,-.05487556*x+.49410943*y-.86766615*z);
      const dec=asin(-.48383502*x+.74698224*y+.45598378*z);
      const hor=snap.project(snap.precess(ra/R,dec/R));
      if(hor.alt< -19)continue;
      const v=enu(hor.az,hor.alt),r=[.57,.32,.18,.15,.055][layer]*(.48+.6*rand());
      items.push({v,r,layer,a:core*([.11,.115,.19,.60,.14][layer])*(.4+rand()*.6)});
    }
    return items;
  }
  function nebulosity(){
    return ['#4d8bc7','#b6c7dd','#ffdfb4','#060b1f','#c8d4f0'].map(color=>{
      const im=document.createElement('canvas');im.width=im.height=100;
      const c=im.getContext('2d'),g=c.createRadialGradient(50,50,0,50,50,50);
      g.addColorStop(0,color);g.addColorStop(.47,color+'66');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,100,100);return im;
    });
  }
  function drawMilky(c,w,h,view,nebula,clouds,dark){
    c.save();
    let prev=-1;
    for(const {v,r,a,layer} of nebula){
      const z=view(v);if(!z)continue;
      const [x,y,k]=z,s=k*r;if(x+s<0||x-s>w||y+s<0||y-s>h)continue;
      if(layer!==prev){c.globalCompositeOperation=layer===3?'source-over':'lighter';prev=layer}
      c.globalAlpha=a*dark;c.drawImage(clouds[layer],x-s,y-s,2*s,2*s);
    }
    c.restore();
  }
  function starTrails(c,w,h,view,rows,latitude,minutes,light){
    const u=sin(latitude*R),v=cos(latitude*R),n=max(3,round(minutes*.12));
    const steps=Array.from({length:n+1},(_,j)=>{const t=j/n*minutes/1440*360.985647*R;return [sin(t),cos(t)]});
    c.save();c.globalCompositeOperation='lighter';
    for(const star of rows){
      if(star.mag>4.45)continue;
      let active=false;
      c.beginPath();
      for(const [s,cs] of steps){
        const X=star.X*cs-star.Y*s,Y=star.Y*cs+star.X*s,Z=star.Z;
        const p=view([Y,v*Z-u*X,u*Z+v*X]);
        if(!p||p[0]<-5||p[1]<-5||p[0]>w+5||p[1]>h+5){active=false;continue}
        if(!active)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);
        active=true;
      }
      c.globalAlpha=light*clamp(.66-.112*star.mag);
      c.strokeStyle=star.color;c.lineWidth=star.mag<1?1.25:.74;c.stroke();
    }
    c.restore();
  }
  function mountains(c,w,h,lens,az,day,city){
    const floor=lens.horizon;
    for(let i=0;i<3;i++){
      const ridge=x=>{
        const l=az*R+2*(x-w/2)/lens.f,seed=l+i*8;
        const shape=.55+.2*sin(seed*7)+.17*sin(seed*23)+.086*cos(seed*48)+.037*sin(seed*143)+.017*cos(seed*397);
        return floor(x)+h*(i*.044-.109*shape);
      };
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<w+2;x+=2)c.lineTo(x,ridge(x));
      c.lineTo(w,h);c.closePath();
      const g=c.createLinearGradient(0,0,0,h);
      const b=round((2-i)*14+24*day);
      g.addColorStop(0,'rgb('+b+','+(b+10)+','+(b+28)+')');
      g.addColorStop(1,'rgb('+round(b*.42)+','+round(b*.57+5)+','+round(b*.8+13)+')');
      c.fillStyle=g;c.fill();
      if(i===1){
        const rand=rng(201);
        for(let j=0;j<(city?380:29);j++){
          const x=w*rand(),y=ridge(x)+rand()*h*.026;
          if(y>h||y<0)continue;
          c.globalAlpha=(1-.88*day)*rand();
          dot(c,x,y,.5+rand()*.84,'#ffca86');
        }
        c.globalAlpha=1;
      }
    }
  }
  function streaks(api,w,h,t,limit){
    const {c,glow}=api,rand=rng(123);
    c.save();c.beginPath();c.rect(0,0,w,limit);c.clip();c.globalCompositeOperation='lighter';
    for(let i=0;i<38;i++){
      const delay=rand()*6,size=.14+.26*rand(),a=rand()*TAU,p=mod(t-delay,6)/.9;
      if(p>1)continue;
      const u=w*cos(a)*size,v=h*sin(a)*size,l=1.1+1.9*p;
      const x=.48*w+u*l,y=h*.28+v*l,n=clamp(p*4);
      const g=c.createLinearGradient(x-u*n,y-v*n,x,y);
      g.addColorStop(0,'#afd9fe00');g.addColorStop(1,'#ffefd9');
      c.globalAlpha=sin(p*PI);line(c,x-u*n,y-v*n,x,y,g,1.16);glow(x,y,7,'#9adaff',.84*sin(p*PI));
    }
    c.restore();
  }

  function skyLayer(api,w,h,c,scene,cam,overlay){
    const {T,glow}=api,{sky,rows,planets,nebula}=scene,{entries,info:a}=sky;
    const {angle,pitch,zoom,city,lines,trails,spot,clouds,labels}=cam;
    const {view,horizon}=lens(w,h,angle,pitch,zoom);
    const day=clamp((a.sunAlt+15)/19),night=clamp(1-(a.sunAlt+13)/12),faint=night*(city?.2:1);
    const sun=view(enu(a.sunAz,a.sunAlt)),moon=view(enu(a.moonAz,a.moonAlt));
    const top=round(4+day*29),blue=round(22+day*88),warm=round(51+day*149);
    const skyGradient=c.createLinearGradient(0,0,0,h);
    skyGradient.addColorStop(0,'rgb('+top+','+round(top*1.8)+','+blue+')');
    skyGradient.addColorStop(.63,'rgb('+round(top*1.8)+','+round(22+day*114)+','+warm+')');
    skyGradient.addColorStop(.95,'rgb('+round(60+day*145)+','+round(68+day*122)+','+round(94+day*102)+')');
    c.fillStyle=skyGradient;c.fillRect(0,0,w,h);
    if(faint>0)drawMilky(c,w,h,view,nebula,clouds,faint);
    const sunSet=clamp(1-abs(a.sunAlt+2)/15);
    if(sun&&sunSet>0)glow(sun[0],sun[1],w*.9,'#ff9c5f',sunSet*.87,c);
    if(city){
      const skyglow=c.createLinearGradient(0,0,0,h);
      skyglow.addColorStop(0,'#f5a4580f');skyglow.addColorStop(.55,'#ef91424f');skyglow.addColorStop(1,'#feb579b8');
      c.fillStyle=skyglow;c.fillRect(0,0,w,h);
    }
    const targets=[],guide=[],obs=[];
    if(lines){
      c.save();c.lineWidth=.85;c.strokeStyle='#91c9fc69';c.beginPath();
      for(const group of Astro.figures){
        let drawing=false;
        for(const id of group){
          const u=view(rows[id-1].v);if(!u){drawing=false;continue}
          if(drawing)c.lineTo(u[0],u[1]);else c.moveTo(u[0],u[1]);drawing=true;
        }
      }
      c.stroke();c.setLineDash([6,6]);c.strokeStyle='#ffd7929e';c.lineWidth=1.05;c.beginPath();
      let drawing=false;
      for(let i=0;i<=360;i+=2){
        const ra=atan2(ce*sin(i*R),cos(i*R))/R,dec=asin(se*sin(i*R))/R;
        const q=sky.project(sky.precess(ra,dec)),p=view(enu(q.az,q.alt));
        if(!p){drawing=false;continue}
        if(drawing)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);drawing=true;
      }
      c.stroke();c.restore();
    }
    if(trails>0&&night>0)starTrails(c,w,h,view,rows,api.state.place.lat,trails,night);
    function annotate(name,x,y,alt,az,col,rank,r=5){
      if(x<0||x>w||y<0||y>h||alt<0)return;
      const entry={name,x,y,alt,az,col,rank,r};targets.push(entry);guide.push(entry);
      obs.push([x,y,r+3,r+3]);
    }
    const u=clamp(min(w,h)/500,.72,1.36);
    for(const {v,mag,color,id} of rows){
      if(v[2]<0)continue;
      const alpha=clamp(1-(mag-3.1)*.18)*clamp(.4+v[2]*3)*clamp(night*1.08-(city?.26*max(0,mag-.5):0));
      if(alpha<.05)continue;
      const p=view(v);if(!p)continue;
      const [x,y]=p;if(x<0||x>w||y<0||y>h)continue;
      const r=u*(.38+1.45*Math.exp(-.41*mag));
      c.globalAlpha=alpha;
      if(mag<2.5)glow(x,y,r*6.5,color,.44*alpha,c);
      c.globalAlpha=alpha;
      if(mag<.95){
        line(c,x-3.9*r,y,x+3.9*r,y,color+'bb',.65);line(c,x,y-4.8*r,x,y+4.8*r,color+'bb',.65);
      }
      dot(c,x,y,r,color);if(mag<1.4)dot(c,x,y,.56*r,'#fff');
      const named=entries[id-1]?.name;
      if(named){
        const az=wrap(atan2(v[0],v[1])/R),alt=asin(v[2])/R;
        annotate(T(named,hygNames[id]||named),x,y,alt,az,'#dfedff',mag,r+1);
      }
    }
    c.globalAlpha=1;
    for(const b of planets){
      if(b.alt<0)continue;
      const pos=view(enu(b.az,b.alt));
      if(!pos)continue;
      const [x,y]=pos;
      if(x<0||x>w||y<0||y>h)continue;
      if(night>.1&&b.en!=='Neptune'&&b.en!=='Uranus'){
        glow(x,y,13*u,b.color,.65,c);dot(c,x,y,2.25*u,b.color);
      }
      if(labels||lines){
        ring(c,x,y,5*u,b.color,.96);
        annotate(T(b.zh,b.en),x,y,b.alt,b.az,b.color,-2);
      }
    }
    if(sun&&a.sunAlt>=0){
      const [x,y]=sun;glow(x,y,170*u,'#ffdf99',.88,c);glow(x,y,42*u,'#fff5c9',.78,c);
      dot(c,x,y,12*u,'#fffdef');annotate(T('太阳','Sun'),x,y,a.sunAlt,a.sunAz,'#fff0bf',-9,15*u);
    }
    if(moon&&a.moonAlt>=0){
      const [x,y]=moon,r=15*u,epsilon=.01;
      // Apply local field rotation at the projected Moon's position.
      const xp=view(enu(a.moonAz+epsilon,a.moonAlt));
      const roll=xp?atan2(xp[1]-y,xp[0]-x):0;
      glow(x,y,3.5*r,'#f8dabe',.45*a.lit,c);cameraMoon(c,x,y,r,a.lit,a.brightLimb+roll);
      annotate(T('月亮','Moon'),x,y,a.moonAlt,a.moonAz,'#ffdfb4',-8,r+3);
    }
    mountains(c,w,h,lens(w,h,angle,pitch,zoom),angle,day,city);
    c.save();
    let count=0;
    guide.sort((a,b)=>a.rank-b.rank);
    for(const {x,y,name,col,r} of guide){
      if(y>horizon(x)-h*.049)continue;
      const selected=spot===name;
      if(selected)ring(c,x,y,r+7,'#ffd18a',1.3);
      if(!labels&&!selected)continue;
      if(count>max(5,w/90)&&!selected)continue;
      c.font='12px '+sans;
      const width=(c.measureText(name).width+13)/2;
      for(const [a,b] of [[1,0],[0,-1],[-1,0],[0,1]]){
        const X=x+(r+width+6)*a,Y=y+(r+15)*b;
        if(X-width<6||X+width>w-6||Y<39||Y>h-43)continue;
        if(obs.some(([u,v,m,n])=>abs(u-X)<m+width&&abs(v-Y)<n+10))continue;
        obs.push([X,Y,width,10]);skyChip(c,name,X,Y,w,selected?'#ffce8b':col);count++;break;
      }
    }
    c.restore();
    if(overlay){
      const str=Chrono.local(scene.ms,api.state.place.zone);
      const name=str.iso+'  '+str.time;
      skyChip(c,name,overlay<0?81:w-81,23,w,'#e4f5ff');
    }
    return targets;
  }
  function gyro(api,setCam,button,status){
    const {signal,redraw,T}=api;
    let active=false,offset=null,timer=0;
    function disable(){active=false;offset=null;clearTimeout(timer);setButton(button,false);window.removeEventListener('deviceorientation',handle)}
    function handle(e){
      if(!active||e.beta==null||e.alpha==null||e.gamma==null)return;
      const a=e.alpha*R,b=e.beta*R,g=e.gamma*R;
      const x=-cos(a)*sin(g)-sin(a)*cos(g)*sin(b),y=-sin(a)*sin(g)+cos(a)*cos(g)*sin(b);
      const az=wrap(atan2(x,y)/R),el=asin(clamp(-cos(g)*cos(b),-1,1))/R;
      if(offset==null){
        clearTimeout(timer);offset=setCam()-az;
        text(status,T('相对方向模式，拖动可退出。','Relative orientation. Drag to exit.'));
      }
      setCam(wrap(az+offset),el);redraw();
    }
    signal.addEventListener('abort',disable,{once:true});
    button.onclick=async()=>{
      if(active){disable();text(status,'');return}
      try{
        const sensor=window.DeviceOrientationEvent;
        if(!sensor||!window.isSecureContext)throw Error();
        if(typeof sensor.requestPermission==='function'&&await sensor.requestPermission()!=='granted')throw Error();
        if(signal.aborted)return;
        active=true;setButton(button,true);
        text(status,T('请竖起手机，等待传感器。','Hold your phone upright.'));
        window.addEventListener('deviceorientation',handle,{signal});
        timer=setTimeout(()=>{if(offset==null){disable();text(status,T('没有方向读数。请拖动看星。','No sensor readings. Drag to look around.'))}},4500);
      }catch{disable();text(status,T('方向传感器不可用或未授权，请拖动看星。','Motion unavailable or denied. Drag to look around.'))}
    };
    return ()=>{if(active){disable();text(status,'')}};
  }
  Atlas.add('sky',api=>{
    const {T,canvas,c,state,panel,redraw,info,signal,earth,stars,glow}=api,$=get(panel);
    const p=state.place,rows=hyg(),clouds=nebulosity();
    const day=state.day,evening=state.plan.evening,maxTime=floor((day.end-day.start-1)/60000);
    const now=Date.now(),today=Chrono.local(now,p.zone).iso;
    let ms=evening,scene,reference,angle,pitch=24,zoom=1,city=false,lines=true,labels=true,meteors=false,compare=false,spot='',total=0,split=.5;
    let primary=[],secondary=[],shutter=null,startAngle,prevKey='',arrival=null;
    const cache=document.createElement('canvas'),ctx=cache.getContext('2d');
    panel.innerHTML=box('stamp','value')+slider('clock',T('当地时刻','Local time'),0,maxTime,0)+
      row(btn('night',T('当晚','Night')),btn('birth',T('出生时刻','Day one')),btn('today',T('对照今天','Compare')))+
      btn('fly',T('从太空降落  ↓','Descend from orbit  ↓'))+
      '<div data-id="compare" hidden>'+slider('split',T('左右对照','Drag to compare'),0,100,50)+box('same')+'</div>'+
      '<label>'+T('寻找天体','Find an object')+'<select data-id="object"></select></label>'+
      row(btn('lines',T('星座与黄道','Sky lines')),btn('tags',T('星名','Labels')))+
      row(btn('city',T('城市光害','City glow')),btn('meteor',T('流星雨','Meteors')))+
      row(btn('long',T('按住快门','Hold shutter')),btn('sensor',T('陀螺仪','Gyroscope')))+
      slider('expose',T('星轨 · 分钟','Trails · min'),0,120,0)+
      box('motion')+row(btn('reset',T('视角归位','Reset view')),btn('png',T('保存星空','Save PNG')))+
      box('help')+note(T('可拖动环视，滚轮缩放。亮星按星表投影。星座线与虚拟地景、银河亮度、流星为示意。日月放大，行星圈仅表示位置。','Drag to look around. Scroll to zoom. Star positions from catalogues. Lines, landscape, Milky Way intensity and meteors illustrative. Sun and Moon enlarged. Planet rings mark positions only.'))+
      note(T('对照图含日期和时间，导出前请复核。','Compare images include dates and times. Check before sharing.'))+
      note('<a href="https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT" target="_blank" rel="noopener noreferrer">HYG 4.0 · David Nash / Astronexus</a> · '+T('8,920 条节选，重排并量化','8,920 records, reordered and quantized')+' · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0 ↗</a>');
    const updateCam=gyro(api,(a,b)=>{if(a==null)return angle;angle=a;pitch=clamp(b,0,88)},$('sensor'),$('motion'));
    function frame(t){
      const sky=Astro.snapshot(t,p),stars=catalogueAt(rows,t,p,sky),other=apparent(t,sky),bodies=[];
      for(const {id,v} of stars.slice(0,300)){
        const n=sky.entries[id-1].name;
        if(n)bodies.push({name:T(n,hygNames[id]||n),alt:asin(v[2])/R,az:wrap(atan2(v[0],v[1])/R)});
      }
      const a=sky.info;
      bodies.push({name:T('月亮','Moon'),alt:a.moonAlt,az:a.moonAz},{name:T('太阳','Sun'),alt:a.sunAlt,az:a.sunAz});
      for(const b of other)bodies.push({name:T(b.zh,b.en),az:b.az,alt:b.alt});
      return {ms:t,sky,rows:stars,planets:other,nebula:galacticBand(sky),bodies};
    }
    function focus(obj){
      if(!obj)return;
      spot=obj.name;angle=obj.az;pitch=clamp(obj.alt,8,86);updateCam();arrival=null;
      $('object').value=obj.name;redraw();
    }
    function change(t){
      ms=clamp(t,day.start,day.end-1);arrival=null;
      scene=frame(ms);
      const when=Chrono.local(ms,p.zone);
      text($('stamp'),when.time+' · '+when.utc);
      $('clock').value=floor((ms-day.start)/60000);
      const sel=$('object');sel.replaceChildren(new Option(T('在地平线上方','Above horizon'),''));
      for(const b of scene.bodies.filter(b=>b.alt>0))sel.add(new Option(b.name+'   '+round(b.alt)+'°',b.name));
      if(!scene.bodies.some(b=>b.name===spot&&b.alt>0))spot='';
      sel.value=spot;
      if(compare){
        const hits=Chrono.resolve(today,when.time,p.zone);
        reference=frame(hits[0]??now);
        text($('same'),!hits.length?T('今天跳过了这一时刻，右边使用当前时刻。','This clock time is skipped today. Right panel shows now.'):
          hits.length>1?T('今天的同一钟点出现两次，右边为首次。','Repeated clock time today. Right panel uses the first occurrence.'):
          T('左边为那一天，右边为今天的同一当地钟点。','Left is day one. Right is today at the same local time.'));
      }
      text($('help'),(scene.sky.info.sunAlt>-12?T('天光较强，实际观星可能受限。','Daylight may hide stars. '):'')+T('浅蓝为星座连线，金色虚线为黄道。','Blue lines trace asterisms. Gold dashes mark the ecliptic.'));
    }
    change(ms);
    const beacon=scene.bodies.filter(b=>b.alt>12&&b.alt<52)[0]||scene.bodies.find(b=>b.alt>0);
    angle=startAngle=beacon?.az??180;
    function flip(id,set){
      setButton($(id),set);
    }
    const reset=()=>{updateCam();spot='';$('object').value='';pitch=24;angle=startAngle;zoom=1;arrival=null};
    $('reset').onclick=reset;
    $('fly').onclick=()=>{
      if(arrival==null){reset();arrival=0;api.play(true)}
      else arrival=null;
      redraw();
    };
    $('object').onchange=()=>{const v=$('object').value;if(!v)spot='';else focus(scene.bodies.find(b=>b.name===v))};
    $('clock').oninput=()=>change(day.start+Number($('clock').value)*60000);
    $('night').onclick=()=>{reset();change(evening)};
    $('birth').textContent=state.birth==null?T('演示时刻','Demo time'):T('出生时刻','Birth time');
    $('birth').onclick=()=>change(state.birth??state.plan.origin);
    $('today').onclick=()=>{compare=!compare;$('compare').hidden=!compare;flip('today',compare);change(ms)};
    $('split').oninput=()=>{split=Number($('split').value)/100};
    $('city').onclick=()=>flip('city',city=!city);$('lines').onclick=()=>flip('lines',lines=!lines);
    $('tags').onclick=()=>flip('tags',labels=!labels);
    $('meteor').onclick=()=>{flip('meteor',meteors=!meteors);if(meteors&&!api.playing())api.play(true)};
    flip('lines',lines);flip('tags',labels);
    const release=()=>{shutter=null;flip('long',false)};
    $('long').onpointerdown=e=>{e.preventDefault();$('long').setPointerCapture(e.pointerId);shutter=performance.now();flip('long',true);if(!api.playing())api.play(true)};
    $('long').onlostpointercapture=release;
    $('long').onclick=e=>{if(e.detail===0){total=total?0:60;$('expose').value=total}};
    $('expose').oninput=()=>{total=Number($('expose').value)};
    $('png').onclick=()=>canvas.toBlob(b=>{if(b&&!signal.aborted)api.download(b,'hello-earth-night.png')});
    pointer(api,(dx,dy,x)=>{
      updateCam();arrival=null;
      if(compare&&abs(x-dx-canvas.clientWidth*split)<17){
        split=clamp(x/canvas.clientWidth);$('split').value=round(split*100);return;
      }
      const scale=110/max(200,canvas.clientWidth)/zoom;
      angle=wrap(angle-dx*scale);pitch=clamp(pitch+dy*scale,0,88);
      spot='';$('object').value='';
    },(x,y)=>{
      const hits=compare&&x>canvas.clientWidth*split?secondary:primary;
      let found,d=23;
      for(const o of hits){
        const k=hypot(x-o.x,y-o.y);if(k<d){found=o;d=k}
      }
      if(found){
        if(hits===secondary){
          spot='';angle=found.az;pitch=clamp(found.alt,8,86);updateCam();$('object').value='';
        }else focus(found);
      }
    });
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),.81,2.4);redraw()},{passive:false,signal});
    canvas.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
      e.preventDefault();updateCam();
      angle=wrap(angle+(e.key==='ArrowLeft'?-6:e.key==='ArrowRight'?6:0));
      pitch=clamp(pitch+(e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0),0,88);
      zoom=clamp(zoom+(e.key==='+'?.1:e.key==='-'?-.1:0),.81,2.4);redraw();
    },{signal});
    return {draw({w,h,t,dpr,dt}){
      if(shutter!=null){
        total=clamp(round((performance.now()-shutter)/35),1,120);
        $('expose').value=total;if(total>=120)release();
      }
      const key=[w,h,dpr,ms,angle,pitch,zoom,city,lines,labels,total,spot,compare,split].join('|');
      if(key!==prevKey){
        if(cache.width!==canvas.width||cache.height!==canvas.height){cache.width=canvas.width;cache.height=canvas.height}
        ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
        const camera={angle,pitch,zoom,city,lines,labels,trails:total,spot,clouds};
        if(compare){
          ctx.save();ctx.beginPath();ctx.rect(0,0,w*split,h);ctx.clip();
          primary=skyLayer(api,w,h,ctx,scene,camera,-1);ctx.restore();
          ctx.save();ctx.beginPath();ctx.rect(w*split,0,w*(1-split),h);ctx.clip();
          secondary=skyLayer(api,w,h,ctx,reference,camera,1);ctx.restore();
          line(ctx,w*split,0,w*split,h,'#fffbc9b8',1.3);
          ring(ctx,w*split,h*.52,14,'#fffbc9b8',1);dot(ctx,w*split,h*.52,11,'#131d27ca');
          title(ctx,'↔',w*split,h*.52,12,'#ffdaa1');
        }else primary=skyLayer(api,w,h,ctx,scene,camera,0);
        const lang=T(['北','东北','东','东南','南','西南','西','西北'],['N','NE','E','SE','S','SW','W','NW']);
        const span=min(15,w/26),y=h-27;
        for(let i=-11;i<=11;i++){
          const x=w/2+i*span;
          line(ctx,x,y-4,x,y+(i%5?0:5),'#c4dded7d',.86);
        }
        skyChip(ctx,lang[round(angle/45)%8]+'  '+(round(angle)%360)+'°',w/2,y,w,'#ffcf8b');
        prevKey=key;
      }
      text($('fly'),arrival==null?T('从太空降落  ↓','Descend from orbit  ↓'):T('跳过降落','Skip descent'));
      if(arrival!=null){
        const amount=clamp(arrival/4.4),v=amount*amount*(3-2*amount),cx=w/2,cy=h/2;
        const radius=min(w,h)*.32*Math.exp(3.35*v);
        stars(w,h);
        earth(cx,cy,radius,{lat:p.lat,lon:p.lon,ms,res:852});
        glow(cx,cy,26,'#ffb654',.94);
        ring(c,cx,cy,9+20*mod(2*v,1),'#ffe7c6',1);
        dot(c,cx,cy,3,'#fff7e2');
        const k=clamp((v-.35)/.64);
        c.save();
        c.globalAlpha=k*k*(3-2*k);
        c.translate(cx,cy);c.scale(.77+.23*k,.77+.23*k);
        c.drawImage(cache,-cx,-cy,w,h);
        c.restore();
        arrival+=dt;
        if(arrival>=4.4)arrival=null;
      }else c.drawImage(cache,0,0,w,h);
      if(meteors&&arrival==null)streaks(api,w,h,t,h*.64);
      const target=scene.bodies.find(o=>o.name===spot);
      info((target?target.name+'   ·   ':'')+T('方位 ','Az ')+(target?.az??angle).toFixed(1)+'°   ·   '+T('仰角 ','Alt ')+(target?.alt??pitch).toFixed(1)+'°   ·   '+
        (total?T('星轨 ','Trails ')+total+' min':T('太阳 ','Sun ')+scene.sky.info.sunAlt.toFixed(1)+'°'));
    },destroy(){cache.width=cache.height=1}};
  });
  return Object.freeze(exports);
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Skies;
