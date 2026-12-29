"""Slide layouts for the built-in themes.

Two built-in themes:

* ``paper`` — warm paper, serif titles, vermilion accent; quiet editorial look.
* ``tech``  — deep ink-blue, cyan/amber accents, mono labels, data cards.

All layout is deterministic: Python computes a list of drawing operations per
slide, and the browser runtime simply executes them on a Canvas 2D context.
No fonts are rasterised in Python and no image generation is involved.
"""

from __future__ import annotations

import re
from typing import Iterable

W, H = 1080, 1440

# ---------------------------------------------------------------- palette

BG_PAPER = "#F4EEE2"
INK_PAPER = "#1F1A14"
BODY_PAPER = "#2E2820"
MUTED_PAPER = "#786C5C"
ACCENT_PAPER = "#B23A2E"
RULE_PAPER = "#D3C5AD"

TECH = {
    "bg": "#06090F",
    "ink": "#EAF2FF",
    "sub": "#8CA2C4",
    "dim": "#54688A",
    "cyan": "#4FD8FF",
    "amber": "#FFB454",
    "green": "#5DF2B0",
    "line": "rgba(120,165,225,0.22)",
    "line_soft": "rgba(120,165,225,0.12)",
    "panel": "rgba(13,22,37,0.78)",
    "panel_strong": "rgba(15,26,42,0.88)",
}

FONT_SERIF = '"Noto Serif CJK SC", "Songti SC", "STSong", serif'
FONT_SANS = '"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif'
FONT_MONO = '"DejaVu Sans Mono", "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace'

NO_HEAD = "，。、；：！？）》」』】〉…·%"
NO_TAIL = "（《「『【〈"


# ---------------------------------------------------------------- measuring

def cw(ch: str, size: float) -> float:
    if ch == " ":
        return size * 0.30
    if ch == "\t":
        return size * 1.2
    if ord(ch) < 128:
        return size * 0.56
    return size


def tw(text: str, size: float, ls: float = 0) -> float:
    return sum(cw(c, size) for c in text) + ls * max(0, len(text) - 1)


def _split_long_token(tk: str, size: float, maxw: float, ls: float) -> list[str]:
    out, cur = [], ""
    for ch in tk:
        if cur and tw(cur + ch, size, ls) > maxw:
            out.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        out.append(cur)
    return out


def _wrap_once(text: str, size: float, maxw: float, ls: float = 0) -> list[str]:
    tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9._%+\-/:]*|.", text)
    lines: list[str] = []
    cur, w = "", 0.0
    for tk in tokens:
        pieces = [tk]
        if tw(tk, size, ls) > maxw and len(tk) > 1:
            pieces = _split_long_token(tk, size, maxw, ls)
        for piece in pieces:
            ptw = tw(piece, size, ls)
            if cur and w + ptw > maxw and piece not in NO_HEAD:
                lines.append(cur)
                cur, w = piece, ptw
            else:
                # keep opening brackets off the end of a line
                if cur and cur[-1] in NO_TAIL and w + ptw > maxw:
                    m = cur[-1]
                    lines.append(cur[:-1])
                    cur, w = m + piece, tw(m + piece, size, ls)
                else:
                    cur += piece
                    w += ptw
    if cur:
        lines.append(cur)
    return lines or [""]


def wrap(text: str, size: float, maxw: float, ls: float = 0) -> list[str]:
    lines = _wrap_once(text, size, maxw, ls)
    # Avoid an orphan last line: pull tokens back from the previous line.
    if len(lines) > 1 and tw(lines[-1], size, ls) < size * 2.6:
        prev_tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9._%+\-/:]*|.", lines[-2])
        while len(prev_tokens) > 4:
            t = prev_tokens[-1]
            if t in NO_HEAD or tw(t + lines[-1], size, ls) > maxw:
                break
            prev_tokens.pop()
            lines[-1] = t + lines[-1]
            lines[-2] = "".join(prev_tokens)
            if tw(lines[-1], size, ls) >= size * 2.6:
                break
    return lines


