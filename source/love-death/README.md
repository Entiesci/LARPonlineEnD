# 《爱死庄园》Love & Death · 在线剧本杀

把工作区里的实体双人本 **「双人本-我亲爱的侦探小姐」** 做成了一个可以在手机（主要）和电脑上阅读的网站。

原始素材是 17 份 PDF，全部是**扫描/拍照页，没有文字层**。所以这里的做法是：

1. 用浏览器（pdf.js）把每一页渲染成图片，保留「原件」的质感；
2. 逐页**人工转写**成结构化文本（共 102 页、约 3.1 万字），让手机上不用放大就能读；
3. 重新设计了整套界面：邀请函 → 选择角色 → 角色剧本 → 线索跳转 → 线索档案 → 真相解析。

---

## 一、直接打开

本游戏是 [LARP Online](../../README.md) 游戏库里的第一部作品，成品在仓库的 `games/love-death/`。

| 方式 | 操作 |
| --- | --- |
| 任意静态托管 | 把仓库根目录整个上传即可（纯静态、无后端、无外部依赖）。本地调试同一套文件：浏览器直接打开 `index.html` 或 `games/love-death/index.html`。 |

> 不联网也能用：所有内容都在 `games/love-death/js/data.js`，图片都在 `games/love-death/assets/`，字体用系统字体。

---

## 二、玩起来是这样的

1. **首次进入** → 展示《邀请函 & 游戏指引》4 页（原文封面 + 转写正文），**最后一页有「选择角色」按钮**；
2. **选择角色**（爱丽丝 / 爱德华）→ 自动跳到该角色剧本第 1 页；
3. **剧本里的线索**：凡是【爱丽丝记忆碎片 1】【殓葬师汤姆口供 2】这类引用，都会变成可点的金色标签，
   点一下直接跳到对应文件的那一页，底部浮出「← 返回《爱丽丝剧本》」，返回后回到原来的页码；
   （《邀请函 & 游戏指引》保持纯文本，不做任何跳转，只在最后一页放「选择角色」按钮）
4. **线索档案**：19 份材料按「序章 / 角色剧本 / 人物口供 / 书信与文书 / 记忆碎片 / 现场与密探 / 复盘 / 人物与海报」分组，
   「真相解析」前面有剧透门；
5. 阅读器支持：左右滑动或 ← → 翻页、目录跳转、字号三档、明暗主题切换、**文字 / 原文**对照（原文可双指放大）、
   每页底部自动列出「本页线索」；阅读进度存在本地，首页可以「继续阅读」。

---

## 三、目录结构

```
LARPonlineEnD/
├─ index.html                  游戏库入口
├─ games/love-death/           ★ 本游戏成品（纯静态，可直接打包）
│  ├─ index.html
│  ├─ manifest.webmanifest / sw.js    PWA 安装 + 离线缓存
│  ├─ css/app.css
│  ├─ js/app.js               路由、阅读器、引用跳转、设置
│  ├─ js/data.js              ← 由 build.mjs 生成的内容数据（勿手改）
│  └─ assets/
│     ├─ pages/               17 份材料 × 逐页扫描图（102 张）
│     └─ art/                 海报、双人立绘、纹章、图标
└─ source/love-death/          ★ 制作工程
   ├─ transcript/             ★ 逐页转写的 JSON（内容源，改这里）
   ├─ build.mjs               把 transcript 组装成 games/love-death/js/data.js
   ├─ tools/                  本地静态服务器、PDF 抽页/转写工具
   ├─ 预览图/                  界面截图
   └─ README.md               本文件
```

---

## 四、改内容

内容都来自 `transcript/*.json`，每份文档一个文件：

```json
{
  "doc": "alice-script",
  "title": "爱丽丝 · 角色剧本",
  "pages": [
    { "n": 1, "kind": "cover", "title": "",
      "blocks": [ { "type": "h1", "text": "爱丽丝" } ],
      "refs": [] },
    { "n": 3, "kind": "text", "title": "",
      "blocks": [
        { "type": "p", "text": "视线越过高大的围墙……（查看【爱丽丝记忆碎片1】）" },
        { "type": "note", "text": "【你们阅读完第1页的内容后，先进行简单的自我介绍。】" }
      ],
      "refs": [ { "label": "爱丽丝记忆碎片1", "doc": "alice-memory", "page": 2 } ] }
  ]
}
```

`type` 可选：`h1 h2 p quote note list sig caption`。
改完执行（在 `source/love-death/` 下）：

```bash
node build.mjs        # 重新生成 games/love-death/js/data.js
```

引用不需要手写映射：正文里出现 `【爱丽丝记忆碎片1】`、`《真相解析&游戏番外》` 时，
`js/app.js` 会按文档名 + 编号自动解析到「文档 + 页码」（记忆碎片编号会映射到真正的内页，而不是封面）。

---

## 五、打包成 APK

网站是纯静态、相对路径、无外链，三种方式都可以：

打包请以**仓库根目录**为 web 目录（游戏库 + 所有游戏一起打包），见根目录 `README.md`。
只想单独打包本游戏时，把 `games/love-death/` 当 web 目录即可：

```bash
npx cap init "爱死庄园" com.example.lovedeath --web-dir=games/love-death
npx cap add android && npx cap sync && npx cap open android
```

**② 套壳 WebView（最轻）**
Android Studio 新建工程，把 `games/love-death/` 整个放进 `app/src/main/assets/`，
`WebView.loadUrl("file:///android_asset/index.html")`，开启 `setJavaScriptEnabled(true)` 与 `setDomStorageEnabled(true)`。

**③ PWA → APK**

```bash
npx @bubblewrap/cli init --manifest https://你的域名/manifest.webmanifest
npx @bubblewrap/cli build
```

> 打包后建议锁竖屏、隐藏状态栏；页面已经做了 `env(safe-area-inset-*)` 适配刘海屏。

---

## 六、说明

- 全部剧本文字、插画、照片来自工作区 `双人本-我亲爱的侦探小姐/`，仅供本人与朋友游玩使用，请勿商用或传播。
- 转写保留了原文标点与【】提示块；个别印刷模糊处以 `□` 占位。
- 原文扫描页同时保留在「原文」视图里，转写有出入时可以对照。
