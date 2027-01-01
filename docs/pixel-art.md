# 像素水墨卡片设计沉淀

这套模板把一个 3:4 的竖版画面做成九页像素水墨卡：逻辑画布只有 270×360，每个点都是 `fillRect` 画出来的，最后用最近邻放大四倍到 1080×1440。它不是给成图加像素滤镜，而是从第一笔就用像素单位造型。

范例在 [examples/pixel-art-cards](../examples/pixel-art-cards)，九页分别换了九种山水小景，版式、页眉、竖排题款和朱印保持一致。

公共笔法收在 [pgk/runtime/pixel.js](../pgk/runtime/pixel.js) 里，渲染模板会自动加载它，场景代码通过 `PGK.pixel.create()` 取到一套绑定好逻辑画布、色板和字体的像素工具。范例的 `scene.js` 只保留九页构图和题款，不再复制一份笔法实现。

## 1. 逻辑画布与放大

- 逻辑画布：270×360（3:4）。
- 输出画布：1080×1440，最近邻 ×4 放大。
- 在 270×360 上作画，所有坐标都按像素算；放大时 `ctx.imageSmoothingEnabled = false`，保持硬边。
- 九页共用 `LW = 270, LH = 360` 的逻辑坐标；不要按 1080 宽去写坐标，否则线条会失去像素颗粒感。
- 单卡也是同一张逻辑画布，`pgk render ... --pages 1` 只导第一页。

## 2. 色板

| 变量 | 色值 | 用途 |
| --- | --- | --- |
| `PAPER` | `#F4EBD8` | 纸底 |
| `PAPER2` | `#EBDFC8` | 纸纤维短丝 |
| `INK` | `#22231D` | 主墨、题款 |
| `INK2` | `#4A4A3F` | 次墨、日期 |
| `FAR2` / `FAR2_LINE` | `#D2D5C1` / `#BAC0AB` | 极远山与轮廓 |
| `FAR` / `FAR_LINE` | `#BFCCBD` / `#9BAE9E` | 远山 |
| `MID` / `MID_LINE` | `#8AA392` / `#5F7C6B` | 中山 |
| `NEAR` / `NEAR_LINE` | `#24302A` / `#111815` | 近山、树、亭、舟 |
| `NEAR_CUN` / `MID_CUN` | `#1B2620` / `#7B957F` | 近山、中山的皴笔 |
| `RED` / `RED_D` | `#C2482C` / `#9E3620` | 红日、朱印、小人 |
| `WARM` | `#E0A24A` | 山屋暖窗、铜铃 |

整体只保留「米纸、墨、青绿、朱红、一点暖黄」五种色相。远山淡、近山浓，红色只做日轮、印和极小的点景，不要铺大面积高饱和色。

## 3. 作画顺序

所有页面都按同一个顺序画，避免局部好看、整体发脏：

1. **纸**：铺纸底，稀疏随机短丝做纸纤维（`paper()`）。
2. **日 / 月**：先画在山上，让山脊吃住下半（`sun()` / `moon()`）。
3. **立轮廓，再铺墨**：按点列插值出山脊函数 `ridge(x)`，先 `wash()` 从脊线向下铺色，再 `outline()` 压一条脊线。远山淡、中山中等、近山实，山脚用有序抖动淡出到纸里。
4. **皴与苔**：`moss()` 在脊线附近点苔；`cun()` 在近山、中山上打短斜皴笔；都是确定性随机（`hash(x, y)`），不用 `Math.random()`。
5. **点景**：松（`pine` / `pineLeaning`）、鸟（`bird`）、亭（`pavilion`）、舟（`boat`）、帆（`sail`）、瀑布（`waterfall`）、云（`cloud` / `waistCloud`）。
6. **题款与印**：页眉栏目和日期（`header()`），左侧竖排题款（`textBlock()` / `vcol()`），末列下方朱印（`seal()`）。
7. **放大**：最近邻 ×4 输出 1080×1440。

## 4. 有序抖动与留白

- `wash()` 的淡出不是半透明渐变，而是用 4×4 Bayer 矩阵 `BAYER` 做有序抖动：越靠近山脚，保留的像素越少，最后化进纸里。
- 太阳外圈的晕、山脚雾、云边都用同一套抖动，所以像素颗粒一致。
- 留白比细节重要：远山和中景之间留一条雾带，画面才有呼吸。
- 所有 `hash()` 都是坐标的确定函数，同一份代码每次渲染结果完全一致，方便版本管理。

## 5. 竖排题款与印章

