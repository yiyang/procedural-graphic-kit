# Procedural Graphic Kit（PGK）

把一份千字以内的稿子，排成几张 3:4 的图，再加一段正文，就是一条公众号图文；同样的画布能做小红书信息卡、像素水墨九宫格、文人册页，也能把一篇完整 Markdown 文章排成 1080 宽长图和两张封面，直接当公众号贴图。

PGK 把这件事做成命令：**Markdown 稿子进，`01.jpg`… 和 `caption.txt` 出**。画布固定 1080×1440，所有版式由 Canvas 2D 代码绘制，不调用图像生成模型。它是 [procedural-video-kit](https://github.com/yiyang/procedural-video-kit)（pvk）的图文兄弟项目，但独立安装、独立使用，不依赖 pvk。

| paper 主题 | tech 主题 |
| --- | --- |
| ![paper](examples/paper-demo/01.jpg) | ![tech](examples/tech-demo/01.jpg) |

| 小红书结构化信息卡 | 像素水墨九页卡 |
| --- | --- |
| ![xiaohongshu cards](examples/xiaohongshu-cards/preview/contact-sheet.jpg) | ![pixel art cards](examples/pixel-art-cards/preview/contact-sheet.jpg) |

| 文人册页八开（实拍素材） | 自定义 scene（365 字节） |
| --- | --- |
| ![liuxue album](examples/liuxue-album/preview/contact-sheet.jpg) | ![365 bytes](examples/365-bytes/preview/contact-sheet.jpg) |

| 公众号贴图 · 主封面 | 公众号贴图 · 正文长图（节选） |
| --- | --- |
| ![wechat paste cover](examples/wechat-paste/preview/cover_1175x500.jpg) | ![wechat paste article](examples/wechat-paste/preview/article_top.jpg) |

## 为什么用代码排版

公众号图文是「几张竖图 + 一段短正文」的形态。手工排版的问题不是做不出好看的图，是每天都要重新对齐字号、留白、换行和页码。

PGK 把版式收进代码里：

- 输入短、输出稳定：稿子改一句，重跑一条命令，图和正文一起更新。
- 文字可校验：不经过图像模型，不会出现错字和乱码，数字、人名、引语都能被搜索和校对。
- 两档工作流：常稿用内置主题自动排；重点篇写自定义 `scene.js`，逐页控制信息图。
- 一套素材三种产物：`build` 出多页 3:4 卡片和 `caption.txt`；`article` 把 Markdown 长文排成一张公众号贴图长图，附两张封面；`render` 跑手工 Canvas 场景，内置 `PGK.pixel` 像素画运行时（逻辑画布、像素笔法、有序抖动、最近邻放大）。

## 安装

需要 Python 3.10+、Playwright、Chromium，以及中文字体。

```bash
git clone https://github.com/yiyang/procedural-graphic-kit.git
cd procedural-graphic-kit

python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[render]"
python3 -m playwright install chromium
```

如果系统已经装了 Chromium（例如 `/usr/local/bin/chromium`），可以不跑 `playwright install`，用环境变量指过去：

```bash
export PGK_CHROMIUM=/usr/local/bin/chromium
```

字体建议安装 Noto CJK 与 DejaVu Sans Mono（Debian/Ubuntu 上包名是 `fonts-noto-cjk`、`fonts-dejavu-core`）。装好后自检：

```bash
pgk doctor
```

## 三分钟上手

```bash
# 纸面编辑风，五页
pgk build examples/paper-demo/deck.md --out out/paper

# 深色科技风，五页
pgk build examples/tech-demo/deck.md --out out/tech --theme tech

# 旗舰篇：直接渲染自定义 Canvas 场景，十页
pgk render examples/365-bytes --out out/365 --bg "#06090F"

# 小红书结构化信息卡，九页
pgk render examples/xiaohongshu-cards --out out/xhs --quality 94

# 像素水墨九宫格，九页；加 --pages 1 只出单卡
pgk render examples/pixel-art-cards --out out/pixel --quality 95

# 文人册页八开，加载四张实拍素材
pgk render examples/liuxue-album --out out/liuxue --quality 95

# 公众号贴图：Markdown 长文 → 一张 1080 宽长图 + 两张 2.35:1 封面
pgk article examples/wechat-paste/article.md --out out/wechat-paste
```

`build` 会在输出目录里留下：

```
out/paper/
├── 01.jpg … 05.jpg       1080×1440 JPEG，顺序即发布顺序
├── caption.txt           从稿子提取的纯文本正文
└── _scene/scene.js       自动生成的 Canvas 场景，可用于排查版式
```

终端会打印张数和正文字数；超过 1000 字会提醒。某页字太多、自动缩排后仍放不下时，会明确报出页码并以返回码 2 退出，不会悄悄把字压到页脚下面。

## 两条工作流

### 1. Markdown 自动排版

一份稿子用 `---` 分页，第一页自动作为封面。支持标题、小标、要点、引语、大数字和代码块：

```markdown
## PGK · 图文
# 一千字，五张图
公众号图文的轻做法

---

## 为什么
# 长文没人读完，短图文正好
- 一千字以内，三分钟能读完
- 五张 3:4 的图，每张只说一件事

> 图是骨架，文是肉。

---

## 数据
# 一个数字单独成块
! 1080×1440 | 3:4 竖版画布
```

内置两套主题：`paper`（纸面编辑风，适合专栏、札记、人物）和 `tech`（深色科技风，适合技术拆解、数据、产品分析）。完整语法见 [docs/syntax.md](docs/syntax.md)，主题细节见 [docs/themes.md](docs/themes.md)。

### 2. 自定义 Canvas 场景

当一篇内容值得逐页设计时，写一个 `scene.js`，用 Canvas 2D 直接画，PGK 只负责起浏览器、逐页导出 JPEG：

```js
PGK.scene({
  from: 0,
  to: 3,
  draw(D, t) {
    const i = Math.floor(t);
    D.ctx.fillStyle = "#06090F";
    D.ctx.fillRect(0, 0, D.width, D.height);
    // ...第 i 页的画法
  },
});

// 渲染：pgk render path/to/scene_dir --out out/my-deck --bg "#06090F"
```

[examples/365-bytes/scene.js](examples/365-bytes/scene.js) 是完整的十页范例：数据大屏、代码卡、时间线、二维对照板、结尾页都用代码画出来；[examples/xiaohongshu-cards/scene.js](examples/xiaohongshu-cards/scene.js) 是九页小红书信息卡模板，封面目录、边界声明、时间线、流程、对照卡和深色收尾各用一套结构；[examples/pixel-art-cards/scene.js](examples/pixel-art-cards/scene.js) 是九页像素水墨卡模板，用内置 `PGK.pixel` 运行时在 270×360 逻辑画布上逐像素画山水、题款和朱印，再最近邻放大四倍；[examples/liuxue-album/scene.js](examples/liuxue-album/scene.js) 是八页文人册页模板，通过 `PGK.scene({ assets })` 加载四张本地实拍，结合月洞窗、团扇、立轴和朱丝栏排版。场景契约、图片素材加载与导出参数见 [docs/custom-scene.md](docs/custom-scene.md)。

如果交付物是一整篇文章而不是多页卡片，用 `pgk article`：标准 Markdown 的 H1 标题、小节、段落、插图、代码块、列表和引用会排成一张 1080 宽长图，并另出 1175×500 主封面和 900×383 分享封面。稿子写法与版式参数见 [docs/wechat-paste.md](docs/wechat-paste.md)。

## 示例

| 示例 | 路径 | 做法 | 产出 |
| --- | --- | --- | --- |
| 纸面样片 | [examples/paper-demo](examples/paper-demo) | `deck.md` + `paper` 主题 | 5 张图 + `caption.txt` |
| 科技样片 | [examples/tech-demo](examples/tech-demo) | `deck.md` + `tech` 主题 | 5 张图 + `caption.txt` |
| 365 字节 | [examples/365-bytes](examples/365-bytes) | 自定义 `scene.js` | 10 张图 + 完整正文 + 短版正文 |
| 小红书信息卡 | [examples/xiaohongshu-cards](examples/xiaohongshu-cards) | 自定义 `scene.js`，九页模板 | 9 张图 + 长/短正文 + 发布文案 |
| 像素水墨九页卡 | [examples/pixel-art-cards](examples/pixel-art-cards) | 自定义 `scene.js` + `PGK.pixel` 运行时，270×360 放大 | 9 张图（可 `--pages 1` 出单卡） |
| 文人册页八开 | [examples/liuxue-album](examples/liuxue-album) | 自定义 `scene.js` + `assets/` 实拍素材 | 8 张图 + 发布文案 |
| 公众号贴图 | [examples/wechat-paste](examples/wechat-paste) | `article.md` + `images/`，`pgk article` 排版 | 1080 长图 + 两张 2.35:1 封面 |

`examples/365-bytes` 是把一篇公开技术报道做成公众号图文的完整样本：10 页 1080×1440 深色科技风，配 877 字正文和 450 字短版正文。页面顺序、事实来源和重渲染命令见该目录的 [README.md](examples/365-bytes/README.md)。

`examples/xiaohongshu-cards` 是一套可复用的小红书结构化信息卡模板：9 页 1080×1440，顶部栏目、徽标、眉题和页脚都收在 `scene.js` 的四个常量里，默认使用中性占位「生活观察 / 观」。字号、色彩、九种结构原型、发布文案写法和质检清单见 [docs/xiaohongshu.md](docs/xiaohongshu.md)。

`examples/pixel-art-cards` 是一套九页像素水墨卡模板：用 `PGK.pixel` 运行时在 270×360 逻辑画布上逐像素画山、日、松、舟、云、题款和印，再以最近邻放大到 1080×1440；适合朋友圈九宫格、小红书或公众号配图。公共笔法已从示例抽到 `pgk/runtime/pixel.js`，示例只保留九页构图，可以换色板、换画幅、换题款复用。用 `pgk render ... --pages 1` 只出第一页单卡。运行时 API、像素字体安装、色板、画法顺序和复用步骤见 [docs/pixel-art.md](docs/pixel-art.md)。

`examples/liuxue-album` 是一套八页文人册页模板：四张冬日水畔实拍经 `PGK.scene({ assets })` 预加载，排成封面圆窗、序、横图、团扇、宽幅、立轴、朱丝栏集句和落款八页，主图旁嵌带白卡纸边和投影的局部小图。纸纹、色板、画中画规则、字体与复用步骤见 [docs/wenren-album.md](docs/wenren-album.md)。

`examples/wechat-paste` 是公众号贴图示例：`article.md` 一篇连续长文，经 `pgk article` 排成 1080 宽长图，正文默认 48 号字、行首不留孤立标点，另配两张 2.35:1 封面。输出文件、front matter、图片宽度语法和质检清单见 [docs/wechat-paste.md](docs/wechat-paste.md)。

## 命令速查

```text
pgk build <deck.md> --out <dir> [--theme paper|tech] [--brand "PGK · 图文"]
                    [--quality 92] [--logo logo.png --logo-width 150
                    --logo-right 60 --logo-top 54] [--quiet]

pgk render <scene_dir> --out <dir> [--pages N] [--width 1080 --height 1440]
                       [--bg "#F4EEE2"] [--quality 92] [--wait-ms 200]
                       [--logo logo.png ...] [--quiet]

pgk article <article.md> --out <dir> [--body-size 48] [--quality 90]

pgk doctor
```

- `--brand` 只作用于 `tech` 主题左上角的品牌名；`paper` 的栏目名来自稿子第一行的 `##`。
- `--logo` 是可选项，默认不叠任何标识；给了路径就画在右上角。默认项目不带任何个人品牌或账号素材。
- `pgk render --bg` 决定基础底色；自定义场景若自己画满整屏背景，底色只影响露出部分。
- `pgk article` 的正文默认 48 号字（手机全宽约等于公众号默认字号），`--body-size` 可整体放大缩小；图片用 `{width=720}` 控制宽度。

## 项目结构

```text
pgk/
  deck.py           Markdown 解析、纯文本正文、字数统计
  layout.py          paper / tech 两套排版引擎，输出绘制指令
  render.py         Playwright 无头渲染器与 ops → scene.js 导出
  article.py        Markdown 长文 → 公众号贴图长图 + 封面
  cli.py            build / render / article / doctor
  runtime/pgk.js    浏览器端 Canvas 运行时（字体、绘图原语、LOGO）
  runtime/pixel.js  像素画运行时 PGK.pixel（逻辑画布、像素笔法、抖动、最近邻放大）
  templates/slide.html
examples/           七套可直接复现的示例
docs/               语法、主题、自定义场景说明
tests/              解析与排版单元测试
```

## 设计边界

PGK 是排版工具，不是通用设计工具。自动主题负责把结构排整齐，不负责替选题做视觉隐喻；需要一张图讲清一个复杂关系时，写自定义场景。自动排版宁可报溢出，也不把字缩到看不清；稿子太长就拆页。画面只用代码或获得授权的真实素材，不引入图像生成模型。

## 文档

- [docs/syntax.md](docs/syntax.md)：稿子语法、分页、正文提取、字数与溢出规则
- [docs/themes.md](docs/themes.md)：`paper` / `tech` 的配色、字号与版式行为
- [docs/custom-scene.md](docs/custom-scene.md)：自定义 `scene.js` 契约、绘图原语与导出参数
- [docs/xiaohongshu.md](docs/xiaohongshu.md)：小红书九页结构化信息卡的设计沉淀与复用方法
- [docs/pixel-art.md](docs/pixel-art.md)：像素水墨九页卡的画法、色板、字体、`PGK.pixel` 运行时 API 与复用方法
- [docs/wenren-album.md](docs/wenren-album.md)：文人册页八开的版式、画中画、字体与复用方法
- [docs/wechat-paste.md](docs/wechat-paste.md)：公众号贴图长图与封面的排版、字号、断行与复用方法
- [CHANGELOG.md](CHANGELOG.md)

## 许可

MIT。`examples/365-bytes` 中的事实与引语来自公开报道和作者博客，见示例目录内的来源清单；`examples/liuxue-album/assets` 的四张实拍照片来自作者自摄，随示例用于演示与学习，复用时替换为自己的素材即可。示例仅用于演示排版与信息图写法。
