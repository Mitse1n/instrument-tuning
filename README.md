# 乐器在线调音

一个无需安装的在线调音工具，可点击乐器试听标准音，并通过麦克风实时检测音准。

在线使用：https://instrument-tuning.pages.dev/

## 本地运行

在项目目录执行：

```sh
python3 -m http.server 8000
```

然后打开 http://localhost:8000 。麦克风功能需要 HTTPS 或 localhost，并需要允许浏览器访问麦克风。音频处理在浏览器本地完成。

## 发布

项目使用原生 HTML、CSS 和 JavaScript，无需安装依赖或构建。

Cloudflare Pages 项目名为 `instrument-tuning`，当前使用 Direct Upload（直接上传）方式部署。

更新网站时，将以下 6 个文件放在 ZIP 压缩包根目录，在 Cloudflare 控制台打开该 Pages 项目并创建新的生产部署：

- `index.html`
- `styles.css`
- `app.js`
- `audio.js`
- `instruments.js`
- `instrument-views.js`

此部署方式需要手动上传更新，推送 GitHub 仓库不会自动更新 Cloudflare Pages。

## 手机麦克风

首次点击「打开麦克风」后，需要允许浏览器和本网站使用麦克风。如果 iPhone Chrome 没有弹窗、直接提示权限被拦截，请在「设置 → App → Chrome」中开启麦克风，再返回网页重试。旧版 iOS 的路径为「设置 → Chrome」。也可以在 Safari 中打开网站并允许麦克风。

网页无法自行修改系统权限。权限被拒绝时，页面会按浏览器显示恢复步骤。切换到后台或返回乐器选择页会停止录音，回到调音界面后需重新点击开启。

运行麦克风启动、权限失败重试和音高检测的回归检查：

```sh
node --test tests/microphone.test.cjs
```