def balanced_split(text: str, size: float, maxw: float) -> tuple[str, str] | None:
    """Split a title into two balanced lines, never starting with banned punctuation."""
    best, best_score = None, 1e9
    for k in range(1, len(text)):
        if text[k] in NO_HEAD:
            continue
        l, r = text[:k].rstrip(), text[k:].lstrip()
        if not l or not r:
            continue
        if tw(l, size) <= maxw and tw(r, size) <= maxw:
            score = abs(tw(l, size) - tw(r, size))
            if score < best_score:
                best, best_score = (l, r), score
    return best


def fit_title(text: str, hi: int, lo: int, maxw: float, max_lines: int = 2) -> tuple[int, list[str]]:
    # Prefer one line, shrinking down to max(lo, 74) or hi*0.78
    one_min = max(lo, min(74, hi))
    for s in range(hi, one_min - 1, -4):
        if tw(text, s) <= maxw:
            return s, [text]
    if max_lines >= 2:
        for s in range(hi, lo - 1, -4):
            pair = balanced_split(text, s, maxw)
            if pair:
                return s, [pair[0], pair[1]]
    for s in range(hi, lo - 1, -4):
        lines = wrap(text, s, maxw)
        if len(lines) <= max_lines and all(tw(x, s) <= maxw for x in lines):
            return s, lines
    return lo, wrap(text, lo, maxw)


# ---------------------------------------------------------------- operations

def T(s, x, y, size, color, weight=400, family="sans", align="left", ls=0,
      alpha=None, glow=None, glow_color=None):
    o = {"k": "t", "s": s, "x": round(x, 1), "y": round(y, 1), "size": size,
         "color": color, "weight": weight, "family": family, "align": align, "ls": ls}
    if alpha is not None:
        o["alpha"] = alpha
    if glow:
        o["glow"] = glow
        if glow_color:
            o["glowColor"] = glow_color
    return o


def R(x, y, w, h, fill, radius=0, stroke=None, sw=1, alpha=None):
    o = {"k": "r", "x": round(x, 1), "y": round(y, 1), "w": round(w, 1), "h": round(h, 1),
         "fill": fill, "radius": radius}
    if stroke:
        o["stroke"] = stroke
        o["sw"] = sw
    if alpha is not None:
        o["alpha"] = alpha
    return o


def L(x1, y1, x2, y2, color, w=2, dash=None, alpha=None):
    o = {"k": "l", "x1": round(x1, 1), "y1": round(y1, 1),
         "x2": round(x2, 1), "y2": round(y2, 1), "color": color, "w": w}
    if dash:
        o["dash"] = dash
    if alpha is not None:
        o["alpha"] = alpha
    return o


def C(x, y, r, fill=None, stroke=None, sw=1, alpha=None, glow=None):
    o = {"k": "c", "x": round(x, 1), "y": round(y, 1), "r": round(r, 1)}
    if fill:
        o["fill"] = fill
    if stroke:
        o["stroke"] = stroke
        o["sw"] = sw
    if alpha is not None:
        o["alpha"] = alpha
    if glow:
        o["glow"] = glow
    return o


def _shift(ops: list[dict], dy: float) -> None:
    if not dy:
        return
    for o in ops:
        if o["k"] in ("t", "r", "c"):
            o["y"] = round(o["y"] + dy, 1)
        elif o["k"] == "l":
            o["y1"] = round(o["y1"] + dy, 1)
            o["y2"] = round(o["y2"] + dy, 1)


# ================================================================ paper theme

def _paper_page_tag(i: int, n: int) -> list[dict]:
    return [T(f"{i + 1:02d} / {n:02d}", W - 96, H - 62, 26, MUTED_PAPER, 500,
              "sans", "right", 2)]


