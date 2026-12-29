# 365 字节，接住一支从半空掉下来的笔

十页 1080×1440（3:4）深色科技风图文，全部由 Canvas 2D 代码绘制（`scene.js`），不使用任何图像生成模型。

![contact sheet](preview/contact-sheet.jpg)

## 文件

- `preview/01.jpg` … `preview/10.jpg`：成图，顺序即发布顺序
- `preview/contact-sheet.jpg`：十页联系表
- `caption.txt`：完整正文（约 880 字，含两点思考）
- `caption_短版.txt`：短版正文（约 450 字），适合跟图一起发的轻量版本
- `scene.js`：自定义场景源码，10 个 slide 函数；第 4 页代码卡内嵌翁家翌 `365b.py` 的真实内容（365 bytes）

## 重渲染

```bash
pgk render examples/365-bytes --out out/365 --width 1080 --height 1440 --bg "#06090F"
```

输出为 `out/365/01.jpg` … `10.jpg`，可直接作为发布目录。`scene.js` 末尾用 `PGK.scene({from: 0, to: N, ...})` 注册页数；改哪页就改对应的 `sCover`…`sEnd` 函数。

## 页面顺序

01 封面｜02 对照：1024 次，两种学生｜03 题目：从照着做，到盲接盲转｜04 解码：365 字节里，是 8 个手势（含真实代码卡）｜05 方法：没有梯度，只有回看和改代码｜06 泛化：换支粗笔，1.3 秒｜07 边界：先看清楚，这是仿真｜08 思考一：学生，不一定非得是神经网络｜09 思考二：教师可以当场造个小模型｜10 结尾

## 事实来源

- 机器之心 2026-12-29：<https://www.jiqizhixin.com/articles/2026-12-29-12>
- 翁家翌博客 Beating Neural Nets with Code：<https://trinkle23897.github.io/beating-neural-nets/>
- 代码仓库：<https://github.com/Trinkle23897/beating-neural-nets/tree/main/unitree>（`365b.py`，365 bytes）

页面里的引语、数字与代码均来自上述公开来源；本目录仅用于展示 PGK 的排版与信息图写法。
