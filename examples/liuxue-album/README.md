# 流雪 · 文人册页八开

四张冬日水畔实拍，做成八页 1080×1440（3:4）的文人册页：纸本、月洞窗、题签、朱印、竖排题跋，主图旁嵌一张带白卡纸边和投影的局部小图，即「画中画」。画面全部由 Canvas 2D 代码排版，照片来自实拍，不使用图像生成模型。

![contact sheet](preview/contact-sheet.jpg)

## 文件

- `scene.js`：八页场景源码，含纸纹、照片裁切、圆窗/团扇/立轴/宽幅/朱丝栏等页式。
- `assets/`：四张实拍素材，宽 1600 的 JPEG，由 `PGK.scene({ assets })` 预加载。
- `preview/01.jpg` … `preview/08.jpg`：八页成图，顺序即发布顺序。
- `preview/contact-sheet.jpg`：4×2 联系表。
- `publish.md`：标题备选、短版/长版发布文案、分页题签。
- 设计方法与复用步骤见 [docs/wenren-album.md](../../docs/wenren-album.md)。

## 重渲染

```bash
pgk render examples/liuxue-album --out out/liuxue --quality 95
```

输出为 `out/liuxue/01.jpg` … `08.jpg`。场景使用 `PGK.scene` 的 `assets` 字段声明四张本地图片，渲染器会等图片加载完再导出，不需要额外的 `render.js`。

## 字体

正文与题签用 `Noto Serif CJK SC`（字重 300），题跋与大楷用 `AR PL UKai CN`。系统没有楷体时会回退到普通宋体，大楷和题跋会失去字形差异。装好后用 `pgk doctor` 看 `fonts` 与 `kai font` 两项。Debian/Ubuntu 可装 `fonts-noto-cjk` 和 `fonts-arphic-ukai`。

## 页面顺序

01 封面：圆窗水花、题签、朱印｜02 序：今冬少雪，水替它落｜03 水花：横图 + 飞沫局部｜04 寒禽：团扇圆图 + 鹅颈局部｜05 池心一物：宽幅横图 + 浮筒局部｜06 溪石之间：立轴竖图 + 残雪局部｜07 流雪集句：朱丝栏笺纸五列｜08 落款：大楷双列、两方印

## 可改的常量

`scene.js` 顶部 `ALBUM` 收着标题、印章字、落款、季节、地点和日期。默认用中性落款「观 / 观记」，标题朱印「流雪」；替换成自己的系列名、字号或日期即可复用版式。

## 素材说明

四张照片是作者元旦当日在城南水畔的手机实拍，随示例放在 `assets/`，已从 2200 宽等比缩到 1600 宽；`cropBox()` 里的局部坐标按 2200 宽基准书写，会随图片实际宽度自动换算。示例不写具体公园名，也不含人物正脸。