def _paper_cover(s: dict, i: int, n: int) -> list[dict]:
    ops: list[dict] = []
    y = 128.0
    m = 96
    mc = W - 2 * m

    if s["kicker"]:
        ops.append(T(s["kicker"], m, y + 30, 32, ACCENT_PAPER, 600, "sans", "left", 5))
        y += 30 + 64
    else:
        y = 188.0

    ops.append(R(m, y, 68, 10, ACCENT_PAPER))
    y += 10 + 52

    if s["title"]:
        size, lines = fit_title(s["title"], 138, 72, mc, 2)
        for ln in lines:
            ops.append(T(ln, m, y + size * 0.88, size, INK_PAPER, 900, "serif"))
            y += size * 1.22
        y += 30

    ops.append(L(m, y, m + 220, y, RULE_PAPER, 2))
    y += 44

    subs = [it["text"] for it in s["items"] if it["kind"] != "code"]
    for st in subs:
        for ln in wrap(st, 46, mc):
            ops.append(T(ln, m, y + 46 * 0.88, 46, MUTED_PAPER, 400, "sans"))
            y += 46 * 1.62
        y += 18

    spare = (H - 128) - y
    if spare > 260:
        _shift(ops, min(spare * 0.30, 170))
    ops += _paper_page_tag(i, n)
    return ops


def _paper_body(items: list[dict], y: float, f: float, m: int) -> tuple[list[dict], float]:
    ops: list[dict] = []
    mc = W - 2 * m
    for it in items:
        kind, text = it["kind"], it["text"]
        if kind == "bullet":
            size = round(46 * f)
            ls = wrap(text, size, mc - 44)
            for k, ln in enumerate(ls):
                if k == 0:
                    ops.append(R(m + 2, y + size * 0.50, 13, 13, ACCENT_PAPER))
                ops.append(T(ln, m + 40, y + size * 0.88, size, BODY_PAPER, 400, "sans"))
                y += size * 1.58
            y += 10 * f
        elif kind == "quote":
            size = round(56 * min(f, 1.0))
            ls = wrap(text, size, mc - 36)
            y += 18 * f
            top = y
            for ln in ls:
                ops.append(T(ln, m + 32, y + size * 0.88, size, INK_PAPER, 700, "serif"))
                y += size * 1.50
            ops.append(R(m, top + 8, 6, max(24, y - top - 8), ACCENT_PAPER))
            y += 26 * f
        elif kind == "stat":
            size = round(92 * min(f, 1.0))
            ls = wrap(text, size, mc)
            for ln in ls:
                ops.append(T(ln, m, y + size * 0.88, size, ACCENT_PAPER, 900, "serif"))
                y += size * 1.24
            if it.get("label"):
                lsize = round(30 * min(f, 1.0))
                ops.append(T(it["label"], m, y + lsize * 0.88, lsize, MUTED_PAPER, 500, "sans"))
                y += lsize * 1.5
            y += 22 * f
        elif kind == "code":
            size = round(26 * min(f, 1.0))
            lines = text.splitlines() or [""]
            lh = size * 1.6
            top = y
            y += 16
            for ln in lines:
                for part in wrap(ln, size, mc - 32):
                    ops.append(T(part, m + 20, y + size * 0.88, size, BODY_PAPER, 400, "mono"))
                    y += lh
            ops.append(R(m, top, 3, max(20, y - top), RULE_PAPER))
            y += 18
        else:
            size = round(44 * f)
            ls = wrap(text, size, mc)
            for ln in ls:
                ops.append(T(ln, m, y + size * 0.88, size, BODY_PAPER, 400, "sans"))
                y += size * 1.72
            y += 18 * f
    return ops, y


def _paper_content(s: dict, i: int, n: int, m: int) -> tuple[list[dict], bool]:
    ops: list[dict] = []
    mc = W - 2 * m
    y = 118.0
    if s["kicker"]:
        ops.append(T(s["kicker"], m, y + 30, 30, ACCENT_PAPER, 600, "sans", "left", 4))
        y += 30 + 52

    if s["title"]:
        size, lines = fit_title(s["title"], 102, 56, mc, 2)
        for ln in lines:
            ops.append(T(ln, m, y + size * 0.88, size, INK_PAPER, 900, "serif"))
            y += size * 1.20
        y += 22
        if s["items"]:
            ops.append(R(m, y, 52, 6, ACCENT_PAPER))
            y += 6 + 40
    elif ops:
        y += 20

    limit = H - 128
    picked = None
    overflow = False
    for f in (1.12, 1.06, 1.0, 0.95, 0.90, 0.86, 0.82, 0.78, 0.74, 0.70, 0.66):
        b_ops, end_y = _paper_body(s["items"], y, f, m)
        picked = (b_ops, end_y)
        if end_y <= limit:
            break
    else:
        overflow = True
    ops += picked[0]
    end_y = picked[1]
    spare = limit - end_y
    if spare > 260:
        _shift(ops, min(spare * 0.42, 240))
    ops += _paper_page_tag(i, n)
    return ops, overflow