- `vcol(c, str, x, yTop, size, color, step)` 逐字竖排；逗号、句号、顿号、分号会向右上偏移，贴合竖排标点位置；英文和数字行高自动缩到 0.66 倍。
- `textBlock(c, cols, x0, yTop, size, step, colStep)` 多列自左向右排；每列建议 3 到 8 个字，列距 36px，字号 24px，行距 26px。
- 题款一般放在画面左上，最多 5 列；右半边留给红日、深树、巨石或山脊，避免文字压在细节上。
- 印用 `seal()`，18px 见方，朱红底、纸白字，默认字由 `PIXEL_STYLE.mark` 决定；末列下方放印，位置会自动避开底部边界。
- 页眉左侧 `PIXEL_STYLE.brand`，右侧 `PIXEL_STYLE.date`，不要每页另起一套。

## 6. 九页结构

九页不是九张同构卡，同一套笔法换九种画面和构图：

| 页 | 画面 | 构图作用 |
| --- | --- | --- |
| 01 全景 | 红日、远山、亭、松、舟、瀑布 | 单卡封面，元素最全 |
| 02 山径入雾 | 白路从脚下翻过坡脊细进雾里 | 引导视线向里走 |
| 03 墨云压境 | 乌云、雨脚、惊鸟、舟与水纹 | 上半压深色，下半留白 |
| 04 中流之岩 | 水上一壁巨石，松立岩顶 | 竖向主体居中，红日在右上 |
| 05 山屋一灯 | 月、星、山腰小屋、暖窗、炊烟 | 暗部里一点暖色 |
| 06 松枝挂铃 | 松枝自右上探下，红绳系铜铃 | 留白最大，只画一枝 |
| 07 同行 | 脊线上的人和一只小红机器人 | 极简人物剪影，点出主题 |
| 08 云海 | 云头浮起，山与松自云里露出 | 大面积抖动云层 |
| 09 日出江面 | 大日初升、日影、白帆、水纹 | 居中对称收尾 |

题款最多 5 列，总长度控制在 6 到 8 个字一列；超过 8 个字就换页或换布局。九页里每一页题款都不同，但页眉、字号、列距和印必须一致。

## 7. 字体

范例使用开源像素字体 **Fusion Pixel Font** 的 `Fusion Pixel 12px Prop zh-Hans`（SIL OFL 1.1）。上游仓库：<https://github.com/TakWolf/fusion-pixel-font>。

安装方法（Linux）：

```bash
mkdir -p ~/.fonts
# 把 fusion-pixel-12px-proportional-zh_hans.ttf 复制到 ~/.fonts/
fc-cache -f
pgk doctor
```

`pgk doctor` 的 `pixel font` 一行显示 `ok` 才表示系统能识别这款字体。没有安装时会回退到普通无衬线字体，画面仍能导出，但题款的像素字感会弱很多。Web 端或 CI 环境下，把字体文件装进系统字体目录即可；不需要改 `scene.js` 里的字体名。

## 8. PGK.pixel 运行时

`pgk/runtime/pixel.js` 是浏览器端 Canvas 2D 的像素作画工具。`pgk render` 的模板会在 `scene.js` 之前加载它，场景里直接使用 `window.PGK.pixel`。

### 创建工具箱

```js
const P = PGK.pixel.create({
  width: 270,          // 逻辑画布宽，默认 270
  height: 360,         // 逻辑画布高，默认 360
  scale: 4,            // 最近邻放大倍数，默认 4
  font: '"Fusion Pixel 12px Prop zh-Hans"',
  palette: {           // 只写要覆盖的色号，其余沿用默认色板
    PAPER: "#F4EBD8",
  },
  style: {             // 页眉栏目、朱印字、右上角日期
    brand: "生活观察",
    mark: "观",
    date: "二〇二七·元旦",
  },
});
```

`create()` 不会改动默认值，每次返回独立实例；同一份输入在任意机器上画出的像素完全一致（所有随机点都来自坐标哈希，不用 `Math.random()`）。

返回对象上挂着：

- 常量：`LW`、`LH`、`SCALE`、`C`（合并后的色板）、`STYLE`、`FONT`、`BAYER`、`PINE`、`PAV`。
- 基础笔法：`px`、`line`、`lineFn(pts)`、`sprite(rows, x0, y0, color)`、`hash(x, y)`。
- 山水笔法：`paper`、`sun`、`moon`、`wash`、`outline`、`moss`、`cun`、`pine`、`pineLeaning`、`bird`、`waterfall`、`cloud`、`waistCloud`、`pavilion`、`boat`、`sail`、`ripple`、`rippleGroup`。
- 题款：`vcol`、`hline`、`seal`、`header`、`textBlock`。
- 输出：`lowCanvas()` 返回 270×360 逻辑画布 `{ canvas, ctx }`；`upscale(outCtx, low, scale)` 用最近邻放大；`render((ctx) => { ... }, outCtx, scale)` 把建低分辨率画布、作画、放大三步合成一次调用。

