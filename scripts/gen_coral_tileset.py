"""把 snow.png 換成珊瑚礁色調，輸出 public/art/tilesets/coral.png（stand-in：Gemini 版圖放進去後就會被覆蓋，別再執行這支）。
圖塊順序與 snow.png 相同（docs/LEVEL_GUIDE.md）：0 珊瑚地上緣、1 礁岩、2 冰晶上緣、3 冰晶、4 木平台、5 水、6 水面、7 上坡、8 下坡。
用法：python scripts/gen_coral_tileset.py
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent / "public" / "art" / "tilesets"
src = Image.open(root / "snow.png").convert("RGBA")
out = Image.new("RGBA", src.size)
px, dst = src.load(), out.load()

# 雪白 / 淺藍 → 珊瑚粉與藍紫礁岩；冰面（藍）→ 淡青冰晶；木平台與水保持原本的顏色
CORAL = {0, 7, 8}
ROCK = {1}
CRYSTAL = {2, 3}
for x in range(src.width):
    tile = x // 16
    for y in range(src.height):
        r, g, b, a = px[x, y]
        if a == 0 or tile not in CORAL | ROCK | CRYSTAL:
            dst[x, y] = (r, g, b, a)
            continue
        lum = (r + g + b) / 3 / 255
        if tile in CORAL:
            base, dark = (255, 159, 181), (224, 112, 143)
        elif tile in ROCK:
            base, dark = (125, 142, 198), (76, 92, 146)
        else:
            base, dark = (200, 236, 250), (120, 180, 214)
        t = max(0.0, min(1.0, (lum - 0.55) / 0.45))
        dst[x, y] = tuple(round(d + (c - d) * t) for c, d in zip(base, dark)) + (a,)

out.save(root / "coral.png")
print("已輸出", root / "coral.png")
