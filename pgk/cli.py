"""Command line entry point for pgk."""

from __future__ import annotations

import argparse
import os
import shutil
import sys
from pathlib import Path

from . import __version__
from . import article as article_mod
from . import deck as deck_mod
from . import layout as layout_mod
from . import render as render_mod

CAPTION_LIMIT = 1000


def _add_logo_args(p: argparse.ArgumentParser) -> None:
    p.add_argument("--logo", default=None, help="可选：右上角品牌 LOGO 图片路径（PNG/JPG）")
    p.add_argument("--logo-width", type=int, default=150, help="LOGO 宽度（像素，默认 150）")
    p.add_argument("--logo-right", type=int, default=60, help="LOGO 距右边（默认 60）")
    p.add_argument("--logo-top", type=int, default=54, help="LOGO 距顶边（默认 54）")


def cmd_build(a: argparse.Namespace) -> int:
    deck_path = Path(a.deck)
    if not deck_path.exists():
        raise SystemExit(f"找不到稿子：{deck_path}")
    slides = deck_mod.parse_deck(deck_path.read_text(encoding="utf-8"))
    if not slides:
        raise SystemExit(f"{deck_path} 里没有可排的内容")

    pages_ops, overflows = layout_mod.layout_deck(
        slides, theme=a.theme, brand=a.brand
    )
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    scene_dir = out / "_scene"
    if scene_dir.exists():
        shutil.rmtree(scene_dir)
    scene_dir.mkdir(parents=True)
    render_mod.write_ops_scene(scene_dir, a.theme, pages_ops)

    bg = layout_mod.TECH["bg"] if a.theme == "tech" else layout_mod.BG_PAPER
    render_mod.render_scene(
        scene_dir, out,
        pages=len(slides),
        width=layout_mod.W, height=layout_mod.H,
        bg=bg,
        quality=a.quality,
        logo=a.logo,
        logo_width=a.logo_width,
        logo_right=a.logo_right,
        logo_top=a.logo_top,
        verbose=a.verbose,
    )

    caption = deck_mod.caption_text(slides)
    (out / "caption.txt").write_text(caption, encoding="utf-8")
    n_chars = deck_mod.deck_char_count(slides)

    print(f"pgk: {len(slides)} 张 → {out}/01.jpg … {out}/{len(slides):02d}.jpg "
          f"（{layout_mod.W}×{layout_mod.H}，主题 {a.theme}）")
    print(f"文案: {n_chars} 字（公众号图文建议 ≤{CAPTION_LIMIT}）"
          + ("  —— 超了，删一点" if n_chars > CAPTION_LIMIT else ""))
    if overflows:
        pages = "、".join(f"{i + 1:02d}" for i in overflows)
        print(f"警告: 第 {pages} 页内容放不下，已经排到页脚以下；删字或拆页后再出图。")
        return 2
    return 0


def cmd_render(a: argparse.Namespace) -> int:
    scene_dir = Path(a.scene_dir)
    if not scene_dir.exists():
        raise SystemExit(f"找不到场景目录：{scene_dir}")
    render_mod.render_scene(
        scene_dir, a.out,
        pages=a.pages,
        width=a.width, height=a.height,
        bg=a.bg,
        quality=a.quality,
        logo=a.logo,
        logo_width=a.logo_width,
        logo_right=a.logo_right,
        logo_top=a.logo_top,
        wait_ms=a.wait_ms,
        verbose=a.verbose,
    )
    outs = sorted(Path(a.out).glob("*.jpg"))
    print(f"pgk: {len(outs)} 张 → {a.out}")
    return 0


def cmd_article(a: argparse.Namespace) -> int:
    article_path = Path(a.article)
    if not article_path.exists():
        raise SystemExit(f"找不到文章：{article_path}")
    try:
        info = article_mod.render_article(
            article_path, a.out, body_size=a.body_size, quality=a.quality,
        )
    except FileNotFoundError as exc:
        raise SystemExit(str(exc)) from exc
    w, h = info["size"]
    print(f"pgk: 文章长图 {w}×{h} → {info['path']}")
    for cover in info["covers"]:
        print(f"pgk: 封面 → {cover}")
    return 0


