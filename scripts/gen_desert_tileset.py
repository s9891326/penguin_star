"""把 snow.png 換成沙漠色調，輸出 public/art/tilesets/desert.png（stand-in：Gemini 版圖放進去後就會被覆蓋，別再執行這支）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）：0 沙地上緣、1 沙地、2 岩石上緣、3 岩石、4 木平台、5 水、6 水面、7 上坡、8 下坡。
用法：python scripts/gen_desert_tileset.py
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent / "public" / "art" / "tilesets"
src = Image.open(root / "snow.png").convert("RGBA")
out = Image.new("RGBA", src.size)
px, dst = src.load(), out.load()

# 雪白 / 淺藍 → 沙黃；冰面（藍）→ 紅褐岩石；木平台與水保持原本的顏色
SAND = {0, 1, 7, 8}
ROCK = {2, 3}
for x in range(src.width):
    tile = x // 16
    for y in range(src.height):
        r, g, b, a = px[x, y]
        if a == 0 or tile not in SAND | ROCK:
            dst[x, y] = (r, g, b, a)
            continue
        lum = (r + g + b) / 3 / 255
        if tile in SAND:
            base = (232, 196, 128)
            dark = (196, 150, 84)
        else:
            base = (196, 112, 80)
            dark = (150, 76, 56)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "desert.png")
print("已輸出", root / "desert.png")
