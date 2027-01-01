"""公众号贴图：把一篇 Markdown 长文排成一张竖版长图和两张封面。

输出物是公众号编辑器里可以直接贴入的图片：``article.jpg``（1080 宽，高度随内容），
``cover_1175x500.jpg``（2.35:1 主封面）和 ``cover_900x383.jpg``（分享卡片）。
所有版面由 Pillow 计算，不调用图像生成模型。

稿子写法：标准 Markdown 的标题、段落、图片、代码块、列表、引用，外加顶部
``---`` 包起来的简单 front matter（kicker / subtitle / brand / cover_title）。
图片可写成 ``![图注](images/a.jpg){width=760}`` 控制宽度。
"""

from __future__ import annotations

import re
import shutil
import subprocess
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

PAPER = (247, 244, 238)
INK = (34, 31, 27)
SUB = (112, 104, 92)
ACCENT = (184, 134, 46)
CODE_BG = (28, 33, 44)
CODE_FG = (226, 230, 238)
COVER_BG = (18, 32, 66)
COVER_INK = (245, 242, 234)
COVER_DIM = (193, 203, 222)
COVER_GOLD = (214, 196, 150)

W = 1080
MARGIN = 60
CW = W - 2 * MARGIN

IMAGE_RE = re.compile(r"^!\[([^\]]*)\]\(([^)]+)\)(?:\{([^}]*)\})?\s*$")
NO_START = "，。！？；：、）》」』】…,.!?;:%)]}"
NO_END = "（《「『【([{"

# 字体文件优先顺序；.ttc 用集合里的简体中文（SC）字面，避免落到日文字形。
_FONT_CANDIDATES = {
    "sans": [
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 2),
        ("/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc", 2),
    ],
    "sans_bold": [
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 2),
        ("/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc", 2),
    ],
    "serif_bold": [
        ("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc", 2),
        ("/usr/share/fonts/noto-cjk/NotoSerifCJK-Bold.ttc", 2),
    ],
    "mono": [
        ("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 7),
        ("/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc", 7),
    ],
}
_FC_QUERY = {
    "sans": "Noto Sans CJK SC",
    "sans_bold": "Noto Sans CJK SC:style=Bold",
    "serif_bold": "Noto Serif CJK SC:style=Bold",
    "mono": "Noto Sans Mono CJK SC",
}


@lru_cache(maxsize=None)
def _font_source(kind: str) -> tuple[str, int]:
    for path, index in _FONT_CANDIDATES.get(kind, []):
        if Path(path).exists():
            return path, index
    if shutil.which("fc-match"):
        try:
            out = subprocess.check_output(
                ["fc-match", "-f", "%{file}\n%{index}", _FC_QUERY.get(kind, "Noto Sans CJK SC")],
                text=True, errors="ignore",
            ).splitlines()
            if out and Path(out[0]).exists():
                return out[0], int(out[1]) if len(out) > 1 and out[1].isdigit() else 0
        except Exception:
            pass
    if kind != "sans":
        return _font_source("sans")
    raise SystemExit("排版文章需要 Noto CJK 字体：apt install fonts-noto-cjk")


def _font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    path, index = _font_source(kind)
    return ImageFont.truetype(path, max(8, int(size)), index=index)


