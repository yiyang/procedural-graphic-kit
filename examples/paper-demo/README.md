# paper-demo

纸面编辑风五页样片，演示 `paper` 主题的自动排版。

```bash
pgk build examples/paper-demo/deck.md --out out/paper
```

- `deck.md`：五页稿子，第一页自动当封面，其余四页分别演示要点、引语、代码与小标。
- `01.jpg` … `05.jpg`：已经渲染好的 1080×1440 成图。
- `caption.txt`：由稿子提取的纯文本正文。

成图：

![cover](01.jpg)
![content](02.jpg)
