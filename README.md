# 回声 · 网页版（对话式恐怖游戏）

> 深夜，你收到已故母亲微信发来的消息。靠回复做选择，撑住四条数值，活过这一夜。

这是微信小程序《回声》的**网页移植版**——无需微信、无需安装，浏览器打开网址即可游玩。

## 在线试玩

👉 **https://plum-221.github.io/huisheng-web/**

建议手机竖屏 · 戴耳机 · 夜里玩。

## 内容

- 一条完整主线 + **3 个章节**，约 15–20 分钟
- **多种结局**：活下来 / 被带走 / 失智 / 待续，外加数值归零的死亡结局
- 惊吓来电（全屏 + 字幕）与限时来电（倒计时接/拒）
- 四数值：理智 / 阳气 / 线索 / 电量
- 仿微信：聊天列表、聊天窗、朋友圈、全屏来电、设置

## 怎么本地运行

因为页面会按需加载 `.wxml/.wxss`，需要用**本地静态服务器**打开（不能直接双击 `index.html`）：

```bash
# 任选其一，在项目根目录执行
python -m http.server 8000
# 或
npx serve .
```

然后浏览器访问 `http://localhost:8000/`。

## 它是怎么做到的

原项目是微信小程序。本仓库**保留了全部原始游戏代码**（`app.js`、`engine/`、`data/`、各
`pages/*/*.js` 与 `.wxml/.wxss`），只新增了一层兼容运行时把它们跑在浏览器里：

```
index.html                启动页（加载运行时）
runtime/wx-runtime.js     兼容层：require/Page/App/getApp · wx.* API ·
                          页面栈路由 · WXML 解释器 · WXSS(rpx→px) · DOM morph
runtime/wx-runtime.css    手机框 + 基础元素行为 + switch/toast/modal/预览
app.js / app.wxss         原小程序全局逻辑与样式（原样）
engine/story-engine.js    剧情引擎（原样）
data/chapter1-3.js        三章剧本（原样）
pages/<page>/             8 个页面的 .js/.wxml/.wxss（原样）
assets/                   图片与音频
```

运行时把小程序的 `view/text/scroll-view/image/switch`、`{{}}`、`wx:if/for`、`bindtap`、
`wx.*` 等映射到等价的网页实现，因此游戏逻辑与剧本无需改动即可运行。

## 许可

游戏内容与代码版权归原作者所有。
