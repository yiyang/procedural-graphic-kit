# 自定义 Canvas 场景

内置主题负责把结构排整齐；想让一张图讲清一个复杂关系，就写自定义场景。在场景目录里放一个 `scene.js`，用 Canvas 2D 画每一页，PGK 负责起浏览器、等字体、逐页导出 1080×1440 的 JPEG。

一个场景目录可以长这样：

```text
examples/365-bytes/
├── scene.js          页面与绘制逻辑
├── caption.txt       完整正文（不参与渲染，随目录放）
├── caption_短版.txt
└── preview/          已经渲染好的成图
```

渲染命令：

```bash
pgk render examples/365-bytes --out out/365 --bg "#06090F"
```

输出是 `out/365/01.jpg`、`02.jpg`，顺序就是 `t = 0, 1, 2…` 的页序。默认页数由场景声明的 `to - from` 决定；`--pages N` 可以显式指定，若指定的页数超过场景声明会报错，不会多渲空页。

## 最小场景

```js
// scene.js
PGK.scene({
  from: 0,
  to: 2,
  draw(D, t) {
    const i = Math.floor(t);          // 0 或 1
    const c = D.ctx;
    // 渲染器每帧会先用 --bg 清屏；这里直接画内容
    c.fillStyle = "#EAF2FF";
    c.font = '900 96px "Noto Sans CJK SC", sans-serif';
    c.fillText(i === 0 ? "第一页" : "第二页", 72, 260);
  },
});
```

`PGK.scene()` 的参数：

| 字段 | 说明 |
| --- | --- |
| `from` / `to` | 页索引范围；一般从 0 开始，`to` 是页数 |
| `pages` | 也可以用 `pages: N` 直接声明页数（优先级高于 `to - from`） |
| `draw(D, t)` | 每页调用一次。`t` 是 0 起始的页索引；导出时传 `i + 1e-4`，所以 `Math.floor(t)` 就是页号 |
| `bg` | 可选，场景级底色（改 `PGK.state.bg`，之后各帧清屏使用） |
| `logo` | 可选，`{uri, width, right, top}`；一般直接用命令行 `--logo` 更省事 |
| `assets` | 可选，`{ key: "相对场景目录的图片路径" }`；渲染前全部加载完，`draw` 里通过 `D.assets.key` 取到已就绪的 `Image` |

`D` 里有五个字段：`ctx`（Canvas 2D 上下文）、`width`、`height`、`assets`、`imgs`（与 `assets` 指向同一份图片表）。页面尺寸默认 1080×1440，可用 `pgk render --width/--height` 改，但公众号图文建议保持 3:4。

## 图片素材

需要把照片或纹理放进画面时，在场景目录下建 `assets/`，用 `assets` 声明相对路径：

```js
PGK.scene({
  from: 0,
  to: 2,
  assets: {
    cover: "assets/cover.jpg",
    detail: "assets/detail.jpg",
  },
  draw(D, t) {
    const img = D.assets.cover;       // 此时已完成 onload，可以直接 drawImage
    D.ctx.drawImage(img, 0, 0, D.width, D.height);
  },
});
```

渲染器在 `PGK.scene` 注册后等待 `PGK.ready()`（所有 `assets` 解码完成），再开始逐页导出；某个文件缺失或损坏会直接报错并退出，不会导出缺图页。路径相对场景目录书写，不需要 `data:` 内联。`examples/liuxue-album` 用四张实拍素材跑通了这套流程。

## 运行时能力

`pgk/runtime/pgk.js` 在页面上暴露 `window.PGK`：

- `PGK.init({width, height, bg})`：模板已经调用，一般不用自己调。
- `PGK.scene(def)`：注册场景，见上。
- `PGK.paint(ctx, "tech")`：画 `tech` 主题的深色背景层（左上蓝辉光、右下暖辉光、36px 点阵）。它不清屏，只叠加；调用前需要自己确定底色（通常传 `--bg "#06090F"`）。
- `PGK.drawOps(ctx, ops)`：执行 Python 排版引擎输出的绘制指令数组，方便手写场景里混用自动排版块。
- `PGK.setLogo(uri, width, right, top, alpha)`：渲染器在 `--logo` 时调用，不用自己调。
- `PGK.pixel`：像素画运行时，`PGK.pixel.create({width, height, scale, palette, style, font})` 返回绑定逻辑画布、像素笔法与最近邻放大的工具集；用于逐像素作画，详见 [docs/pixel-art.md](pixel-art.md)。
- `PGK.state`：`{canvas, ctx, width, height, bg, ...}`。

