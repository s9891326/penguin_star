"""
把 SVG 原稿輸出成洋紅底 PNG（用本機的 Chrome／Edge headless），之後交給 process_art.py 去背縮圖。

用法（在專案根目錄）：
    python scripts/render_svg.py art_src/svg/enemies/foo.svg art_src/enemies/foo.png
    python scripts/render_svg.py art_src/svg/bg/foo_far.svg art_src/bg/foo_far.png --opaque  # 不鋪洋紅底

輸出尺寸＝SVG 根元素的 width × height。
"""

from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

BROWSERS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--opaque"]
    if len(args) != 2:
        sys.exit(__doc__)
    src, out = (Path(a).resolve() for a in args)
    root = re.search(r"<svg\b[^>]*>", src.read_text(encoding="utf-8")).group(0)
    w, h = (int(re.search(rf'\s{n}="(\d+)"', root).group(1)) for n in ("width", "height"))
    bg = "transparent" if "--opaque" in sys.argv else "#FF00FF"
    browser = next(b for b in BROWSERS if Path(b).exists())

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page = Path(tmp) / "page.html"
        page.write_text(
            f'<body style="margin:0;background:{bg}">'
            f'<img src="{src.as_uri()}" width="{w}" height="{h}" style="display:block">',
            encoding="utf-8",
        )
        shot = Path(tmp) / "shot.png"
        subprocess.run(
            [
                browser, "--headless", "--hide-scrollbars", "--force-device-scale-factor=1",
                f"--user-data-dir={tmp}/profile", f"--screenshot={shot}",
                # headless 視窗有最小尺寸，截大一點再裁
                f"--window-size={max(w, 600)},{max(h, 600)}", page.as_uri(),
            ],
            check=True,
            capture_output=True,
            timeout=60,
        )  # fmt: skip
        out.parent.mkdir(parents=True, exist_ok=True)
        Image.open(shot).convert("RGB").crop((0, 0, w, h)).save(out)
    print(f"{out} {w}x{h}")


if __name__ == "__main__":
    main()
