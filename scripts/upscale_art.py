"""
沒有高解析原圖的美術（視差背景、旗、劇情插圖）→ 放大並把邊緣變銳利，給 1080p 畫面用。

用法（在專案根目錄）：python scripts/upscale_art.py
已經放大過的檔案會略過（看尺寸判斷），可以重複執行。之後若有 Gemini 高解析原圖，直接覆蓋輸出檔即可。
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parent.parent / "public" / "art"

# 檔名 → (原始尺寸, 放大倍率, 去紫邊)。道具的 4 倍要和 src/game/art/artScale.ts 的 ART_SCALE 一致
TARGETS = {
    **{f"bg/snow_{n}.png": ((1280, 360), 2, True) for n in ("far", "mid", "near")},
    "items/checkpoint_flag.png": ((59, 48), 4, False),
    "items/goal_flag.png": ((79, 64), 4, False),
    **{
        f"story/{n}.png": ((640, 360), 3, False)
        for n in ("prologue_capture", "prologue_depart", "clue_w1", "clue_w2", "clue_w3", "clue_w4", "clue_w5")
    },
}


def remove_purple(im: Image.Image) -> Image.Image:
    """洋紅去背殘留的紫邊：外緣內縮 1px，靠近透明處與偏紫的像素改成同亮度的灰藍色。"""
    alpha = im.getchannel("A")
    px = np.array(im).astype(np.float32)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    border = np.asarray(alpha.filter(ImageFilter.MinFilter(7))) < 250  # 離透明處 3px 以內
    violet = (b > g) & ((r > g) | (border & (b - g > 25)))
    lum = (r + g + b) / 3
    for i, k in enumerate((0.80, 1.02, 1.18)):
        px[..., i] = np.where(violet, np.clip(lum * k, 0, 255), px[..., i])
    px[..., 3] = np.asarray(alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6)))
    return Image.fromarray(px.astype(np.uint8), "RGBA")


def upscale(im: Image.Image, n: int) -> Image.Image:
    """放大後加銳利化，並限制在鄰近像素的明暗範圍內，線條變清楚但不會出現白邊。"""
    big = im.convert("RGBa").resize((im.width * n, im.height * n), Image.BICUBIC)
    out = []
    for ch in big.split():
        soft = ch.filter(ImageFilter.GaussianBlur(n * 0.35))  # 先抹掉 JPEG 雜點
        x = np.asarray(soft, dtype=np.float32)
        blur = np.asarray(soft.filter(ImageFilter.GaussianBlur(n * 0.9)), dtype=np.float32)
        lo = np.asarray(soft.filter(ImageFilter.MinFilter(n + 1 - n % 2)), dtype=np.float32)
        hi = np.asarray(soft.filter(ImageFilter.MaxFilter(n + 1 - n % 2)), dtype=np.float32)
        out.append(Image.fromarray(np.clip(x + 2.5 * (x - blur), lo, hi).astype(np.uint8)))
    r, g, b, a = out
    cap = np.asarray(a)  # 預乘色不能超過 alpha
    rgb = [Image.fromarray(np.minimum(np.asarray(c), cap)) for c in (r, g, b)]
    return Image.merge("RGBa", (*rgb, a)).convert("RGBA")


for name, (size, n, purple) in TARGETS.items():
    path = ART / name
    im = Image.open(path).convert("RGBA")
    if im.size != size:
        print(f"  略過 {name}（{im.width}x{im.height}，已放大或已換新圖）")
        continue
    big = upscale(remove_purple(im) if purple else im, n)
    big.save(path, optimize=True)
    print(f"  OK {name}  {big.width}x{big.height}")