def clean_inline(text: str) -> str:
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"__(.+?)__", r"\1", text)
    text = re.sub(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", r"\1", text)
    text = text.replace("`", "")
    return text.strip()


def _join_para(lines: list[str]) -> str:
    out = ""
    for ln in lines:
        if not out:
            out = ln
            continue
        prev, nxt = out[-1], ln[0]
        if (ord(prev) > 127 and ord(nxt) > 127):
            out += ln
        else:
            out += " " + ln
    return out


def split_front_matter(text: str) -> tuple[dict, str]:
    lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    meta: dict[str, str] = {}
    if lines and lines[0].strip() == "---":
        end = None
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                end = i
                break
        if end is not None:
            for raw in lines[1:end]:
                if ":" in raw:
                    k, v = raw.split(":", 1)
                    v = v.strip()
                    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
                        v = v[1:-1]
                    meta[k.strip()] = v
            lines = lines[end + 1:]
    return meta, "\n".join(lines)


def _parse_attrs(raw: str | None) -> dict:
    out = {}
    if not raw:
        return out
    for part in raw.split(","):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def parse_article(text: str) -> tuple[dict, str, list[dict]]:
    """Parse article Markdown -> ``(meta, title, blocks)``."""
    meta, body = split_front_matter(text)
    blocks: list[dict] = []
    title = ""
    para: list[str] = []
    in_code = False
    code_buf: list[str] = []

    def flush_para() -> None:
        nonlocal para
        if para:
            blocks.append({"kind": "para", "text": clean_inline(_join_para(para))})
            para = []

    for raw in body.split("\n"):
        line = raw.rstrip()
        fence = re.match(r"^\s*```", line)
        if fence:
            if in_code:
                in_code = False
                blocks.append({"kind": "code", "text": "\n".join(code_buf).rstrip("\n")})
                code_buf = []
            else:
                flush_para()
                in_code = True
                code_buf = []
            continue
        if in_code:
            code_buf.append(line)
            continue
        st = line.strip()
        if not st:
            flush_para()
            continue
        m = IMAGE_RE.match(st)
        if m:
            flush_para()
            alt, src, attrs = m.group(1), m.group(2).strip(), _parse_attrs(m.group(3))
            width = None
            wv = attrs.get("width") or attrs.get("w")
            if wv:
                try:
                    width = int(re.sub(r"[^0-9]", "", wv))
                except ValueError:
                    width = None
            blocks.append({
                "kind": "img",
                "path": src,
                "caption": clean_inline(alt),
                "width": width,
            })
            continue
        if st.startswith("## "):
            flush_para()
            blocks.append({"kind": "h2", "text": clean_inline(st[3:])})
            continue
        if st.startswith("### "):
            flush_para()
            blocks.append({"kind": "h3", "text": clean_inline(st[4:])})
            continue
        if st.startswith("# ") and not title:
            title = clean_inline(st[2:])
            continue
        if st.startswith(("> ", ">")):
            flush_para()
            blocks.append({"kind": "quote", "text": clean_inline(st.lstrip(">").strip())})
            continue
        if st.startswith(("- ", "* ", "· ")):
            flush_para()
            item = clean_inline(st[2:])
            if blocks and blocks[-1]["kind"] == "list":
                blocks[-1]["items"].append(item)
            else:
                blocks.append({"kind": "list", "items": [item]})
            continue
        if re.match(r"^\s*(-{3,}|\*{3,})\s*$", st):
            flush_para()
            continue
        para.append(st)

    flush_para()
    if in_code and code_buf:
        blocks.append({"kind": "code", "text": "\n".join(code_buf).rstrip("\n")})
    if not title:
        first = next((b["text"] for b in blocks if b["kind"] in ("h2", "h3")), "")
        title = first or "未命名文章"
    return meta, title, blocks


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9_][A-Za-z0-9_.\-/:,()\[\]<>%=+]*|\s+|.", text)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont,
              max_width: float) -> list[str]:
    lines: list[str] = []
    cur = ""
    for tok in _tokenize(text):
        if tok == "\n":
            lines.append(cur.rstrip())
            cur = ""
            continue
        if tok.isspace():
            if not cur:
                continue
            if draw.textlength(cur + " ", font=font) <= max_width:
                cur += " "
            else:
                lines.append(cur.rstrip())
                cur = ""
            continue
        if draw.textlength(cur + tok, font=font) <= max_width:
            cur += tok
            continue
        if tok in NO_START and cur:
            # 句号、逗号等不落到行首，宁可略微超出半个字宽。
            cur += tok
            continue
        if cur and cur[-1] in NO_END and len(cur) > 1:
            tail = cur[-1]
            lines.append(cur[:-1].rstrip())
            cur = tail + tok
            continue
        if cur:
            lines.append(cur.rstrip())
        cur = tok
    if cur:
        lines.append(cur.rstrip())
    return lines or [""]


