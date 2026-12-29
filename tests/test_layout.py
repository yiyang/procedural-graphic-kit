import pytest

from pgk.deck import parse_deck
from pgk.layout import H, W, layout_deck


def _huge_deck():
    body = "\n".join(f"- 这是第 {i} 条非常长的要点，用来把版面撑爆，看看会不会报溢出。" for i in range(30))
    return parse_deck(f"# 封面\n副标题\n\n---\n\n## 小节\n# 一张塞不下的内页\n{body}\n")


@pytest.mark.parametrize("theme", ["paper", "tech"])
def test_layout_returns_page_ops(theme):
    slides = parse_deck("## 栏目\n# 标题\n- 要点\n\n---\n\n# 内页\n> 引语\n")
    pages, overflows = layout_deck(slides, theme=theme)
    assert len(pages) == 2
    assert overflows == []
    assert all(isinstance(p, list) and len(p) >= 4 for p in pages)


@pytest.mark.parametrize("theme", ["paper", "tech"])
def test_layout_detects_overflow(theme):
    pages, overflows = layout_deck(_huge_deck(), theme=theme)
    assert len(pages) == 2
    assert overflows == [1]


def test_tech_brand_is_used():
    slides = parse_deck("## 栏\n# 题\n- 点")
    pages, _ = layout_deck(slides, theme="tech", brand="MY BRAND")
    texts = " ".join(str(op.get("s", "")) for op in pages[0])
    assert "MY BRAND" in texts


def test_unknown_theme_raises():
    with pytest.raises(ValueError):
        layout_deck(parse_deck("# A"), theme="nope")


@pytest.mark.parametrize("theme", ["paper", "tech"])
def test_rectangles_within_canvas(theme):
    slides = parse_deck("## 栏目\n# 标题\n- 要点一\n- 要点二\n! 42 | 答案\n> 引语")
    pages, _ = layout_deck(slides, theme=theme)
    for page in pages:
        for op in page:
            if op["k"] == "r":
                assert op["x"] >= -1 and op["y"] >= -1
                assert op["x"] + op["w"] <= W + 1
                assert op["y"] + op["h"] <= H + 1
