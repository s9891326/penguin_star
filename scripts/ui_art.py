"""
介面圖（Gemini 生成，提示詞見 docs/UI_ART_PROMPTS.md）→ 遊戲用的 public/art/ui/*.webp。

    python scripts/ui_art.py

背景只轉檔；素材表（洋紅底）依固定的框裁出各元件、去背、裁掉透明邊。
素材表重新生成後位置會變，要跟著改下面的框。
"""

from pathlib import Path

from PIL import Image

from process_art import key_magenta, trim

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art_src/ui"
OUT = ROOT / "public/art/ui"

# 輸出名稱 → 原稿名稱
BACKGROUNDS = {
    "title": "title_clean",
    "slots": "slots",
    "map": "map",
    "character": "character",
    "settings": "settings",
    "loading": "loading",
    "map_dark": "map_dark",
    "credits": "credits",
}

# 原稿名稱 → {輸出名稱: 框}
SHEETS = {
    "panels": {
        "panel_navy": (60, 90, 560, 670),
        "panel_cream": (590, 160, 925, 600),
        "panel_grey": (950, 160, 1290, 600),
    },
    "buttons": {
        "btn_navy": (330, 40, 1010, 200),
        "btn_orange": (330, 214, 1010, 372),
        "btn_grey": (330, 388, 1010, 546),
        "btn_red": (330, 562, 1010, 722),
    },
    "nodes": {
        "node_open": (42, 274, 212, 480),
        "node_cleared": (220, 274, 396, 480),
        "node_locked": (404, 274, 576, 480),
        "node_boss": (590, 274, 758, 480),
        "star_full": (766, 274, 942, 480),
        "star_empty": (950, 274, 1122, 480),
        "ring": (1126, 264, 1310, 490),
    },
    "result": {
        "ribbon": (30, 250, 730, 540),
        "stars": (750, 220, 1310, 540),
    },
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, src in BACKGROUNDS.items():
        Image.open(SRC / f"{src}.png").convert("RGB").save(OUT / f"{name}.webp", quality=90)
        print("OK", name)
    for src, parts in SHEETS.items():
        sheet = Image.open(SRC / f"{src}.png").convert("RGB")
        for name, box in parts.items():
            im = trim(key_magenta(sheet.crop(box)))
            im.save(OUT / f"{name}.webp", quality=95)
            print("OK", name, im.size)


if __name__ == "__main__":
    main()