def _image_block(base_dir: Path, block: dict) -> dict:
    path = (base_dir / block["path"]).resolve()
    if not path.exists():
        raise FileNotFoundError(f"文章图片不存在：{block['path']}（{path}）")
    with Image.open(path) as im:
        iw, ih = im.size
    width = block.get("width") or CW
    width = max(120, min(int(width), CW))
    height = max(1, round(width * ih / iw))
    return {**block, "abs": path, "w": width, "h": height}


def render_long_image(article_path: str | Path, out_path: str | Path,
                      body_size: int = 48, quality: int = 90) -> dict:
    article_path = Path(article_path).resolve()
    text = article_path.read_text(encoding="utf-8")
    meta, title, raw_blocks = parse_article(text)
    base_dir = article_path.parent
    blocks = []
    for b in raw_blocks:
        blocks.append(_image_block(base_dir, b) if b["kind"] == "img" else b)

    body_size = max(28, min(72, int(body_size)))
    line_h = round(body_size * 1.52)
    h2_size = body_size + 4
    h2_h = round(h2_size * 1.55)
    cap_size = max(22, round(body_size * 0.63))
    cap_h = round(cap_size * 1.45)
    code_size = max(18, round(body_size * 0.56))
    code_h = round(code_size * 1.55)
    footer_size = max(18, round(body_size * 0.48))

    F_BODY = _font("sans", body_size)
    F_H2 = _font("sans_bold", h2_size)
    F_H3 = _font("sans_bold", body_size)
    F_CAP = _font("sans", cap_size)
    F_CODE = _font("mono", code_size)
    F_FOOT = _font("sans", footer_size)

    tmp = Image.new("RGB", (W, 100), PAPER)
    dd = ImageDraw.Draw(tmp)

    top_pad = 56
    total = top_pad
    laid: list[dict] = []
    for b in blocks:
        k = b["kind"]
        if k == "h2":
            lines = wrap_text(dd, b["text"], F_H2, CW)
            h = 30 + len(lines) * h2_h + 18
            laid.append({**b, "lines": lines, "y": total, "h": h})
        elif k == "h3":
            lines = wrap_text(dd, b["text"], F_H3, CW)
            h = 20 + len(lines) * line_h + 12
            laid.append({**b, "lines": lines, "y": total, "h": h})
        elif k == "para":
            lines = wrap_text(dd, b["text"], F_BODY, CW)
            h = len(lines) * line_h + 24
            laid.append({**b, "lines": lines, "y": total, "h": h})
        elif k == "list":
            sub: list[tuple[list[str], int]] = []
            for item in b["items"]:
                ls = wrap_text(dd, item, F_BODY, CW - 38)
                sub.append((ls, 38 + len(ls) * line_h))
            h = sum(x[1] + 8 for x in sub) + 20
            laid.append({**b, "sub": sub, "y": total, "h": h})
        elif k == "quote":
            lines = wrap_text(dd, b["text"], F_BODY, CW - 46)
            h = len(lines) * line_h + 30 + 22
            laid.append({**b, "lines": lines, "y": total, "h": h})
        elif k == "img":
            cap_lines = wrap_text(dd, b["caption"], F_CAP, CW - 56) if b["caption"] else []
            cap_h_total = (len(cap_lines) * cap_h + 14) if cap_lines else 0
            h = b["h"] + cap_h_total + 32
            laid.append({**b, "cap_lines": cap_lines, "y": total, "h": h})
        elif k == "code":
            all_lines: list[str] = []
            for ln in b["text"].split("\n"):
                all_lines += wrap_text(dd, ln if ln else " ", F_CODE, CW - 64)
            bh = len(all_lines) * code_h + 54
            laid.append({**b, "lines": all_lines, "y": total, "h": bh + 28, "box_h": bh})
        total += laid[-1]["h"]

    footer_top = total + 12
    total = footer_top + 74 + 70

    canvas = Image.new("RGB", (W, total), PAPER)
    dr = ImageDraw.Draw(canvas)
    y = top_pad
    for b in laid:
        y = b["y"]
        k = b["kind"]
        if k == "h2":
            yy = y + 30
            dr.rounded_rectangle([MARGIN, yy + 8, MARGIN + 12, yy + 50], radius=6, fill=ACCENT)
            ty = yy
            for ln in b["lines"]:
                dr.text((MARGIN + 30, ty), ln, font=F_H2, fill=INK)
                ty += h2_h
        elif k == "h3":
            ty = y + 20
            for ln in b["lines"]:
                dr.text((MARGIN, ty), ln, font=F_H3, fill=INK)
                ty += line_h
        elif k == "para":
            ty = y
            for ln in b["lines"]:
                dr.text((MARGIN, ty), ln, font=F_BODY, fill=INK)
                ty += line_h
        elif k == "list":
            ty = y
            for ls, bh in b["sub"]:
                dr.ellipse([MARGIN + 6, ty + round(body_size * 0.40), MARGIN + 16, ty + round(body_size * 0.40) + 10], fill=ACCENT)
                ty_item = ty
                for ln in ls:
                    dr.text((MARGIN + 38, ty_item), ln, font=F_BODY, fill=INK)
                    ty_item += line_h
                ty += bh + 8
        elif k == "quote":
            lines_h = len(b["lines"]) * line_h
            dr.rectangle([MARGIN, y + 10, MARGIN + 5, y + 10 + lines_h], fill=ACCENT)
            ty = y + 14
            for ln in b["lines"]:
                dr.text((MARGIN + 28, ty), ln, font=F_BODY, fill=INK)
                ty += line_h
        elif k == "img":
            with Image.open(b["abs"]) as raw:
                im = raw.convert("RGB").resize((b["w"], b["h"]), Image.LANCZOS)
            x = (W - b["w"]) // 2
            mask = Image.new("L", (b["w"], b["h"]), 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, b["w"] - 1, b["h"] - 1], radius=16, fill=255)
            canvas.paste(im, (x, y), mask)
            if b["cap_lines"]:
                cy = y + b["h"] + 14
                for ln in b["cap_lines"]:
                    dr.text((MARGIN + 28, cy), ln, font=F_CAP, fill=SUB)
                    cy += cap_h
        elif k == "code":
            bh = b["box_h"]
            dr.rounded_rectangle([MARGIN, y, W - MARGIN, y + bh], radius=16, fill=CODE_BG)
            cy = y + 24
            for ln in b["lines"]:
                dr.text((MARGIN + 32, cy), ln, font=F_CODE, fill=CODE_FG)
                cy += code_h

    dr.line([MARGIN, footer_top, W - MARGIN, footer_top], fill=(220, 214, 204), width=2)
    brand = meta.get("brand", "") or "PGK · 公众号贴图"
    dr.text((MARGIN, footer_top + 30), brand, font=F_FOOT, fill=SUB)

    out_path = Path(out_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, quality=quality, optimize=True, progressive=True)
    return {"path": out_path, "size": canvas.size, "title": title, "meta": meta, "blocks": len(blocks)}


