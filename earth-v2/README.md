# Hello, Earth

## 初见地球

双击项目根目录的 [Hello, Earth.html](../Hello%2C%20Earth.html) 即可离线打开。静态站点请发布整个 `dist`，其中 [index.html](dist/index.html) 与便携版逐字节相同。无需账号、API 密钥、字体下载或在线脚本。

## 宇宙剧场

先填个人资料，或保留北京示例。标题栏的「探索宇宙」打开「光的来信」。在首页向下滚动，可以从五幅插画开始。点「全部场景」打开目录。手机上可左右滑动选章节，在剧场内上下滑动下方控制区。顶部的 ♫ 打开配乐，⛶ 隐藏操作区，··· 提供声音与设备选项。Esc 可退出。长按首页地球三秒还有一条隐藏通道。

- [从出生到宇宙网](docs/expedition.md) · [仰望与轨道](docs/skies.md) · [物理实验](docs/lab.md) · [保存旅程](docs/memories.md)
- [测试结果与限制](docs/release.md)列出新增的浏览器测试和网络选项。

## 第一次观测

1. 默认示例为北京，2000 年 1 月 1 日。换成你的出生日期和出生地，可选填当地时间。留空时展示 16:30 的光照示例，生命计数按日初估算。
2. 点击「回到这一天」。地球在约 15 秒内从晨光前转到夜间。填写了出生时间时，画面会在那个时刻停留一会儿。可以暂停、重播、跳过、拖时间轴，或点击日出、正午、日落、入夜和出生标记。默认不自动播放，全程静音。
3. 拖动地球改变视角，双击或点击准星归位。手机可横向转动地球、纵向滚动网页。聚焦地球后用方向键旋转，聚焦滑轨后用左右方向键逐分钟调整。Esc 关闭纪念卡或返回概览。勾选「减少动态效果」后，点击「下一幕」逐步查看。同样尊重系统偏好。
4. 「看当晚星空」会切到同一地点的夜景。点星名或有名的亮星查看方向和高度。返回可恢复原时刻。「下一场精选」跳到下一次观测建议，默认沿用出生地，切换「当前观测地」只更新未来天象。
5. 打开「保存纪念卡」，选择地球版或星图版。需要分享时先预览隐私选项。隐藏年龄不会自动隐藏年份。隐藏年份会去掉周岁和相位，并换用参考年示意。隐藏地点仍保留 UTC 偏移。手机长按预览图，电脑点击下载。
6. 天气仅在点击查询后请求。无网时可导入 Open-Meteo JSON。年鉴和天象的资料链接需要联网。日历仅在有依据的当地时间窗开放，保存观测地、时区和来源，不写入生日或年龄。

## 本地修改和构建

以下 PowerShell 命令均在仓库根目录执行。构建只使用 Node.js 标准库，验证版本为 Node 24.24.0。

```powershell
node build.cjs
node --test
```

根目录的 `build.cjs` 从 `earth-v2/src` 读取，先做 JavaScript 语法检查，再把 CSS、各模块和两张贴图、数据与配乐嵌入单文件。修改源码后重新构建将替换两个输出文件。原始 V1 HTML 和拆分脚本不参与构建。下表中的路径相对于 `earth-v2` 目录。

| 入口 | 用途 |
| --- | --- |
| `src/template.html`、`style.css` | 中文观测手记、交互控件和响应式布局 |
| `src/main.js`、`journey.js`、`sketch.js` | 共享时刻、输入校验、关键画面、太阳高度曲线、背景星野 |
| `src/time.js` | 35 座城市、时区反解、升落、白昼和高纬计数任务 |
| `src/globe.js`、`day.jpg`、`night.png` | 可旋转的三维球面、晨昏线和原始艺术贴图 |
| `src/sky.js`、`card.js` | 月球、星图、亮星读数与两种 PNG |
| `src/atlas.js`、`atlas.css`、`welcome.js`、`instruments.js` | 章节导航、渲染、语言、配乐及设备权限 |
| `src/voyage.js`、`flight.js`、`survey.js` | 光球和远航、驾驶舱、飞掠、卫星 |
| `src/skies.js`、`lab.js`、`memories.js` | 观测、物理沙盒与纪念品 |
| `src/pwa.cjs` | 安装图标、清单和离线缓存脚本 |
| `src/almanac.js`、`almanac.css` | 有日期的年鉴、天气取数、校验和离线导入 |
| `src/history.js`、`breakthroughs.js` | V1 科学技术与天象档案、原始来源 |
| `src/future.js`、`future.css` | 本地食相计算、全球精选、方向和日历 |
| `tests` | Node 回归用例及两组 Playwright 浏览器验收 |

## 复跑浏览器验收

Python 和 Playwright 仅用于开发验收。本机已具备 Python 3.12、Playwright 1.58.0 和 Chromium 145。如在新机器上复测，先执行下面两条安装命令。只想打开成品则无需安装。

```powershell
python -m pip install playwright==1.58.0
python -m playwright install chromium
```

```powershell
$env:PYTHONUTF8 = '1'
node build.cjs
python earth-v2/tests/browser.py
python earth-v2/tests/browser_almanac.py
```

第一组用系统临时目录接收测试下载，在 `earth-v2/.review` 下输出截图，并短暂监听本机随机端口验证静态子路径，测试后自动关闭。第二组使用离线拦截验证失败、超时、重试和导入，不将生日案例发送至天气服务。

## 静态站点预览

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory earth-v2/dist
```

浏览器访问 [localhost 预览](http://127.0.0.1:8765/)，Ctrl+C 停止。GitHub 仓库名为 `hello-earth`。部署至 GitHub Pages 时将 `earth-v2/dist` 内容作为站点产物即可，浏览器测试覆盖 `/hello-earth/` 子路径及刷新。

## 资料与限制

- [天文算法、图形与隐私](docs/astronomy.md)说明方式、基准与误差。地球使用原有示意云层和灯光，月面亮边按当地地平线旋转。
- [时区和日出日落](docs/time.md)含美国海军天文台夏冬历表核验。历史和未来时区取决于浏览器内置规则。
- [未来天象的星历与观测条件](docs/future.md)列出 14 场日食和 12 场月食的输入参数出处。阿波菲斯近地、哈雷彗星回归及 2032、2039、2098 年水星凌日仅有全球资料。临界食带、超出验证区间的结果标记为资料不足。观测日食须遵循 [NASA 安全说明](https://science.nasa.gov/eclipses/safety/)。
- [年鉴和天气](docs/almanac.md)列出 151 条科学工程记录、38 条技术里程碑的精度分布和新增来源。天气是网格估算，不代表气象站实测。
- [浏览器验收与截图](docs/acceptance.md)记录复测环境、通过项目和未覆盖范围。