def cmd_doctor(_a: argparse.Namespace) -> int:
    ok = True
    print(f"pgk {__version__} · Python {sys.version.split()[0]}")

    try:
        import playwright  # noqa: F401
        print("playwright  ok")
    except Exception:
        ok = False
        print("playwright  MISSING  → pip install -e '.[render]' && playwright install chromium")

    try:
        from PIL import Image  # noqa: F401
        print("pillow      ok")
    except Exception:
        ok = False
        print("pillow      MISSING  → pip install pillow")

    chrome = render_mod.find_chromium()
    if chrome:
        print(f"chromium    ok  {chrome}")
    else:
        ok = False
        print("chromium    MISSING  → 安装 Chromium 或设 PGK_CHROMIUM")

    fonts = []
    pixel_font = False
    kai_font = False
    if shutil.which("fc-list"):
        import subprocess
        try:
            out = subprocess.check_output(["fc-list"], text=True, errors="ignore")
            for name in ("Noto Serif CJK SC", "Noto Sans CJK SC", "DejaVu Sans Mono"):
                if name in out:
                    fonts.append(name)
            pixel_font = "Fusion Pixel 12px Prop zh" in out
            kai_font = "AR PL UKai CN" in out
        except Exception:
            pass
    if fonts:
        print("fonts       ok  " + " / ".join(fonts))
    else:
        print("fonts       WARN  未找到 Noto CJK / DejaVu Sans Mono，将依赖系统字体回退")
    if pixel_font:
        print("pixel font  ok  Fusion Pixel 12px Prop zh-Hans")
    else:
        print("pixel font  WARN  未找到 Fusion Pixel 12px Prop zh-Hans（像素画示例需要，见 docs/pixel-art.md）")
    if kai_font:
        print("kai font    ok  AR PL UKai CN")
    else:
        print("kai font    WARN  未找到 AR PL UKai CN（文人册页示例需要，见 docs/wenren-album.md）")
    return 0 if ok else 1


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="pgk",
        description="Procedural Graphic Kit — 把一份 Markdown 稿子排成公众号图文的 3:4 幻灯片",
    )
    p.add_argument("--version", action="version", version=f"pgk {__version__}")
    sub = p.add_subparsers(dest="command", required=True)

    b = sub.add_parser("build", help="稿子(---分页) → 01.jpg… + caption.txt")
    b.add_argument("deck", help="Markdown 稿子路径")
    b.add_argument("--out", default="work/cards", help="输出目录（默认 work/cards）")
    b.add_argument("--theme", choices=("paper", "tech"), default="paper",
                   help="版式主题：paper（纸面）或 tech（暗场科技）")
    b.add_argument("--brand", default="PGK · 图文", help="tech 主题左上角品牌名")
    b.add_argument("--quality", type=int, default=92, help="JPEG 质量（默认 92）")
    b.add_argument("--quiet", action="store_true", help="不打印逐张进度")
    _add_logo_args(b)
    b.set_defaults(fn=cmd_build)

    r = sub.add_parser("render", help="渲染自定义 Canvas 场景（scene.js → 01.jpg…）")
    r.add_argument("scene_dir", help="含 scene.js 的场景目录")
    r.add_argument("--out", default="out", help="输出目录（默认 out）")
    r.add_argument("--pages", type=int, default=None, help="页数（默认读场景声明的 to/pages）")
    r.add_argument("--width", type=int, default=1080)
    r.add_argument("--height", type=int, default=1440)
    r.add_argument("--bg", default="#F4EEE2", help="画布底色")
    r.add_argument("--quality", type=int, default=92)
    r.add_argument("--wait-ms", type=int, default=200, help="首帧预热等待毫秒")
    r.add_argument("--quiet", action="store_true")
    _add_logo_args(r)
    r.set_defaults(fn=cmd_render)

    ar = sub.add_parser("article", help="Markdown 长文 → 公众号贴图长图 + 两张封面")
    ar.add_argument("article", help="Markdown 文章路径（H1 作标题，## 作文内小标题）")
    ar.add_argument("--out", default="out/article", help="输出目录（默认 out/article）")
    ar.add_argument("--body-size", type=int, default=48,
                    help="正文字号（1080 宽画布，默认 48，约等于手机上的公众号默认字号）")
    ar.add_argument("--quality", type=int, default=90, help="JPEG 质量（默认 90）")
    ar.set_defaults(fn=cmd_article)

    d = sub.add_parser("doctor", help="检查 playwright / chromium / 字体 / Pillow")
    d.set_defaults(fn=cmd_doctor)
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    a = parser.parse_args(argv)
    a.verbose = not bool(getattr(a, "quiet", False))
    return a.fn(a)


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())