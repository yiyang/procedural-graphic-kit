# 像素水墨九页卡

九页 1080×1440（3:4）像素水墨卡片，可直接发朋友圈九宫格，也可以当小红书图文或公众号配图。全部由 Canvas 2D 在 270×360 的逻辑画布上逐像素绘制，再以最近邻 ×4 放大，不使用图像生成模型。

![contact sheet](preview/contact-sheet.jpg)

## 文件

- `scene.js`：九页构图与题款；公共笔法来自 `pgk/runtime/pixel.js` 的 `PGK.pixel` 运行时，由 `pgk render` 自动加载。顶部 `PIXEL_STYLE` 的 `brand`、`mark`、`date` 分别控制页眉栏目名、朱印字和右上角日期。
- `preview/01.jpg` … `preview/09.jpg`：九页成图，顺序即发布顺序。
- `preview/contact-sheet.jpg`：九页联系表。
- 画法、色板、文字排版约束和复用步骤见 [docs/pixel-art.md](../../docs/pixel-art.md)。

## 重渲染

先确认装好了像素字体（见下方），然后：

```bash
# 九页全套
pgk render examples/pixel-art-cards --out out/pixel --quality 95

# 只要第一页单卡
pgk render examples/pixel-art-cards --out out/pixel-one --pages 1 --quality 95
```

输出为 `out/pixel/01.jpg` … `09.jpg`。场景内部自己画满 270×360 纸底再放大，`--bg` 可以省略。

## 像素字体

页面用 `Fusion Pixel 12px Prop zh-Hans`（Fusion Pixel Font，开源字体）排题款、日期和朱印。系统没有这款字体时会回退到普通字体，画面会少掉像素字感。安装方法见 [docs/pixel-art.md](../../docs/pixel-art.md#字体)，装完用 `pgk doctor` 检查 `pixel font` 一项。

## 页面顺序

01 全景：红日、远山、亭、松、舟、瀑布｜02 山径入雾｜03 墨云压境：雨脚、惊鸟、舟、水纹｜04 中流之岩：巨石、松、红日、飞鸟｜05 山屋一灯：月、星、暖窗、炊烟｜06 松枝挂铃：红绳铜铃｜07 同行：脊线上的人和机器人｜08 云海：云头、山与松｜09 日出江面：日影、白帆、水纹

## 说明

范例内容和题款已换成中性示例，页眉与朱印默认是「生活观察 / 观」；栏目、日期和题款都在 `scene.js` 里，改常量或替换每页函数即可复用为自己的系列。
