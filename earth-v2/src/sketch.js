// Decorative, repeatable sky grain. Only the instrument charts represent catalogue stars.
const Sketch=(()=>{
  function field(c,w,h,seed=21234){
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const gaussian=()=>rnd()+rnd()+rnd()+rnd()-2;
    function cloud(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<400;i++){
      const x=rnd()*w,y=h*(.87-.74*x/w+gaussian()*.13);
      cloud(x,y,(.02+rnd()*.096)*h,i%2?'#2547710d':'#79595b05');
    }
    for(let i=0;i<w*h/57;i++){
      const x=rnd()*w,y=h*(.86-.74*x/w+gaussian()*.14),v=rnd();
      c.fillStyle='rgba(179,209,247,'+(.04+v*v*.22)+')';c.fillRect(x,y,.25+v*.61,.25+v*.61);
    }
    for(let i=0;i<w*h/700;i++){
      const x=rnd()*w,y=rnd()*h,b=rnd()**7,r=.34+b*.89;
      c.fillStyle='rgba('+(i%6?'187,219,255':'255,218,170')+','+(.17+.7*b)+')';
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
      if(b>.89){
        cloud(x,y,7,'#5395ef68');
        if(b>.986){
          c.fillStyle='#b8ddffad';c.fillRect(x-.36,y-4,.72,8);c.fillRect(x-3,y-.36,6,.72);
          cloud(x,y,16,'#4472a75f');
        }
      }
    }
    c.restore();
  }
  function fit(canvas){
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    const c=canvas.getContext('2d');c.scale(d,d);
    return {c,w,h};
  }
  function backdrop(){
    const {c,w,h}=fit(document.getElementById('stars'));
    field(c,w,h);
  }
  function path(cv,{plan,day,place}){
    const {c,w,h}=fit(cv),width=w-16;
    if(width<1)return;
    const t=x=>day.start+plan.span*x/width;
    const y=x=>h-7-(h-12)*(Chrono.sun(t(x),place).sunAlt+90)/180;
    const gradient=c.createLinearGradient(0,0,width,0);
    c.translate(8,0);
    for(let i=0;i<=80;i++){
      const alt=Chrono.sun(t(i*width/80),place).sunAlt;
      gradient.addColorStop(i/80,alt< -10?'#6997c5':alt<0?'#d19b81':'#ffda9c');
    }
    c.beginPath();
    for(let x=0;x<width;x+=2)c.lineTo(x,y(x));
    c.lineTo(width,y(width));c.lineWidth=1.5;c.strokeStyle=gradient;c.stroke();
    c.lineTo(width,h);c.lineTo(0,h);c.closePath();
    c.fillStyle=gradient;c.globalAlpha=.095;c.fill();c.globalAlpha=1;
    c.fillStyle='#abc6e064';c.fillRect(0,h-6,width,1);
    for(let n=0;n<=plan.span/1800000;n++){
      const x=n*1800000/plan.span*width;
      c.fillRect(x,h-6,1,n%2?2:5);
    }
    for(const m of plan.marks){
      const x=(m.ms-day.start)/(plan.last-day.start)*width,Y=y(x);
      c.fillStyle=m.type==='birth'?'#fff1c6':'#ffd098';
      c.strokeStyle='#1b2735';c.lineWidth=1.1;
      c.beginPath();c.arc(x,Y,m.type==='birth'?5:3.3,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#ffc08991';c.fillRect(x,Y+3,1,h-8-Y);
    }
  }
  return {backdrop,path,field};
})();
