// Orthographic inverse mapping on the unit sphere. Cache the ray hits while the Sun moves.
const Orb=(()=>{
  const rad=Math.PI/180, {sin,cos,asin,atan2,sqrt,min,max}=Math;
  const cv=document.querySelector('#world'), pin=document.querySelector('#locator');
  const W=3000,H=1500;
  let day,night,lat,lon,site,sun,drag,start,raf,timer,cache;
  async function pixels(src){
    const im=new Image();im.src=src;await im.decode();
    const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;
    const tc=tmp.getContext('2d');tc.drawImage(im,0,0,W,H);
    return tc.getImageData(0,0,W,H).data;
  }
  const ready=Promise.all([pixels('data:image/jpeg;base64,{{DAY}}'),pixels('data:image/png;base64,{{NIGHT}}')]).then(a=>{[day,night]=a;render(false)});
  function place(){lat=min(74,max(-74,site.lat-6))*rad;lon=(site.lon+9)*rad}
  function update(loc,info,reset=false,quick=false){
    site=loc;if(reset||lat===undefined)place();
    const a=info.sunAz*rad,h=info.sunAlt*rad,p=site.lat*rad;
    const e=sin(a)*cos(h),n=cos(a)*cos(h),u=sin(h);
    sun={dec:asin(min(1,max(-1,sin(p)*u+cos(p)*n))),lng:site.lon*rad+atan2(e,cos(p)*u-sin(p)*n)};
    if(quick){cancelAnimationFrame(raf);clearTimeout(timer);render(true);timer=setTimeout(()=>render(false),180)}
    else schedule(false);
  }
  function schedule(quick=true){
    cancelAnimationFrame(raf);clearTimeout(timer);
    raf=requestAnimationFrame(()=>render(quick));
    if(quick)timer=setTimeout(()=>render(false),180);
  }
  function geometry(N,phi0,lam0){
    const R=N/2,S=sin(phi0),C=cos(phi0),k=W/(2*Math.PI);
    const map=new Uint32Array(N*N),depth=new Float32Array(N*N),haze=new Float32Array(N*N);
    const rows=[];
    for(let row=0;row<N;row++){
      const y=(R-row-.5)/R,yy=y*y,w=sqrt(1-yy);
      const lo=max(0,Math.ceil(R-w*R-.5)),hi=R+w*R-.5;
      rows.push({y,lo,hi});
      for(let j=lo;j<hi;j++){
        const i=row*N+j,x=(j+.5-R)/R,z=sqrt(max(0,1-x*x-yy));
        const phi=asin(min(1,max(-1,y*C+S*z))),lambda=atan2(x,z*C-y*S)+lam0;
        const ix=((Math.floor(k*lambda+W/2)%W)+W)%W,iy=min(H-1,max(0,Math.floor(H/2-phi*k)));
        map[i]=4*(ix+iy*W);depth[i]=z;haze[i]=(1-z)**2.6;
      }
    }
    return {map,depth,haze,rows,N,phi0,lam0};
  }
  function paint(target,N,phi0,lam0,interactive,source=sun,lights=1){
    if(target.width!==N)target.width=target.height=N;
    const ctx=target.getContext('2d'),R=N/2;
    const img=ctx.createImageData(N,N),out=img.data,S=sin(phi0),C=cos(phi0);
    const dx=source.lng-lam0,sx=cos(source.dec)*sin(dx),sy=sin(source.dec)*C-S*cos(source.dec)*cos(dx);
    const sz=S*sin(source.dec)+C*cos(source.dec)*cos(dx),half=1/sqrt(2+2*sz+.00001);
    const grid=(cache?.N===N&&cache.phi0===phi0&&cache.lam0===lam0)?cache:geometry(N,phi0,lam0);
    if(interactive)cache=grid;
    const {map,depth,haze,rows}=grid;
    for(let row=0;row<N;row++){
      const {y,lo,hi}=rows[row],v=y*sy;
      for(let j=lo;j<hi;j++){
        const i=row*N+j,u=map[i],z=depth[i],x=(j+.5-R)/R;
        const dot=x*sx+v+z*sz;
        let f=min(1,max(0,(dot+.16)*3.64));
        const dim=f*f*(3-2*f),illum=.065+dim*(.50+.63*sqrt(max(0,dot)));
        const glow=lights*night[u]*(1-dim),air=haze[i],edge=air*air*air*air*air,light=.25+.87*dim;
        const dawn=dim*(1-dim),alba=day[u];
        let shine=0;
        if(day[u+2]>alba*1.55&&dot>0){
          let r=max(0,(dot+z)*half);r*=r;r*=r;r*=r;r*=r;r*=r;shine=r*r*85;
        }
        const q=4*i;
        out[q]=alba*illum+glow*1.8+shine+2+light*(air*40+edge*148)+dawn*104;
        out[q+1]=day[u+1]*illum+glow*1.13+shine*.93+6+light*(air*116+edge*119)+dawn*33;
        out[q+2]=day[u+2]*illum+glow*.47+shine*.75+15+light*(air*185+edge*100);
        out[q+3]=min(255,z*z*R*200);
      }
    }
    ctx.putImageData(img,0,0);
    if(interactive)cv.parentElement.style.setProperty('--rim',atan2(sx,sy)+'rad');
    const dl=site.lon*rad-lam0,p=site.lat*rad;
    return {px:cos(p)*sin(dl),py:sin(p)*C-S*cos(p)*cos(dl),visible:sin(p)*S+C*cos(p)*cos(dl)>.04};
  }
  function render(quick){
    if(!site||!day)return;
    const N=quick?(drag!=null?354:Math.min(552,Math.round(cv.clientWidth*1.23))):
      min(1170,Math.round(cv.clientWidth*max(1.8,window.devicePixelRatio||1)));
    if(N<1)return;
    const {px,py,visible}=paint(cv,N,lat,lon,true);
    pin.hidden=!visible;pin.style.top=((1-py)*50)+'%';pin.style.left=((1+px)*50)+'%';
    pin.classList.toggle('leftward',px>.24);
    pin.classList.toggle('low',py>.7);
  }
  // Cards always use a fresh view, independent of a pending frame or a freely rotated camera.
  function portrait(canvas,hide,solar){
    return paint(canvas,canvas.width,hide?12*rad:min(74,max(-74,site.lat-6))*rad,hide?100*rad:(site.lon+9)*rad,false,{dec:solar.dec*rad,lng:solar.lon*rad});
  }
  const takeOver=()=>cv.dispatchEvent(new Event('takeover'));
  cv.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    takeOver();cv.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,lon,lat];drag=e.pointerId;
  });
  cv.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag)return;
    const k=3/cv.clientWidth;
    lon=(start[2]-(e.clientX-start[0])*k)%(2*Math.PI);
    lat=max(-1.56,min(1.56,start[3]+(e.clientY-start[1])*k));schedule();
  });
  cv.addEventListener('lostpointercapture',()=>{drag=undefined;schedule(false)});
  cv.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();takeOver();
    lon+=e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0;
    lat=max(-1.56,min(1.56,lat+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0)));schedule();
  });
  function reset(){place();schedule(false)}
  cv.addEventListener('dblclick',reset);
  document.querySelector('#reset').onclick=()=>{takeOver();reset()};
  addEventListener('resize',()=>schedule());
  function sphere(target,size,latitude,longitude,ms,lights=1){
    const solar=Chrono.sun(ms,{lat:0,lon:0});
    return paint(target,size,latitude*rad,longitude*rad,false,
      {dec:solar.dec*rad,lng:solar.lon*rad},lights);
  }
  return {update,reset,ready,portrait,sphere,textures:()=>({day,night,width:W,height:H})};
})();