def layout_paper(slides: list[dict]) -> tuple[list[list[dict]], list[int]]:
    n = len(slides)
    pages, overflows = [], []
    for i, s in enumerate(slides):
        if i == 0:
            pages.append(_paper_cover(s, i, n))
        else:
            ops, over = _paper_content(s, i, n, 96)
            pages.append(ops)
            if over:
                overflows.append(i)
    return pages, overflows


# ================================================================ tech theme

def _tech_chrome(i: int, n: int, brand: str) -> list[dict]:
    c = TECH
    ops: list[dict] = [
        T(brand, 72, 92, 21, "rgba(120,205,255,0.92)", 600, "sans", "left", 3),
        L(72, 124, 1008, 124, c["line"], 1),
        L(72, 124, 120, 124, c["cyan"], 2),
        L(72, 1350, 1008, 1350, c["line"], 1),
        T("WECHAT GRAPHIC · 3:4", 72, 1392, 17, c["dim"], 400, "mono", "left", 2),
        T(f"{i + 1:02d} / {n:02d}", 1008, 1392, 20, c["sub"], 400, "mono", "right", 2),
    ]
    return ops


def _tech_cover(s: dict, i: int, n: int, brand: str) -> list[dict]:
    c = TECH
    ops = _tech_chrome(i, n, brand)
    x = 72
    mw = W - 144
    kicker = s["kicker"] or "PROCEDURAL GRAPHIC KIT"

    # kicker (shrink if unusually long)
    ksize = 22
    while ksize > 15 and tw(kicker, ksize, 3) > mw:
        ksize -= 1
    ops.append(T(kicker, x, 216, ksize, c["cyan"], 700, "mono", "left", 3))

    y = 260.0
    if s["title"]:
        size, lines = fit_title(s["title"], 118, 72, mw, 3)
        for ln in lines:
            ops.append(T(ln, x, y + size * 0.88, size, c["ink"], 900, "sans",
                         glow=16, glow_color="rgba(79,216,255,0.16)"))
            y += size * 1.13
        y += 26

    ops.append(L(x, y, x + 96, y, c["cyan"], 3))
    y += 38

    subs = [it["text"] for it in s["items"] if it["kind"] != "code"]
    for st in subs:
        for ln in wrap(st, 34, mw):
            ops.append(T(ln, x, y + 34 * 0.88, 34, c["sub"], 400, "sans"))
            y += 34 * 1.62
        y += 10

    # Bottom-right geometric mark: subtle, deterministic, drawn from code.
    cx, cy = 892, 1158
    ops += [
        C(cx, cy, 196, stroke="rgba(79,216,255,0.14)", sw=1.2),
        C(cx, cy, 138, stroke="rgba(79,216,255,0.20)", sw=1.2),
        C(cx, cy, 82, stroke="rgba(79,216,255,0.30)", sw=1.4),
        L(cx - 236, cy, cx + 236, cy, "rgba(120,165,225,0.14)", 1, [4, 8]),
        L(cx, cy - 236, cx, cy + 236, "rgba(120,165,225,0.14)", 1, [4, 8]),
        C(cx, cy, 5, fill=c["cyan"], glow=24),
        C(cx - 138, cy, 4, fill=c["amber"], glow=12),
        C(cx, cy - 138, 3, fill=c["cyan"], alpha=0.9),
        L(72, 1296, 500, 1296, c["line_soft"], 1),
        T("TEXT × IMAGE / MADE WITH CODE", 72, 1330, 17, c["dim"], 400, "mono", "left", 1.5),
    ]

    # If copy runs too low, fade the geometric mark is not needed: covers are short.
    return ops


