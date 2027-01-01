from pathlib import Path

import pytest
from PIL import Image, ImageDraw

from pgk.article import _font, parse_article, render_article, wrap_text


def test_parse_article_front_matter_and_blocks():
    text = """---
kicker: 栏目
cover_title: 第一行 | 第二行
subtitle: 副标题
brand: 品牌
---
# 文章标题

第一段有 **粗体** 和 `code`。

![图注](images/a.jpg){width=640}

## 小标题

> 一句引用

- 第一条
- 第二条

```python
print("hi")
```
"""
    meta, title, blocks = parse_article(text)
    assert title == "文章标题"
    assert meta["kicker"] == "栏目"
    assert meta["cover_title"] == "第一行 | 第二行"
    assert [b["kind"] for b in blocks] == [
        "para", "img", "h2", "quote", "list", "code",
    ]
    assert blocks[0]["text"] == "第一段有 粗体 和 code。"
    assert blocks[1]["caption"] == "图注"
    assert blocks[1]["width"] == 640
    assert blocks[4]["items"] == ["第一条", "第二条"]
    assert 'print("hi")' in blocks[5]["text"]


def test_parse_article_without_front_matter_uses_h1_as_title():
    _meta, title, blocks = parse_article("# 只有标题\n\n正文一段。\n")
    assert title == "只有标题"
    assert blocks == [{"kind": "para", "text": "正文一段。"}]


def test_wrap_text_does_not_start_line_with_closing_punctuation():
    img = Image.new("RGB", (400, 100), (255, 255, 255))
    dr = ImageDraw.Draw(img)
    font = _font("sans", 32)
    lines = wrap_text(dr, "一二三四五六七八九十。", font, 240)
    assert len(lines) >= 2
    assert all(not ln.startswith("。") for ln in lines)


def test_render_article_outputs_long_image_and_covers(tmp_path: Path):
    src = tmp_path / "images"
    src.mkdir()
    Image.new("RGB", (640, 480), (120, 150, 180)).save(src / "figure.jpg")
    article = tmp_path / "article.md"
    article.write_text(
        """---
kicker: 测试栏目
cover_title: 测试封面 | 第二行
subtitle: 一张长图的测试
brand: 测试品牌
---
# 测试文章

开头一段正文，放一张图。下文有列表、引用和代码。

![一张图](images/figure.jpg){width=420}

## 第一节

- 第一条
- 第二条

> 一句引用。

```python
print(1 + 1)
```
""",
        encoding="utf-8",
    )
    out = tmp_path / "out"
    info = render_article(article, out, body_size=36, quality=80)
    assert info["title"] == "测试文章"
    assert (out / "article.jpg").exists()
    assert (out / "cover_1175x500.jpg").exists()
    assert (out / "cover_900x383.jpg").exists()
    with Image.open(out / "article.jpg") as im:
        assert im.width == 1080
        assert im.height > 1200
    with Image.open(out / "cover_1175x500.jpg") as im:
        assert im.size == (1175, 500)
    with Image.open(out / "cover_900x383.jpg") as im:
        assert im.size == (900, 383)


def test_render_article_rejects_missing_image(tmp_path: Path):
    article = tmp_path / "article.md"
    article.write_text("# 标题\n\n![图](images/nope.jpg)\n", encoding="utf-8")
    with pytest.raises(FileNotFoundError):
        render_article(article, tmp_path / "out", body_size=32)
