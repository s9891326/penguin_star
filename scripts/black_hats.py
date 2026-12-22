"""
黑企鵝的能力帽：把 public/art/penguin/shared_hat_*.png 的帽身壓成深色（保留色相好辨認能力），
帽頂的裝飾（火焰、水晶、炸彈…）維持原色。用法：python scripts/black_hats.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parent.parent / "public" / "art" / "penguin"
CHARCOAL = np.array([44, 45, 58], dtype=np.float32)
MIX = 0.5


def blocks(mask: np.ndarray):
    """四連通的色塊，每塊是 (y, x) 清單。"""
    todo = set(zip(*np.nonzero(mask)))
    while todo:
        block = [todo.pop()]
        for y, x in block:  # 邊走邊把鄰居接在後面
            for n in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if n in todo:
                    todo.remove(n)
                    block.append(n)
        yield block


def darken(im: Image.Image) -> Image.Image:
    px = np.asarray(im.convert("RGBA"), dtype=np.float32)
    rgb, alpha = px[..., :3], px[..., 3]
    h = im.height
    hsv = np.asarray(im.convert("RGB").convert("HSV"), dtype=np.float32)
    hue, sat = hsv[..., 0], hsv[..., 1]
    rows = np.arange(h)[:, None]
    # 帽身的顏色：下半部不透明、有彩度、非描邊像素的色相中位數
    solid = (alpha > 200) & (rgb.max(axis=-1) > 90) & (sat > 60)
    felt = np.median(hue[solid & (rows > h * 0.6)])
    dist = np.abs((hue - felt + 128) % 256 - 128)
    # 同色相的色塊以描邊分開：只壓中心在下方的（帽身、帽沿），帽頂裝飾不動
    felt_mask = solid & (dist < 18)
    keep = np.zeros_like(felt_mask)
    for block in blocks(felt_mask):
        ys, xs = zip(*block)
        if np.mean(ys) > h * 0.4:
            keep[ys, xs] = True
    # 往外長 2px 把抗鋸齒邊緣一起壓掉
    mask = np.asarray(Image.fromarray(keep).convert("L").filter(ImageFilter.MaxFilter(5))) > 0
    mask = (mask & (dist < 30) & (sat > 40))[..., None]
    out = rgb * (1 - mask * MIX) + CHARCOAL * mask * MIX
    return Image.fromarray(np.dstack([out, alpha]).astype(np.uint8), "RGBA")


if __name__ == "__main__":
    for src in sorted(ART.glob("shared_hat_*.png")):
        dest = ART / src.name.replace("shared_", "black_")
        darken(Image.open(src)).save(dest, optimize=True)
        print(dest.name)