def _tech_bullets(items: list[dict], y: float, f: float, x: int, mw: int) -> tuple[list[dict], float]:
    c = TECH
    ops: list[dict] = []
    size = round(31 * f)
    lh = size * 1.58
    for idx, it in enumerate(items):
        text = it["text"]
        lines = wrap(text, size, mw - 44)
        # separator hairline between bullets
        if idx:
            ops.append(L(x + 4, y - 18 * f, x + mw, y - 18 * f, c["line_soft"], 1))
        ops.append(R(x + 2, y + size * 0.50, 12, 12, c["cyan"]))
        for k, ln in enumerate(lines):
            ops.append(T(ln, x + 36, y + size * 0.88, size, c["ink"], 400, "sans"))
            y += lh
        y += 18 * f
    return ops, y


def _tech_quote(it: dict, y: float, f: float, x: int, mw: int) -> tuple[list[dict], float]:
    c = TECH
    ops: list[dict] = []
    size = round(38 * min(f, 1.0))
    lines = wrap(it["text"], size, mw - 72)
    lh = size * 1.52
    pad_top, pad_bottom = 26, 28
    height = pad_top + len(lines) * lh + pad_bottom
    ops.append(R(x, y, mw, height, c["panel"], 16, c["line"], 1))
    ops.append(R(x + 24, y + 26, 4, height - 52, c["cyan"], 2))
    ty = y + pad_top + size * 0.88
    for ln in lines:
        ops.append(T(ln, x + 48, ty, size, c["ink"], 600, "sans"))
        ty += lh
    return ops, y + height + 24 * f


def _tech_stats(items: list[dict], y: float, f: float, x: int, mw: int) -> tuple[list[dict], float]:
    c = TECH
    ops: list[dict] = []
    for it in items:
        value = it["text"]
        label = it.get("label", "")
        size = round(118 * min(f, 1.0))
        # Fit value to one line if possible
        while size > 56 and tw(value, size) > mw:
            size -= 4
        ops.append(T(value, x, y + size * 0.88, size, c["cyan"], 900, "sans",
                     glow=18, glow_color="rgba(79,216,255,0.22)"))
        y += size * 1.02
        if label:
            lsize = round(26 * min(f, 1.0))
            ops.append(T(label, x, y + lsize * 0.88, lsize, c["sub"], 400, "sans"))
            y += lsize * 1.55
        ops.append(L(x, y + 4, x + 72, y + 4, c["amber"], 2))
        y += 30 * f
    return ops, y


def _tech_code(it: dict, y: float, f: float, x: int, mw: int) -> tuple[list[dict], float]:
    c = TECH
    ops: list[dict] = []
    raw_lines = it["text"].splitlines() or [""]
    # Choose code font size so the longest line fits; wrap only if still too long.
    size = round(21 * min(f, 1.0))
    max_line = max(raw_lines, key=lambda s: tw(s, 1.0)) if raw_lines else ""
    while size > 14 and tw(max_line, size) > mw - 48:
        size -= 1
    lines: list[str] = []
    for ln in raw_lines:
        if tw(ln, size) > mw - 48:
            lines.extend(wrap(ln, size, mw - 48))
        else:
            lines.append(ln)
    lh = size * 1.62
    header = 42
    pad = 20
    height = header + pad + len(lines) * lh + 14
    ops.append(R(x, y, mw, height, c["panel_strong"], 16, c["line"], 1))
    ops.append(L(x + 1, y + header, x + mw - 1, y + header, c["line"], 1))
    for k, col in enumerate(("#FF6E84", "#FFC46B", "#5DF2B0")):
        ops.append(C(x + 24 + k * 18, y + 21, 5, fill=col, alpha=0.86))
    ops.append(T(it.get("lang") or "code", x + 92, y + 27, 17, c["cyan"], 600, "mono", "left", 1.5))
    ty = y + header + pad + size * 0.88
    for ln in lines:
        ops.append(T(ln, x + 24, ty, size, "#C8D8F0", 400, "mono"))
        ty += lh
    return ops, y + height + 24 * f


