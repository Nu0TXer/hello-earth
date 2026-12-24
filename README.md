# Hello, Earth

## 初见地球

回到你出生的那一天，看故乡从晨光走入星夜。

![Hello, Earth 首页，汕头上空的一日光照模拟](earth-v2/docs/screens/desktop.png)

在线体验请点击仓库右侧的 **Website** 链接。也可以下载 [Hello, Earth.html](Hello%2C%20Earth.html) 并双击离线打开。输入出生日期和地点，选填当地时刻，点击「回到这一天」。拖动时间轴，看晨昏线掠过城市，再从当晚的星图里认出一颗亮星。

默认日期、城市和截图中的读数均为演示数据。地球上的光照根据所选时间计算，云层和夜灯是示意。页面在本机计算生日和坐标。只有主动查询天气时才会将所需的日期范围与坐标发往 Open-Meteo。

## 开发与验证

源码、测试与天文资料位于 `earth-v2`。构建仅依赖 Node.js 标准库。从仓库根目录运行以下命令。

```powershell
node build.cjs
node --test
python -m http.server 8765 --bind 127.0.0.1 --directory earth-v2/dist
```

最后一行启动[本机预览](http://127.0.0.1:8765/)，按 Ctrl+C 停止。GitHub Pages 从 `gh-pages` 分支的根目录发布。该分支只包含 `earth-v2/dist` 内的静态网页。构建、测试并将更新提交到 `main` 之后，可用以下命令发布。

```powershell
git push origin main
git subtree push --prefix earth-v2/dist origin gh-pages
```

- [操作指南、源码和浏览器测试命令](earth-v2/README.md)
- [验收记录与桌面、手机截图](earth-v2/docs/acceptance.md)
- [光照、星图与隐私](earth-v2/docs/astronomy.md) · [时区与日出日落](earth-v2/docs/time.md)
- [天象星历与当地观测窗口](earth-v2/docs/future.md) · [科学年鉴及天气来源](earth-v2/docs/almanac.md)
