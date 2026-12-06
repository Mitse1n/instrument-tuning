# 乐器在线调音

一个无需安装的在线调音工具，可点击乐器试听标准音，并通过麦克风实时检测音准。

在线使用：https://Mitse1n.github.io/instrument-tuning/

## 本地运行

在项目目录执行：

```sh
python3 -m http.server 8000
```

然后打开 http://localhost:8000 。麦克风功能需要 HTTPS 或 localhost，并需要允许浏览器访问麦克风。音频处理在浏览器本地完成。

## 发布

项目使用原生 HTML、CSS 和 JavaScript，无需安装依赖或构建。

GitHub Pages 发布源为 `main` 分支的根目录。将更改推送到 `main` 后，GitHub 会自动更新网站。
