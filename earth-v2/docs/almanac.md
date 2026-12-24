# 年鉴和天气的资料说明

## 同一天，怎样对照

原版的 `src/history.js` 和 `src/breakthroughs.js` 保留了全部记录和链接。`src/almanac.js` 另列新增内容、日期、事件类型及可交叉核验的出处。页面中标题旁的箭头打开原始资料，类型旁如有第二个箭头，可直接核对该节点的日期。

| 内容 | 总数 | 可定位到日 | 仅记年份 |
| --- | ---: | ---: | ---: |
| 科学与工程（原 142 条，新增 9 条） | 151 | 48 | 103 |
| 技术里程碑 | 38 | 34 | 4 |

1. 有可靠的具体时刻时，把来源中的时间转成 UTC，再按出生地当年的时区规则换算，页面同时标出当地钟点、时差和 UTC 日期时间，精度到分。按本地日归类。例如 [欧洲航天局的 V172 飞行记录](https://www.esa.int/articles/about-us/directorates/space-transportation/ariane-5-launches-two-telecommunications-satellites)载明 2006 年 8 月 11 日 22:15 UTC 升空。伦敦是当晚 23:15，汕头已是 8 月 12 日 06:15。
2. 本版仅核到日的事件标明“档案日期”，按来源记载的日历日期与所填年月日比较。跨时区时，这意味着日期标签相同，实际发生的时刻在出生地可能落在另一天。例如 NASA 为爱神星影像记录的拍摄日是 2000 年 2 月 29 日，年鉴未假设拍摄钟点。
3. “出生那一天”列相同年月日的科学、工程和技术节点。“出生当年”列同年其他科学与工程记录，包括仅记年的条目。JPEG 标准获批在两套原档案中出现，当天合并显示。无同日资料时明示空缺。
4. “你出生后的技术里程碑”按所注明的演示、公告、开售、开通或推广节点比较。可确定月日的条目须晚于生日且不晚于当地今天。仅记年的网络电子邮件、闪存、U 盘和 Arduino 从生日次年起纳入。一个产品进入市场的时间不能用来断定其基础技术何时出现，或何时普及。

### 新增九条科学与工程记录

| 归档依据 | 资料 |
| --- | --- |
| 1957-10-04 人造卫星升空 | [NASA 的斯普特尼克一号回顾](https://www.nasa.gov/history/65-years-ago-sputnik-ushers-in-the-space-age/) |
| 1977-08-20 14:29 UTC 和 09-05 12:56 UTC 两次发射 | [NASA 的旅行者一号、二号任务表](https://science.nasa.gov/specials/apps/voyager-vital-signs/table/) |
| 1990-02-14 地球远照 | [NASA 的《暗淡蓝点》](https://science.nasa.gov/mission/voyager/voyager-1s-pale-blue-dot/) |
| 2000-02-29 拍摄爱神星地表 | [NASA 的 NEAR 影像说明](https://science.nasa.gov/resource/the-sculptured-surface-of-eros/) |
| 2006-01-19 19:00 UTC 发射新视野号 | [NASA 发射公报](https://nssdc.gsfc.nasa.gov/spacewarn/spx627.html)和[冥王星探索年表](https://science.nasa.gov/mission/pluto-exploration/) |
| 2006-07-01 青藏铁路格拉段通车 | [国家铁路局关于青藏铁路通车的记录](https://www.nra.gov.cn/xwzx/xwxx/xwlb/202607/t20260701_351532.shtml) |
| 2006-08-11 22:15 UTC 阿丽亚娜五号双星发射 | [ESA 的飞行记录](https://www.esa.int/articles/about-us/directorates/space-transportation/ariane-5-launches-two-telecommunications-satellites) |
| 2006-08-24 冥王星列为矮行星 | [国际天文学联合会大会决议](https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx) |

### 日期核对示例

- [国际电联 T.81](https://www.itu.int/rec/T-REC-T.81-199209-I/en)在 1992 年 9 月 18 日获批。[EC2 的测试版公告](https://aws.amazon.com/about-aws/whats-new/2006/08/24/announcing-amazon-elastic-compute-cloud-amazon-ec2---beta/)发布于 2006 年 8 月 24 日，所以 8 月 12 日出生的示例也能看到这项同年里程碑。
- [初代 iPhone 的美国开售日](https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/)是 2007 年 6 月 29 日。[树莓派首款电脑](https://www.raspberrypi.com/news/raspberry-jams-celebrate-8th-birthday/)在 2012 年 2 月 29 日发布。前一天、当天和后一天的筛选结果应分别对应后续产品、当天记录和不再列入。
- [美国机械工程师学会的 RAMAC 记录](https://www.asme.org/about-asme/engineering-history/landmarks/90-ibm-350-ramac-disk-file)和[硬盘史回顾](https://www.storagenewsletter.com/2018/03/08/myths-about-ibm-ramac-first-hdd/)均涉及 1956 年 9 月 4 日。年鉴明确标作 IBM 内部公布，公开新闻发布会在其后。
- [NASA 的开普勒任务档案](https://science.nasa.gov/mission/kepler/in-depth/)同时给出美国东部时间 2009 年 3 月 6 日 22:49 和 3 月 7 日 03:49:57 UTC。按出生地归档时采用后一个绝对时刻。其余日期证据逐条保存在 `scienceDates`、`supplements`、`techDates` 以及原记录内。

## 天气怎样获取和汇总

只有点击“查询天气”或“重试”后才会生成请求和原始数据链接。请求把所需 UTC 日期范围及出生地经纬度（保留四位小数）发送给 Open-Meteo，不附带出生钟点、姓名、城市名或观测地。主动打开原始数据会在浏览器中访问包含这些参数的地址，浏览器可能保留访问历史。导入 JSON 在本地完成。

- 以 [Open-Meteo 历史接口说明](https://open-meteo.com/en/docs/historical-weather-api)为依据。历史查询指定 ERA5，1940 年起，时间分辨率一小时，网格约 0.25°。再分析将观测与模型融合，属于网格估算，无法替代某个站点或街区的实测。若整天无法被档案覆盖（例如中国时区 1940-01-01 的前几小时），禁止查询。
- 考虑 ERA5 通常有五天延迟，距离现在不足六个完整昼夜的当地日末使用[近期模型接口](https://open-meteo.com/en/docs)。当天后续时段可能是预报值。两类请求均选最近网格，近海或地形复杂地区与现场天气可能有明显差异。
- Open-Meteo 的固定偏移日界可能与历史时区或夏令时不符。本页请求 GMT 时区的 Unix 秒，用出生地当地日的真实起止时刻截取数据。伦敦 2024 年 3 月 31 日取 23 次整点气温，10 月 27 日取 25 次。气温范围限于这些采样点。天气描述取离当地 12 点最近的样本，降雨相关天气码代表该样本前一小时的情况。
- 每条降水值覆盖其时间戳之前的一小时。每日合计含次日零点结束的那一小时，排除当天零点之前的量。遇到 UTC+05:45 等日界未对齐 UTC 整点的情况，保留气温采样，省略日降水总量，以免猜测小时内的降水分布。降水或天气码为空时不给出相应数值。
- 先核查坐标、日期、时区、单位、时间戳及气温完整性。允许最近网格距所选坐标最多 25 公里。旧版日汇总 JSON 须满足当天长 24 小时、服务返回的时区和偏移在两端一致，且日界与出生地完全吻合。无法判断来源的导入数据标明“手动导入”。
- 查询超时为 10.5 秒，可手动重试。切换出生地或日期、使表单无效，以及手动导入均会取消未完成请求。即使旧请求晚到也不会写回页面。更改当前观测地不会触及天气状态。

## 验收

在可编辑工程目录中，使用 Node 运行第一组测试。浏览器验收另需安装 Python Playwright 和 Chromium。

```powershell
node build.cjs
node --test tests/almanac.test.cjs
$env:PYTHONUTF8 = '1'
python tests/browser_almanac.py
```

本次 10 项 Node 测试均通过。真实 Chromium 145.0.7632.6 在离线的本地文件模式下验收了 1440 × 900、390 × 844 和 320 × 640 三种视口。检查了日期切换、年鉴展开、技术排序、1940 年以前禁用、广州闰日、无网络回退、无效及有效 JSON 导入、切换观测地保留结果、切换出生地清除旧数据。上述区域未出现横向溢出或脚本错误。

另以浏览器网络拦截提供合成数据，验证伦敦 23/25 小时日、手动 UTC+05:45、空温度、请求未完成时换城、等待 10.5 秒超时以及重试恢复。测试没有将生日场景发往外部。独立的接口检查只用 Open-Meteo 文档的柏林示例坐标及无关测试日期，验证了 ERA5 真实响应中的 Unix 秒、时区、坐标与字段单位。自动测试不依赖天气服务在线，也不保证服务日后可用。
