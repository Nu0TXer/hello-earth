// Dates and precision are layered over the supplied V1 archives. Keep their citations intact.
const Almanac = (() => {
  'use strict';
  const D=86400000,H=3600000;
  const jpegDate=['09-18','T.81 标准获批','https://www.itu.int/rec/T-REC-T.81-199209-I/en'];
  const scienceDates={
    1903:['12-17','试飞','https://www.nps.gov/articles/wright-brothers-national-memorial-site-of-the-first-controlled-powered-flight-teaching-with-historic-places.htm'],
    1960:['04-01','发射','https://science.nasa.gov/mission/tiros/'],
    1968:['12-24','拍摄','https://science.nasa.gov/resource/apollo-8s-iconic-earthrise/'],
    1969:['07-21T02:56:15Z','踏上月面','https://www.nasa.gov/wp-content/uploads/static/history/SP-4029.pdf#page=118'],
    1970:['04-24T13:35Z','发射','https://www.cnsa.gov.cn/n6758823/n6758844/n6760209/n6760218/c6809462/content.html'],
    1972:['12-07','拍摄','https://science.nasa.gov/resource/the-blue-marble/'],
    1990:['04-24','发射','https://science.nasa.gov/mission/hubble/overview/hubble-timeline/hubble-history-timeline-full-text/'],
    1992:jpegDate,
    1996:['01-15','公布'],
    1997:['05-11','比赛结束','https://www.computerhistory.org/tdih/may/11/'],
    1999:['07-23T04:31Z','发射','https://www.nasa.gov/mission/sts-93/'],
    2000:['11-02','进驻','https://www.nasa.gov/missions/station/the-international-space-station-marks-25-years-of-continuous-human-presence/'],
    2003:['10-15','升空','https://www.cnsa.gov.cn/n6758968/n6758972/c6798458/content.html'],
    2004:['03-09','公布','https://science.nasa.gov/mission/hubble/overview/hubble-timeline/hubble-history-timeline-full-text/'],
    2005:['01-14','着陆','https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Europe_reaches_new_frontier_Huygens_lands_on_Titan'],
    2006:['01-15T10:10Z','样品返回','https://www.jpl.nasa.gov/news/nasas-comet-tale-draws-to-a-successful-close-in-utah-desert/'],
    2007:['11-05','月球捕获','https://www.cnsa.gov.cn/n6758823/n6758844/n6760026/n6760028/c6804681/content.html'],
    2008:['09-10','启动'],
    2009:['03-07T03:49:57Z','发射'],
    2010:['10-01','发射'],
    2011:['07-16','入轨'],
    2012:['07-04','宣布发现'],
    2013:['12-14','着陆'],
    2014:['11-12','着陆','https://www.esa.int/Newsroom/Press_Releases/Touchdown%21_Rosetta_s_Philae_probe_lands_on_comet'],
    2015:['07-14','飞掠','https://science.nasa.gov/mission/pluto-exploration/'],
    2016:['09-25','启用','https://www.cas.cn/cm/202609/t20260924_5120977.shtml'],
    2017:['08-17','探测'],
    2018:['08-12T07:31Z','发射'],
    2019:['01-03','着陆','https://www.cnsa.gov.cn/n6758968/n6758973/c10217720/content.html'],
    2020:['12-17','样品返回','https://www.cnsa.gov.cn/n6758968/n6758973/c10217720/content.html'],
    2021:['05-22T02:40Z','驶离平台','https://www.cnsa.gov.cn/n6758823/n6758838/c6812041/content.html'],
    2022:['07-12','首批图像发布会','https://science.nasa.gov/svs/the-james-webb-space-telescope-first-image-release-broadcast-july-12-2022/'],
    2023:['09-24','样品返回'],
    2024:['06-25','样品返回','https://www.cnsa.gov.cn/n6758823/n6758844/n10518102/n10518157/c10570600/content.html'],
    2025:['06-23','公布','https://www.nsf.gov/news/first-imagery-nsf-doe-vera-c-rubin-observatory'],
    2026:['04-11T00:07Z','溅落','https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/']
  };
  const supplements={
    '把一束光暂存起来':['01-24','哈佛报道'],
    '三峡大坝主体工程竣工':['05-20','竣工'],
    '鸭嘴兽的奇妙组合写在基因里':['05-07','研究公布']
  };
  const voyagerURL='https://science.nasa.gov/specials/apps/voyager-vital-signs/table/';
  const additions=[
    ['1957-10-04','发射','地球有了第一颗人造卫星','苏联发射“斯普特尼克一号”。它每隔约 90 分钟绕地球一圈，世界各地的无线电爱好者也能接收它的信号。','https://www.nasa.gov/history/65-years-ago-sputnik-ushers-in-the-space-age/'],
    ['1977-08-20T14:29Z','发射','先出发的是旅行者二号','虽然名字里有一个“二”，旅行者二号却先一步离开地球。十六天后，旅行者一号才启程。',voyagerURL],
    ['1977-09-05T12:56Z','发射','旅行者一号启程','继旅行者二号之后，旅行者一号也踏上了飞往太阳系深处的旅程。',voyagerURL],
    ['1990-02-14','拍摄','回头看，家园只剩一个像素','在旅行者一号拍下的《暗淡蓝点》里，整颗地球只占约一个像素。每个人的家，都在这一个小小的光点里。','https://science.nasa.gov/mission/voyager/voyager-1s-pale-blue-dot/'],
    ['2000-02-29','拍摄','闰日里的一颗小行星','这一天，NEAR 探测器从约 289 公里外拍下小行星爱神星。照片上，约 30 米宽的细节也能分辨出来。','https://science.nasa.gov/resource/the-sculptured-surface-of-eros/'],
    ['2006-01-19T19:00Z','发射','新视野号向冥王星出发','一枚火箭从卡纳维拉尔角升空，送走了这艘要飞行九年多才会抵达冥王星附近的探测器。','https://nssdc.gsfc.nasa.gov/spacewarn/spx627.html','https://science.nasa.gov/mission/pluto-exploration/'],
    ['2006-07-01','通车','铁路通到了拉萨','青藏铁路格尔木至拉萨段全线通车。人们从这一天起可以乘火车进藏。','https://www.nra.gov.cn/xwzx/xwxx/xwlb/202607/t20260701_351532.shtml'],
    ['2006-08-11T22:15Z','发射','两颗卫星，同乘一枚火箭','阿丽亚娜五号从法属圭亚那升空。约半小时后，两颗通信卫星进入预定的转移轨道。','https://www.esa.int/articles/about-us/directorates/space-transportation/ariane-5-launches-two-telecommunications-satellites'],
    ['2006-08-24','决议','太阳系的行星有了新定义','国际天文学联合会通过决议，把冥王星列为矮行星。天上的它依旧沿着原来的轨道运行。','https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx']
  ];
  const techDates={
    '硬盘存储':['09-04','IBM 内部公布','https://www.storagenewsletter.com/2018/03/08/myths-about-ibm-ramac-first-hdd/'],
    '鼠标公开演示':['12-09','公开演示','https://computerhistory.org/sri-mouse-mn052024/'],
    '电子表格 VisiCalc':['05-11','公开演示','https://www.computerhistory.org/tdih/may/11/'],
    '微软 Word':['10-25','1.0 发布','https://www.microsoft.com/en-us/microsoft-365/word/history-of-microsoft-word'],
    'Photoshop':['02-19','1.0 发布','https://blog.adobe.com/en/publish/2015/02/25/adobe-explains-it-all-photoshop'],
    'JPEG 照片':jpegDate,
    'PDF 文档':['06-15','Acrobat 1.0 发布','https://blog.adobe.com/en/publish/2015/06/18/who-created-pdf'],
    '网页里的 JavaScript':['12-04','联合公告','https://wirfs-brock.com/allen/jshopl.pdf#page=145'],
    '家用 Wi-Fi':['07-21','兼容 AirPort 的 iBook 亮相','https://support.apple.com/en-la/112297'],
    '能发照片的手机':['11-01','J-SH04 在日本开售','https://k-tai.watch.impress.co.jp/docs/special/20th/1286566.html'],
    'Roomba 扫地机器人':['09-18','产品亮相','https://media.irobot.com/2002-09-18-iRobot-Introduces-Roomba-Intelligent-FloorVac-The-First-Automatic-Floor-Cleaner-In-The-U-S'],
    '支付宝公司成立':['12-08','公司成立','https://star.sse.com.cn/disclosure/listedinfo/bulletin/star/c/688688_20201022_1.pdf#page=119'],
    '按需租用的云服务器':['08-24','EC2 测试版公告','https://aws.amazon.com/about-aws/whats-new/2006/08/24/announcing-amazon-elastic-compute-cloud-amazon-ec2---beta/'],
    '第一代 iPhone':['06-29','美国开售','https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/'],
    '积木编程 Scratch':['05-14','MIT 对外介绍','https://news.mit.edu/2007/resnick-scratch'],
    '第一代 iPad':['04-03','Wi-Fi 版美国开售','https://www.apple.com/newsroom/2010/03/05iPad-Available-in-US-on-April-3/'],
    '微信':['01-21','1.0 测试版发布','https://bh.wxfy.gov.cn/article/detail/2015/04/id/1584945.shtml'],
    '铁路 12306 网络购票':['06-12','网上购票上线','https://m.12371.gov.cn/content/2024-12/09/content_479362.html'],
    'iPhone 内置 Siri':['10-14','iPhone 4S 开售','https://www.apple.com/newsroom/2011/10/04Apple-Launches-iPhone-4S-iOS-5-iCloud/'],
    '树莓派电脑':['02-29','首款发布','https://www.raspberrypi.com/news/raspberry-jams-celebrate-8th-birthday/'],
    '微信红包':['01-27','功能上线','https://www.spp.gov.cn/llyj/201608/t20160812_163307.shtml'],
    'Apple Watch':['04-24','首批市场开售'],
    '第一代 AirPods':['12-13','开放网购','https://www.apple.com/newsroom/2016/12/apple-airpods-are-now-available/'],
    '微信小程序':['01-09','上线','https://www.ncac.gov.cn/xxfb/yjdt/201903/t20190308_49474.html'],
    '复兴号列车':['06-26','京沪首发','https://www.nra.gov.cn/tlfc/yxfc/202204/t20220405_293363.shtml'],
    '铁路电子客票试点':['11-22','海南试点'],
    '中国内地 5G 商用':['10-31','雄安启动商用'],
    '北斗三号全球服务':['07-31','开通'],
    '全国推行电子驾驶证':['12-10','全面推行'],
    'ChatGPT':['11-30','公开发布'],
    '文心一言面向公众开放':['08-31','公众开放'],
    '圈选搜索':['01-31','部分机型上线'],
    'DeepSeek-R1':['01-20','模型发布'],
    'GPT-5.4':['03-05','模型发布']
  };
  const enriched=(entry,fields)=>{
    if(!fields) return entry;
    const [day,kind,source]=fields;
    return {...entry,stamp:entry.year+'-'+day,kind,source};
  };
  const science=[
    ...Era.science.map(r=>enriched(r,scienceDates[r.year])),
    ...MoreScience.map(r=>enriched(r,supplements[r.title])),
    ...additions.map(([stamp,kind,title,text,url,source])=>({stamp,kind,title,text,url,source,year:+stamp.slice(0,4)}))
  ];
  const tech=Era.tech.map(r=>enriched(r,techDates[r.title]));

  // When sources give just a publication date, do not invent a UTC midnight for it.
  function localize(record,zone) {
    if(!record.stamp) return record;
    if(!record.stamp.endsWith('Z')) return {...record,date:record.stamp};
    const {iso,time,utc}=Chrono.local(Date.parse(record.stamp),zone);
    return {...record,date:iso,year:+iso.slice(0,4),time,utc};
  }
  function timeline(birth,zone,now) {
    const year=+birth.slice(0,4), today=Chrono.local(now,zone).iso;
    const order=(a,b)=>(a.year-b.year)||((a.date||'z').localeCompare(b.date||'z'))||((a.time||'').localeCompare(b.time||''));
    const known=r=>r.time ? Date.parse(r.stamp)<=now : r.date ? r.date<=today : r.year<=+today.slice(0,4);
    const records=science.filter(r=>Math.abs(r.year-year)<=1).map(r=>localize(r,zone)).filter(r=>r.year===year&&known(r));
    const products=tech.map(r=>localize(r,zone)).filter(known);
    // The science and technology archives both describe the same JPEG approval.
    const onDay=[...records,...products].filter(r=>r.date===birth);
    return {
      day:onDay.filter((r,i)=>onDay.findIndex(x=>x.url===r.url&&x.source===r.source)===i).sort(order),
      annual:records.filter(r=>r.date!==birth).sort(order),
      later:products.filter(r=>r.date?r.date>birth:r.year>year).sort(order)
    };
  }

  // Open-Meteo applies a single offset to an entire request, even when DST changes.
  // Fetch UTC samples and slice the true civil day here. Precipitation is end-labelled.
  const iso=t=>new Date(t).toISOString().slice(0,10);
  function weatherDay(date,site,now) {
    const {start,end}=Chrono.day(date,site);
    const first=Math.ceil(start/H)*H;
    const aligned=start%H===0&&end%H===0;
    const last=aligned?end:Math.floor((end-1)/H)*H;
    const recent=end>now-6*D;
    return {
      date,site:{...site},start,end,first,last,aligned,recent,
      available:date>='1940-01-01'&&first>=Date.UTC(1940,0,1)&&start<=now,
      key:JSON.stringify([date,site.lat,site.lon,site.zone,site.name,recent])
    };
  }
  function weatherURL(day) {
    if(!day.available) return null;
    const {lat,lon}=day.site;
    const query=new URLSearchParams({
      latitude:lat.toFixed(4),longitude:lon.toFixed(4),start_date:iso(day.first),end_date:iso(day.last),
      hourly:'temperature_2m,precipitation,weather_code',timezone:'GMT',timeformat:'unixtime',cell_selection:'nearest'
    });
    if(!day.recent) query.set('models','era5');
    return (day.recent?'https://api.open-meteo.com/v1/forecast?':'https://archive-api.open-meteo.com/v1/archive?')+query;
  }
  const codes={0:'晴',1:'大部晴朗',2:'局部多云',3:'阴',45:'雾',48:'雾凇',51:'微弱毛毛雨',53:'毛毛雨',55:'强毛毛雨',
    56:'冻毛毛雨',57:'冻毛毛雨',61:'小雨',63:'中雨',65:'大雨',66:'冻雨',67:'冻雨',71:'小雪',73:'中雪',75:'大雪',
    77:'米雪',80:'小阵雨',81:'阵雨',82:'强阵雨',85:'阵雪',86:'强阵雪',95:'雷雨',96:'雷雨伴冰雹',97:'强雷雨',99:'强雷雨伴冰雹'};
  class WeatherError extends Error {}
  function check(ok,label) {
    if(!ok) throw new WeatherError(label);
  }
  function checkCell(day,data) {
    const {lat,lon}=day.site,{latitude,longitude}=data||{};
    check([latitude,longitude].every(Number.isFinite)&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180,'数据缺少有效的经纬度。');
    const rad=Math.PI/180;
    const v=Math.sin((latitude-lat)*rad/2)**2+Math.cos(latitude*rad)*Math.cos(lat*rad)*Math.sin((longitude-lon)*rad/2)**2;
    // At the equator the farthest corner of a 0.25° ERA5 cell is about 20 km away.
    check(12742*Math.asin(Math.sqrt(Math.min(1,v)))<=25,'数据网格与所选坐标相距过远。');
  }
  const tempOk=t=>Number.isFinite(t)&&t>=-110&&t<=80;
  const rainOk=p=>Number.isFinite(p)&&p>=0;
  const codeLabel=v=>Number.isInteger(v)?codes[v]:undefined;
  // Daily V1 imports are acceptable only if the supplied fixed-offset day matches exactly.
  function legacyWeather(day,data) {
    const d=data.daily,u=data.daily_units;
    let validZone=false;
    try {
      validZone=typeof data.timezone==='string'&&[day.start,day.end-1].every(
        t=>Chrono.local(t,data.timezone).offset*3600===data.utc_offset_seconds);
    } catch { /* A zone unknown to this browser cannot be verified. */ }
    check(validZone&&day.end-day.start===D&&Number.isInteger(data.utc_offset_seconds)&&
      day.start+data.utc_offset_seconds*1000===Date.parse(day.date),'日汇总的时差或日界与出生地不符。请使用本页的 UTC 逐小时数据。');
    check(Array.isArray(d?.time)&&d.time.filter(s=>s===day.date).length===1,'数据缺少对应的本地日期或存在重复日期。');
    check([d.temperature_2m_max,d.temperature_2m_min].every(a=>Array.isArray(a)&&a.length===d.time.length),'日气温数据不完整。');
    const i=d.time.indexOf(day.date),hi=d.temperature_2m_max?.[i],lo=d.temperature_2m_min?.[i],rain=d.precipitation_sum?.[i];
    check([hi,lo].every(tempOk)&&hi>=lo&&u?.temperature_2m_max==='°C'&&u?.temperature_2m_min==='°C','日气温缺失或单位不符。');
    return {lo,hi,rain:rainOk(rain)&&u.precipitation_sum==='mm'?rain:null,
      condition:codeLabel(d.weather_code?.[i]),legacy:true};
  }
  function decodeWeather(day,data,manual=false) {
    check(day.available,'这一天没有完整的天气档案。');
    checkCell(day,data);
    if(manual&&data.daily&&!data.hourly) return legacyWeather(day,data);
    const d=data.hourly,u=data.hourly_units;
    check(data.utc_offset_seconds===0&&/^(?:Etc\/)?(?:GMT|UTC)$/.test(data.timezone)&&u?.time==='unixtime',
      '时区或时间格式不符。请使用本页提供的 UTC 逐小时数据。');
    check(Array.isArray(d?.time)&&Array.isArray(d.temperature_2m)&&d.temperature_2m.length===d.time.length&&u.temperature_2m==='°C',
      '逐小时气温或单位不完整。');
    const index=new Map();
    d.time.forEach((s,i)=>{
      check(Number.isSafeInteger(s)&&s%3600===0&&!index.has(s*1000),'时间戳无效或重复。');
      index.set(s*1000,i);
    });
    let lo=Infinity,hi=-Infinity,rain=day.aligned&&u.precipitation==='mm'&&Array.isArray(d.precipitation)?0:null;
    let n=0,noon=Infinity,condition,clock;
    for(let t=day.first;t<day.end;t+=H) {
      const i=index.get(t);
      check(i!==undefined,'数据日期不符，或未覆盖完整的当地日。');
      const temp=d.temperature_2m[i];
      check(tempOk(temp),'气温数据缺失，无法核实全天范围。');
      lo=Math.min(lo,temp);hi=Math.max(hi,temp);n++;
      const local=Chrono.local(t,day.site.zone),dist=Math.abs(local.hour-12);
      if(dist<noon) {
        noon=dist;clock=local.time;
        condition=Array.isArray(d.weather_code)?codeLabel(d.weather_code[i]):undefined;
      }
      if(rain!==null) {
        const p=d.precipitation[index.get(t+H)];
        rain=rainOk(p)?rain+p:null;
      }
    }
    check(n>0,'没有可用的逐小时气温。');
    return {lo,hi,rain,n,clock,condition};
  }

  // Ignore stale callbacks even if a fetch implementation does not honour AbortSignal.
  function weatherSession(notify,request=(...args)=>fetch(...args),timeout=10500) {
    let day,active;
    function cancel() {
      if(!active) return;
      clearTimeout(active.timer);
      const ctl=active.ctl;
      active=null;
      ctl.abort();
    }
    function select(next) {
      if(next&&next.key===day?.key) return;
      cancel();
      day=next;
      notify({status:'ready',day});
    }
    function failure(error) {
      notify({day,status:'error',message:error instanceof WeatherError?error.message:'未能连接天气服务。'});
    }
    function imported(json) {
      if(!day?.available) return;
      cancel();
      try {
        const result=decodeWeather(day,JSON.parse(json),true);
        notify({status:'result',day,result,manual:true});
      } catch(error) {
        failure(error instanceof SyntaxError?new WeatherError('请粘贴完整的 JSON 数据。'):error);
      }
    }
    async function lookup() {
      if(!day?.available) return;
      cancel();
      const url=weatherURL(day);
      const ticket=active={ctl:new AbortController()};
      ticket.timer=setTimeout(()=>{
        if(ticket!==active) return;
        cancel();
        failure(new WeatherError('天气服务响应超时。'));
      },timeout);
      notify({status:'loading',day,url});
      try {
        const response=await request(url,{signal:ticket.ctl.signal,referrerPolicy:'no-referrer',
          credentials:'omit',cache:'no-store',redirect:'error'});
        if(ticket!==active) return;
        check(response.ok,'天气服务暂时无法提供数据。');
        const data=await response.json();
        if(ticket===active) notify({day,status:'result',result:decodeWeather(day,data)});
      } catch(error) {
        if(ticket===active) failure(error);
      } finally {
        clearTimeout(ticket.timer);
        if(ticket===active) active=null;
      }
    }
    return {select,lookup,imported};
  }

  const byId=id=>document.getElementById(id);
  function add(parent,tag,value,cls) {
    const node=document.createElement(tag);
    if(value) node.textContent=value;
    if(cls) node.className=cls;
    parent.append(node);
    return node;
  }
  function link(parent,title,url,cls) {
    const node=add(parent,'a',title,cls);
    node.href=url;node.target='_blank';node.rel='noreferrer noopener';
    return node;
  }

  function weatherView({status,day,result,manual,message,url}) {
    const output=byId('weather'),button=byId('meteo'),raw=byId('raw'),paste=byId('paste');
    const recent=day?.recent;
    const model=recent?'近期预报模型':'ERA5 历史再分析';
    output.dataset.status=status;
    output.replaceChildren();
    if(status==='ready') {
      byId('weatherjson').value='';
      paste.open=false;
      raw.hidden=true;raw.removeAttribute('href');
      button.textContent='查询天气 ↗';
    }
    paste.hidden=button.hidden=!day?.available;
    button.disabled=status==='loading';
    if(!day?.available) {
      output.textContent=day?'天气档案始于 1940 年，无法覆盖所选地点的完整一天。':'请先填好出生日期和地点。';
      return;
    }
    const localStart=Chrono.local(day.start,day.site.zone).utc;
    const localEnd=Chrono.local(day.end-1,day.site.zone).utc;
    const zone=localStart===localEnd?localStart:localStart+' → '+localEnd;
    const label=day.site.name+' · '+day.date+' · '+zone;
    if(status==='ready') {
      add(output,'span',label,'wx-place');
      add(output,'span','点击查询后，向 Open-Meteo 发送覆盖当地这一天的 UTC 日期范围及坐标，读取'+model+'数据。');
    } else if(status==='loading') {
      raw.href=url;raw.hidden=false;
      output.textContent='正在读取 '+label+' 的网格数据…';
      button.textContent='查询中…';
    } else if(status==='error') {
      add(output,'span',label,'wx-place');
      add(output,'span',message+'可重新查询或手动导入。');
      button.textContent='重试 ↗';
    } else {
      button.textContent='重新查询 ↗';
      paste.open=false;byId('weatherjson').value='';
      const {lo,hi,condition,clock,rain,n,legacy}=result;
      add(output,'span',label,'wx-place');
      add(output,'strong',lo.toFixed(1)+' – '+hi.toFixed(1)+' °C','wx-temp');
      if(condition) add(output,'span',(clock?clock+' 附近 ':'')+condition,'wx-condition');
      const rainfall=rain!==null?'降水 '+rain.toFixed(1)+' mm':
        day.aligned||legacy?'降水数据缺失':'日界不在 UTC 整点，未合计降水';
      add(output,'span',(legacy?'原日汇总':n+' 次逐小时采样')+' · '+rainfall,'wx-measures');
      if(manual) add(output,'span','手动导入 · 数据来源和模型请以原文件为准。');
      else {
        const ref=recent?'https://open-meteo.com/en/docs':'https://open-meteo.com/en/docs/historical-weather-api';
        link(output,'Open-Meteo ↗',ref,'wx-ref');
        add(output,'span',' · '+model+' · 按当地日汇总');
      }
    }
    if(!manual) add(output,'span',recent?'近期模型包含预报成分，可能与气象站实测有别。':
      '再分析结合观测与模型，网格估计可能与气象站实测有别。','wx-note');
  }
  const weather=weatherSession(weatherView);
  function setupWeather() {
    byId('weatherjson').setAttribute('autocomplete','off');
    byId('weatherjson').spellcheck=false;
    byId('paste').querySelector('p').textContent='可粘贴已保存的 Open-Meteo JSON。也可先点击查询，再从“打开原始数据”复制完整结果。导入仅在本地进行。';
    byId('meteo').onclick=weather.lookup;
    byId('usejson').onclick=()=>weather.imported(byId('weatherjson').value);
  }
  function clearWeather() {
    weather.select(null);
  }

  function drawRecord(parent,r) {
    const item=add(parent,'article','','era-entry');
    const when=add(item,'div','','era-when');
    add(when,'strong',r.date||String(r.year));
    if(r.time) {
      add(when,'span',r.time+' '+r.utc);
      add(when,'small',r.stamp.slice(0,10)+' '+r.stamp.slice(11,16)+' UTC');
    } else add(when,'small',r.date?'档案日期':'仅记年份');
    const body=add(item,'div','','era-fact');
    const head=add(body,'h4');
    const a=link(head,r.title+' ↗',r.url);
    a.setAttribute('aria-label',r.title+'，阅读原始资料，新窗口打开');
    if(r.kind) {
      if(r.source) {
        const source=link(head,r.kind+' ↗',r.source,'era-source');
        source.title='核对日期与事件';
        source.setAttribute('aria-label',r.title+'，核对'+r.kind+'日期，新窗口打开');
      } else add(head,'span',r.kind,'era-source');
    }
    add(body,'p',r.text);
  }
  function grouped(parent,heading,items,amount,empty,control) {
    const board=control?parent:add(parent,'div','','era-group');
    const head=control?null:add(board,'div','','era-header');
    if(head) add(head,'h3',heading);
    const box=control?parent:add(board,'div');
    const btn=control||add(head,'button','','textBtn');
    btn.type='button';btn.hidden=items.length<=amount;
    function update(open) {
      btn.textContent=open?'收起 ↑':'展开全部 '+items.length+' 项 ↓';
      btn.setAttribute('aria-expanded',String(open));
      box.replaceChildren();
      if(!items.length) add(box,'p',empty,'era-empty');
      for(const row of open?items:items.slice(0,amount)) drawRecord(box,row);
      btn.onclick=()=>update(!open);
    }
    update(false);
    return board;
  }
  function drawPast(date,site,now) {
    const {day,annual,later}=timeline(date,site.zone,now);
    byId('year').textContent=date.slice(0,4);
    const intro=byId('yearintro');
    intro.replaceChildren();
    add(intro,'span','出生地 · '+site.name+'　'+date,'era-place');
    add(intro,'span','有时刻的记录换算到出生地，仅有日期的沿用档案日期。');
    const box=byId('discover');
    box.replaceChildren();
    grouped(box,'出生那一天',day,3,'这份年鉴里，还没有与你出生日期相同的记录。').classList.add('era-day');
    grouped(box,'出生当年',annual,3,day.length?'当年的其他记录还有待补充。':'这一年的记录还有待补充。');
    const section=byId('past');
    section.querySelector('.sectionHead h3').textContent='你出生后的技术里程碑';
    section.querySelector('.sectionHead + .fine').textContent='按演示、发布、开售或推广等具体节点排列。技术可能早有原型，普及也需要时间。仅记年份的条目从次年算起。';
    grouped(byId('technologies'),null,later,4,'年鉴里暂时没有比你出生日期更晚的技术记录。',byId('switchTech'));
  }
  let ready=false,last;
  function render(date,site,now=Date.now()) {
    if(!ready) {setupWeather();ready=true;}
    const day=weatherDay(date,site,now);
    weather.select(day);
    const key=day.key+Chrono.local(now,site.zone).iso;
    if(key!==last) {drawPast(date,site,now);last=key;}
  }
  return Object.freeze({render,clearWeather,timeline,weatherDay,weatherURL,decodeWeather,weatherSession});
})();
