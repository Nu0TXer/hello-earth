# 从全球目录到当地的天空

V1 的 27 条记录和原始链接保留在 `src/history.js`。V2 的 `src/future.js` 补入 2027 年 2 月、8 月两场半影月食及 2028 年 1 月、7 月两场月偏食，共 31 条精选。计算和日历都在本地完成。切换观测地仅刷新推荐，出生地点及历史天气保持原值。

## 怎么读这份预报

- **在我的城市看** 按观测地的地方时显示有机会看到的最深食相。首荐优先考虑有本影变化或日食、参考时刻仰角至少 5° 且窗口至少 1 分钟的事件。条件不足时依次考虑低空事件、半影月食。精选不保证穷尽下一场天象。短列表显示原目录中的近期开头几项及首荐，展开后按时间列出该范围内的全部记录。
- **当地可见** 表示当地从开始到结束都满足几何条件。发生全球日全食时，某地可能全程只见日偏食，条目会标出当地类型。**仅可见部分过程** 表示升落切断了过程，月食的完整过程包括半影。**当地不可见** 表示当地没有相交的可见时段。**资料不足** 表示缺少可靠的当地条件、计算接近食带边界或超出根数验证区间。所有结果忽略天气、地形、建筑和大气折射，采用海平面几何中心高度 0° 界线。中心低于地平线时，折射或上缘可能仍使天体可见。
- **全球精选** 保留只具全球信息的事件。在观测地时区显示全球食甚、凌甚或最近时刻所处的日期，便于与本地日历比较。展开条目可核对原时标及起止时间。
- 对于日期明确的事件，周岁按观测地所示参考日期与生日月日比较。对于仅有年份的条目，显示年份和约龄，不生成日期。事件进行中仍列出，本站可见时段结束后退出当地列表，全球结束后退出全球列表。阿波菲斯按预报最近时刻所在分钟过滤，哈雷彗星按整年过滤。均不生成伪造的观测窗口。
- 二次核查优先使用具体地点、现场视野与最新星历。请全程使用合规日食眼镜，勿裸眼直视太阳，切勿戴日食眼镜透过望远镜等光学设备观测。日历时刻不能用来决定何时摘掉防护。见 [NASA 观测安全指南](https://science.nasa.gov/eclipses/safety/)。

## 日食、月食与时标

[USNO 关于世界时的说明](https://aa.usno.navy.mil/faq/UT) 区分了地球自转时 UT1 与协调世界时 UTC。[USNO 月食计算器](https://aa.usno.navy.mil/data/LunarEclipse) 说明了本站高度、方位及升落的含义。应用以 UT1 近似 UTC，按分钟显示。日食用 TD = UT1 + ΔT 计算星历自变量，每组根数使用出表方随附的 ΔT。全球表采用 EclipseWise 的 UT1 列。计算过程中保留跨日偏移和预报秒数，时区转换只在显示时进行。未来地球自转、民用时标及法定时区规则会变化，特别是几十年后的结果。

**日食** 使用 [NASA 贝塞尔根数定义](https://eclipse.gsfc.nasa.gov/SEcat5/beselm.html)。前五场日食采用 NASA 表，后九场采用 EclipseWise 同页根数。设 H = μ + 东经 − ΔT × 360.98564736629°/86400。用 WGS84 椭球将海平面站点投到基本面，得到 ξ、η 及沿影轴的 ζ。以地球赤道半径为单位，算出轴距和修正半径。

```text
D = hypot(x − ξ, y − η)
L1 = l1 − ζ tan(f1)
L2 = l2 − ζ tan(f2)
```

对 L1 − D 和 |L2| − D 寻峰后分别二分求接触。L2 为负时是本影，L2 为正时是伪本影。以 (L1 − D)/(L1 + L2) 寻当地极大值。再用太阳中心高度求交，局部方位近似采用影轴方向。未模拟高差和月缘山谷。2050 年前后分别取 0.0005 和 0.0015 个地球赤道半径作为擦边保护量。接近外切边界不下可见性结论，接近内切边界只确认有日食。NASA 表明确标出的 t₀ 前后各 3 小时之外不给本站精确结论，例如汕头的 2030-06-01 和 2041-10-25。EclipseWise 表仅在本次全球 P1 至 P4 内使用。远期结果须临近时复核。

**月食** 使用每场 EclipseWise 表的半影、偏食、全食及食甚 UT1 接触时刻。取半影食始、食甚、半影食终的月球天顶点，先展开跨越 ±180° 的经度，再按实际时距作二次插值。利用食甚赤道地平视差和 WGS84 站点位置修正站心月心方向。分别查找高度的极值与零点，把地平线上方时段与食相逐段求交。视差在数小时内视为常数，适合分钟级参考。食甚不可见时以所选阶段可见部分的中点报告方位，避免建议用户在恰好升落的瞬间观察。

[2028 年 12 月的 EclipseWise 表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2028Dec31Tprime.html) 采用 [Herald / Sinnott 地影模型](https://www.eclipsewise.com/pubs/images/21CCLE-Shadows.pdf)。不同地影模型可使接触相差约一分钟。[NASA 世纪目录](https://eclipse.gsfc.nasa.gov/LEcat5/LE2001-2100.html) 对该次全食列出 71.3 分钟，新食相表对应约 72 分钟。页面按实际采用的接触时刻同步修正原文的时长，另有 2043 年约 54 分钟、2058 年约 98 分钟和 2066 年约 59 分钟。V1 条目原件保留供复核。

## 星历索引

下表列全球过程，以 UT1 计，按秒四舍五入。P1、P4 分别为半影首次和末次接触。日期采用食甚所在的目录日期。程序中另存月食各阶段的起止时刻，以及用于站点计算的参数。

| 目录日期 | 类型 | P1 | 食甚 | P4 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 2027-02-20 | 半影月食 | 21:11:49 | 23:12:53 | 翌日 01:13:30 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2027Feb20Nprime.html) |
| 2027-08-02 | 日全食 | 07:30:09 | 10:06:37 | 12:43:09 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2027Aug02Tprime.html) · [NASA 根数](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2027Aug02Tbeselm.html) |
| 2027-08-17 | 半影月食 | 05:23:52 | 07:13:45 | 09:03:14 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2027Aug17Nprime.html) |
| 2028-01-12 | 月偏食 | 02:07:24 | 04:13:01 | 06:18:50 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2028Jan12Pprime.html) |
| 2028-07-06 | 月偏食 | 15:44:03 | 18:19:44 | 20:55:33 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2028Jul06Pprime.html) |
| 2028-07-22 | 日全食 | 00:27:31 | 02:55:26 | 05:23:09 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2028Jul22Tprime.html) · [NASA 根数](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2028Jul22Tbeselm.html) |
| 2028-12-31 | 月全食 | 14:03:27 | 16:52:02 | 19:40:34 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2028Dec31Tprime.html) |
| 2030-06-01 | 日环食 | 03:34:39 | 06:27:59 | 09:21:16 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2030Jun01Aprime.html) · [NASA 根数](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2030Jun01Abeselm.html) |
| 2032-04-25 | 月全食 | 12:21:52 | 15:13:36 | 18:05:10 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2032Apr25Tprime.html) |
| 2033-10-08 | 月全食 | 08:18:27 | 10:55:07 | 13:31:51 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2033Oct08Tprime.html) |
| 2035-09-02 | 日全食 | 前日 23:15:29 | 01:55:30 | 04:35:41 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2035Sep02Tprime.html) · [NASA 根数](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2035Sep02Tbeselm.html) |
| 2037-01-31 | 月全食 | 11:23:54 | 14:00:21 | 16:36:50 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2037Jan31Tprime.html) |
| 2041-10-25 | 日环食 | 前日 22:39:43 | 01:35:02 | 04:30:25 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2041Oct25Aprime.html) · [NASA 根数](https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2041Oct25Abeselm.html) |
| 2043-03-25 | 月全食 | 11:30:49 | 14:30:43 | 17:30:50 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2043Mar25Tprime.html) |
| 2051-10-19 | 月全食 | 16:32:55 | 19:10:23 | 21:47:55 | [食相表](https://eclipsewise.com/lunar/LEprime/2001-2100/LE2051Oct19Tprime.html) |
| 2057-07-01 | 日环食 | 20:56:08 | 23:38:47 | 翌日 02:21:22 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2057Jul01Aprime.html) · 同页根数 |
| 2058-06-06 | 月全食 | 16:32:01 | 19:14:17 | 21:56:29 | [食相表](https://www.eclipsewise.com/lunar/LEprime/2001-2100/LE2058Jun06Tprime.html) |
| 2058-11-16 | 日偏食 | 01:24:07 | 03:21:38 | 05:19:21 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2058Nov16Pprime.html) · 同页根数 |
| 2063-08-24 | 日全食 | 前日 22:46:02 | 01:20:38 | 03:55:19 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2063Aug24Tprime.html) · 同页根数 |
| 2064-02-17 | 日环食 | 03:57:39 | 06:58:50 | 09:59:56 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2064Feb17Aprime.html) · 同页根数 |
| 2066-01-11 | 月全食 | 12:02:18 | 15:03:11 | 18:03:55 | [食相表](https://eclipsewise.com/lunar/LEprime/2001-2100/LE2066Jan11Tprime.html) |
| 2074-01-27 | 日环食 | 03:57:02 | 06:42:35 | 09:28:11 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2074Jan27Aprime.html) · 同页根数 |
| 2085-06-22 | 日环食 | 00:19:24 | 03:19:26 | 06:19:33 | [食相表](https://eclipsewise.com/solar/SEprime/2001-2100/SE2085Jun22Aprime.html) · 同页根数 |
| 2088-04-21 | 日全食 | 07:54:34 | 10:29:57 | 13:05:11 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2088Apr21Tprime.html) · 同页根数 |
| 2089-10-04 | 日全食 | 前日 22:31:36 | 01:13:29 | 03:55:31 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2089Oct04Tprime.html) · 同页根数 |
| 2095-11-27 | 日环食 | 前日 22:06:19 | 01:00:58 | 03:55:39 | [食相表](https://www.eclipsewise.com/solar/SEprime/2001-2100/SE2095Nov27Aprime.html) · 同页根数 |

Eclipse Predictions by Fred Espenak, NASA's GSFC  
Eclipse Predictions by Fred Espenak, [www.EclipseWise.com](https://www.eclipsewise.com/)

## 仅有全球资料的五项

| 事件 | 采用的时间 | 仍缺少的当地证据 |
| --- | --- | --- |
| [阿波菲斯近地](https://science.nasa.gov/solar-system/asteroids/apophis-facts/) | [ESA 近地表](https://neo.ssa.esa.int/search-for-asteroids?des=99942+Apophis&tab=closeapp) 给出 2029-04-13 21:45 UTC | 本站光度、移动轨迹与适宜观测时段 |
| [水星凌日](https://eclipse.gsfc.nasa.gov/transit/catalog/MercuryCatalog.html) | 2032-11-13 06:41–11:07，凌甚 08:54，地心 UT | 本站接触时刻、太阳高度和光学条件 |
| [水星凌日](https://eclipse.gsfc.nasa.gov/transit/catalog/MercuryCatalog.html) | 2039-11-07 07:17–10:15，凌甚 08:46，地心 UT | 同上 |
| [哈雷彗星回归](https://science.nasa.gov/solar-system/comets/1p-halley/) | 预计 2061 年 | 亮度与本站观测时段 |
| [水星凌日](https://eclipse.gsfc.nasa.gov/transit/catalog/MercuryCatalog.html) | 2098-11-10 04:35–09:57，凌甚 07:16，地心 UT | 本站接触时刻、太阳高度和光学条件 |

## 验证与日历

- [NASA 悉尼市表](https://eclipse.gsfc.nasa.gov/SEcirc/SEcircAU/SydneyAUS3.html) 给出 2028-07-22 当地初亏 12:40、食甚 14:01、复圆 15:14、仰角 29°、方位 328°、全食约 3 分 49 秒。本站取悉尼 −33.87°、151.21°，三项预测约为 12:40:42、14:01:27、15:14:39，仰角 28.89°、方位 327.64°，全食约 3 分 49 秒。页面按分钟四舍五入。
- 同场日食，汕头 23.35°、116.68° 在半影之外，香港仅见日偏食。[香港太空馆](https://hk.space.museum/sc/web/spm/resources/special-astronomical-events/solar-eclipse/partial-solar-eclipse-2023.html) 预报香港食甚 09:52、仰角 53.3°、方位 85.8°。本站采用市区近似坐标，得 09:52、53.35°、85.80°。
- [香港天文台 2028 年交食表](https://www.hko.gov.hk/en/gts/astron2028/files/2028eclipses.pdf) 的 12 月月全食五个本影时刻，与本站北京时间结果一致。12 月 31 日 23:07 初亏，次年 1 月 1 日 00:16 食既、00:52 食甚、01:28 生光、02:37 复圆。半影起止与不同模型相差约一分钟。
- 按 [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) 输出 UTF-8、CRLF 和 75 字节折行。仅在主动点击时生成单个可核实且至少 1 分钟的推荐食相日历。起止使用 UTC 的 Z 格式，描述带地点、IANA 时区或手动偏移、方位、星历来源和日食警示。自定义地点包含用户选择的观测地坐标。生日、出生时刻、年龄不进入日历、UID 和文件名。
- 工程目录下运行 `node --test tests/future.test.cjs`，涵盖以上对照，以及全目录时序、全球与本站分别过期、临界日、时差、跨年年龄、南北极、自定义偏移、提醒隐私与折行。
