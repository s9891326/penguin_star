"""
前傳定格圖（Gemini 生成，提示詞見 docs/PREQUEL_VIDEO.md）→ 過場插圖與少年版頭像。

    python scripts/prequel_art.py

頭像直接從定格圖裁臉；定格圖重新生成後位置會變，要跟著改下面的框。
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art_src/prequel"
ART = ROOT / "public/art"

SHOTS = ["p1_star", "p2_meet", "p3_lasso", "p4_storm", "p5_rescue", "p6_scarf", "p7_badge", "p8_baron"]

# 頭像 → (定格圖, 左, 上, 邊長)
PORTRAITS = {
    "blue_young": ("p2_meet", 672, 400, 240),
    "black_young": ("p2_meet", 280, 370, 230),
    "black_young_brave": ("p4_storm", 700, 345, 200),
    "blue_young_brave": ("p5_rescue", 850, 75, 190),
    "blue_young_smile": ("p6_scarf", 400, 165, 250),
}

for name in SHOTS:
    im = Image.open(SRC / f"{name}.png").convert("RGB")
    im.save(ART / "story" / f"prequel_{name}.png", optimize=True)
    print("OK", name, im.size)
for name, (shot, x, y, size) in PORTRAITS.items():
    im = Image.open(SRC / f"{shot}.png").convert("RGB").crop((x, y, x + size, y + size))
    im.resize((256, 256), Image.LANCZOS).save(ART / "portraits" / f"{name}.png", optimize=True)
    print("OK", name)
