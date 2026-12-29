"""Parse a Markdown deck (公众号图文稿) into structured slides.

The deck is split into slides by lines containing only ``---``.  The first
slide is the cover.  Supported line markers:

    ## kicker          small label above the title
    #  title           slide title
    -  item            bullet
    >  quote           pull quote
    !  stat            big number / key term (optional ``value | label``)
    ```lang ... ```    code block
    anything else      paragraph

Inline ``**bold**`` / ``__bold__`` / backticks are stripped for clean output:
slides are plain typographic layouts, not a Markdown renderer.
"""

from __future__ import annotations

import re

SEPARATOR_RE = re.compile(r"^\s*-{3,}\s*$")
FENCE_RE = re.compile(r"^\s*```(.*)$")


def clean_inline(text: str) -> str:
    """Remove lightweight inline Markdown markers, keeping the words."""
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"__(.+?)__", r"\1", text)
    text = text.replace("`", "")
    return text.strip()


def parse_deck(text: str) -> list[dict]:
    """Parse Markdown text into ``[{kicker, title, items}]``."""
    slides: list[dict] = []
    cur: dict | None = None

    def new_slide() -> dict:
        return {"kicker": "", "title": "", "items": []}

    def flush_cur() -> None:
        nonlocal cur
        if cur and (cur["title"] or cur["items"] or cur["kicker"]):
            slides.append(cur)
        cur = None

    in_code = False
    code_lang = ""
    code_buf: list[str] = []

    for raw in text.splitlines():
        # A separator only counts outside fenced code blocks.
        if not in_code and SEPARATOR_RE.match(raw):
            flush_cur()
            continue

        fence = FENCE_RE.match(raw)
        if fence:
            if not in_code:
                in_code = True
                code_lang = fence.group(1).strip()
                code_buf = []
                if cur is None:
                    cur = new_slide()
                continue
            # closing fence
            in_code = False
            if cur is None:
                cur = new_slide()
            cur["items"].append({
                "kind": "code",
                "lang": code_lang,
                "text": "\n".join(code_buf).rstrip("\n"),
            })
            code_lang = ""
            code_buf = []
            continue

        if in_code:
            code_buf.append(raw.rstrip("\n"))
            continue

        st = raw.strip()
        if not st:
            continue
        if cur is None:
            cur = new_slide()

        if st.startswith("## "):
            cur["kicker"] = clean_inline(st[3:])
        elif st.startswith("# "):
            cur["title"] = clean_inline(st[2:])
        elif st.startswith(("- ", "* ", "· ")):
            cur["items"].append({"kind": "bullet", "text": clean_inline(st[2:])})
        elif st.startswith("> "):
            cur["items"].append({"kind": "quote", "text": clean_inline(st[2:])})
        elif st.startswith("! "):
            body = clean_inline(st[2:])
            value, label = body, ""
            if " | " in body:
                value, label = (x.strip() for x in body.split(" | ", 1))
            cur["items"].append({
                "kind": "stat", "text": value, "label": label,
            })
        else:
            cur["items"].append({"kind": "para", "text": clean_inline(st)})

    if in_code:
        # Unterminated code fence: still emit what we have.
        if cur is None:
            cur = new_slide()
        cur["items"].append({
            "kind": "code", "lang": code_lang,
            "text": "\n".join(code_buf).rstrip("\n"),
        })
    flush_cur()
    return slides


def caption_text(slides: list[dict]) -> str:
    """Plain text for the article body; code blocks are left to the images."""
    parts: list[str] = []
    for s in slides:
        lines: list[str] = []
        if s["title"]:
            lines.append(s["title"])
        for it in s["items"]:
            if it["kind"] == "code":
                continue
            if it["kind"] == "stat" and it.get("label"):
                lines.append(f"{it['text']} {it['label']}")
            else:
                lines.append(it["text"])
        if lines:
            parts.append("\n".join(lines))
    return "\n\n".join(parts) + ("\n" if parts else "")


def deck_char_count(slides: list[dict]) -> int:
    """Character count for the text that appears on slides (code excluded)."""
    n = 0
    for s in slides:
        n += len(s["title"]) + len(s["kicker"])
        for it in s["items"]:
            if it["kind"] != "code":
                n += len(it["text"]) + len(it.get("label", ""))
    return n