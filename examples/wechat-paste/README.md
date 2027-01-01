# 公众号贴图：把 Markdown 长文排成一张长图

一篇普通 Markdown 文章（标题、段落、图片、图注、代码块、列表、引用）用一条命令排成公众号贴图：一张 1080 宽竖版长图，加两张 2.35:1 封面。排版由 Pillow 完成，不调用图像生成模型。

![长图顶部](preview/article_top.jpg)

封面：

![主封面](preview/cover_1175x500.jpg)

## 文件

- `article.md`：示例文章，含 front matter、小节、三张图片、引用和代码块。
- `images/`：文章配图，来自 `examples/liuxue-album` 的册页成图。
- `preview/article.jpg`：渲染出的完整长图，1080×6018。
- `preview/article_top.jpg`：长图顶部 1080×1440 节选。
- `preview/cover_1175x500.jpg`：主封面。
- `preview/cover_900x383.jpg`：分享卡片封面。
- 版式、字号、断行和复用方法见 [docs/wechat-paste.md](../../docs/wechat-paste.md)。

## 重渲染

```bash
pgk article examples/wechat-paste/article.md --out out/wechat-paste
```

输出：

- `out/wechat-paste/article.jpg`：1080 宽长图，高度随正文和插图变化。
- `out/wechat-paste/cover_1175x500.jpg`：2.35:1 主封面。
- `out/wechat-paste/cover_900x383.jpg`：2.35:1 分享卡片封面。

## 稿子写法

顶部用 `---` 包起来写封面文案，正文用标准 Markdown：

```markdown
---
kicker: PGK · 公众号贴图
cover_title: 把四张照片排成八页册页
subtitle: 一张长图，把正文、插图和代码放进去
brand: 程序化图文实验
---
# 把四张照片排成八页册页

正文段落……

![图注](images/01.jpg){width=720}

## 小标题
```

- `# 标题`：文章标题，从正文剥离，只给封面用；正文从 H1 之后开始。
- `##` / `###`：小标题，`##` 带金色侧条。
- `![图注](路径)`：插图 + 下方图注；可在后面加 `{width=720}` 控制宽度，默认正文宽 960。
- 三个反引号包起来的代码块、`- ` 列表、`> ` 引用都支持。
- `cover_title` 里可以用 `|` 指定封面标题换行，比如 `第一行 | 第二行`。

## 字体与字号

默认正文 48 号字（1080 宽画布），在手机全宽显示时约等于公众号默认字号；小节标题 52 号，图注 30 号，代码 26 号，页脚 24 号。需要调整时加 `--body-size`，其余字号会跟着缩放。

字体依赖 Noto Sans CJK / Noto Serif CJK，`pgk doctor` 会检查 Pillow 与字体。安装好后直接：

```bash
pgk article examples/wechat-paste/article.md --out out/wechat-paste --quality 92
```
