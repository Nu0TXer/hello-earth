# Hello, Earth

## 初见地球

回到你出生的那一天，看故乡从晨光走入星夜。选一颗星，看看今天抵达的光，在你生命中的哪个时刻出发。

[单文件 HTML](Hello%2C%20Earth.html) · [观测指南](earth-v2/README.md) · [科学与验证](earth-v2/docs/release.md)

![五章宇宙剧场](earth-v2/docs/screens/voyages.png)

在仓库的 **Website** 打开作品，或下载项目后双击根目录的 `Hello, Earth.html`。默认以 2000 年元旦的北京为例。输入出生日期和地点，选填时间。点「回到这一天」观看十五秒光照回放，点「探索宇宙」进入全屏剧场。顶部 ♫ 可开启原创配乐。

| 章节 | 从这里出发 |
| --- | --- |
| 初见 · First Light | 熄灭地球灯光，俯瞰空间站轨道，看看两个人出生当晚都有哪些星在地平线以上 |
| 仰望 · Look Up | 旋转 8,920 颗恒星的天幕，拍摄星轨，追随日全食的月影，观察极光示意 |
| 远航 · Beyond | 测量生命的光程，在太阳系倒转时间，飞往月球、行星与宇宙网 |
| 造物 · Creation | 掠过黑洞，碰撞两个星系，试一试有星环的地球，生成专属壁纸 |
| 回家 · Home | 连起人生星座，给未来写信，录制 35 秒纪念短片，再从暗淡蓝点回到故乡 |

![沿弯曲的光路观察非旋转黑洞](earth-v2/docs/screens/lensing.png)

### 观测与隐私

核心计算、图像和视频导出都在本机完成。无需账号。在线搜索城市、获取历史天气、调取 NASA 卫星影像和更新轨道需要网络。设备权限由用户主动开启，语音服务可能联网。原版光照地球的云、灯光和海面为示意，真实卫星图另在「卫星之眼」按需加载。

主要操作和剧场支持中文及英文。部分史料、星名和卡面保留中文。高密度粒子和视频导出依赖硬件与浏览器能力。想要安静地看一幅画面，可以暂停动画或开启「减少动态效果」。

### 开发与验证

使用 Node.js 24，从仓库根目录执行下列命令。构建无需安装 npm 依赖。

```powershell
node build.cjs
node --test
python -m http.server 8765 --bind 127.0.0.1 --directory earth-v2/dist
```

便携 HTML 与 `earth-v2/dist/index.html` 保持一致。完整静态站点还包含应用图标、安装清单和离线缓存脚本。GitHub Pages 从 `gh-pages` 根目录发布，开发目录名保留 `earth-v2` 以兼容原有脚本。

```powershell
git push origin main
git subtree push --prefix=earth-v2/dist origin gh-pages
```

### 数据与方法

- [使用说明与浏览器复测](earth-v2/README.md) · [第三阶段验收记录](earth-v2/docs/release.md)
- [日月、光照与原版星图](earth-v2/docs/astronomy.md) · [时区与升落](earth-v2/docs/time.md) · [天象可见性](earth-v2/docs/future.md) · [年鉴与天气](earth-v2/docs/almanac.md)
- [星空投影、食带与行星轨道](earth-v2/docs/skies.md) · [光程、SGP4、卫星图层与飞掠](earth-v2/docs/expedition.md)
- [黑洞、引力实验与地球剖面](earth-v2/docs/lab.md) · [个人纪念和导出隐私](earth-v2/docs/memories.md)
- 恒星数据子集由 David Nash / Astronexus 的 [HYG 4.0](https://github.com/astronexus/HYG-Database) 改编，沿用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。轨道库 [satellite.js 6.0.1](earth-v2/docs/satellite-license.md) 使用 MIT 许可。
