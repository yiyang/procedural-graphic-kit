from pgk.deck import caption_text, clean_inline, deck_char_count, parse_deck


def test_parse_basic_markers():
    slides = parse_deck(
        """
## 栏目
# 标题
- 要点一
* 要点二
> 一句引语
! 89.2% | 成功率
普通段落
"""
    )
    assert len(slides) == 1
    s = slides[0]
    assert s["kicker"] == "栏目"
    assert s["title"] == "标题"
    assert [i["kind"] for i in s["items"]] == [
        "bullet", "bullet", "quote", "stat", "para",
    ]
    assert s["items"][3] == {"kind": "stat", "text": "89.2%", "label": "成功率"}


def test_separator_inside_code_fence_does_not_split():
    slides = parse_deck(
        "# A\n```yaml\n---\nkey: value\n```\n\n---\n\n# B\n- 点\n"
    )
    assert len(slides) == 2
    assert slides[0]["items"][0]["kind"] == "code"
    assert slides[0]["items"][0]["lang"] == "yaml"
    assert "key: value" in slides[0]["items"][0]["text"]
    assert slides[1]["title"] == "B"


def test_inline_markup_stripped():
    assert clean_inline("**粗** 和 `code` 和 __下划__") == "粗 和 code 和 下划"


def test_caption_excludes_code_and_keeps_stat_label():
    slides = parse_deck(
        "# 标题\n! 365 字节 | 纯代码\n```python\nprint('no caption')\n```\n"
    )
    cap = caption_text(slides)
    assert "标题" in cap
    assert "365 字节 纯代码" in cap
    assert "print" not in cap
    assert deck_char_count(slides) == len("标题") + len("365 字节") + len("纯代码")


def test_empty_input_returns_no_slides():
    assert parse_deck("") == []
    assert caption_text([]) == ""
