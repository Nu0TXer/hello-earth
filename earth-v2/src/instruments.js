// Permissioned input, original soundtrack and a separate period-to-frequency sonification.
function Instruments({T,command,announce,canvas,active}){
 const $=id=>document.getElementById(id), audioButton=$('aSound'), area=$('aDevice');
 let ac,gain,dest,player,enabled=false,orbit=null,timer,cam,reader,raf,recognition,token=0;
 function init(){
   if(ac)return;
   ac=new (window.AudioContext||window.webkitAudioContext)();
   gain=ac.createGain();gain.gain.value=.64;dest=ac.createMediaStreamDestination();
   gain.connect(dest);gain.connect(ac.destination);
   player=new Audio('data:audio/mpeg;base64,{{AUDIO}}');player.loop=true;
   ac.createMediaElementSource(player).connect(gain);
 }
 function mark(){
  audioButton.setAttribute('aria-pressed',enabled||!!orbit);
  if($('aTune'))$('aTune').setAttribute('aria-pressed',!!orbit);
 }
 function mute(){orbit?.stop();orbit=null;enabled=false;player?.pause();mark()}
 async function sound(tune=false){
   if((tune&&orbit)||(!tune&&(enabled||orbit))){mute();return}
   try{
     init();mute();await ac.resume();if(!active())return;
     if(!tune){enabled=true;player.currentTime=0;await player.play();if(!active())mute()}
     else{
       const ix=+$('sonPlanet').value, planet=Skies.planets(Date.UTC(2000,0,1))[ix];
       let hz=1/(planet.period*86400),oct=0;while(hz<170){hz*=2;oct++}
       orbit=ac.createOscillator();orbit.frequency.value=hz;
       const volume=ac.createGain();volume.gain.setValueAtTime(0,ac.currentTime);volume.gain.linearRampToValueAtTime(.085,ac.currentTime+.18);
       orbit.connect(volume);volume.connect(gain);orbit.start();
       announce(hz.toFixed(2)+' Hz · '+T('公转频率上移 '+oct+' 个八度','Orbit raised '+oct+' octaves'));
     }
     mark();
   }catch{mute();announce(T('声音不可用，请检查浏览器设置。','Audio unavailable in this browser.'))}
 }
 audioButton.onclick=()=>sound();
 function voice(){
   const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
   if(!Speech)return announce(T('此浏览器不支持语音识别','Speech recognition unavailable'));
   if(recognition){recognition.abort();recognition=null;return}
   const rec=recognition=new Speech();
   rec.lang=T('zh-CN','en-US');
   rec.onresult=e=>{
     if(rec!==recognition)return;
     const text=e.results[0][0].transcript;
     const id=[[/月球|驾驶|moon|pilot/i,'pilot'],[/银河|星系|galaxy/i,'galaxy'],[/回家|home/i,'home'],[/黑洞|black hole/i,'hole'],[/星空|sky/i,'sky'],[/暂停|pause/i,'pause'],[/播放|继续|play/i,'resume'],[/下一|next/i,'next'],[/极光|aurora/i,'storm']].find(([re])=>re.test(text))?.[1];
     if(id)command(id);else announce(T('未识别指令','Command not recognised'));
   };
   rec.onerror=e=>{if(e.error!=='aborted')announce(T('语音识别未能启动或听清','Speech unavailable or not recognised'))};
   rec.onend=()=>{if(rec===recognition)recognition=null;if($('aVoice'))$('aVoice').textContent=T('语音控制','Voice control')};
   try{rec.start();$('aVoice').textContent=T('正在听 · 点击停止','Listening · stop')}catch{recognition=null}
 }
 function cameraOff(){
   token++;cancelAnimationFrame(raf);clearTimeout(timer);
   cam?.getTracks().forEach(t=>t.stop());cam=null;if(reader)reader.srcObject=null;reader=null;
   if($('aGesture'))$('aGesture').textContent=T('开启手势','Enable gestures');
 }
 async function gesture(){
   if(cam){cameraOff();return}
   const n=++token;
   try{
    const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:160,height:120},audio:false});
    if(n!==token||!active()){input.getTracks().forEach(t=>t.stop());return}
    cam=input;reader=document.createElement('video');reader.playsInline=reader.muted=true;reader.srcObject=input;await reader.play();
    if(n!==token)return;
    const aux=document.createElement('canvas');aux.width=80;aux.height=60;const a=aux.getContext('2d',{willReadFrequently:true});
    let was,prev,x0,y0,stamp=0,first=0;
    function frame(now){
      if(n!==token)return;raf=requestAnimationFrame(frame);if(now-stamp<65)return;stamp=now;
      a.drawImage(reader,0,0,80,60);const px=a.getImageData(0,0,80,60).data;
      if(was){
       let x=0,y=0,count=0;
       for(let k=0;k<px.length;k+=4){
         if(Math.abs(px[k+1]-was[k+1])<31)continue;
         x+=79-(k/4%80);y+=Math.floor(k/320);count++;
       }
       if(count>55&&count<3200){
         x/=count;y/=count;
         if(!prev||now-prev>300){first=now;x0=x;y0=y}
         prev=now;
         if(now-first<800&&Math.max(Math.abs(x-x0),Math.abs(y-y0))>15){
           const dx=x-x0,dy=y-y0;
           if(active()!=='zoom'){cameraOff();return}
           canvas.dispatchEvent(new CustomEvent('steer',{detail:{dx:dx/28,dy:dy/23}}));
           prev=null;
         }
       }
      }
      was=px;
    }
    $('aGesture').textContent=T('关闭摄像头','Camera off');command('zoom');raf=requestAnimationFrame(frame);
    timer=setTimeout(cameraOff,120000);
   }catch{if(n===token){cameraOff();announce(T('无法开启摄像头，可直接滑动画面。','Camera unavailable. Drag to explore.'))}}
 }
 function menu(){
   area.innerHTML='<strong>'+T('声音与设备','Sound & devices')+'</strong><label>'+T('公转周期听觉化','Hear an orbit')+
    '<select id="sonPlanet">'+['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'].map((x,i)=>'<option '+(i===2?'selected':'')+' value="'+i+'">'+T('水金地火木土天海'[i]+(i===2?'球':i>5?'王星':'星'),x)+'</option>').join('')+'</select></label>'+
    '<button id="aTune">'+T('聆听频率 / 停止','Play frequency / stop')+'</button><small>'+T('将公转频率按八度移入听觉范围。顶部 ♫ 可开关原创配乐。','An orbital frequency shifted into hearing range. Use ♫ for the original score.')+'</small>'+
    '<button id="aGesture">'+(cam?T('关闭摄像头','Camera off'):T('开启手势','Enable gestures'))+'</button><small>'+T('远航时向两侧挥手旋转，上下挥手缩放。摄像头只在本机检测运动，背景移动会干扰。2 分钟后自动关闭。','Wave left/right to turn, up/down to zoom. Local motion detection, no uploads. Background movement can interfere. Auto-off after 2 min.')+'</small>'+
    '<button id="aVoice">'+T('语音控制','Voice control')+'</button><small>'+T('说「带我去月球」「回家」「下一幕」「黑洞」「星空」或「暂停」。启用后浏览器可能将音频发送到在线识别服务。','Say “moon”, “home”, “next”, “black hole”, “sky” or “pause”. Your browser may send voice input to an online speech service.')+'</small>';
   $('aTune').onclick=()=>sound(true);$('sonPlanet').onchange=()=>{if(orbit){mute();sound(true)}};
   $('aGesture').onclick=gesture;$('aVoice').onclick=voice;mark();
 }
 function stop(){mute();cameraOff();recognition?.abort();recognition=null;ac?.suspend().catch(()=>{})}
 return {menu,stop,cameraOff,music(restart=false){if(enabled&&restart)player.currentTime=0;return enabled||orbit?dest.stream:null},suspend(hidden){if(hidden)stop()}};
}
