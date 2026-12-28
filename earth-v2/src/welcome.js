// An optional English front door. Chrono and Journey always receive the same civil inputs.
const Welcome=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const cities={
    北京:'Beijing',汕头:'Shantou',广州:'Guangzhou',潮州:'Chaozhou',揭阳:'Jieyang',深圳:'Shenzhen',上海:'Shanghai',
    南京:'Nanjing',杭州:'Hangzhou',武汉:'Wuhan',长沙:'Changsha',西安:"Xi’an",成都:'Chengdu',重庆:'Chongqing',
    福州:'Fuzhou',厦门:'Xiamen',香港:'Hong Kong',澳门:'Macao',台北:'Taipei',拉萨:'Lhasa',乌鲁木齐:'Ürümqi',
    哈尔滨:'Harbin',东京:'Tokyo',新加坡:'Singapore',伦敦:'London',纽约:'New York',悉尼:'Sydney',加德满都:'Kathmandu',
    加尔各答:'Kolkata',奥克兰:'Auckland',巴黎:'Paris',特罗姆瑟:'Tromsø',开罗:'Cairo',洛杉矶:'Los Angeles',
    布宜诺斯艾利斯:'Buenos Aires',自选地点:'Custom location'
  };
  const stars={天狼星:'Sirius',老人星:'Canopus',南门二:'Alpha Centauri',大角星:'Arcturus',织女星:'Vega',五车二:'Capella',
    参宿七:'Rigel',南河三:'Procyon',水委一:'Achernar',参宿四:'Betelgeuse',马腹一:'Hadar',牛郎星:'Altair',十字架二:'Acrux',
    毕宿五:'Aldebaran',角宿一:'Spica',心宿二:'Antares',北河三:'Pollux',北落师门:'Fomalhaut',天津四:'Deneb',轩辕十四:'Regulus',
    北河二:'Castor',北极星:'Polaris'};
  const names={...cities,...stars,新月:'New moon',蛾眉月:'Waxing crescent',上弦月:'First quarter',盈凸月:'Waxing gibbous',
    满月:'Full moon',亏凸月:'Waning gibbous',下弦月:'Last quarter',残月:'Waning crescent',北京时间:'Beijing time',固定时差:'Fixed offset'};
  const direct={
    ...names,'生日观测手记':'Earth Journal','星空与月相':'Night sky','科学年鉴':'Almanac','未来天象':'Sky events',
    '探索宇宙':'Explore','保存纪念卡':'Save card','回到你出生的那一天，看故乡从晨光走入星夜。':'See the light over your hometown on the day you were born.',
    '出生日期':'Birth date','出生地':'Place','搜索':'Find','出生时间':'Time','选填':'optional','自定义':'Custom','同出生地':'Birthplace',
    '纬度 °N':'Lat °N','经度 °E':'Lon °E','UTC 时差 / 时':'UTC ± h','回到这一天':'Relive the day','看当晚星空':'Night sky',
    '减少动态效果':'Reduce motion','按当日天文位置模拟光照，云层和灯光为示意':'Modelled sunlight · illustrative clouds and city lights',
    '拖动旋转 · 按当日天文位置模拟光照，云层和灯光为示意':'Drag to rotate · modelled sunlight, illustrative clouds and lights',
    '当地星图 · 北上东左，正中是天顶':'Local sky · north up, east left, zenith at centre',
    '从初见地球，到遇见宇宙':'From Earth to infinity','全部体验 ↗':'All scenes ↗',
    '初见':'First Light','仰望':'Look Up','远航':'Beyond','造物':'Creation','回家':'Home',
    '返回当日概览':'Back to overview','返回出生时刻':'Back to birth','重播':'Replay','跳过回放':'Skip',
    '下一幕':'Next','继续':'Play','暂停':'Pause','从头看':'Restart','看地球':'Earth','看星图':'Stars',
    '日落':'Sunset','日出':'Sunrise','正午':'Noon','入夜':'Dusk','晨光':'Dawn','出生':'Birth','白昼':'Day','夜空':'Night',
    '起点':'Start','极昼':'Polar day','极夜':'Polar night','无日出':'No sunrise','无日落':'No sunset',
    '那一晚的星空':'The sky that night','天色仍亮':'Still light outside','你来到世界的那一刻':'The moment you arrived',
    '太阳没有落下':'A day without sunset','太阳没有升起':'A day without sunrise','天亮之前':'Before dawn','星光接过了夜晚':'Night takes the stage',
    '太阳行至中天':'Solar noon','影子渐渐拉长':'Shadows grow longer','下一场精选':'Next event',
    '天光可能遮住星星。点选亮星查看方位。':'Daylight may hide stars. Select a star to locate it.',
    '点选亮星，看看它在天空的哪个方向。':'Select a star to find its direction.',
    '已走过的日历天数':'Calendar days','日出约':'Sunrises ≈','日落约':'Sunsets ≈','次':'','天':'days',
    '那一天的天空':'The sky that day','当天的天气':'Local weather','查询天气 ↗':'Request weather ↗','离线导入查询结果':'Import offline weather',
    '寻找你的城市':'Find a city','联网搜索':'Search online','关闭':'Close','输入时先匹配内置城市。点击联网搜索会将城市名发给 Open-Meteo，地名来自 GeoNames。':'Type to search offline. Online search sends the place name to Open-Meteo. Data by GeoNames.',
    '没有匹配的内置城市，可选择联网搜索。':'No offline match. Try an online search.','正在查找…':'Searching…','没有找到城市，请更换关键词。':'No results. Try another name.',
    '查询暂不可用，请使用内置城市或手动设置经纬度。':'Offline. Select a listed city or enter coordinates.',
    '这个时间出现了两次，请选择对应的时区':'This time occurs twice. Choose the offset.',
    '选择第一次或第二次':'Select an occurrence',
    '地球版':'Globe','星图版':'Sky','隐藏年份':'Hide year','隐藏地点':'Hide place','隐藏年龄':'Hide age',
    '下载图片 ↓':'Save PNG ↓','手机可长按图片保存。图片只在此设备上生成。':'Generated on this device. On mobile, hold the image to save.',
    '亮边按当地地平线旋转，纹理为示意':'Bright limb oriented to the local horizon · illustrative surface'
  };
  const events={
    日全食:'Total solar eclipse',日环食:'Annular solar eclipse',日偏食:'Partial solar eclipse',日食:'Solar eclipse',
    半影月食:'Penumbral lunar eclipse',月全食:'Total lunar eclipse',月偏食:'Partial lunar eclipse',
    水星凌日:'Transit of Mercury',小行星近地:'Apophis flyby',彗星回归:'Return of Halley’s Comet'
  };
  const eventPattern=new RegExp(Object.keys(events).join('|'),'g');
  Object.assign(direct,events,{
    '，人类走到了哪里':' · A year in science','出生那一天':'On your birthday','出生当年':'The year you were born',
    '你出生后的技术里程碑':'Technology since your birth','档案日期':'Archive date','仅记年份':'Year only',
    '有时刻的记录换算到出生地，仅有日期的沿用档案日期。':'Timed events use your birth zone. Date-only records keep their original dates. Archive entries are in Chinese. Follow the links to read the original sources.',
    '这份年鉴里，还没有与你出生日期相同的记录。':'This archive has no entry for your exact birth date.',
    '当年的其他记录还有待补充。':'No other entries for this year.','这一年的记录还有待补充。':'No entries for this year.',
    '按演示、发布、开售或推广等具体节点排列。技术可能早有原型，普及也需要时间。仅记年份的条目从次年算起。':'Ordered by demonstration, launch, sale or rollout. Prototypes may predate these milestones. Year-only records start with the next calendar year.',
    '年鉴里暂时没有比你出生日期更晚的技术记录。':'No later technology milestones in this selection.',
    '收起 ↑':'Show less ↑','收起列表 ↑':'Show less ↑','下一次，抬头见':'The next time you look up','当前观测地':'Viewing from ',
    '在我的城市看':'My location','全球精选':'Worldwide','未来 10 年':'Next 10 years','未来 30 年':'Next 30 years','至 2100 年':'Through 2100',
    '存入日历 .ics':'Save .ics','已生成 .ics 文件。':'Calendar file generated.','此窗口已结束，请重新选择。':'This window has ended. Choose another.',
    '以观测地的日期显示全球事件。查看详情可核对原始时标，全球发生不保证当地可见。':'Global events use the date at your viewing location. Open an entry for the original time scale. Visibility varies by location.',
    '优先推荐食甚较高、变化明显的天象。日期按当地主要观测时刻，方位自正北顺时针量起。天气和遮挡另计。':'We favour conspicuous eclipses high above the horizon. Dates follow the local viewing window. Azimuth is clockwise from true north. Check the weather and your horizon.',
    '这段时间暂无收录的天象。可以试试更长的时间范围。':'No events in this selection. Try a longer interval.',
    '当地不可见':'Not visible','当地可见':'Visible','仅可见部分过程':'Part of event','资料不足':'Uncertain','仅有年份':'Year only',
    '如何判断可见性与时间':'How we estimate times and visibility',
    '月心在地平线上方的时段与食相相交。':'The Moon’s centre is above the horizon during at least part of the eclipse.',
    '整场月食期间，月心都在当地地平线下。':'The Moon’s centre is below the horizon throughout the eclipse.',
    '当地与月球半影没有交集。':'The Moon’s penumbra misses this location.',
    '当地日月视圆相交时，太阳中心位于地平线下。':'The Sun’s centre is below the horizon during local overlap.',
    '接近日偏食边界，需以更新的高精度食带图确认。':'Near the partial eclipse boundary. Check an updated high-resolution path map.',
    '接触时刻超出本页所用 NASA 根数的验证区间。':'Contact times fall outside the validated interval for these NASA elements.',
    '靠近中心食带边界，只确认日食，无法可靠区分全食、环食或偏食。':'Near the central path boundary. An eclipse is predicted but its local type is uncertain.',
    '按本站坐标求日月视圆相切时刻，只取太阳中心在地平线上方的时段。':'Local solar contacts are filtered to times when the Sun’s centre is above the horizon.',
    '只有地心接触时刻，未计算本站的视差、太阳高度及接触时刻。宜看专业直播。':'Only geocentric contacts are available. Local parallax, solar altitude and contact times are unknown. Use a professional livestream.',
    '只给出最接近地球的时刻。当地亮度、轨迹与可见时段需查站心星历。':'Only the closest approach time is provided. Brightness, path and visibility require a local ephemeris.',
    '仅有预计年份，亮度和观测窗口仍待后续星历。':'Only the expected year is known. Brightness and viewing windows await later predictions.',
    '当地可见时段已经结束。':'The local viewing window has ended.','亮度变化很轻微，肉眼可能难以分辨。':'The change in brightness can be very subtle.',
    '找一处视野开阔的地方，看看地球的影子。':'Look for Earth’s shadow from a spot with an open horizon.',
    '观测前请再次核对站点与食带。':'Check the observing site against the latest eclipse path before travelling.',
    '请全程使用合规日食眼镜，勿裸眼直视太阳。不可戴日食眼镜透过光学设备观测。':'Use compliant eclipse glasses throughout. Never look at the Sun with unprotected eyes or use eclipse glasses with optical instruments. ',
    'NASA 安全指南 ↗':'NASA safety guide ↗','NASA 安全指引 ↗':'NASA safety guide ↗','目录原文 ↗':'Original listing ↗',
    'NASA 贝塞尔根数 ↗':'NASA Besselian elements ↗','EclipseWise 食相表 ↗':'EclipseWise phases ↗',
    'NASA 星历 ↗':'NASA ephemeris ↗','EclipseWise 星历 ↗':'EclipseWise ephemeris ↗','ESA 近地星历 ↗':'ESA close approach ↗',
    北:'N',南:'S',东:'E',西:'W',半影食始:'Penumbra begins',初亏:'Partial begins',食既:'Central phase begins',
    食甚:'Maximum',生光:'Central phase ends',复圆:'Partial ends',半影食终:'Penumbra ends',地平线下:'Below horizon',
    '关于':'About','海岸线取自':'Coastlines from','。光照基于所选时刻，地表颜色、灯光、云层和背景星野为艺术示意，未使用当天卫星影像。':'. Sunlight follows the selected time. Surface colours, lighting, clouds and background stars are artistic illustrations.',
    '美国海军天文台说明 ↗':'US Naval Observatory ↗','亮星中英对照 ↗':'Star names in English and Chinese ↗',
    '观测日食务必遵循':'For solar eclipses follow the','，不要直接看太阳。':'. Never look directly at the Sun.','回到地球 ↑':'Back to Earth ↑',
    '查看全球精选与当地条件':'Global events and local conditions','当前没有可确认的当地观测窗口':'No confirmed local viewing window.',
    '查询中…':'Loading…','重试 ↗':'Retry ↗','重新查询 ↗':'Refresh ↗','打开原始数据 ↗':'View raw data ↗','读取天气':'Import',
    '天气档案始于 1940 年，无法覆盖所选地点的完整一天。':'The archive begins in 1940 and does not cover this full local date.',
    '请先填好出生日期和地点。':'Select a birth date and location first.',
    '可粘贴已保存的 Open-Meteo JSON。也可先点击查询，再从“打开原始数据”复制完整结果。导入仅在本地进行。':'Paste saved Open-Meteo JSON or request weather first and copy the full raw results. Import stays on this device.',
    '再分析结合观测与模型，网格估计可能与气象站实测有别。':'Reanalysis combines measurements and models. Grid values may differ from local station reports.',
    '近期模型包含预报成分，可能与气象站实测有别。':'Recent values include forecasts and may differ from station observations.',
    '手动导入 · 数据来源和模型请以原文件为准。':'Manual import. See the original file for source and model.',
    '图片仍显示出生年份。':'Your birth year is still visible.','图片包含所选日期、地点、时刻和当前周岁。':'The card includes date, location, time and age.'
  });
  function sectionText(s){
    if(s.startsWith('日食用贝塞尔'))return 'Solar events use Besselian elements. Lunar phases are intersected with the Moon’s time above the horizon. We use geometric centre altitude above 0° at sea level, ignoring terrain, refraction and lunar limb relief. Visible means the whole local event is above the horizon, even if only partial locally. Part of event means rising or setting cuts the event short. Check updated maps near boundaries.';
    if(s.startsWith('食甚及接触'))return 'Predicted contacts and maximum use UT1. Solar elements use TD and ΔT. We approximate UTC with UT1 before converting to local time. Estimates are rounded to minutes. Earth rotation and future time zones may change. Age refers to the displayed date and is approximate for year-only records.';
    if(s.startsWith('日历仅保存'))return 'Calendar files include only the recommended local phase window, viewing site, zone and sources. Recheck near the date. Never use these times to decide when to remove eclipse glasses. ';
    if(s.startsWith('城市采用中心'))return 'City-centre coordinates use your device’s historical IANA time-zone rules, which vary by version. Dates begin in 1900. Custom UTC offsets are fixed. Each minute on the timeline represents equal elapsed time. Sunrise and sunset use a solar centre altitude of −0.833°, civil dusk −6°. Times are approximate to a minute. ';
    if(s.startsWith('星图采用 300'))return 'The approximate chart plots 300 stars with north up, east left and the zenith at centre. Altitudes omit atmospheric refraction and include lunar parallax. Lunar terrain is illustrative and ignores libration. Clouds, obstructions and light pollution affect visibility. ';
    if(s.startsWith('本页在设备上计算'))return 'Your date, birth time and coordinates are calculated locally without persistent storage. Online city search sends the query to Open-Meteo. Satellite images send the chosen date and layer to NASA. Orbit updates contact CelesTrak. The browser may process voice commands online. Camera gestures are analysed locally. Only an explicit weather request sends ';
    if(s.startsWith('发送所需的 UTC'))return ' the UTC date range and coordinates. Historical reanalysis and recent models are grid estimates grouped by local date.';
    if(s.startsWith('点击查询后，向 Open-Meteo'))return 'Requesting weather sends the UTC date range and coordinates to Open-Meteo for '+(s.includes('ERA5')?'ERA5 reanalysis.':'recent model data.');
    if(s.endsWith('可重新查询或手动导入。'))return 'No usable data. Retry or import a complete JSON response for this place and date.';
    if(s.startsWith('正在读取 '))return 'Loading weather grid…';
    if(s.startsWith('已联动隐藏'))return 'Age, lunar phase and weekday hidden. Illustration uses a reference year.'+(s.includes('赤道')?' The sky chart uses 0° N, 0° E.':'');
    if(s.startsWith('已移除城市'))return 'City and coordinates removed. UTC offset retained.'+(s.includes('赤道')?' The sky chart uses 0° N, 0° E.':'');
    if(/^.{0,5}展开全部 \d+ 项/.test(s))return 'Show all '+s.match(/\d+/)[0]+' ↓';
    if(/^\d{4} 年 \d+ 月 \d+ 日$/.test(s))return s.replace(/ 年 (\d+) 月 (\d+) 日/,(_,m,d)=>'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'));
    if(!/出生地 · |观测精选|全球|时段|食|近天顶|凌甚|地心| 看向|最近时刻|最接近地球|^\d+ 周岁$|约 \d+ 岁| 年$|当前 UTC|[东西南北] \d+°/.test(s))return;
    return s.replace(namePattern,k=>names[k]).replace(eventPattern,k=>events[k])
      .replace('出生地 · ','Birthplace · ').replace('观测精选','Featured').replace('当前 UTC','now UTC')
      .replace('全球食甚','Global maximum').replace('全球过程','Global interval').replace('全球时段','Global window')
      .replace('（全球为',' (global type · ').replace('）',')').replace('全球 · ','Global · ')
      .replace('（含半影)',' (incl. penumbra)').replace('当地可见时段','Visible locally')
      .replace('地心过程','Geocentric interval').replace('地心 UT','Geocentric UT').replace('凌甚','Greatest transit')
      .replace(/最近时刻|最接近地球/,'Closest approach').replace('近天顶','near zenith')
      .replace(' 看向',' · ').replace('，仰角约 ',' · Alt ≈ ').replace('仰角约 ','Alt ≈ ')
      .replace('接近地平线，需避开遮挡。','Low altitude. Find an open horizon.')
      .replace(/(正?[东西南北]|[东西南北]{2})(?= \d+°)/g,k=>direction[k.replace('正','')])
      .replace(/(\d+) 周岁/,'Age $1').replace(/约 (\d+) 岁/,'Age ≈ $1').replace(/ 年$/,'');
  }
  const days='日一二三四五六',week=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const direction={北:'N',东北:'NE',东:'E',东南:'SE',南:'S',西南:'SW',西:'W',西北:'NW'};
  const namePattern=new RegExp(Object.keys(names).sort((a,b)=>b.length-a.length).join('|'),'g');
  const translate=s=>{
    if(Object.hasOwn(direct,s))return direct[s];
    if(!/[\u3400-\u9fff]/.test(s))return s;
    const section=sectionText(s);if(section!=null)return section;
    if(s.endsWith('下方保留上次有效结果。')){
      if(s.includes('夏令时'))return 'Select one of the two UTC offsets.';
      if(s.includes('跳过'))return 'This local date or time did not exist. Choose another.';
      if(s.includes('晚于'))return 'Choose a date and time in the past.';
      if(s.includes('纬度'))return 'Check coordinates and offset (in quarter hours).';
      return 'Check the date (1900 or later), time and location.';
    }
    if(s.startsWith('日历天数按出生地'))return 'Calendar dates use your birth zone. Sunrise and sunset estimates assume you stayed there. Unknown birth times count from the start of that date.';
    if(s.startsWith('你已满 '))return s.replace(/你已满 (\d+) 周岁，.*已度过 ([\d,]+) 个完整的 24 小时。/,'Age $1 · $2 full days elapsed');
    if(s.startsWith('北上东左 · 太阳高度'))return s.replace(/.*太阳高度 (.+?) · 300 颗亮星中，(\d+) 颗在地平线上方。.*$/,'Sun $1 · $2 of 300 stars above the horizon. Tap a bright star.');
    if(s.startsWith('这一天，'))return s.includes('极夜')||s.includes('下方')?'The Sun stays near or below the horizon.':'The Sun remains above the horizon.';
    if(s.startsWith('太阳靠近'))return s.replace(/太阳靠近(.+?)方的地平线，高度约 (.*)。/,(_,d,x)=>'Sun near the '+direction[d]+' horizon · '+x);
    if(s.startsWith('月亮在地平线下'))return 'The Moon is below the horizon.';
    if(s.startsWith('月心在地平线下'))return 'Moon centre below the horizon. Refraction may lift its rim.';
    return s.replace(namePattern,k=>names[k])
      .replace(/星期([日一二三四五六])/g,(_,v)=>week[days.indexOf(v)])
      .replace(/^示例 · /,'Sample · ').replace('出生时刻未知，默认以 ','Time unknown · ').replace(' 演示',' preview')
      .replace('出生时刻 ','Born ').replace('截至 ','As of ').replace('太阳高度 ','Sun altitude ')
      .replace('极昼','Polar day').replace('极夜','Polar night').replace('当日无升落','No crossings')
      .replace('白昼 ','Daylight ').replace(/(\d+) 小时 (\d+) 分钟/,'$1h $2m')
      .replace('晨光抵达','Dawn in ').replace('暮色漫过','Dusk in ')
      .replace(/(.+)的太阳在地平线(上|下)方 (.+)。/,(_,p,d,x)=>p+' · Sun '+x+' '+(d==='上'?'above':'below')+' the horizon.')
      .replace('太阳高度约 ','Sun altitude ≈ ').replace(/，地平线上方有 (\d+) 颗编目亮星。/,' · $1 catalogued stars above the horizon.')
      .replace('入夜','Dusk').replace('照亮 ','Illumination ').replace('月龄 ','Moon age ').replace(/([\d.]+) 天$/,'$1 d')
      .replace(/在([东西南北]{1,2})方，仰角约 (.*)。/,(_,d,x)=>' · '+direction[d]+' · '+x)
      .replace(/([东西南北]{1,2})方 (.+?) · 仰角 (.*)/,(_,d,az,h)=>direction[d]+' '+az+' · Alt '+h)
      .replace(/^第(\d+)次/,'#$1').replace('。','.');
  };
  const button=document.createElement('button'),style=document.createElement('style');
  button.id='welcomeLang';button.type='button';button.textContent='EN';
  button.setAttribute('aria-label','English');button.lang='en';
  document.querySelector('.mastActions').prepend(button);
  style.textContent=[
    '.englishIntro #later .observe{letter-spacing:0;flex-wrap:wrap}',
    '.englishIntro #future .evStatus{max-width:120px}',
    '.englishIntro #future .evName{font-family:Georgia,serif}',
    '.englishIntro #future .evBody>p:first-child:before{content:"Archive note · 中文  ";color:var(--gold)}',
    '.englishIntro #past .sectionHead,.englishIntro #later .sectionHead{flex-wrap:wrap;gap:12px}',
    '.englishIntro footer{flex-wrap:wrap;gap:14px}.englishIntro footer details{min-width:0;max-width:100%;overflow-wrap:anywhere}.englishIntro footer details[open]{flex-basis:100%}',
    '.englishIntro .era-header{flex-wrap:wrap}',
    '@media(max-width:600px){.englishIntro #future .evControls>div{gap:15px}.englishIntro #future .inviteText h3{margin-top:52px}.englishIntro #future .evStatus{max-width:99px}.englishIntro #future .eItem>summary{grid-template-columns:1fr auto 14px}}',
    '#welcomeLang{padding:8px 3px;min-height:36px;color:var(--dim);font:13px system-ui,sans-serif}',
    '#welcomeLang:hover{color:var(--gold)}',
    '.englishIntro .brand,.englishIntro .lead,.englishIntro .fields label{letter-spacing:.015em}',
    '.englishIntro .journal{font-family:Georgia,serif;font-size:18px}',
    '.englishIntro #actCards b{font:italic clamp(17px,1.7vw,28px) Georgia,serif;letter-spacing:.015em}',
    '.englishIntro #actCards span{display:none}',
    '.englishIntro .placeHead{gap:3px}',
    '.englishIntro #demo{letter-spacing:0}',
    '.englishIntro #scene{font-family:Georgia,serif}',
    '.englishIntro #story .transport{gap:14px}',
    '.englishIntro #marks button{letter-spacing:0}',
    '.englishIntro #save{letter-spacing:0}',
    '@media(max-width:1140px){header .mastActions{gap:10px}header nav{gap:18px}}',
    '@media(max-width:965px){header nav{display:none}}',
    '@media(max-width:600px){header .mastActions{gap:8px}.englishIntro .cta{gap:17px}.englishIntro .lead{line-height:1.45}.englishIntro #story .transport{gap:12px}.englishIntro .fields small{font-size:9px}.englishIntro #scene{font-size:27px}}',
    '@media(max-width:398px){.mastActions .voyage svg{display:none}header .mastActions{gap:7px}.brand{gap:7px}.englishIntro .journal{font-size:15px}.englishIntro .skyBtn{gap:6px}.englishIntro .cta .primary{min-width:0;padding-inline:15px}.englishIntro .lead{font-size:13px}.englishIntro .input svg{display:none}}',
    '@media(max-width:352px){.brand .journal{letter-spacing:.02em}.brand svg{width:20px}.mastActions #save{padding-inline:7px}.mastActions .voyage{font-size:12px}.englishIntro .cta .primary{padding-inline:12px}.englishIntro #story .transport{gap:8px}}'
  ].join('\n');
  document.head.append(style);
  let active=false;
  const textNodes=new WeakMap();
  function text(node){
    if(node.nodeType!==3)return;
    const source=textNodes.get(node);
    if(!active){
      if(source&&node.data===source.to)node.data=source.from;
      textNodes.delete(node);return;
    }
    if(!node.data.trim()||source&&node.data===source.to)return;
    const host=node.parentElement;
    // Archive prose stays intact. Form values and typed text are never translated.
    if(!host||host.closest('textarea,input,[contenteditable],.era-fact,.evBody>p:first-child'))return;
    const from=node.data,s=from.trim(),tag=host.classList.contains('evName')&&host.parentElement.querySelector('.evStatus.global');
    const v=tag?translate(tag.textContent.trim()):translate(s),to=from.replace(s,()=>v);
    if(to===from)return;
    textNodes.set(node,{from,to});node.data=to;
  }
  const aria=new WeakMap();
  function scan(node){
    if(node.nodeType===3){text(node);return}
    if(node.nodeType!==1||node===button)return;
    const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(walk.nextNode())if(walk.currentNode.parentNode!==button)text(walk.currentNode);
    if(node.id==='later'||node.closest('#later')){
      const labels={'天象目录':'Event catalogue','选择天象时间范围':'Event date range'};
      for(const el of [node,...node.querySelectorAll('[aria-label]')]){
        const value=el.getAttribute('aria-label');
        if(!value)continue;
        if(!active){
          if(aria.has(el))el.setAttribute('aria-label',aria.get(el));
          continue;
        }
        const label=labels[value]||(el.hasAttribute('data-ical')?'Download viewing calendar '+translate(value.replace(/^导出 | 日历文件$/g,'')):'');
        if(label){aria.set(el,value);el.setAttribute('aria-label',label)}
      }
    }
  }
  const roots=['header','#hero','.timebar','#voyages','#count','#observations','#past','#later','footer','#citiesDialog','#postcard'].map(s=>document.querySelector(s));
  const extra=[
    ['.brand','aria-label','Hello, Earth · Back to top'],['#hero','aria-label','A day on Earth'],
    ['#world','aria-label','Drag the globe or use arrow keys. Double-click to reset.'],
    ['#skyHero','aria-label','Local sky. Select a bright star for its position.'],
    ['#hour','aria-label','Local time in minutes'],['#findCity','aria-label','Search cities'],
    ['#reset','aria-label','Reset globe'],['#reset','title','Centre your birthplace'],
    ['#cityQuery','placeholder','City'],['#cityQuery','aria-label','City'],
    ['#postcard','aria-label','Keepsake preview'],['#voyages','aria-label','Cosmic theatre']
  ].map(([s,attr,en])=>{const el=document.querySelector(s);return [el,attr,en,el.getAttribute(attr)]});
  const observer=new MutationObserver(changes=>{
    for(const record of changes){
      if(record.type==='characterData')text(record.target);
      else for(const node of record.addedNodes)scan(node);
    }
  });
  function apply(en){
    observer.disconnect();active=en;
    document.body.classList.toggle('englishIntro',active);
    button.textContent=en?'中文':'EN';button.lang=en?'zh-Hans':'en';button.setAttribute('aria-label',en?'中文':'English');
    for(const [el,k,e,z] of extra)el.setAttribute(k,en?e:z);
    for(const root of roots){
      root.lang=en?'en':'zh-Hans';scan(root);
      if(en)observer.observe(root,{subtree:true,childList:true,characterData:true});
    }
    Atlas.language(en?'en':'zh');
  }
  button.onclick=()=>apply(!active);
  return {city:n=>cities[n]||n,star:n=>stars[n]||n};
})();
