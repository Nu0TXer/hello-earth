const Card=(()=>{
  const $=id=>document.getElementById(id);
  let current,sky=false,ageChoice=false;
  const gold='#ffda9d',ice='#eef6ff',muted='#adc3de';
  function draw(){
    const {place,local,iso,birth,ms,snapshot,age,today}=current;
    const hideYear=$('noYear').checked, hidePlace=$('noPlace').checked;
    $('noAge').disabled=hideYear;
    $('noAge').checked=hideYear||ageChoice;
    const hideAge=hideYear||$('noAge').checked;
    const privacy=hidePlace||hideYear;
    // Regenerate privacy illustrations. No hidden text, EXIF fields, weekday, lunar data or counts.
    const when=hideYear?Date.parse('2000'+iso.slice(4)+'T'+local.time+':00Z')-local.offset*3600000:ms;
    const site=hidePlace?{lat:0,lon:0,zone:0}:place;
    const zone=hidePlace||hideYear||typeof place.zone==='number'?local.utc:Chrono.zoneLabel(place.zone)+'   '+local.utc;
    const title=(hideYear?iso.slice(5):iso).replaceAll('-','  ·  ');
    const name=hidePlace?'地球':place.name==='自选地点'?Math.abs(place.lat).toFixed(2)+(place.lat<0?'°S  ':'°N  ')+Math.abs(place.lon).toFixed(2)+(place.lon<0?'°W':'°E'):place.name;
    const c=document.createElement('canvas');c.width=1080;c.height=1500;
    const b=c.getContext('2d'),g=b.createRadialGradient(550,636,40,540,660,965);
    g.addColorStop(0,'#19416d');g.addColorStop(.53,'#0b203d');g.addColorStop(1,'#030c19');
    b.fillStyle=g;b.fillRect(0,0,1080,1500);Sketch.field(b,1080,1500);
    const serif='"Noto Serif SC","Songti SC","STSong",SimSun,serif',sans='"Microsoft YaHei","PingFang SC",sans-serif';
    const text=(v,y,size,color=ice,font=serif)=>{
      b.fillStyle=color;b.textAlign='center';b.font=size+'px '+font;b.fillText(v,540,y,946);
    };
    const ring=(x,y,r,col,width=1)=>{
      b.beginPath();b.arc(x,y,r,0,2*Math.PI);b.lineWidth=width;b.strokeStyle=col;b.stroke();
    };
    b.strokeStyle='#e1c49666';b.lineWidth=1.5;b.strokeRect(35,35,1010,1430);
    b.save();
    // Measure each run so the bilingual wordmark stays centered with offline fallback fonts.
    const roman='116px "Times New Roman","Liberation Serif","Nimbus Roman",serif';
    const runs=[['Hello',roman], [',',roman,gold], [' Earth','italic '+roman]];
    b.letterSpacing='-4px';
    const widths=runs.map(([value,font])=>{b.font=font;return b.measureText(value).width});
    let left=540-widths.reduce((a,b)=>a+b,0)/2;
    b.textAlign='left';
    runs.forEach(([value,font,color='#f6f5ef'],n)=>{
      b.fillStyle=color;b.font=font;b.fillText(value,left,155);left+=widths[n];
    });
    b.letterSpacing='10px';
    text('初见地球',224,38,gold);
    b.restore();
    for(const dir of [-1,1]){
      const x=540+dir*136;
      const ray=b.createLinearGradient(x,0,x+dir*140,0);
      ray.addColorStop(0,'#ffda9dbb');ray.addColorStop(1,'#ffda9d00');
      b.fillStyle=ray;b.fillRect(x,209,dir*140,2);
      b.save();b.translate(x,210);b.rotate(Math.PI/4);
      b.fillStyle=gold;b.fillRect(-4,-4,8,8);b.restore();
    }
    const disk=document.createElement('canvas');disk.width=disk.height=780;
    const cy=686;
    if(sky){
      const data=privacy?Astro.snapshot(when,site):snapshot;
      if(hideYear)Object.assign(data.info,{moonAlt:-91,sunAlt:-91});
      Astro.sky(disk,data,0,780);
      b.drawImage(disk,150,cy-390);
    }else{
      const {px,py}=Orb.portrait(disk,hidePlace,Chrono.sun(when,site));
      b.shadowBlur=58;b.shadowColor='#2387f29b';
      b.drawImage(disk,186,cy-354,708,708);b.shadowBlur=0;
      if(!hidePlace){
        const x=540+354*px,y=cy-354*py;
        ring(x,y,15,'#ffc06477',8);ring(x,y,6,'#fff7cf',7);
        b.fillStyle=gold;b.beginPath();b.arc(x,y,4,0,Math.PI*2);b.fill();
      }
    }
    ring(540,cy,398,'#a5c7e955',1.5);
    for(let i=0;i<180;i++){
      const u=i*Math.PI/90,d=Math.sin(u),e=Math.cos(u),r=i%15===0?417:405;
      b.strokeStyle=i%15===0?gold:'#c5d9f069';b.beginPath();
      b.moveTo(540+400*d,cy+400*e);b.lineTo(540+r*d,cy+r*e);b.stroke();
    }
    text(title,1190,68,gold,'Georgia,serif');
    text(name+'　·　'+local.time+'　'+zone,1252,31,ice,sans);
    const stamp=birth===ms?'出生时刻':birth==null?'演示时刻':'观测时刻';
    const details=privacy?'隐私示意'+(hideYear?' · 参考年光照或星位':'')+(hidePlace&&sky?' · 赤道零经度星图':''):
      snapshot.info.phase+'　照亮 '+(snapshot.info.lit*100).toFixed(1)+'%';
    text((sky?'亮星投影':'光照模拟')+'　/　'+stamp+'　/　'+details,1312,26,muted,sans);
    if(!hideAge)text('至 '+today+'　已满 '+age+' 周岁',1365,25,muted,sans);
    text('从那天起，地球上多了一个看星星的人。',1420,27,gold,serif);
    const data=c.toDataURL('image/png');
    $('memory').src=$('cardLink').href=data;
    $('memory').alt='Hello, Earth · 初见地球，'+(sky?'星图':'地球')+'纪念卡，'+title+'，'+name+' '+local.time+' '+zone;
    $('cardLink').download='hello-earth-'+(sky?'sky':'globe')+'.png';
    $('privacyNote').textContent=hideYear?'已联动隐藏年龄、月相和星期，改用参考年的示意图。'+(hidePlace&&sky?'星图使用赤道零经度。':''):
      hidePlace?'已移除城市和坐标，保留 UTC 时差。'+(sky?'星图使用赤道零经度。':''):hideAge?'图片仍显示出生年份。':'图片包含所选日期、地点、时刻和当前周岁。';
    $('earthCard').setAttribute('aria-pressed',!sky);$('skyCard').setAttribute('aria-pressed',sky);
  }
  function open(state){current=state;draw();$('postcard').showModal()}
  $('closeCard').onclick=()=>$('postcard').close();
  $('earthCard').onclick=()=>{sky=false;draw()};
  $('skyCard').onclick=()=>{sky=true;draw()};
  for(const id of ['noPlace','noYear'])$(id).onchange=draw;
  $('noAge').onchange=()=>{ageChoice=$('noAge').checked;draw()};
  return {open};
})();
