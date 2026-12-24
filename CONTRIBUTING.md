# 参与 Hello, Earth

## 公开署名与隐私

想让 GitHub 识别你的贡献，同时保留邮箱隐私，可以在 [GitHub 邮箱设置](https://github.com/settings/emails) 中复制自己的 `noreply` 地址。以下设置仅用于当前仓库。

```powershell
git config --local user.name "你的 GitHub 用户名"
git config --local user.email "你的 GitHub noreply 地址"
```

多人共同完成一项改动时，可以在提交说明末尾空一行，再为每位共同作者添加一行 [Co-authored-by](https://docs.github.com/en/pull-requests/how-tos/commit-changes/creating-a-commit-with-multiple-authors)。请使用对方同意公开的署名和邮箱。

提交前用 `git diff --cached` 核对内容。截图和测试请使用演示日期与城市，避免包含个人生日、精确坐标、设备路径或访问凭据。

## 验证改动

网页源码在 `earth-v2/src`。从仓库根目录运行 `node build.cjs` 和 `node --test`，确保离线版与发布页同步。涉及界面或交互的改动，请按[浏览器验收说明](earth-v2/README.md#复跑浏览器验收)检查桌面和移动端。