def _tech_paras(items: list[dict], y: float, f: float, x: int, mw: int) -> tuple[list[dict], float]:
    c = TECH
    ops: list[dict] = []
    size = round(33 * f)
    for it in items:
        for ln in wrap(it["text"], size, mw):
            ops.append(T(ln, x, y + size * 0.88, size, c["sub"], 400, "sans"))
            y += size * 1.68
        y += 18 * f
    return ops, y


def _tech_content(s: dict, i: int, n: int, brand: str) -> tuple[list[dict], bool]:
    c = TECH
    ops = _tech_chrome(i, n, brand)
    chrome_len = len(ops)
    x, mw = 72, W - 144
    y = 196.0

    if s["kicker"]:
        ksize = 22
        while ksize > 15 and tw(s["kicker"], ksize, 3) > mw:
            ksize -= 1
        ops.append(T(s["kicker"], x, y + 10, ksize, c["cyan"], 700, "mono", "left", 3))
        y += 52

    if s["title"]:
        size, lines = fit_title(s["title"], 88, 56, mw, 2)
        for ln in lines:
            ops.append(T(ln, x, y + size * 0.88, size, c["ink"], 900, "sans"))
            y += size * 1.16
        y += 20
        if s["items"]:
            ops.append(L(x, y, x + 64, y, c["cyan"], 3))
            y += 32
    elif ops:
        y += 20

    limit = 1312
    items = s["items"]

    def build(f: float) -> tuple[list[dict], float]:
        body: list[dict] = []
        yy = y
        # group consecutive stats so multiple stats share the same stack
        k = 0
        while k < len(items):
            kind = items[k]["kind"]
            if kind == "stat":
                group = []
                while k < len(items) and items[k]["kind"] == "stat":
                    group.append(items[k])
                    k += 1
                b, yy = _tech_stats(group, yy, f, x, mw)
            elif kind == "bullet":
                group = []
                while k < len(items) and items[k]["kind"] == "bullet":
                    group.append(items[k])
                    k += 1
                b, yy = _tech_bullets(group, yy, f, x, mw)
            elif kind == "para":
                group = []
                while k < len(items) and items[k]["kind"] == "para":
                    group.append(items[k])
                    k += 1
                b, yy = _tech_paras(group, yy, f, x, mw)
            elif kind == "quote":
                b, yy = _tech_quote(items[k], yy, f, x, mw)
                k += 1
            elif kind == "code":
                b, yy = _tech_code(items[k], yy, f, x, mw)
                k += 1
            else:
                k += 1
                b, yy = [], yy
            body.extend(b)
        return body, yy

    picked = None
    overflow = False
    for f in (1.0, 0.94, 0.88, 0.82, 0.76, 0.70, 0.64):
        b_ops, end_y = build(f)
        picked = (b_ops, end_y)
        if end_y <= limit:
            break
    else:
        overflow = True

    body_ops, end_y = picked
    # Title-only / almost-empty inner slide: centre the block vertically.
    if not items:
        # centre the title block roughly in the visible area
        delta = max(0.0, (760 - y) * 0.48)
        _shift(ops[chrome_len:], delta)
    elif end_y < limit - 140:
        _shift(body_ops, min((limit - end_y) * 0.22, 70))

    ops += body_ops
    return ops, overflow


def layout_tech(slides: list[dict], brand: str = "PGK · 图文") -> tuple[list[list[dict]], list[int]]:
    n = len(slides)
    pages, overflows = [], []
    for i, s in enumerate(slides):
        if i == 0:
            pages.append(_tech_cover(s, i, n, brand))
        else:
            ops, over = _tech_content(s, i, n, brand)
            pages.append(ops)
            if over:
                overflows.append(i)
    return pages, overflows


# ---------------------------------------------------------------- entry

def layout_deck(slides: list[dict], theme: str = "paper",
                brand: str = "PGK · 图文") -> tuple[list[list[dict]], list[int]]:
    if theme == "paper":
        return layout_paper(slides)
    if theme == "tech":
        return layout_tech(slides, brand=brand)
    raise ValueError(f"unknown theme: {theme}")