// Public TLE snapshots from CelesTrak. No background polls. TLE fields are UTC.
const Survey=(()=>{
 const sat=typeof satellite!=='undefined'?satellite:require('./satellite.min.js');
 const url='https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';
 const sample=[
 ['1 25544U 98067A   26361.63677579  .00005241  00000+0  99677-4 0  9991','2 25544  51.6323  62.5970 0006518 173.8499 186.2571 15.50019224601749'],
 ['1 48274U 21035A   26361.77957258  .00008630  00000+0  10975-3 0  9995','2 48274  41.4677 225.5069 0005985 152.8079 207.3073 15.59486901323406']];
 const layers=[
 ['可见光 · MODIS Terra','Visible · MODIS Terra','MODIS_Terra_CorrectedReflectance_TrueColor','250m','jpg','2000-02-24'],
 ['红外亮温 · Aqua','Thermal IR · Aqua','MODIS_Aqua_Brightness_Temp_Band31_Day','1km','png','2002-07-03'],
 ['植被指数 · 月均','Vegetation · Monthly','MODIS_Aqua_L3_NDVI_Monthly','1km','png','2002-07-01'],
 ['海表温度 · MUR','Sea temperature · MUR','GHRSST_L4_MUR_Sea_Surface_Temperature','1km','png','2002-06-01']
 ];
 const day=86400000;
 function parse(lines){
  const rows=lines.split(/\r?\n/);
  return ['25544','48274'].map(id=>{
    const n=rows.findIndex(s=>s.startsWith('1 '+id));
    if(n<0||!rows[n+1]?.startsWith('2 '+id))throw Error('Missing record');
    const pair=rows.slice(n,n+2);
    for(const row of pair){
      const sum=[...row.slice(0,68)].reduce((n,c)=>n+(c==='-'?1:Number(c)||0),0);
      if(!/^\d$/.test(row[68])||sum%10!==+row[68])throw Error('TLE checksum');
    }
    const rec=sat.twoline2satrec(...pair);
    const epoch=Math.round((rec.jdsatepoch-2440587.5)*day);
    const start=Math.abs(Date.now()-epoch)<2*day?Date.now():epoch;
    for(const ms of [epoch,start-48*60000,start,start+148*60000]){
      const {height,speed}=position(rec,ms);if(!Number.isFinite(ms+height+speed)||height<150||height>800||speed<7||speed>8.4)throw Error('Invalid station');
    }
    return {rec,epoch};
  });
 }
 function position(rec,ms){
  const t=new Date(ms),{position:p,velocity:v}=sat.propagate(rec,t);
  const {longitude:lon,latitude:lat,height}=sat.eciToGeodetic(p,sat.gstime(t));
  return {lon,lat,height,speed:Math.hypot(v.x,v.y,v.z)};
 }
 function scene(a){
  const {panel,c,signal,T}=a,{map,dot,label}=Voyage;
  let data=parse(sample.flat().join('\n')),current=0,base=data[0].epoch,sec=0,dayMap=null,updated=false,pending,changed=0;
  const today=new Date().toISOString().slice(0,10);
  panel.innerHTML='<div class="row"><button data-track aria-pressed="true">'+T('轨道','Orbits')+'</button><button data-pic>'+T('历史影像','Imagery')+'</button></div>'+
    '<section data-sat><label>'+T('跟踪目标','Space station')+'<select><option>ISS</option><option>'+T('天宫','Tiangong')+'</option></select></label><p class="epoch"></p><label>'+T('回放进度 · 100 分钟','Replay · 100 minutes')+'<input type="range" min="0" max="6000" value="0"></label><button class="accent">'+T('更新空间站轨道','Update orbits')+'</button><small>'+T('使用 SGP4 推算星下点，非实时遥测。默认 80 倍速。可在线更新或导入含两个站的 TLE。','SGP4 ground track at 80×. Predicted, not telemetry. Update or import both TLEs.')+' <a href="'+url+'" rel="noreferrer" target="_blank">CelesTrak ↗</a></small><input type="file" accept=".txt,.tle" aria-label="TLE"></section>'+
    '<section data-image hidden><label>'+T('图层','Layer')+'<select>'+layers.map((r,i)=>'<option value="'+i+'">'+T(...r)+'</option>').join('')+'</select></label><label>'+T('UTC 日期','UTC date')+'<input type="date" min="2000-02-24" max="'+today+'" value="'+a.state.iso+'"></label><button class="accent">'+T('获取卫星影像','Load satellite image')+'</button><button data-sample>'+T('选用示例日 2024-05-23','Select 2024-05-23')+'</button><small>'+T('日期与图层会发给 NASA。卫星拼图或分析产品，深色空隙可能无数据，植被取所在月。','NASA receives the date and layer. Composite or analysed product. Dark areas may be missing data. Monthly NDVI.')+' <a href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noreferrer">NASA Worldview ↗</a></small></section><p class="note" role="status"></p>';
  const $=s=>panel.querySelector(s),note=$('.note'),satPanel=$('[data-sat]'),image=$('[data-image]'),date=$('[type=date]'),range=$('[type=range]');
  for(const sec of [satPanel,image]){sec.style.display='grid';sec.style.gap='12px'}
  const update=()=>{
    const epoch=data[current].epoch;
    base=updated&&Math.abs(Date.now()-epoch)<2*day?Date.now():epoch;sec=0;
    $('.epoch').textContent=T('轨道历元 ','Epoch ')+new Date(epoch).toISOString().slice(0,16).replace('T',' ')+' UTC · '+(updated?T('已导入','Loaded'):T('离线样本','Sample'));
  };
  update();$('[data-sat] select').onchange=e=>{current=+e.target.selectedIndex;update()};
  range.oninput=()=>{a.play(false);sec=+range.value};
  const clear=()=>{pending?.abort();changed++;dayMap=null;note.textContent='';a.redraw()};
  function mode(pic){
   clear();satPanel.hidden=pic;image.hidden=!pic;
   $('[data-track]').setAttribute('aria-pressed',!pic);$('[data-pic]').setAttribute('aria-pressed',pic);
  }
  $('[data-pic]').onclick=()=>mode(true);$('[data-track]').onclick=()=>mode(false);
  function loadTle(text){
   data=parse(text);updated=true;update();note.textContent=T('使用最新导入的轨道要素','Using imported elements');a.redraw();
  }
  $('[type=file]').onchange=async e=>{const f=e.target.files[0];if(!f)return;clear();try{if(f.size>300000)throw Error();loadTle(await f.text())}catch{note.textContent=T('数据不完整，保留当前轨道。','Incomplete TLE. Orbit unchanged.')}};
  async function load(kind,op){
   clear();const n=changed;pending=new AbortController();const ctrl=pending;
   const timer=setTimeout(()=>ctrl.abort(),18000);note.textContent=T('正在读取…','Loading…');
   try{await op(async url=>{
      const res=await fetch(url,{credentials:'omit',signal:ctrl.signal,cache:'no-store'});if(!res.ok)throw Error();return res;
   },()=>n===changed&&!signal.aborted)}
   catch{if(n===changed&&!signal.aborted)note.textContent=kind?T('没有可显示的影像，可能是数据缺口或网络受限。','No imagery. Check network and date coverage.'):T('轨道服务暂不可用，可导入 TLE。当前数据未变。','Service unavailable. Import TLE or use current data.')}
   finally{clearTimeout(timer);a.redraw()}
  }
  $('[data-sat] button').onclick=()=>load(false,async(fetch,valid)=>{const text=await (await fetch(url)).text();if(valid())loadTle(text)});
  $('[data-image] select').onchange=e=>{clear();date.min=layers[+e.target.value][5]};date.oninput=clear;
  $('[data-sample]').onclick=()=>{clear();date.value='2024-05-23'};
  $('[data-image] .accent').onclick=()=>{
    const r=layers[+$('[data-image] select').value];
    if(!date.value||!date.checkValidity()){clear();note.textContent=T('此图层起始于 ','Available from ')+r[5]+T('，可选示例日。','. Try the sample date.');return}
    const iso=r[2].endsWith('Monthly')?date.value.slice(0,7)+'-01':date.value;
    load(true,async(fetch,valid)=>{
     const world=map(640,320),ctx=world.getContext('2d',{willReadFrequently:true});
     await Promise.all([0,1].map(async col=>{
       const url='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/'+r[2]+'/default/'+iso+'/'+r[3]+'/0/0/'+col+'.'+r[4];
       const res=await fetch(url),bitmap=await createImageBitmap(await res.blob());ctx.drawImage(bitmap,col*512,0);bitmap.close();
     }));
     if(!valid())return;
     const bytes=ctx.getImageData(0,0,640,320).data;if(!bytes.some((n,k)=>k%4===0&&n>15))throw Error();
     dayMap=world;note.textContent='NASA EOSDIS GIBS · '+iso+' · '+T(...r);
    });
  };
  const baseMap=map(1000,500);
  const tmp=map(3000,1500);tmp.getContext('2d').putImageData(new ImageData(Orb.textures().day,3000,1500),0,0);
  baseMap.getContext('2d').drawImage(tmp,0,0,1000,500);tmp.width=1;
  signal.addEventListener('abort',()=>pending?.abort(),{once:true});
  return {draw({w,h,t,dt}){
    a.stars(w,h);
    const W=Math.min(w*.948,h*1.52),H=W/2,x=(w-W)/2,y=(h-H)/2;
    if(!image.hidden&&!dayMap){label(c,w/2,h/2,T('选择日期后获取影像','Select a date and load imagery'),17);a.info('NASA EOSDIS GIBS  /  EPSG:4326');return}
    c.save();c.translate(x,y);c.fillStyle='#081421';c.fillRect(0,0,W,H);
    c.globalAlpha=dayMap?1:.77;c.drawImage(dayMap||baseMap,0,0,W,H);c.globalAlpha=1;
    c.strokeStyle='#daeeff38';c.lineWidth=.6;
    for(let i=0;i<12;i++){c.beginPath();c.moveTo(i*W/12,0);c.lineTo(i*W/12,H);c.stroke()}
    for(let i=0;i<=6;i++){c.beginPath();c.moveTo(0,i*H/6);c.lineTo(W,i*H/6);c.stroke()}
    if(dayMap){c.restore();a.info(note.textContent);return}
    if(dt>0)sec=(sec+dt*80)%6000;range.value=sec;const ms=base+sec*1000,rec=data[current].rec,here=position(rec,ms);
    const xy=p=>[(.5+p.lon/(Math.PI*2))*W,(.5-p.lat/Math.PI)*H];
    c.strokeStyle='#ffe3ad';c.lineWidth=1.65;c.beginPath();let last=-1;
    for(let j=-48;j<=48;j++){const [xx,yy]=xy(position(rec,ms+j*60000));if(last<0||Math.abs(xx-last)>W*.5)c.moveTo(xx,yy);else c.lineTo(xx,yy);last=xx}
    c.stroke();const [X,Y]=xy(here);a.glow(X,Y,23,'#ffb446',1);dot(c,X,Y,4.5,'#fffced');
    label(c,Math.max(40,Math.min(W-40,X)),Y-17,current?'TIANGONG':'ISS',12,'#fffce7');
    label(c,0,-22,'SGP4   /   '+new Date(ms).toISOString().slice(0,19).replace('T',' ')+' UTC',13,'#d4e8ff','left');
    label(c,W,H+23,Math.abs(here.lat*180/Math.PI).toFixed(2)+'° '+(here.lat<0?'S':'N')+'    '+Math.abs(here.lon*180/Math.PI).toFixed(2)+'° '+(here.lon<0?'W':'E'),13,'#d4e8ff','right');
    c.restore();a.info(T('高度 ','Height ')+here.height.toFixed(1)+' km　·　'+here.speed.toFixed(2)+' km/s');
  }};
 }
 if(typeof Atlas!=='undefined')Atlas.add('survey',scene);
 return {parse,position,sample};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Survey;
