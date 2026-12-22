"""把 snow.png 換成暗面星色調（紫岩與淡青水晶），輸出 public/art/tilesets/shadow.png（只給 Tiled 編輯時看；遊戲中的地形由 art/terrain.ts 繪製）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）。用法：python scripts/gen_shadow_tileset.py
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent / "public" / "art" / "tilesets"
src = Image.open(root / "snow.png").convert("RGBA")
out = Image.new("RGBA", src.size)
px, dst = src.load(), out.load()

TOP = {0, 7, 8}
ROCK = {1}
CRYSTAL = {2, 3}
for x in range(src.width):
    tile = x // 16
    for y in range(src.height):
        r, g, b, a = px[x, y]
        if a == 0 or tile not in TOP | ROCK | CRYSTAL:
            dst[x, y] = (r, g, b, a)
            continue
        lum = (r + g + b) / 3 / 255
        if tile in TOP:
            base, dark = (185, 166, 240), (127, 108, 196)
        elif tile in ROCK:
            base, dark = (67, 58, 107), (42, 35, 72)
        else:
            base, dark = (200, 244, 255), (90, 166, 200)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "shadow.png")
print("已輸出", root / "shadow.png")
