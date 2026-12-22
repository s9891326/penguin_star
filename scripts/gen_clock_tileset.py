"""把 snow.png 換成鐘塔色調（金黃地面 + 藍紫石磚），輸出 public/art/tilesets/clock.png（stand-in：Gemini 版圖放進去後就會被覆蓋，別再執行這支）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）：0 銅頂上緣、1 石磚、2 冰晶上緣、3 冰晶、4 木平台、5 水、6 水面、7 上坡、8 下坡。
用法：python scripts/gen_clock_tileset.py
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
            base, dark = (255, 217, 138), (224, 168, 90)
        elif tile in ROCK:
            base, dark = (167, 155, 210), (118, 106, 166)
        else:
            base, dark = (246, 236, 255), (143, 122, 196)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "clock.png")
print("已輸出", root / "clock.png")
