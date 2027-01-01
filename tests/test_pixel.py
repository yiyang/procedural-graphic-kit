from pathlib import Path
import shutil
import subprocess

import pytest
from PIL import Image

from pgk import render as render_mod

ROOT = Path(__file__).resolve().parents[1]
NODE_TEST = ROOT / "tests" / "pixel_runtime_test.js"
PIXEL_RUNTIME = ROOT / "pgk" / "runtime" / "pixel.js"
PIXEL_SCENE = ROOT / "examples" / "pixel-art-cards" / "scene.js"
TEMPLATE = ROOT / "pgk" / "templates" / "slide.html"


def test_pixel_runtime_is_loaded_by_template_and_packaged():
    html = TEMPLATE.read_text(encoding="utf-8")
    assert html.index("runtime/pgk.js") < html.index("runtime/pixel.js") < html.index("scene.js")
    assert PIXEL_RUNTIME.exists()
    assert "PGK.pixel" in PIXEL_RUNTIME.read_text(encoding="utf-8")


def test_pixel_example_uses_runtime_instead_of_inline_engine():
    scene = PIXEL_SCENE.read_text(encoding="utf-8")
    assert "PGK.pixel.create" in scene
    assert "window.LIB" not in scene
    assert "function paper(c)" not in scene
    assert "function wash(c" not in scene
    assert "window.__cards" in scene


def test_pixel_runtime_and_example_draw_in_node():
    node = shutil.which("node")
    if not node:
        pytest.skip("node not installed")
    result = subprocess.run(
        [node, str(NODE_TEST)], capture_output=True, text=True, cwd=ROOT, timeout=30
    )
    assert result.returncode == 0, result.stdout + "\n" + result.stderr
    assert "pixel runtime tests: ok" in result.stdout


def _browser_ready() -> bool:
    if not render_mod.find_chromium():
        return False
    try:
        import playwright  # noqa: F401
    except Exception:
        return False
    return True


@pytest.mark.skipif(not _browser_ready(), reason="playwright/chromium not installed")
def test_pixel_example_renders_first_page_with_hard_edges(tmp_path: Path):
    outs = render_mod.render_scene(
        PIXEL_SCENE.parent, tmp_path, pages=1, quality=95, verbose=False
    )
    assert len(outs) == 1
    with Image.open(outs[0]) as im:
        assert im.size == (1080, 1440)
        colors = im.convert("RGB").resize((270, 360), Image.Resampling.NEAREST)
        assert len(colors.getcolors(maxcolors=100000) or []) >= 40
