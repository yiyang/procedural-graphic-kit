# Changelog

## Unreleased

- 新增 `examples/xiaohongshu-cards`：九页 1080×1440 小红书结构化信息卡模板，含中性化的自定义场景、九页成图、长短正文与发布文案。
- 新增 `docs/xiaohongshu.md`：字号、色彩、九种结构原型、文案原则、复用步骤与质检清单。
- 新增 `examples/pixel-art-cards`：九页 1080×1440 像素水墨卡模板，270×360 逻辑画布最近邻 ×4，支持 `--pages 1` 单卡导出。
- 新增 `docs/pixel-art.md`：像素画顺序、色板、抖动、竖排题款、像素字体与复用方法。
- 新增 `pgk/runtime/pixel.js`（`PGK.pixel`）像素画运行时：`create()` 绑定逻辑画布、色板、字体与样式，提供 `px`、`line`、`hash`、`paper`、`sun`、`moon`、`wash`、`outline`、`moss`、`cun`、`pine`、`bird`、`pavilion`、`boat`、`sail`、`cloud`、`waterfall`、`vcol`、`seal`、`textBlock` 等笔法，以及 `lowCanvas()` / `upscale()` / `render()` 最近邻输出；`examples/pixel-art-cards/scene.js` 改为使用该运行时，删除重复的内置笔法代码（约 1700 行降到约 1000 行），九页输出逐像素不变。
- 新增像素运行时测试 `tests/test_pixel.py` 与 Node Canvas 桩 `tests/pixel_runtime_test.js`，覆盖确定性哈希、抖动淡出、题款印章、最近邻放大与九页示例绘制。
- `pgk doctor` 增加 Fusion Pixel 字体检测。
- `PGK.scene({ assets })` 支持加载场景目录内的本地图片素材，渲染器等待素材就绪后再导出；`D.assets` / `D.imgs` 可取到已加载的图片。
- 新增 `examples/liuxue-album`：八页 1080×1440 文人册页模板，四张实拍素材、八页成图、发布文案与中性落款。
- 新增 `docs/wenren-album.md`：纸纹、月洞窗/团扇/立轴/朱丝栏页式、画中画规则、字体与复用步骤。
- `pgk doctor` 增加 `AR PL UKai CN` 楷体检测。
- 新增 `pgk article`：把 Markdown 长文排成 1080 宽公众号贴图长图，并生成 1175×500、900×383 两张 2.35:1 封面；支持 front matter、图片宽度、代码块、列表、引用与行首标点避让。
- 新增 `examples/wechat-paste`：公众号贴图示例文章、配图、长图与封面成图。
- 新增 `docs/wechat-paste.md`：字号、断行、封面、复用步骤与质检清单。
- Pillow 作为基础依赖；`pgk doctor` 增加 Pillow 检测。

## 0.1.0 — 2026-12-30

首个公开版本。

- `pgk build`：Markdown 稿子（`---` 分页）自动排版为 1080×1440 JPEG，并生成 `caption.txt`。
- 内置两套主题：`paper`（纸面编辑风）与 `tech`（深色科技风）。
- 支持标题、小标、要点、引语、大数字、代码块六类内容块，自动缩排与溢出页码报告。
- `pgk render`：渲染自定义 `scene.js`，支持页数、尺寸、底色、JPEG 质量与可选 LOGO。
- `pgk doctor`：检查 Playwright、Chromium 与中文字体。
- 示例：`paper-demo`、`tech-demo`、`365-bytes`（十页自定义场景与两版正文）。
- 单元测试：解析、排版、溢出检测、主题切换。
