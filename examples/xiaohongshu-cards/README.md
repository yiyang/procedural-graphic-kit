# 小红书结构化信息卡 · 九页模板

九页 1080×1440（3:4）小红书图文，主题是「中年男人喜欢什么」。全部由 Canvas 2D 代码绘制，直接用 `pgk render` 导出。

![contact sheet](preview/contact-sheet.jpg)

## 文件

- `scene.js`：九页场景源码。顶部 `BRAND`、`MARK`、`KICKER`、`FOOTER` 四个常量控制栏目名、圆形徽标字、封面眉题和页脚。
- `preview/01.jpg` … `preview/09.jpg`：成图，顺序即发布顺序。
- `preview/contact-sheet.jpg`：九页联系表。
- `caption.txt`：长版正文。
- `caption_短版.txt`：短版正文。
- `publish.md`：推荐标题、备选标题、话题标签、评论区引导和发布注意。

## 重渲染

```bash
pgk render examples/xiaohongshu-cards --out out/xhs --quality 94
```

输出为 `out/xhs/01.jpg` … `09.jpg`。场景内部会自己画满背景，`--bg` 可以省略。

## 页面顺序

01 封面：大标题、边界说明、六宫格目录、黑色行动条｜02 边界：两张说明卡、标签组、金句条｜03 求知：纵向图标清单｜04 日常：三列等宽卡片｜05 记忆：时间线｜06 行走：大卡片内的三步流程｜07 拆解：入口、箭头、三栏方法卡、结论条｜08 相处：左右对照卡｜09 收尾：深色页、六枚具体意象、评论按钮

## 设计资料

画布字号、色彩系统、九种结构原型、文案原则和交付质检清单见 [docs/xiaohongshu.md](../../docs/xiaohongshu.md)。

## 复用到下一期

复制本目录，先改 `scene.js` 顶部的 `BRAND` / `MARK` / `KICKER` / `FOOTER`，再替换每页文案和图标类型。默认栏目名是中性占位「生活观察 / 观」，没有绑定个人账号或品牌标识。
