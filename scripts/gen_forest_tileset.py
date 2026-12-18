"""把 snow.png 換成森林色調，輸出 public/art/tilesets/forest.png（stand-in：Gemini 版圖放進去後就會被覆蓋，別再執行這支）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）：0 苔地上緣、1 泥土、2 樹根上緣、3 樹根、4 木平台、5 水、6 水面、7 上坡、8 下坡。
用法：python scripts/gen_forest_tileset.py
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent / "public" / "art" / "tilesets"
src = Image.open(root / "snow.png").convert("RGBA")
out = Image.new("RGBA", src.size)
px, dst = src.load(), out.load()

# 雪白 / 淺藍 → 苔綠與泥土；冰面（藍）→ 樹皮色；木平台與水保持原本的顏色
MOSS = {0, 7, 8}
SOIL = {1}
ROOT = {2, 3}
for x in range(src.width):
    tile = x // 16
    for y in range(src.height):
        r, g, b, a = px[x, y]
        if a == 0 or tile not in MOSS | SOIL | ROOT:
            dst[x, y] = (r, g, b, a)
            continue
        lum = (r + g + b) / 3 / 255
        if tile in MOSS:
            base, dark = (168, 232, 140), (96, 170, 96)
        elif tile in SOIL:
            base, dark = (140, 104, 70), (104, 74, 48)
        else:
            base, dark = (170, 120, 80), (116, 78, 50)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "forest.png")
print("已輸出", root / "forest.png")