字体已经由模板加载好，也在导出前等过 `document.fonts.ready`。运行时里内置了三组字体栈：

```js
serif → "Noto Serif CJK SC", "Songti SC", "STSong", serif
sans  → "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif
mono  → "DejaVu Sans Mono", "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace
```

自己的 `scene.js` 里直接用 `ctx.font = '900 88px "Noto Sans CJK SC", sans-serif'` 即可。中文标点、数字、英文的墨迹高度会略有不同，`textBaseline = "alphabetic"` 是浏览器的默认值，画标题时按基线位置算 `y`，不要按顶边算。

## 绘制指令 ops（可选）

`PGK.drawOps(ctx, ops)` 接受一个数组，每个元素是一张绘图指令：

```json
{"k": "t", "s": "365 字节", "x": 72, "y": 260, "size": 96, "color": "#EAF2FF", "weight": 900, "family": "sans", "align": "left", "ls": 0}
```

四种指令：

| `k` | 字段 | 说明 |
| --- | --- | --- |
| `t` | `s`, `x`, `y`, `size`, `color`, `weight`, `family`, `align`, `ls`，可选 `alpha`, `glow`, `glowColor` | 文本；`y` 是字母基线，`align` 为 `left`/`center`/`right`，`ls` 是字距 |
| `r` | `x`, `y`, `w`, `h`, `fill`, `radius`，可选 `stroke`, `sw`, `alpha` | 矩形；`radius` 最大自动收到短边一半 |
| `l` | `x1`, `y1`, `x2`, `y2`, `color`, `w`，可选 `dash`, `alpha` | 线段；`dash` 是 Canvas `setLineDash` 数组 |
| `c` | `x`, `y`, `r`，可选 `fill`, `stroke`, `sw`, `alpha`, `glow` | 圆；`glow` 是发光半径 |

`pgk build` 生成的 `_scene/scene.js` 就是把这套 ops 数组交给 `PGK.drawOps` 的，可以打开对照。但这套指令只是方便批量画文字、矩形、线和圆；真正需要贝塞尔曲线、渐变、图案时，直接在 `draw` 里用 Canvas 2D 原生 API，二者可以混着用。

## 从自动排版到自定义场景

1. 先用 `pgk build deck.md --out work/cards --theme tech` 出一版自动图，确认信息分配。
2. 把最值得做视觉隐喻的一两页写成自定义 `scene.js`；其余页继续用自动主题，或者全部手写。
3. 渲染、逐页检查，再把成图复制回发布目录。

`examples/365-bytes/scene.js` 是一份完整的十页场景：封面用大数字和数据流、第二页用左右对照柱状板、第四页内嵌真实代码卡、第五页用时间线、第十页用阶梯图形收尾。里面所有图形都是 Canvas 2D 代码画的，没有外部图片依赖。

## 资源与依赖

- 场景目录里的文件会被复制到临时站点；`scene.js` 是入口。其他文件可以放在同级目录，照片建议放进 `assets/` 并在 `PGK.scene({ assets })` 里声明。
- 渲染器等待脚本执行、场景注册、`PGK.ready()`（`assets` 里声明的全部图片加载完成）以及字体就绪；没有声明的动态 `Image` 不会自动等待。
- 页面脚本运行在本地 HTTP 服务（`127.0.0.1`）下，不是 `file://`，所以 `assets/` 里的相对路径可以直接加载。
- 不要把「手工场景」做成生成式图片的载体。PGK 的定位是代码绘制、可复现、可校对；实拍素材请确认授权与隐私，示例中的人物或地点信息要做去标识处理。

## 导出参数

```text
pgk render <scene_dir> --out <dir>
    --pages N              显式页数（默认按场景声明）
    --width 1080           画布宽
    --height 1440          画布高
    --bg "#F4EEE2"         底色
    --quality 92           JPEG 质量（1–100）
    --wait-ms 200          首帧前再等多少毫秒
    --logo logo.png        右上角 LOGO
    --logo-width 150       LOGO 宽
    --logo-right 60        LOGO 距右
    --logo-top 54          LOGO 距顶
    --quiet                不打印逐页进度
```

浏览器查找顺序：环境变量 `PGK_CHROMIUM`，然后 `/usr/local/bin/chromium`、`/usr/bin/chromium`、`/usr/bin/chromium-browser`、`/usr/bin/google-chrome`，以及 macOS 的 Chrome/Chromium 路径。用 `pgk doctor` 可以看当前找到哪一个。
