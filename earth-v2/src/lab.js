// The observatory's laboratory. Distinguish solved rays, idealized models and invented worlds.
(() => {
  'use strict';
  const {abs,cos,sin,asin,atan2,atan,sqrt,hypot,min,max,exp,PI,round,floor}=Math;
  const tau=2*PI, deg=PI/180, clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  function random(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  }
  function buffer(w,h=w){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas.getContext('2d');
  }
  function dot(c,x,y,r,fill){
    if(r<=0)return;
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function stroke(c,x,y,r,fill,width=1){
    if(r<=0)return;
    c.strokeStyle=fill;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
  }
  function radial(c,x,y,r,stops){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([offset,color])=>g.addColorStop(offset,color));return g;
  }
  function grad(c,x1,y1,x2,y2,stops){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    stops.forEach(([offset,color])=>g.addColorStop(offset,color));return g;
  }
  function caption(c,x,y,label,size=12,fill='#c3d8e8',align='center'){
    c.save();c.font=size+'px ui-monospace,Consolas,monospace,sans-serif';
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;
    c.shadowBlur=4;c.shadowColor='#000';c.fillText(label,x,y);c.restore();
  }
  function ui(api){
    const {panel}=api;
    const el=(type,cls,txt,parent=panel)=>{
      const n=document.createElement(type);
      if(cls)n.className=cls;
      if(txt!=null)n.textContent=txt;
      parent.append(n);return n;
    };
    const btn=(name,fn,cls='',parent=panel)=>{
      const elb=el('button',cls,name,parent);elb.type='button';elb.onclick=fn;return elb;
    };
    const slider=(label,a,b,step,initial,change,format=String)=>{
      const l=el('label'),wrap=el('span',null,label,l),o=el('span',null,'',wrap),input=el('input',null,null,l);
      o.style.cssText='color:#ffda9e;margin-left:.6em;font-variant-numeric:tabular-nums';
      Object.assign(input,{type:'range',min:a,max:b,step,value:initial});
      input.setAttribute('aria-label',label);
      const update=()=>{o.textContent=format(+input.value);input.setAttribute('aria-valuetext',o.textContent)};
      update();input.oninput=()=>{update();change(+input.value)};
      return {label:l,input,set(v){input.value=v;update()}};
    };
    const group=(tabs,selected,choose)=>{
      const row=el('div','row');
      const mark=idx=>Array.from(row.children).forEach((b,i)=>b.setAttribute('aria-pressed',idx===i));
      tabs.forEach((name,i)=>btn(name,()=>{mark(i);choose(i)},'',row));
      mark(selected);return mark;
    };
    const toggle=(name,on,choose,parent=panel)=>{
      const button=btn(name,()=>{on=!on;button.setAttribute('aria-pressed',on);choose(on)},'',parent);
      button.setAttribute('aria-pressed',on);return button;
    };
    const note=txt=>el('div','note',txt);
    return {el,btn,slider,group,toggle,note};
  }
  function drag(api,down,move,up){
    const {canvas,signal,redraw}=api;
    let start;
    function coords(e){
      const {x,y}=canvas.getBoundingClientRect();
      return [e.clientX-x,e.clientY-y];
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      const [x,y]=coords(e);
      canvas.setPointerCapture(e.pointerId);start={x,y,id:e.pointerId,at:performance.now()};
      down?.(x,y);redraw();
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==start?.id)return;
      const [x,y]=coords(e);
      move?.(x-start.x,y-start.y,x,y);redraw();
    },{signal});
    canvas.addEventListener('pointerup',e=>{
      if(e.pointerId!==start?.id)return;
      const [x,y]=coords(e);
      up?.(x,y,performance.now()-start.at);start=null;redraw();
    },{signal});
    canvas.addEventListener('lostpointercapture',()=>{if(start){start=null;up?.(null);redraw()}},{signal});
  }

  // Schwarzschild null rays in units of GM/c². The observer is at infinity.
  // Each ray is planar. Its intersections with the disk are π radians apart.
  const critical=sqrt(27), rayStep=PI/192, rayLength=3*192+1;
  function ray(b,arr,offset=0,step=rayStep,count=rayLength){
    if(b<=0)return 0;
    let u=0,v=1/b;
    for(let i=1;i<count;i++){
      // Fourth-order Runge–Kutta on u''=3u²-u, u=GM/(r c²).
      const a=u*(3*u-1);
      const u2=u+step*v*.5,v2=v+step*a*.5,a2=u2*(3*u2-1);
      const u3=u+step*v2*.5,v3=v+step*a2*.5,a3=u3*(3*u3-1);
      const u4=u+step*v3,v4=v+step*a3,a4=u4*(3*u4-1);
      const prev=u;u+=step*(v+2*v2+2*v3+v4)/6;
      v+=step*(a+2*a2+2*a3+a4)/6;
      if(u<=0)return (i-1+prev/(prev-u))*step;
      if(u>=.5)return 0;
      arr[offset+i]=u;
    }
    return 0;
  }
  function diskMap(width){
    const height=round(width*.58), scale=width/9.6, n=width*height;
    const count=2440, inv=64, sine=sin(deg*9), cosine=cos(deg*9);
    const paths=new Float32Array(count*rayLength), deflect=new Float32Array(count);
    for(let i=1;i<count;i++){
      const angle=ray(i/inv,paths,i*rayLength);
      deflect[i]=angle?angle-PI:0;
    }
    const size=floor(n*.53);
    const ids=new Uint32Array(size), temp=new Float32Array(size), speed=new Float32Array(size),
      phase=new Float32Array(size), noise=new Float32Array(size), blue=new Float32Array(size);
    const surface=buffer(width,height),img=surface.createImageData(width,height),pixels=img.data;
    const seed=random(2524),grains=new Float32Array(8192);
    for(let i=0;i<grains.length;i++)grains[i]=seed();
    let hits=0;
    for(let j=0;j<height;j++){
      const y=(height/2-j-.5)/scale;
      for(let i=0;i<width;i++){
        const x=(i+.5-width/2)/scale,rr=sqrt(x*x+y*y),b=critical*rr,ix=round(b*inv);
        const id=(j*width+i)*4,d=deflect[ix];
        // Map a lensed distant field onto the celestial sphere.
        if(rr>1){
          const a=atan2(y,x),gx=floor(860*sin(d)*cos(a)),gy=floor(860*sin(d)*sin(a));
          const g=grains[(Math.imul(gx,737)+Math.imul(gy,3389)^Math.imul(gy*gx,1543))&8191];
          const s=(g>.996?(g-.996)*23600:0)+seed()*3;
          const halo=15*exp(-abs(rr-1)*5)+100*exp(-abs(rr-1)*100);
          pixels[id]=s+halo;pixels[id+1]=s*.97+halo*.58;pixels[id+2]=s*1.2+halo*.26;
        }
        pixels[id+3]=255;
        const alpha=atan2(sine,-cosine*y/rr);
        const k=alpha/rayStep,m=floor(k),frac=k-m;
        for(let order=0;order<3;order++){
          const off=ix*rayLength+m+192*order;
          if(!paths[off+1]||!paths[off])break;
          const u=mix(paths[off],paths[off+1],frac), r=1/u;
          if(r<6||r>24||hits>=size)continue;
          const phi=alpha+order*PI;
          const az=atan2(sine*y/rr*sin(phi)-cosine*cos(phi),x/rr*sin(phi));
          const omega=u*sqrt(u);
          const shift=sqrt(1-3*u)/(1+x*critical*cosine*omega);
          const edge=ease((r-6)*1.7)*ease((24-r)/8);
          const band=.83+.34*sin(r*18+.4*sin(r*7))+.22*sin(r*4.8);
          ids[hits]=id;
          temp[hits]=edge*shift**2.6*(7/r)**1.4*band*(order?1.75:1.47);
          phase[hits]=az*513+sin(r*.8)*193.9;
          speed[hits]=omega*8600;
          noise[hits]=r*137;
          blue[hits]=clamp(shift-.95)*.8;
          hits++;
          break;
        }
      }
    }
    // Periodic, anisotropic turbulence. The narrow annuli shear with Ω∝r^−3/2.
    const heat=new Uint8ClampedArray(2048*3),wave=new Float32Array(4096);
    for(let i=0;i<2048;i++){
      const f=i/280;
      heat[3*i]=255*(1-exp(-2.3*f));
      heat[3*i+1]=255*(1-exp(-1.1*f))**1.2;
      heat[3*i+2]=247*(1-exp(-.67*f))**1.8;
    }
    for(let i=0;i<wave.length;i++)wave[i]=.8+.25*sin(i*tau/4096*11)+.18*sin(i*tau/4096*43)+.05*sin(i*tau/4096*173)+.13*seed();
    function animate(t){
      for(let j=0;j<hits;j++){
        const id=ids[j],a=phase[j]+speed[j]*t,p=noise[j];
        const f=wave[(a+p)&4095]*wave[(a*.43-p*.11)&4095]+.16+grains[(a*1.3+p*13)&8191]*.5;
        const k=3*min(2047,f*temp[j]*310|0);
        pixels[id]=heat[k];pixels[id+1]=heat[k+1];pixels[id+2]=heat[k+2]+heat[k]*blue[j];
      }
      surface.putImageData(img,0,0);
      return surface.canvas;
    }
    return {animate,hits};
  }
  function hole(api){
    const {c,canvas,T,info,stars,glow}=api,{btn,slider,note,el}=ui(api);
    let mass=12,distance=55,roll=-.14,dive=null,clock=0,lastAngle;
    const texture=diskMap(canvas.clientWidth<550?722:1060);
    const radius=el('div','value');
    slider(T('质量','Mass'),4,40,1,mass,v=>mass=v,v=>v+' M☉');
    slider(T('观测距离','Distance'),25,150,1,distance,v=>distance=v,v=>v+' AU');
    const rotate=slider(T('取景旋转','Roll'),-180,180,1,-8,v=>roll=v*deg,v=>v+'°');
    const diveButton=btn(T('穿越阴影','Into the shadow'),()=>{
      if(dive!=null){api.open('home');return}
      dive=0;diveButton.textContent=T('立即回家','Return now');api.play(true);
    },'accent');
    note(T('拖动旋转视野。光线沿非旋转黑洞的时空追迹，吸积盘采用示意色与加速时间。穿越为虚构转场。','Drag to roll. Rays traced in Schwarzschild spacetime. Disk color and time are illustrative. The plunge is fiction.'));
    drag(api,()=>lastAngle=roll,(dx,dy)=>{
      roll=((lastAngle+dx*.009+PI)%tau+tau)%tau-PI;rotate.set(round(roll/deg));
    });
    const number=v=>T('视界半径约 ','Horizon ≈ ')+v+' km';
    return {draw({w,h,dt}){
      const t=dive==null?0:(dive+=dt);
      if(t>=3.85){queueMicrotask(()=>{if(!api.signal.aborted)api.open('home')});return}
      clock+=dt*(12/mass);
      const a=w*.5,b=h*.5;
      const zoom=clamp(mass/12*55/distance,.09,4.8)*(1+22*(t/3.8)**3);
      const radiusPx=min(w*.108,h*.171)*zoom;
      const title=number((mass*2.95325).toFixed(1));
      if(radius.textContent!==title)radius.textContent=title;
      stars(w,h);
      c.save();c.translate(a,b);c.rotate(roll+.18*t*t);
      const r=radiusPx;
      const disk=texture.animate(clock),width=9.6*r,height=width*disk.height/disk.width;
      dot(c,0,0,2.35*r,radial(c,0,0,2.35*r,[[0,'#000'],[.445,'#000'],[1,'#0000']]));
      c.globalCompositeOperation='lighter';
      glow(-r*1.6,0,r*1.82,'#ee6331',.28);
      glow(r*1.6,0,r*1.72,'#a4391c',.19);
      c.globalCompositeOperation='source-over';
      dot(c,0,0,r*.998,'#000');
      c.globalCompositeOperation='lighter';
      c.drawImage(disk,-width/2,-height/2,width,height);
      stroke(c,0,0,r,'#ffe6ce98',max(.65,min(3,r*.008)));
      c.save();c.scale(1,.09);
      glow(-1.52*r,0,r*1.63,'#ff9c51',.27);
      glow(1.49*r,0,r*1.47,'#ff8651',.14);
      c.restore();
      c.restore();
      if(t>1.5){c.fillStyle='rgba(0,0,0,'+ease((t-1.5)/1.7)+')';c.fillRect(0,0,w,h)}
      info(T('引力透镜  ·  远场角直径 ≈ ','Lensing  ·  Angular diameter ≈ ')+(2*critical*mass*1.476625/(distance*149597870.7)/deg*3600).toFixed(4)+'″');
    }};
  }

  // Conduct the massive particles separately from the much larger tracer field.
  const soft2=.067**2;
  function advance(nodes,h){
    for(let i=0;i<nodes.length;i++){
      const a=nodes[i];
      for(let j=i+1;j<nodes.length;j++){
        const b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,r2=dx*dx+dy*dy;
        if(r2<.016**2){
          const sum=a.mu+b.mu;
          for(const key of ['x','y','vx','vy'])a[key]=mix(a[key],b[key],b.mu/sum);
          a.mu=sum;nodes.splice(j--,1);continue;
        }
        const force=h/((r2+soft2)*sqrt(r2+soft2));
        a.vx+=dx*force*b.mu;a.vy+=dy*force*b.mu;
        b.vx-=dx*force*a.mu;b.vy-=dy*force*a.mu;
      }
    }
    for(const node of nodes){node.x+=node.vx*h;node.y+=node.vy*h}
  }
  function galaxy(api){
    const {T,c,canvas,stars,info,glow}=api,{btn,el,note,slider,group}=ui(api);
    let field,tilt=.67,run=1,mass=1,particles,seed=random(408),view,aim;
    const nodes=[],bursts=[];
    const cap=canvas.clientWidth<590?24576:65536,maxCount=196608;
    const posX=new Float32Array(maxCount),posY=new Float32Array(maxCount);
    const velX=new Float32Array(maxCount),velY=new Float32Array(maxCount);
    const rgb=new Uint8ClampedArray(maxCount*3),height=new Float32Array(maxCount);
    let merging=false;
    function populate(center,start,end,scale,armCount,dir,warm){
      for(let i=start;i<end;i++){
        const t=seed(),r=scale*(.009+.487*t**1.24),scatter=(seed()+seed()+seed()-1.5);
        const angle=dir*(-t*4.36+floor(seed()*armCount)*tau/armCount+scatter*(.17+.34*t))+(seed()<.25?seed()*tau:0);
        const v=dir*r*sqrt(center.mu/((r*r+soft2)**1.5));
        height[i]=.008*(seed()+seed()+seed()-1.5)*(2-t);
        posX[i]=center.x+r*cos(angle);posY[i]=center.y+r*sin(angle);
        velX[i]=center.vx-v*sin(angle);velY[i]=center.vy+v*cos(angle);
        const q=seed(),l=(.09+q**10*1.8)*(.55+seed())*(.65+1.33*t);
        const gold=t<.28||seed()<.16||warm&&seed()<.65,rose=seed()<.14;
        rgb[3*i]=l*(gold?228:rose?207:106);
        rgb[3*i+1]=l*(gold?145:rose?88:158);
        rgb[3*i+2]=l*(gold?70:rose?151:230);
      }
    }
    function reset(encounter=false,count=particles||cap){
      particles=count;nodes.length=bursts.length=0;merging=encounter;seed=random(1961);
      if(!encounter){
        nodes.push({x:0,y:0,vx:0,vy:0,mu:.00197});
        populate(nodes[0],0,count,1,3,1,false);
      }else{
        nodes.push({x:-.222,y:.110,vx:.047,vy:-.009,mu:.002},{x:.278,y:-.1375,vx:-.05875,vy:.01125,mu:.0016});
        populate(nodes[0],0,count*.55|0,.65,3,1,false);
        populate(nodes[1],count*.55|0,count,.51,2,-1,true);
      }
    }
    reset();
    function explode(x,y){
      if(bursts.length>=6)bursts.shift();
      bursts.push({x,y,t:0});aim=null;
      const k=nodes.findIndex(o=>hypot(o.x-x,o.y-y)<.028);
      if(k>=0)nodes.splice(k,1);
      for(let i=0;i<particles;i++){
        const dx=posX[i]-x,dy=posY[i]-y,d=dx*dx+dy*dy;
        if(d<.038){
          const f=.013/(d+.002);
          velX[i]+=f*dx;velY[i]+=f*dy;
        }
      }
    }
    function step(dt){
      advance(nodes,dt);
      for(let j=bursts.length-1;j>=0;j--){
        if((bursts[j].t+=dt)>1.95)bursts.splice(j,1);
      }
      for(const p of nodes){
        const strength=p.mu*dt;
        for(let i=0;i<particles;i++){
          const dx=p.x-posX[i],dy=p.y-posY[i],d=dx*dx+dy*dy+soft2;
          const f=strength/(d*sqrt(d));
          velX[i]+=dx*f;velY[i]+=dy*f;
        }
      }
      for(let i=0;i<particles;i++){
        posX[i]+=velX[i]*dt;posY[i]+=velY[i]*dt;
      }
    }
    function screen(x,y){
      const u=x*view.s,v=y*view.s*tilt;
      return [view.x+u*.94868+v*.31623,view.y+v*.94868-u*.31623];
    }
    function local(x,y){
      const u=(x-view.x)/view.s,v=(y-view.y)/view.s;
      return {x:u*.94868-v*.31623,y:(u*.31623+v*.94868)/tilt};
    }
    function push(x,y,dx,dy,seconds){
      if(nodes.length>=10)nodes.splice(1,1);
      nodes.push({x,y,vx:clamp(dx*.68,-.32,.32),vy:clamp(dy*.68,-.32,.32),mu:.00017*mass*(1+min(5,seconds))});
    }
    let lastTap;
    drag(api,(x,y)=>{
      if(!view)return;
      const point=local(x,y);
      aim={...point,to:point,time:performance.now()};
    },(dx,dy,x,y)=>{if(aim)aim.to=local(x,y)},(x,y,ms)=>{
      if(!aim||x==null){aim=null;return}
      const dest=local(x,y),now=performance.now();
      if(lastTap&&now-lastTap.time<420&&hypot(x-lastTap.x,y-lastTap.y)<18){
        explode(dest.x,dest.y);lastTap=null;
      }else{
        push(aim.x,aim.y,dest.x-aim.x,dest.y-aim.y,ms*.001);
        lastTap={x,y,time:now};
      }
      aim=null;
    });
    const report=el('div','value');
    group([T('旋涡','Spiral'),T('双星系相遇','Collision')],0,i=>reset(i===1));
    slider(T('造星质量','Star mass'),1,8,1,mass,v=>mass=v,v=>v+'×');
    slider(T('视角','Tilt'),0,72,1,48,v=>tilt=cos(v*deg),v=>v+'°');
    slider(T('演化速率','Pace'),.25,2,.25,run,v=>run=v,v=>v+'×');
    const row=el('div','row');
    btn(T('超新星','Burst'),()=>explode(0,0),'',row);
    btn(T('重置','Reset'),()=>reset(merging),'',row);
    const toggle=btn(T('高密度 · 19 万粒子','Dense · 196k tracers'),()=>{
      reset(merging,particles===maxCount?cap:maxCount);
      toggle.setAttribute('aria-pressed',particles===maxCount);
    });
    const actions=el('div','row');
    btn(T('保存图片','Save PNG'),()=>canvas.toBlob(blob=>{if(blob)api.download(blob,'hello-galaxy.png')}),'',actions);
    let stop;
    const label=T('动态壁纸','Wallpaper');
    const film=btn(label,()=>{
      if(stop){stop();return}
      api.play(true);
      stop=api.record(canvas,8,'hello-galaxy',{onStop(){stop=null;film.textContent=label}});
      if(stop)film.textContent=T('结束录制','Finish');
      else warn.textContent=T('此浏览器不能录制视频，可先保存 PNG。','Recording unavailable. Try Save PNG.');
    },'accent',actions);
    const warn=note(T('点按造星，长按增重，拖出初速度。双击触发爆发。采用软化引力与无质量示踪粒子，爆发为示意。壁纸导出 8 秒视频。','Tap to form a star, hold to add mass, drag to launch. Double tap to burst. Softened gravity, massless tracers, illustrative blast. Wallpaper exports 8 seconds of video.'));
    function raster(w,h){
      const scale=min(1.66,1190/max(w,h)),width=max(1,round(w*scale)),ht=max(1,round(h*scale));
      if(field?.width!==width||field.ht!==ht){
        const ctx=buffer(width,ht);field={ctx,width,ht,img:ctx.createImageData(width,ht)};
      }
      const {ctx,img}=field,out=img.data,ss=view.s*scale,sl=.31623*ss,cs=.94868*ss,limiter=sqrt(cap/particles);
      out.fill(0);const hx=width*.5,hy=ht*.5;
      for(let i=0;i<particles;i++){
        const x=posX[i],y=posY[i]*tilt+height[i];
        const u=floor(hx+cs*x+sl*y),v=floor(hy+cs*y-sl*x);
        if(u<1||v<1||u>=width-1||v>=ht-1)continue;
        const k=4*(v*width+u),r=rgb[3*i]*limiter,g=rgb[3*i+1]*limiter,b=rgb[3*i+2]*limiter;
        out[k]+=r;out[k+1]+=g;out[k+2]+=b;out[k+3]=255;
        if(r+g+b>300){
          for(let j=-1;j<2;j+=2){
            let ix=k+j*4;out[ix]+=r*.23;out[ix+1]+=g*.23;out[ix+2]+=b*.23;out[ix+3]=255;
            ix=k+j*width*4;out[ix]+=r*.25;out[ix+1]+=g*.25;out[ix+2]+=b*.25;out[ix+3]=255;
          }
        }
      }
      ctx.putImageData(img,0,0);c.drawImage(ctx.canvas,0,0,w,h);
      if(!field.bloom)field.bloom=buffer(max(1,round(width/9)),max(1,round(ht/9)));
      const small=field.bloom,sw=small.canvas.width,sh=small.canvas.height;
      small.clearRect(0,0,sw,sh);small.imageSmoothingQuality='medium';small.drawImage(ctx.canvas,0,0,sw,sh);
      c.save();c.globalAlpha=.55;c.drawImage(small.canvas,0,0,w,h);c.restore();
    }
    return {draw({w,h,dt}){
      view={x:w/2,y:h/2,s:min(w*.91,h*1.18)};
      if(dt>0){
        const delta=dt*run,steps=min(4,Math.ceil(delta/.03));
        for(let n=0;n<steps;n++)step(delta/steps);
      }
      stars(w,h);
      c.save();c.globalCompositeOperation='lighter';
      for(const p of nodes){
        const [x,y]=screen(p.x,p.y),r=.035*view.s*sqrt(p.mu/.002);
        c.save();c.translate(x,y);c.rotate(-.322);c.scale(1,tilt);
        glow(0,0,r*13,'#6048af',.22);glow(0,0,r*6,'#ffb258',.24);
        c.restore();
      }
      raster(w,h);
      for(const p of nodes){
        const [x,y]=screen(p.x,p.y),r=.033*view.s*sqrt(p.mu/.002);
        glow(x,y,2.1*r,'#ffb762',.35);glow(x,y,r,'#fff7d2',.9);
        dot(c,x,y,max(1,r*.17),'#fff8db');
      }
      for(const burst of bursts){
        const [x,y]=screen(burst.x,burst.y),k=burst.t/1.95,g=exp(-3*k),r=view.s*(.03+.31*sqrt(k));
        stroke(c,x,y,r,'rgba(118,212,255,'+g+')',max(.5,5*g));
        glow(x,y,r*1.23,'#ff9440',g);
        glow(x,y,r*.51,'#fff9e1',g);
        c.save();c.translate(x,y);c.scale(1,.025);glow(0,0,view.s*.6,'#fffaf9',g);c.restore();
      }
      if(aim){
        const [x,y]=screen(aim.x,aim.y),[xx,yy]=screen(aim.to.x,aim.to.y),hold=clamp((performance.now()-aim.time)*.001,0,5);
        stroke(c,x,y,10+hold*6,'#ffa65c',1.2);
        c.strokeStyle='#aae9ff';c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
        dot(c,xx,yy,3,'#ffe7a4');
      }
      c.restore();
      const line=particles.toLocaleString('en-US')+T(' 粒子',' tracers');
      if(report.textContent!==line)report.textContent=line;
      info(nodes.length+T(' 个引力源 · 拖动发射 · 双击爆发',' gravity wells · Drag to launch · Double tap to burst'));
    }};
  }

  // Independent day and night samplers with a cached spherical projection. Rotation
  // shifts longitude without rebuilding the latitude and limb tables.
  function globeSampler(){
    let grid,lastKey;
    const {width:W,height:H,day,night}=Orb.textures();
    function build(size,lat){
      const ctx=buffer(size),img=ctx.createImageData(size,size),S=sin(lat),C=cos(lat);
      const n=size*size,uv=new Uint32Array(n),depth=new Float32Array(n),air=new Float32Array(n);
      const rows=[],R=size/2;
      for(let j=0;j<size;j++){
        const y=(R-.5-j)/R,w=R*sqrt(1-y*y),lo=Math.ceil(R-w-.5),hi=R+w-.5;
        rows.push({lo,hi,y});
        for(let i=lo;i<hi;i++){
          const x=(i+.5-R)/R,z=sqrt(max(0,1-x*x-y*y)),k=j*size+i;
          uv[k]=min(H-1,max(0,floor(H*(.5-asin(clamp(y*C+z*S,-1,1))/PI))))*W+
            min(W-1,max(0,floor(W*(.5+atan2(x,z*C-y*S)/tau))));
          depth[k]=z;air[k]=(1-z)**2.8;
          img.data[k*4+3]=clamp(z*z*R*1.4)*255;
        }
      }
      return {size,ctx,img,lat,rows,uv,depth,air};
    }
    return function sample(size,lat,lon,sun,light=1,rings=false,second=null){
      const key=[size,lat,Math.round(lon*W/tau),...sun,light,rings,...(second||[])].join('/');
      if(key===lastKey)return grid.ctx.canvas;
      lastKey=key;
      if(!grid||grid.size!==size||grid.lat!==lat)grid=build(size,lat);
      const {ctx,img,rows,uv,depth,air}=grid,px=img.data;
      const column=((round(W*lon/tau)%W)+W)%W,shift=floor(column);
      const [sx,sy,sz]=sun,[bx,by,bz]=second||[0,0,0],s=sin(lat),co=cos(lat),inc=sy*co+sz*s;
      const inv=2/size;
      for(let j=0;j<size;j++){
        const {lo,hi,y}=rows[j];
        for(let i=lo;i<hi;i++){
          const k=i+j*size,imgIdx=4*k,x=(i+.5)*inv-1,z=depth[k],h=air[k];
          const pix=uv[k]+shift,u=4*(pix-(uv[k]%W+shift>=W?W:0));
          let f=sx*x+sy*y+sz*z;
          const other=second?max(0,bx*x+by*y+bz*z):0;
          let clampDay=(f+.155)*3.33;
          clampDay=clampDay>1?1:clampDay<0?0:clampDay;
          const D=clampDay*clampDay*(3-2*clampDay),terminator=D*(1-D);
          let gain=.05+D*(.47+.67*sqrt(max(f,0)));
          if(rings&&abs(inc)>.008&&f>0){
            const t=-(y*co+z*s)/inc,rd=1+2*t*f+t*t;
            if(t>0&&rd>1.24**2&&rd<2.14**2&&(rd<1.72**2||rd>1.84**2))gain*=.54;
          }
          if(second)gain+=.54*sqrt(other);
          const lights=light===1||light===0?light:ease((light*1.42-.51*x-.71)*3.3+.5);
          const lamp=night[u]*(1-D)*lights*max(0,1-5*other),edge=h*h*h,sky=.37+h+.76*D;
          px[imgIdx]=day[u]*gain+lamp*1.86+2+h*32+edge*89+terminator*123;
          px[imgIdx+1]=day[u+1]*gain+lamp*1.15+5+sky*(h*87+edge*36)+terminator*48;
          px[imgIdx+2]=day[u+2]*gain+lamp*.46+13+sky*(h*144+edge*24);
        }
      }
      ctx.putImageData(img,0,0);return ctx.canvas;
    };
  }
  function atmosphere(c,x,y,r,color='#69ccff'){
    c.save();c.globalCompositeOperation='lighter';
    dot(c,x,y,r*1.23,radial(c,x,y,r*1.23,[[0,'#0000'],[.73,'#0000'],[.8,color+'12'],[.815,color+'6a'],[.83,color+'33'],[.92,color+'08'],[1,color+'00']]));
    c.restore();
  }
  function ringStrips(){
    const rng=random(833),rings=[];
    for(let n=0;n<122;n++){
      const r=1.24+n*.0074;
      if(r>1.72&&r<1.84||r>1.42&&r<1.438||r>2.04&&r<2.06)continue;
      const opacity=(.22+.62*rng())*(r>1.83?.47:1);
      rings.push({r,color:'rgba('+(rng()<.7?'255,218,155,':'211,224,233,')+opacity+')'});
    }
    return rings;
  }
  function starDisk(api,x,y,r,warm){
    const {c,glow}=api;
    const hue=warm?'#ff9942':'#84ceff',light=warm?'#fff4c6':'#e1fbff';
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    glow(0,0,r*9,hue,.37);glow(0,0,r*2.9,hue,.91);
    c.save();c.scale(1,.031);glow(0,0,r*17,hue,.6);c.restore();
    dot(c,0,0,r,light);c.restore();
  }
  function worldModel(tilt,orbit,distance,binary){
    const elevation=.34,ce=cos(elevation),se=sin(elevation);
    const tiltRad=deg*tilt,roll=atan2(sin(tiltRad),cos(tiltRad)*ce),lat=asin(cos(tiltRad)*se);
    function star(angle){
      const x=cos(angle),y=se*sin(angle),z=-ce*sin(angle);
      return [x*cos(roll)-y*sin(roll),x*sin(roll)+y*cos(roll),z];
    }
    return {roll,lat,sun:star(orbit),second:binary?star(orbit-.46):null,
      declination:asin(clamp(sin(tiltRad)*cos(orbit),-1,1)),
      flux:1361*(binary?2:1)/(distance*distance),
      diameter:2*asin(695700/(149597870.7*distance))/deg};
  }
  function worlds(api){
    const {T,c,stars,glow,info}=api,{slider,toggle,note,el,group}=ui(api);
    const sampler=globeSampler(),strips=ringStrips();
    let tilt=23.4,rings=true,moons=3,binary=false,distance=1,rate=1,speed=1;
    let orbit=-PI+.39,spin=-1.78,ground=false,offset=0,start,localTime=0;
    group([T('轨道','Orbit'),T('地面','Surface')],0,i=>ground=!!i);
    const report=note('');
    const row=el('div','row');
    toggle(T('星环','Rings'),rings,v=>rings=v,row);
    toggle(T('双太阳','Two suns'),binary,v=>binary=v,row);
    slider(T('地轴倾角','Tilt'),0,90,.1,tilt,v=>tilt=v,v=>v.toFixed(1)+'°');
    slider(T('卫星','Moons'),0,3,1,moons,v=>moons=v);
    slider(T('自转角速度','Spin'),0,4,.1,rate,v=>rate=v,v=>v===0?T('停止','Stopped'):v.toFixed(1)+'×');
    slider(T('轨道半径','Orbit radius'),.4,3,.05,distance,v=>distance=v,v=>v.toFixed(2)+' AU');
    const phase=slider(T('公转相位','Season'),0,360,1,202,v=>orbit=v*deg,v=>round(v)+'°');
    const rates=[0,.1,1,30,365.25,36525,3652500];
    const paces=[T('暂停','Still'),T('2.4 小时','2.4 h'),T('1 天','1 d'),T('30 天','30 d'),T('1 年','1 yr'),T('100 年','100 yr'),T('1 万年','10k yr')];
    slider(T('每秒推进','Per second'),0,6,1,1,v=>speed=v,v=>paces[v]);
    note(T('假想圆轨道，拖动画面转动经度。模型固定每颗太阳的光度，读数为大气外法向辐照度。双星与卫星仅为构图，未求轨道稳定性。高速时画面为采样。','Drag to change longitude. Circular orbit, each sun has solar luminosity. Flux is normal to the rays above the atmosphere. Moons and binary are illustrative. High speeds are sampled.'));
    drag(api,()=>start=offset,dx=>{offset=start+dx/180});
    function band(r,lat,fore){
      const thickness=max(.42,r*.0081),start=fore?0:PI;
      c.save();c.scale(1,max(.008,sin(lat)));
      c.lineWidth=thickness;
      for(const ring of strips){
        c.strokeStyle=ring.color;c.beginPath();c.arc(0,0,ring.r*r,start,start+PI);c.stroke();
      }
      c.restore();
    }
    function drawOrbital(w,h,model){
      const {lat,roll,sun,second}=model;
      const r=moons?min(w*.166,h*.188):rings?min(w,h)*.214:min(w,h)*.312,x=w*.5,y=h*.5;
      const starR=min(w,h)*.026/distance;
      starDisk(api,w*(.5+.402*cos(orbit)),h*(.142-.052*sin(orbit)),starR,true);
      if(binary)starDisk(api,w*(.5+.315*cos(orbit-.46)),h*(.104-.073*sin(orbit-.46)),starR*.94,false);
      // Celestial bodies are enlarged. The two disks in the corner indicate the light sources.
      c.save();c.translate(x,y);c.rotate(roll);
      const sat=[];
      for(let i=0;i<moons;i++){
        const angle=localTime*tau/[2.7,4.5,7.7][i]+[.37,3.13,5.61][i],d=(2.31+i*.24)*r;
        const m={x:cos(angle)*d,y:sin(angle)*d*max(.22,sin(lat)+i*.085),r:r*(.117-i*.018),front:sin(angle)>0};
        sat.push(m);
        c.beginPath();c.ellipse(0,0,d,d*max(.22,sin(lat)+i*.085),0,0,tau);c.strokeStyle='#98cffa35';c.lineWidth=.75;c.stroke();
      }
      const drawMoon=m=>{
        dot(c,m.x,m.y,m.r,radial(c,m.x+m.r*sun[0]*.69,m.y-m.r*sun[1]*.69,m.r*1.5,[[0,'#fff9db'],[.58,'#a5a7a3'],[.67,'#394252'],[1,'#090e19']]));
        stroke(c,m.x,m.y,m.r,'#8eb2c374',.6);
      };
      sat.filter(m=>!m.front).forEach(drawMoon);
      c.save();c.setLineDash([3,6]);c.strokeStyle='#c4dfff86';
      c.beginPath();c.moveTo(0,-r*1.87);c.lineTo(0,r*1.87);c.stroke();c.restore();
      if(rings)band(r,lat,false);
      glow(0,0,r*1.69,'#4798ff',.25);
      const live=api.playing()&&speed;
      const px=round(clamp(r*(live?2.4:3.7),226,live?382*api.quality():608));
      c.drawImage(sampler(px,lat,-spin-offset,sun,1,rings,second),-r,-r,2*r,2*r);
      atmosphere(c,0,0,r);
      if(rings)band(r,lat,true);
      sat.filter(m=>m.front).forEach(drawMoon);c.restore();
    }
    function drawSurface(w,h,model){
      // Local fisheye-like view of an equatorial ring plane from 27° N.
      const lat=27*deg,s=sin(lat),n=cos(lat),size=min(w,h),groundY=.82*h;
      const hourAngle=spin+offset-atan2(sin(orbit),cos(tilt*deg)*cos(orbit));
      const sunElevation=asin(clamp(s*sin(model.declination)+n*cos(model.declination)*cos(hourAngle),-1,1));
      const day=ease((sunElevation+.21)/.65);
      const sky=grad(c,0,0,0,groundY,[[0,'#000b30'],[.64,'#1d5f9f'],[.98,'#f9cf95'],[1,'#ff844b']]);
      c.save();c.globalAlpha=.82*day;c.fillStyle=sky;c.fillRect(0,0,w,groundY);c.restore();
      const base=groundY-.02*h,scale=min(w*.54,h*.88);
      if(rings){
        for(const {r,color} of strips){
          c.beginPath();c.strokeStyle=color;c.lineWidth=max(.6,size*.0023);
          for(let j=-80;j<=80;j++){
            const z=j*.01,l=cos(z)*r,up=n*l-1,front=s*l;
            const px=w*.5+scale*r*sin(z)/front,py=base-scale*up/front;
            if(j===-80)c.moveTo(px,py);else c.lineTo(px,py);
          }
          c.stroke();
        }
      }
      for(let i=0;i<moons;i++){
        const v=localTime*.55+i*2.1;
        const mx=w*(.5+.38*sin(v)),my=h*(.38+.25*cos(v)),r=(.057-i*.01)*size;
        dot(c,mx,my,r,radial(c,mx-.54*r,my-.58*r,r*1.68,[[0,'#fff2de'],[.42,'#d8c4af'],[.59,'#575b68'],[1,'#112034']]));
      }
      if(sunElevation>-.07){
        const px=w*(.47+.32*sin(hourAngle)),py=groundY-h*.45*sin(sunElevation);
        starDisk(api,px,py,size*.042/distance,true);
        if(binary)starDisk(api,px+.12*w,py-.11*h,size*.036/distance,false);
      }
      const rng=random(324);
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(0,h);
        for(let j=0;j<=160;j++){
          const y=groundY+h*.055*i+h*(.022*sin(.15*j+i)+.018*cos(.048*j+4*i)+.009*rng()-.109*abs(j/80-1)**2);
          c.lineTo(j*w/160,y);
        }
        c.lineTo(w,h);c.closePath();c.fillStyle=['#2b3448','#152334','#080e1a'][i];c.fill();
      }
    }
    return {draw({w,h,dt}){
      const days=dt*rates[speed];
      spin=(spin+days*tau*rate)%tau;localTime+=days;
      orbit=(orbit+days*tau/(365.25*distance**1.5))%tau;
      if(days){const val=round((orbit/deg+360)%360);if(val!==+phase.input.value)phase.set(val)}
      const model=worldModel(tilt,orbit,distance,binary);
      stars(w,h);
      if(ground)drawSurface(w,h,model);else drawOrbital(w,h,model);
      const readout=round(model.flux).toLocaleString('en-US')+' W/m²   ·   '+T('视直径 ','Angular size ')+model.diameter.toFixed(2)+'°';
      if(readout!==report.textContent)report.textContent=readout;
      info((ground?T('北纬 27° · 艺术地景','27° N · Artistic horizon'):T('角度与尺度示意','Illustrative scale'))+
        T(' · 主星直射纬度 ',' · Subsolar lat. ')+(model.declination/deg).toFixed(1)+'°');
    }};
  }

  const earthRadius=6371,boundaries=[earthRadius,6341,3480,1221];
  function crossSection(depth){
    const d=earthRadius-depth;
    return boundaries.map(r=>sqrt(max(0,r*r-d*d))/earthRadius);
  }
  // The time slider is deliberately a diagram of continental separation, not a
  // geographic reconstruction. Shapes refer to the modern outlines in degrees.
  const plates=[
    [10,2,-4,-5,0,[[ -17,15],[-12,28],[-5,35],[12,37],[23,33],[34,31],[39,18],[51,11],[42,-1],[38,-12],[34,-25],[26,-34],[18,-34],[13,-21],[9,-4],[10,4],[0,5],[-10,6]]],
    [-58,-20,31,2,-.35,[[-81,3],[-76,11],[-67,12],[-56,6],[-51,1],[-46,-2],[-35,-6],[-39,-18],[-47,-24],[-53,-35],[-57,-38],[-65,-43],[-68,-55],[-74,-51],[-75,-34],[-71,-20],[-79,-10]]],
    [-93,43,55,-5,.31,[[-168,65],[-149,70],[-121,68],[-105,73],[-88,70],[-77,61],[-66,60],[-55,52],[-67,45],[-77,36],[-81,25],[-91,30],[-98,20],[-84,10],[-99,16],[-108,22],[-115,31],[-123,39],[-127,53],[-149,59]]],
    [-42,71,23,-6,0,[[-73,79],[-50,82],[-25,80],[-20,67],[-44,59],[-57,66]]],
    [60,48,0,-9,.14,[[-10,36],[-9,43],[2,46],[-5,49],[7,54],[20,56],[9,60],[28,70],[54,66],[67,70],[96,77],[112,73],[135,73],[161,66],[176,67],[152,53],[139,45],[122,36],[121,24],[107,17],[103,5],[98,18],[88,23],[75,22],[61,23],[54,17],[45,30],[35,37],[25,40],[17,46],[16,38],[11,44],[2,40]]],
    [79,20,-32,-43,.53,[[67,23],[78,33],[89,24],[82,13],[77,8]]],
    [132,-26,-57,-18,-.61,[[113,-23],[124,-13],[136,-16],[143,-11],[153,-26],[144,-38],[133,-33],[117,-35]]],
    [10,-72,-4,19,-.18,[[-62,-70],[-38,-76],[-18,-68],[17,-71],[46,-68],[91,-67],[120,-67],[159,-73],[172,-80],[120,-87],[30,-89],[-50,-87],[-90,-79]]]
  ];
  function paleoPlate(c,r,ma){
    const a=clamp(ma/211),rand=random(9286);
    c.save();c.scale(r,r);
    const ocean=radial(c,-.26,-.38,1.36,[[0,'#238f9c'],[.56,'#124775'],[.82,'#092446'],[1,'#030e1b']]);
    dot(c,0,0,1,ocean);c.clip();
    const project=(lon,lat)=>{
      const l=(lon+15)*deg,phi=lat*deg;
      // Tangent continuation outside the limb allows clipping far-side plate edges.
      const x=(abs(l)<PI/2?sin(l):Math.sign(l)*(1+(abs(l)-PI/2)*1.1))*cos(phi);
      return [x,-sin(phi)];
    };
    c.strokeStyle='#9eeafa41';c.lineWidth=.75/r;
    for(let k=-75;k<=75;k+=15){
      c.beginPath();c.moveTo(-1,sin(k*deg));c.lineTo(1,sin(k*deg));c.stroke();
      c.beginPath();for(let t=-90;t<=90;t+=3)c.lineTo(sin(k*deg)*cos(t*deg),sin(t*deg));c.stroke();
    }
    const land=grad(c,-.42,-.89,.58,.77,[[0,'#a8caa5'],[.29,'#a5a169'],[.47,'#e3b772'],[.66,'#6c9960'],[1,'#7c785e']]);
    for(const [x0,y0,sx,sy,rot,poly] of plates){
      const a0=rot*a;
      c.beginPath();
      for(let i=0;i<poly.length;i++){
        const [x,y]=poly[i],[x1,y1]=poly[(i+1)%poly.length],len=max(1,floor(hypot(x-x1,y-y1)));
        for(let k=0;k<len;k++){
          const dx=mix(x,x1,k/len)-x0+(rand()-.5)*1.48,dy=mix(y,y1,k/len)-y0+(rand()-.5)*1.48;
          const lon=x0+sx*a+dx*cos(a0)-dy*sin(a0),lat=y0+sy*a+dx*sin(a0)+dy*cos(a0);
          c.lineTo(...project(lon,clamp(lat,-89.9,89.9)));
        }
      }
      c.closePath();c.lineJoin='round';
      c.lineWidth=6/r;c.strokeStyle='#5fdcbd42';c.stroke();
      c.fillStyle=land;c.fill();c.lineWidth=.8/r;c.strokeStyle='#f2e3ab';c.stroke();
      c.save();c.clip();
      for(let n=0;n<380;n++){
        const x=x0+sx*a+(rand()-.5)*93,y=y0+sy*a+(rand()-.5)*76;
        const [u,v]=project(x,y);
        c.fillStyle=n%2?'#3b65482e':'#fff1b219';c.fillRect(u,v,.005+.035*rand(),.005+.013*rand());
      }
      c.restore();
    }
    const shade=grad(c,-.52,-.63,.66,.52,[[0,'#b6fdff07'],[.53,'#03152700'],[.86,'#0013295f'],[1,'#030e2198']]);
    dot(c,0,0,1,shade);
    dot(c,0,0,1,radial(c,0,0,1,[[0,'#356b9100'],[.82,'#34638c00'],[.99,'#74beec77'],[1,'#e7efff']]));
    c.restore();
  }
  function earth(api){
    const {c,T,stars,glow,info,state}=api,{note,btn,slider,group,el}=ui(api);
    const sampler=globeSampler();
    let mode=0,lights=true,fade=1,lon=state.place.lon*deg,depth=earthRadius,ma=220,start,spin=true;
    let diameter=0,timeLapse=false,year=ma,cachedGlobe,drawnMa;
    const layers=[T('地壳','Crust'),T('地幔','Mantle'),T('液态外核','Liquid outer core'),T('固态内核','Solid inner core')];
    group([T('夜灯','Night'),T('剖面','Slice'),T('漂移','Drift')],0,i=>{mode=i;refresh()});
    const readout=el('div','value');
    const lamp=btn('',()=>{
      lights=!lights;if(!api.playing())fade=+lights;refresh();
    },'accent');
    const spinButton=btn('',()=>{spin=!spin;refresh()});
    const slicing=slider(T('切入深度','Slice depth'),0,6371,1,depth,v=>{depth=v;refresh()},v=>v+' km');
    const layerInfo=note('');
    const core=btn(T('穿过地心','Through the center'),()=>{depth=6371;slicing.set(depth);refresh()});
    const drift=slider(T('距今百万年','Million years ago'),0,250,1,ma,v=>{ma=year=v;timeLapse=false;refresh()},v=>v+' Ma');
    const replay=btn('',()=>{
      if(!timeLapse&&ma===0)year=ma=250;
      timeLapse=!timeLapse;if(timeLapse)api.play(true);refresh();
    },'accent');
    const guide=note('');
    function refresh(){
      spinButton.hidden=lamp.hidden=mode!==0;
      slicing.label.hidden=core.hidden=mode!==1;
      drift.label.hidden=replay.hidden=mode!==2;
      lamp.textContent=lights?T('熄灭城市灯光','Lights out'):T('点亮人间','Lights on');
      spinButton.textContent=spin?T('固定视角','Lock view'):T('缓慢环绕','Slow orbit');
      replay.textContent=timeLapse?T('暂停漂移','Pause drift'):T('播放大陆漂移','Play drift');
      if(mode===0){
        readout.textContent=lights?T('人间灯火','City lights'):T('无灯之夜','Natural night');
        layerInfo.textContent=T('灯光纹理与极光为想象。拖动地球，看看夜晚的海岸线。','An imagined night with illustrative lights and aurora. Drag to explore the coast.');
        guide.textContent=T('切换至「剖面」看地球内部，或在「漂移」中回望盘古大陆。','Try Slice to see the core or Drift to revisit Pangaea.');
      }else if(mode===1){
        const idx=depth<30?0:depth<2891?1:depth<5150?2:3;
        readout.textContent=layers[idx];
        layerInfo.textContent=[
          T('地壳厚度随地区而异。此处以 30 千米为例。','Variable crust thickness. Here we assume 30 km.'),
          T('以固态岩石为主的地幔，在地质时间尺度上会缓慢流动。','Mostly solid rock, slowly flowing on geological timescales.'),
          T('液态金属的流动与地球磁场的产生有关。','Flow in this liquid metal region powers the geodynamo.'),
          T('地心附近的铁镍在巨大压力下保持固态。','Iron and nickel remain solid under immense pressure.')
        ][idx];
        guide.textContent=T('左右拖动改变深度。右半球为垂直于视线的切面，左侧保留地表。边界半径为近似值，颜色为示意。','Drag horizontally. A plane perpendicular to the view slices the right half. Layer radii are approximate. Colors are illustrative.');
      }else{
        const [name,desc]=ma>201?[T('三叠纪','Triassic'),T('大陆仍大体相连。最早的恐龙在这一时期出现。','Most land is connected. The first dinosaurs arose in this period.')]:
          ma>145?[T('侏罗纪','Jurassic'),T('盘古大陆逐渐裂开，蜥脚类恐龙繁盛。','Pangaea was breaking apart. Sauropod dinosaurs flourished.')]:
          ma>66?[T('白垩纪','Cretaceous'),T('大西洋逐渐扩张。到这一时期的晚期，开花植物更加普遍。','The Atlantic widened. Flowering plants became widespread by the end of this period.')]:
          ma>0?[T('新生代','Cenozoic'),T('约 6600 万年前，非鸟类恐龙灭绝，哺乳动物随后大量分化。','Non-avian dinosaurs vanished about 66 million years ago. Mammals subsequently diversified.')]:
          [T('今天','Present day'),T('大西洋两岸的轮廓，仍保留着远古拼图的线索。','The Atlantic shorelines still hint at their ancient fit.')];
        readout.textContent=name;layerInfo.textContent=desc;
        guide.textContent=T('以大西洋为中心的漂移概念图。轮廓简化，位置与速度不代表古地理复原。','A conceptual diagram centered on the Atlantic. Simplified coastlines and motion are not paleogeographic reconstructions.');
      }
    }
    refresh();
    drag(api,()=>{start=mode===0?lon:mode===1?depth:ma},dx=>{
      if(mode===0){lon=start-dx*3/max(16,diameter);spin=false}
      else if(mode===1){depth=clamp(round(start+dx*6371/diameter),0,6371);slicing.set(depth)}
      else{ma=year=clamp(round(start-dx*250/diameter),0,250);timeLapse=false;drift.set(ma)}
      refresh();
    });
    function cut(r,w){
      const radii=crossSection(depth).map(n=>n*r);
      const colors=[
        ['#a5784d','#eab878','#3d1d21'],['#ff851c','#c84e1e','#4a1b20'],
        ['#fff599','#ffb223','#ea550e'],['#ffffff','#fff8c2','#ffd13e']
      ];
      const rng=random(27212);
      c.save();c.beginPath();c.rect(0,-r,r,2*r);c.clip();
      for(let k=0;k<4;k++){
        const [center,mid,edge]=colors[k],d=radii[k];if(d<=0)break;
        dot(c,0,0,d,radial(c,0,0,d,[[0,center],[.62,mid],[.986,edge],[1,'#ffcb7c']]));
        for(let j=0;j<86;j++){
          const u=rng()*PI-PI*.5;
          c.lineWidth=r*(.001+.008*rng());c.strokeStyle=j%2?'#32090020':'#ffef9b28';
          c.beginPath();c.arc(0,0,d*rng(),u,u+rng()*.66);c.stroke();
        }
        stroke(c,0,0,d,'#ffd8a1d9',.85);
      }
      c.restore();
      c.strokeStyle='#ffd9a5ae';c.beginPath();c.moveTo(0,-radii[0]);c.lineTo(0,radii[0]);c.stroke();
      if(radii[3]>0)glow(r*.046,0,radii[3]*1.6,'#ffc354',.24);
      const font=w<580?10:12;
      for(let k=0;k<4;k++){
        if(!radii[k])break;
        const f=(radii[k]+(radii[k+1]||0))*.5,px=cos(-1+k*.42)*f,py=sin(-1+k*.42)*f;
        const tx=r*1.18,ty=r*(-.83+k*.41);
        c.lineWidth=.85;c.strokeStyle='#fff6d584';c.beginPath();c.moveTo(px,py);c.lineTo(r*1.04,ty);c.lineTo(tx,ty);c.stroke();
        dot(c,px,py,1.8,'#fff6d5');
        caption(c,tx+5,ty,layers[k],font,'#ffdfb9','left');
      }
    }
    return {draw({w,h,t,dt}){
      stars(w,h);
      const r=mode===1?min(h*.412,(w-(api.lang==='en'?108:64))*.373):min(w*.419,h*.405);
      if(r<=0)return;
      diameter=2*r;
      const x=mode===1?w*.46-(api.lang==='en'?36:24):w*.5,y=h*.5;
      c.save();c.translate(x,y);
      glow(0,0,r*1.61,'#1462cc',.32);
      if(mode===2){
        if(timeLapse&&dt){
          year=max(0,year-dt*13);ma=round(year);
          if(year===0)timeLapse=false;
          drift.set(ma);refresh();
        }
        const size=min(1024,round(2*r*1.6))+4;
        if(!cachedGlobe||cachedGlobe.canvas.width!==size)cachedGlobe=buffer(size);
        if(drawnMa!==ma||cachedGlobe.fresh!==true){
          cachedGlobe.save();cachedGlobe.clearRect(0,0,size,size);cachedGlobe.translate(size/2,size/2);
          paleoPlate(cachedGlobe,size/2-2,ma);cachedGlobe.restore();drawnMa=ma;cachedGlobe.fresh=true;
        }
        c.drawImage(cachedGlobe.canvas,-r,-r,2*r,2*r);
        info((ma?ma+' Ma':T('今天','Today'))+T('  ·  大陆漂移示意，向右拖动回到今天','  ·  Continental drift concept. Drag right toward today.'));
      }else{
        if(spin&&!mode)lon+=dt*.053;
        if(!api.playing())fade=+lights;
        else if(lights)fade=min(1,fade+dt*.45);
        else fade=max(0,fade-dt*.45);
        const px=clamp(round(r*2.64),216,api.playing()&&!mode?round(428*api.quality()):736);
        const map=sampler(px,.32,lon,mode?[-.45,.15,.88]:[-.58,.35,-.735],mode?1:ease(fade));
        c.drawImage(map,-r,-r,2*r,2*r);
        if(mode===0){
          aurora(c,0,0,r,.32,t,.36+.31*(1-fade));
        info(T('夜半球示意  ·  灯光过渡 ','Night side  ·  Lighting transition ')+round(ease(fade)*100)+'%');
        }else{
          cut(r,w);
          info(T('切面距地心 ','Offset from center ')+(earthRadius-depth)+' km');
        }
      }
      atmosphere(c,0,0,r);
      c.restore();
    }};
  }

  // Stylized curtains distributed along two polar ovals. Clip the back side
  // against the spherical limb instead of drawing over the foreground globe.
  function aurora(c,x,y,r,lat,t,power){
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    const N=round(clamp(r*2.25,155,555)),viewSin=sin(lat),viewCos=cos(lat);
    for(const pole of [-1,1]){
      const paths=Array.from({length:9},()=>new Path2D());
      for(let j=0;j<N;j++){
        const a=tau*j/N,phase=a+t*.22;
        const l=pole*(1.24-.153*power+.072*sin(phase*4)+.038*cos(phase*7-t)+.014*sin(a*17+t));
        const xx=cos(l)*sin(a),yy=sin(l)*viewCos-cos(l)*cos(a)*viewSin,zz=sin(l)*viewSin+cos(l)*cos(a)*viewCos;
        const len=(.044+.033*power)*(1+.41*sin(a*7+t*.96)+.21*sin(a*97+t)+.15*cos(a*19-t));
        const start=zz<0?max(1.015,1/sqrt(max(.001,1-zz*zz))):1.015;
        if(start>=1.015+len*1.88)continue;
        for(let k=0;k<9;k++){
          const top=1.015+len*(.132+k*.219);
          if(top<=start)continue;
          const bottom=max(start,1.015+len*max(0,(k-3)*.19));
          paths[k].moveTo(r*xx*bottom,-r*yy*bottom);
          paths[k].lineTo(r*xx*top,-r*yy*top);
        }
      }
      for(let k=8;k>=0;k--){
        c.strokeStyle=['#ccffe7','#83ffab','#33ff8c','#30f779','#28eda7','#5deded','#a457ff','#b986ff','#a565ff'][k];
        c.globalAlpha=min(.98,[.42,.257,.197,.166,.096,.054,.097,.063,.025][k]*power);
        c.lineWidth=max(.69,r*tau/N*(k===8?2.35:.33));
        c.stroke(paths[k]);
      }
    }
    c.restore();
  }
  function sunArt(api,x,y,r,t){
    const {c,glow}=api,seed=random(379);
    glow(x+r*.73,y,r*1.58,'#ff5012',.36);
    glow(x+r*.91,y,r*.57,'#f1770b',.62);
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    for(let i=0;i<106;i++){
      const a=seed()*1.56-.78,d=.017+seed()*.221,h=(.02+seed()**3*.33)*(.85+.15*sin(t*1.25+i));
      const angle=a+d*.5;
      c.save();c.rotate(angle);c.lineWidth=.3+seed()*.87;
      c.strokeStyle=i%2?'#ffb22b59':'#ff673160';
      c.beginPath();c.moveTo(.986*r,r*sin(-d*.5));
      c.bezierCurveTo(r*(1+h),-r*d,r*(1+h),r*d,r*.986,r*sin(d*.5));c.stroke();c.restore();
    }
    c.globalCompositeOperation='source-over';
    dot(c,0,0,r,radial(c,0,0,r,[[0,'#ffffcc'],[.57,'#fda20c'],[.952,'#f5500b'],[.99,'#feaa15'],[1,'#fffab5']]));
    c.clip();
    for(let i=0;i<1100;i++){
      const a=seed()*1.74-.87,d=.65+seed()*.35;
      c.fillStyle=i%2?'#ffed8357':'#b9191038';
      c.fillRect(r*d*cos(a),r*d*sin(a),.83+seed()*r*.008,.65+seed()*r*.01);
    }
    c.restore();
  }
  function storm(api){
    const {c,T,stars,glow,info,play}=api,{toggle,note,slider,btn,group,el}=ui(api);
    const model=globeSampler(),rng=random(9040),wind=[];
    for(let i=0;i<740;i++)wind.push({frac:rng(),speed:.083+rng()*.161,y:(rng()-.5)*1.26,s:rng()});
    let mode=0,speed=1000,labels=true,age=null,lon=api.state.place.lon*deg,start,cancelDive=false;
    const choose=group([T('磁层','Field'),T('近地极光','Aurora')],0,i=>{mode=i;cancelDive=true});
    const report=el('div','value');
    slider(T('抛射速度','CME speed'),250,2900,50,speed,v=>{speed=v;age=null},v=>v+' km/s');
    btn(T('触发日冕物质抛射','Launch a CME'),()=>{
      mode=0;age=0;cancelDive=false;choose(0);play(true);
    },'accent');
    toggle(T('科学标注','Annotations'),true,v=>labels=v);
    note(T('日冕物质抛射（CME）携带等离子体和磁场。磁层中的电子沿磁力线进入两极高空，碰撞激发大气发光。拖动极光视角可环绕地球。','A coronal mass ejection carries plasma and a magnetic field. Magnetospheric electrons follow field lines toward the poles, exciting gases that emit light. Drag to orbit the aurora.'));
    note(T('恒速直线飞行 1 AU 的时间估算，时间与距离已压缩。粒子、磁尾、极光均为示意，不能用于预报。','Constant-speed estimate over 1 AU. Distances and time are compressed. The magnetic tail, particles and aurora are diagrams, not forecasts.'));
    drag(api,()=>start=lon,dx=>lon=start-dx*.006);
    function field(w,h,t,power,k){
      const x=w*.631,y=h*.5,r=min(w*.099,h*.138),sunR=min(w*.47,h*.8);
      sunArt(api,-sunR*.79,y,sunR,t);
      const rng=random(3413);
      c.save();c.globalCompositeOperation='lighter';
      glow(x,y,r*3.35,'#2173cc',.38);
      // Compressed dayside, extended nightside. A visual streamline model.
      const shield=r*(2.81-.42*power);
      const warm=new Path2D(),bright=new Path2D();
      for(const p of wind){
        const u=(p.frac+t*p.speed*(.88+speed/4200))%1,xx=u*w*1.09;
        const dx=xx-x,yy=p.y*h,impact=clamp((dx+shield*1.35)/(shield*1.9));
        const push=shield*.96*ease(impact)*exp(-abs(yy)*1.24/shield);
        const Y=y+yy+Math.sign(yy)*push+(2+6*impact)*sin(33*u+t+p.y*13);
        if(dx*dx+(Y-y)**2<r*r*2.94)continue;
        const path=p.s>.74?bright:warm;
        path.moveTo(xx,Y);path.lineTo(xx-p.s*13-1.2,Y-push*.044*Math.sign(yy)*(1-impact));
      }
      c.lineWidth=.74;c.strokeStyle='#ff863273';c.stroke(warm);c.strokeStyle='#ffe3a8ad';c.stroke(bright);
      for(let side of [-1,1]){
        for(let i=0;i<14;i++){
          const u=i/13,front=r+(shield-r)*u,back=r*(1.15+5.4*u*u);
          c.lineWidth=.55+rng()*.51;c.strokeStyle=i%4?'#4ca6ff66':'#6bd4ffbf';
          c.beginPath();c.moveTo(x+r*(.53-.3*u),y+r*side*.88);
          c.bezierCurveTo(x+back*1.2,y+side*(r+u*2.8*r),x+back*1.2,y-side*(r+u*2.8*r),x+r*(.53-.3*u),y-r*side*.88);
          c.moveTo(x-r*(.52-.33*u),y+r*side*.88);
          c.bezierCurveTo(x-front*1.27,y+side*r*(1.04+u*1.5),x-front*1.27,y-side*r*(1.04+u*1.5),x-r*(.52-.33*u),y-r*side*.88);
          c.stroke();
        }
        c.beginPath();c.moveTo(x-shield,y);
        c.bezierCurveTo(x-shield,y+side*3.83*r,x+2.64*r,y+side*2.72*r,w,y+side*3.48*r);
        c.strokeStyle='#88daffa9';c.lineWidth=1.2;c.stroke();
        for(let i=0;i<89;i++){
          const j=(rng()+t*(.26+rng()*.46))%1,u=j*j,a=rng();
          const dx=mix(r*(2.3+3*a),r*(.19+.24*a),u);
          const dy=r*(.91+sin(j*PI)*(.15+a*.85));
          c.fillStyle=i%4?'#4dffffbb':'#eed4ffb9';c.fillRect(x+dx,y+side*dy,1.35,1.26);
        }
      }
      if(k!=null&&k<1.75){
        const xx=.12*w+(x-shield-.12*w)*clamp(k),a=ease((1.75-k)*1.35);
        glow(xx,y,r*2.86,'#ff4616',a*.63);
        c.save();c.translate(xx,y);c.globalAlpha=a;
        for(let i=0;i<45;i++){
          const f=rng();c.beginPath();
          c.moveTo(-1.49*r,-2.7*r);c.quadraticCurveTo((1.4-f*.93)*r,0,-1.49*r,2.7*r);
          c.strokeStyle='#ff73392a';c.lineWidth=1.16;c.stroke();
        }
        c.restore();
      }
      c.restore();
      const map=model(round(clamp(r*2.52,148,282)),.06,lon,[-.98,0,-.2]);
      c.drawImage(map,x-r,y-r,r*2,r*2);aurora(c,x,y,r,.06,t,power);
      atmosphere(c,x,y,r);
      if(labels){
        const size=w<500?10:12;
        caption(c,.25*w,y-r*1.84,T('太阳风 →','Solar wind →'),size,'#ffd294');
        caption(c,x-shield*.96,y+r*1.89,T('磁层顶','Magnetopause'),size,'#9adaff');
        caption(c,x+r*2.58,y-r*2.16,T('磁尾','Tail'),size,'#9adaff');
      }
    }
    function polar(w,h,t,dt,power){
      const r=min(w*.398,h*.389),x=w/2,y=h/2;
      lon+=dt*.069;
      c.save();c.translate(x,y);c.rotate(-.258);
      glow(-r*.7,-r*.63,r*.98,'#3ab6fe',.59);
      glow(0,0,r*1.37,'#005dcb',.57);
      const map=model(round(clamp(r*2.7,238,api.playing()?440*api.quality():800)),.223,lon,[-.44,.42,-.793],.88);
      c.drawImage(map,-r,-r,r*2,r*2);atmosphere(c,0,0,r);
      aurora(c,0,0,r,.223,t,min(power+.38,1.6));
      glow(0,-r*.883,r*.48,'#31ddc5',.17);
      c.restore();
      if(labels){
        const size=w<500?10:12;
        caption(c,w*.75,y-r*1.03,T('氧与氮的发光','Oxygen & nitrogen'),size,'#9efac4');
        caption(c,w*.22,y+r*1.03,'≈ 80 – 500 km',size,'#c4caef');
      }
    }
    return {draw({w,h,t,dt}){
      if(age!=null)age+=dt;
      const hours=149597870.7/(speed*3600),k=age==null?null:age/(hours*.066);
      if(k>1.46&&!cancelDive){mode=1;choose(1);cancelDive=true}
      const line='1 AU  ≈  '+hours.toFixed(1)+T(' 小时',' h');
      if(report.textContent!==line)report.textContent=line;
      const power=k==null?.78:.48+ease((k-.84)*4.5)*.99;
      stars(w,h);
      if(mode)polar(w,h,t,dt,power);else field(w,h,t,power,k);
      info(mode?T('极光帘  ·  拖动旋转 · 颜色与高度示意','Auroral curtains  ·  Drag to rotate · Illustrative'):
        k==null?T('日照侧被压缩，背日侧延伸为磁尾','Compressed dayside · Extended tail'):
        k<1?'CME  ·  '+round(k*100)+'%':T('抵达磁层 · 能量传递示意','Arrival · Energy transfer diagram'));
    }};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={ray,critical,advance,worldModel,crossSection};
  if(typeof Atlas!=='undefined'){
    for(const [id,scene] of Object.entries({hole,galaxy,worlds,earth,storm}))Atlas.add(id,scene);
  }
})();
