# LARP Online · 剧本杀在线阅读

把实体剧本杀做成可以在手机和电脑上读的网站。这里是**游戏库**：一个入口，多部游戏。

目前收录 **1 部**：《爱死庄园》Love & Death（双人本）。

![游戏库](assets/library/preview-library.png)

---

## 打开

| 方式 | 操作 |
| --- | --- |
| 任意静态托管 | 把**仓库根目录整个上传**即可（纯静态、无后端、无外部依赖，根目录 `index.html` 为入口）。本地调试就是同一套文件：用浏览器直接打开 `index.html`。 |

纯静态、相对路径、无外链，不依赖任何本地服务，方便之后打包 APK。

---

## 目录

```
LARPonlineEnD/
├─ index.html              游戏库（入口）
├─ css/library.css
├─ js/games.js           ★ 游戏清单：加游戏只改这里
├─ js/library.js           渲染卡片、读取各游戏进度
├─ assets/library/         游戏库用图（纹章、各游戏封面）
├─ games/                  ★ 每部游戏的成品（纯静态，可直接打包）
│  └─ love-death/          爱死庄园
└─ source/                 ★ 制作工程（不进成品）
   └─ love-death/          转写 JSON、build.mjs、抽页工具、预览图
```

游戏库里每个游戏是**完全独立**的一站：`games/love-death/index.html` 打开就是该游戏自己的首页，里面再分邀请函、角色剧本、线索档案等。游戏首页左上角有「← 游戏库」返回。

---

## 新增一部游戏

1. 把成品放进 `games/<slug>/`，入口是 `games/<slug>/index.html`（内部全部用相对路径）。
2. 在 `js/games.js` 的 `games` 数组里加一条：

```js
{
  id: 'next-game',
  title: '作品名',
  en: 'English Name',
  href: 'games/next-game/index.html',
  cover: 'assets/library/next-game-cover.jpg',   // 建议 16:10，1200×750
  players: '三人本 · 3 人',
  duration: '约 3 小时',
  tags: ['本格', '机制'],
  desc: '一句话介绍。',
  status: 'ready',        // 或 'soon'（显示“制作中”）
  progress: 'ng'          // 该游戏在 localStorage 里的键前缀，用于显示“继续游戏”
}
```

3. 封面图放 `assets/library/`。
4. 如果这个游戏也有转写/构建工程，放 `source/<slug>/`。

卡片会自动出现，「继续游戏 / 上次读到第几页」也会自动读取（只要该游戏的进度存在 `localStorage` 的 `<progress>.*` 键下，如 `ng.last`、`ng.progress`）。

---

## 现有游戏

### 《爱死庄园》Love & Death

- 成品：`games/love-death/`
- 工程：`source/love-death/`（`transcript/*.json` 逐页转写 → `node build.mjs` 生成 `games/love-death/js/data.js`）
- 详细说明见 [`source/love-death/README.md`](source/love-death/README.md)

玩法：邀请函 → 选择角色 → 角色剧本（【记忆碎片 1】等可点击跳转、可返回）→ 线索档案 → 真相解析。

---

## 打包 APK

整个仓库就是站点，打包时把**仓库根目录**作为 web 目录：

```bash
npx cap init "LARP Online" com.example.larp --web-dir=.
npx cap add android && npx cap sync && npx cap open android
```

或 Android Studio 里把整个仓库放进 `app/src/main/assets/`，`WebView.loadUrl("file:///android_asset/index.html")`。

---

## 说明

- 所有剧本文字、插画、照片版权归原作者，仅供已购买实体本的玩家自用，请勿商用或传播。
- 游戏库与各游戏都是纯静态页面，没有账号、没有服务端，进度只存在本机浏览器里。
