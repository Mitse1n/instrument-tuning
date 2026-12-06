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