def _draw_cover(title: str, meta: dict, out_path: Path, width: int, height: int, quality: int = 92) -> None:
    scale = height / 500.0
    canvas = Image.new("RGB", (width, height), COVER_BG)
    dr = ImageDraw.Draw(canvas)

    # 右侧的同心圆星空与金色光晕
    cx, cy = int(width * 0.75), int(height * 0.35)
    rings = [(21, 38, 77), (26, 45, 89), (31, 53, 102), (36, 61, 115)]
    for idx, r in enumerate(range(int(42 * scale), int(width * 0.62), max(8, int(13 * scale)))):
        dr.ellipse([cx - r, cy - r, cx + r, cy + r],
                   outline=rings[idx % len(rings)], width=max(1, round(1.4 * scale)))
    orb = int(43 * scale)
    dr.ellipse([cx - orb, cy - orb, cx + orb, cy + orb], fill=(196, 140, 52))
    orb2 = int(34 * scale)
    dr.ellipse([cx - orb2, cy - orb2, cx + orb2, cy + orb2], fill=(235, 186, 87))
    orb3 = int(18 * scale)
    dr.ellipse([cx - orb3, cy - orb3, cx + orb3, cy + orb3], fill=(249, 226, 155))

    # 星点：右半边多一些，左半边只留少量，避开文字区
    import random
    rnd = random.Random(20270101)
    for _ in range(95):
        x = rnd.randint(int(width * 0.04), int(width * 0.98))
        y = rnd.randint(int(height * 0.04), int(height * 0.94))
        if x < int(width * 0.56) and int(height * 0.12) < y < int(height * 0.86):
            continue
        r = rnd.choice([1, 1, 1, 2, 2, 3])
        col = rnd.choice([(232, 222, 190), (214, 196, 150), (246, 243, 232)])
        dr.ellipse([x - r, y - r, x + r, y + r], fill=col)

    # 金色底边
    dr.rectangle([0, height - max(4, round(6 * scale)), width, height], fill=ACCENT)

    x0 = round(width * 0.075)
    max_text_w = width * 0.50

    kicker = meta.get("kicker", "")
    if kicker:
        kfont = _font("sans_bold", max(12, round(23 * scale)))
        dr.text((x0, round(height * 0.17)), kicker, font=kfont, fill=COVER_GOLD)

    cover_title = meta.get("cover_title", "") or title
    manual = [x.strip() for x in cover_title.split("|") if x.strip()] if "|" in cover_title else None
    start_size = max(28, round(68 * scale))
    tfont = None
    tlines: list[str] = []

    def balanced_split(text: str, font: ImageFont.FreeTypeFont) -> list[str] | None:
        # 优先在中点附近找一个不把词拆开的两行断点；找不到就返回 None 交给自动折行。
        n = len(text)
        candidates = sorted(range(max(2, n // 2 - 3), min(n - 1, n // 2 + 4)),
                            key=lambda c: abs(c - n / 2))
        for cut in candidates:
            a, b = text[:cut].strip(), text[cut:].strip()
            if not a or not b or b[0] in NO_START or a[-1] in NO_END:
                continue
            if dr.textlength(a, font=font) <= max_text_w and dr.textlength(b, font=font) <= max_text_w:
                return [a, b]
        return None

    for size in range(start_size, 20, -2):
        cand = _font("serif_bold", size)
        if manual:
            lines = manual
        elif dr.textlength(cover_title, font=cand) <= max_text_w:
            lines = [cover_title]
        else:
            lines = balanced_split(cover_title, cand)
            if lines is None:
                lines = wrap_text(dr, cover_title, cand, max_text_w)
        if len(lines) <= 2 and all(dr.textlength(x, font=cand) <= max_text_w for x in lines):
            tfont, tlines = cand, lines
            break
    if tfont is None:
        tfont = _font("serif_bold", 20)
        tlines = manual or wrap_text(dr, cover_title, tfont, max_text_w)[:2]
    title_y = round(height * 0.255)
    step = round(tfont.size * 1.18)
    for i, ln in enumerate(tlines):
        dr.text((x0, title_y + i * step), ln, font=tfont, fill=COVER_INK)

    subtitle = meta.get("subtitle", "")
    if subtitle:
        sfont = _font("sans", max(12, round(26 * scale)))
        slines = wrap_text(dr, subtitle, sfont, max_text_w)
        sy = round(height * 0.755)
        for ln in slines[:2]:
            dr.text((x0, sy), ln, font=sfont, fill=COVER_DIM)
            sy += round(sfont.size * 1.35)

    brand = meta.get("brand", "")
    if brand:
        bfont = _font("sans", max(10, round(21 * scale)))
        dr.text((x0, round(height * 0.865)), brand, font=bfont, fill=(165, 179, 204))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, quality=quality, optimize=True, progressive=True)


def render_article(article_path: str | Path, out_dir: str | Path,
                   body_size: int = 48, quality: int = 90) -> dict:
    """Render ``article.md`` -> long image + two WeChat cover sizes."""
    article_path = Path(article_path).resolve()
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    meta, title, _ = parse_article(article_path.read_text(encoding="utf-8"))

    long_path = out_dir / "article.jpg"
    info = render_long_image(article_path, long_path, body_size=body_size, quality=quality)
    _draw_cover(title, meta, out_dir / "cover_1175x500.jpg", 1175, 500)
    _draw_cover(title, meta, out_dir / "cover_900x383.jpg", 900, 383)

    info["covers"] = [out_dir / "cover_1175x500.jpg", out_dir / "cover_900x383.jpg"]
    return info