### 最小自定义场景

```js
const P = PGK.pixel.create({
  style: { brand: "生活观察", mark: "观", date: "二〇二七·元旦" },
});

PGK.scene({
  from: 0,
  to: 1,
  draw(D) {
    P.render((c) => {
      P.paper(c);
      const ridge = P.lineFn([[0, 250], [135, 210], [270, 240]]);
      P.wash(c, ridge, P.C.FAR, 44);
      P.outline(c, ridge, P.C.FAR_LINE);
      P.sun(c, 196, 162, 23);
      P.textBlock(c, ["山在，", "人在。"], 22, 40, 24, 26, 36);
    }, D.ctx);
  },
});
```

`lineFn(pts)` 返回按 x 取折线 y 的函数；`wash` / `outline` / `moss` / `cun` 都接收这种脊线函数。`wash(c, ridge, color, fade)` 的 `fade` 是从脊线向下的抖动淡出高度，传 `0` 则一直铺到底。

### 画幅与色板改动

- 改逻辑画幅：`PGK.pixel.create({ width, height, scale })`，然后把各页里的坐标按新画幅调整；`header()` 的右侧日期和 `textBlock()` 的落印底边已经跟随 `LW` / `LH`，但所有构图点仍是写死的，需要自己检查。
- 改色板：在 `palette` 里覆盖 `PAPER`、`INK`、`FAR`、`MID`、`NEAR`、`RED` 等键；`sun` 的晕色是 `SUN_HALO`。`boat`、`sail` 等笔法会读取合并后的 `C`，所以只改色板就能整套换色。
- 改栏目、印字和日期：改 `style`，不要在各页里单独写 `hline` / `seal`；`header()` 和 `textBlock()` 的落印都读这一份。

## 9. 复用方法

1. 复制 `examples/pixel-art-cards`，删掉 `preview/`：
   ```bash
   cp -r examples/pixel-art-cards work/pixel-next
   rm -rf work/pixel-next/preview
   ```
2. 改 `scene.js` 顶部 `PIXEL_STYLE` 的 `brand`、`mark`、`date` 三个值；不要在各页里硬改栏目名和印字。
3. 从 `PGK.pixel` 提供的笔法里挑画面：山脊用点列函数加 `wash` / `outline`，细节用 `pine`、`bird`、`pavilion`、`boat`、`sail`、`waterfall`、`cloud`，题款用 `textBlock`。
4. 保持 270×360 逻辑坐标和 ×4 最近邻放大；如果更改画幅，把新的 `width` / `height` / `scale` 传给 `PGK.pixel.create()`，同时检查各页里写死的构图坐标。
5. 渲染并逐页检查：
   ```bash
   pgk render work/pixel-next --out out/pixel-next --quality 95
   ```
6. 如果要发小红书或公众号，配一段短正文；如果发朋友圈九宫格，按 `01` 到 `09` 的顺序上传即可。

## 10. 交付前质检

1. 九页都是 1080×1440，放大后是否保持硬边像素，没有模糊插值。
2. `pixel font` 是否 `ok`；题款、日期、印字是否是像素字形，而不是系统黑体。
3. 竖排题款有没有和山脊、红日、树或印重叠；逗号、句号位置是否正常。
4. 每列题款长度是否在 3 到 8 个字之间，最多 5 列；末列印章是否落在安全范围内。
5. 近山是否足够深、远山是否足够淡，山脚抖动是否自然，画面是否有留白。
6. `hash()` 生成的点景是否每页不同但风格一致；有没有意外的空白页或重复页。
7. 公开示例中的栏目名、日期、题款和印章是否已替换为中性内容，没有夹带个人账号、真实姓名、私密文案或未经核验的数据。

## 11. 与自动主题的分工

`paper` 和 `tech` 负责 Markdown 自动排版；`xiaohongshu-cards` 负责结构化信息卡；`pixel-art-cards` 负责逐页手绘感的像素水墨卡。三者都是 `pgk render <scene_dir>` 的 1080×1440 输出，可以按选题选用，不要在同一个系列里混用两套画风。
