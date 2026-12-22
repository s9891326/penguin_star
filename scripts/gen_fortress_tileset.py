"""把 snow.png 換成要塞色調（鋼灰城磚），輸出 public/art/tilesets/fortress.png（只給 Tiled 編輯時看；遊戲中的地形由 art/terrain.ts 繪製）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）。用法：python scripts/gen_fortress_tileset.py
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
            base, dark = (201, 207, 230), (141, 146, 184)
        elif tile in ROCK:
            base, dark = (108, 106, 140), (72, 70, 100)
        else:
            base, dark = (223, 230, 255), (122, 138, 200)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "fortress.png")
print("已輸出", root / "fortress.png")
