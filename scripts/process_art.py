"""
把 Gemini 生成的角色／怪物原圖（洋紅底）轉成遊戲用的透明 PNG。

用法（在專案根目錄）：
    python scripts/process_art.py          # 處理 art_src/ 下找得到的全部圖，並列出還缺哪些
    python scripts/process_art.py seal     # 只處理名稱含 "seal" 的

輸入  art_src/penguin/*.png   企鵝部件（單張或表格，見 docs/ART_PROMPTS.md §7）
      art_src/enemies/*.png   怪物與道具（見 §8、§9、§11）
輸出  public/art/penguin/*.png            去背＋裁邊（尺寸由遊戲載入時對齊部件框）
      public/art/enemies/*.png、public/art/items/*.png   去背＋裁邊＋縮成最終像素尺寸
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art_src"
OUT = ROOT / "public" / "art"

MAX_SIDE = 512  # 企鵝部件最長邊上限（遊戲內最大的部件只需約 180px）

# ── 企鵝部件 ────────────────────────────────────────────────
PENGUIN_SINGLES = [
    "blue_body", "blue_wing", "blue_badge", "blue_hat_cowboy",
    "black_body", "black_wing", "black_badge", "black_hat_cowboy", "black_scarf",
    "shared_foot", "shared_blush", "shared_hat_fire", "shared_hat_ice",
    # P9 的 6 頂能力帽
    "shared_hat_thunder", "shared_hat_sharpshooter", "shared_hat_whirlwind",
    "shared_hat_hardhat", "shared_hat_bomb", "shared_hat_umbrella",
]  # fmt: skip

# 表格：由上到下依序是哪些變體；anchor 是每列在共同畫布裡的垂直對齊
PENGUIN_SHEETS = {
    "shared_eyes": (["open", "closed", "happy", "hurt", "determined"], "center"),
    "shared_beak": (["closed", "open"], "top"),
}

# ── 怪物與道具：(輸出資料夾, 檔名) → 最終尺寸 (w, h)、對齊 ─────────
ENEMIES = {
    "seal": ("enemies", (32, 24), "bottom"),
    "jumpfish": ("enemies", (16, 26), "bottom"),
    "firechick": ("enemies", (28, 28), "bottom"),
    "snowsprite": ("enemies", (28, 28), "bottom"),
    "snow_bear": ("enemies", (96, 80), "bottom"),
    "snowball": ("enemies", (16, 16), "bottom"),
    # P9 能力來源敵人（docs/ART_PROMPTS.md §11）
    "electriceel": ("enemies", (32, 20), "bottom"),
    "cactusgunner": ("enemies", (28, 32), "bottom"),
    "whirlbat": ("enemies", (28, 24), "bottom"),
    "beaverforeman": ("enemies", (32, 30), "bottom"),
    "bombcrab": ("enemies", (32, 22), "bottom"),
    "umbrellajelly": ("enemies", (26, 30), "bottom"),
    # P10 W2（docs/ART_PROMPTS.md §13）
    "vulture": ("enemies", (30, 24), "bottom"),
    "rattlesnake": ("enemies", (80, 64), "bottom"),
    "tumbleweed": ("enemies", (16, 16), "bottom"),
    "aurora_shard": ("items", (24, 24), "center"),
    "star": ("items", (16, 16), "center"),
    "fish": ("items", (22, 14), "center"),
}


def key_magenta(im: Image.Image) -> Image.Image:
    """洋紅底 → 透明。由洋紅成分反推透明度並還原邊緣色，保留深色描邊。"""
    px = np.asarray(im.convert("RGB"), dtype=np.float32)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    spill = np.minimum(r, b) - g  # 洋紅底約 250，一般顏色（含粉紅腮紅）< 40
    t = np.clip((spill - 40) / (200 - 40), 0, 1)
    alpha = 1 - t
    a = np.maximum(alpha, 1e-3)[..., None]
    magenta = np.array([255, 0, 255], dtype=np.float32)
    fg = np.clip((px - (1 - alpha)[..., None] * magenta) / a, 0, 255)
    # 邊緣殘留的洋紅色偏：半透明像素的 R/B 壓到不高於 G+30
    edge = (alpha < 1)[..., None]
    cap = (fg[..., 1] + 30)[..., None]
    fg = np.where(edge, np.minimum(fg, np.concatenate([cap, fg[..., 1:2], cap], axis=-1)), fg)
    out = np.dstack([fg, (alpha * 255)[..., None]]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def check_background(im: Image.Image, name: str) -> None:
    rgb = im.convert("RGB")
    w, h = rgb.size
    corners = [rgb.getpixel(p) for p in [(1, 1), (w - 2, 1), (1, h - 2), (w - 2, h - 2)]]
    if not all(min(c[0], c[2]) - c[1] > 150 for c in corners):
        print(f"  ! {name}：四角不是洋紅底 {corners}，去背可能不乾淨（請重生成並強調 solid #FF00FF background）")


def alpha_bbox(im: Image.Image, thr: int = 10):
    return im.getchannel("A").point(lambda v: 255 if v > thr else 0).getbbox()


def trim(im: Image.Image) -> Image.Image:
    box = alpha_bbox(im)
    if not box:
        raise ValueError("整張都是透明（背景可能不是洋紅色）")
    return im.crop(box)


def resize(im: Image.Image, size: tuple[int, int]) -> Image.Image:
    # 預乘 alpha 再縮放，半透明邊緣才不會帶出黑邊或白邊
    return im.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def cap_side(im: Image.Image) -> Image.Image:
    w, h = im.size
    s = MAX_SIDE / max(w, h)
    return resize(im, (max(1, round(w * s)), max(1, round(h * s)))) if s < 1 else im


def split_rows(im: Image.Image, n: int, name: str) -> list[Image.Image]:
    """依水平方向的空白帶把表格切成 n 列（表格要由上到下排成單欄）。"""
    a = np.asarray(im.getchannel("A")) > 10
    rows = np.where(a.any(axis=1))[0]
    if len(rows) == 0:
        raise ValueError(f"{name}：整張都是透明")
    gap_tol = max(3, int(im.height * 0.03))  # 同一列內的小縫（例如眉毛與眼睛）不算分隔
    bands, start, prev = [], rows[0], rows[0]
    for y in rows[1:]:
        if y - prev > gap_tol:
            bands.append((start, prev))
            start = y
        prev = y
    bands.append((start, prev))
    if len(bands) != n:
        sizes = [int(e - s + 1) for s, e in bands]
        raise ValueError(
            f"{name}：預期由上到下 {n} 列，實際切出 {len(bands)} 列（高度 {sizes}）。"
            "請重生成，並要求「每列之間留很寬的純洋紅空白」。"
        )
    return [trim(im.crop((0, int(s), im.width, int(e) + 1))) for s, e in bands]


def unify(rows: list[Image.Image], anchor: str) -> list[Image.Image]:
    """每列貼到同一張大小的畫布（保持各列原有比例），變體之間的相對大小才一致。"""
    w = max(r.width for r in rows)
    h = max(r.height for r in rows)
    out = []
    for r in rows:
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        y = 0 if anchor == "top" else (h - r.height) // 2
        canvas.paste(r, ((w - r.width) // 2, y))
        out.append(canvas)
    return out


def load_keyed(path: Path) -> Image.Image:
    raw = Image.open(path)
    check_background(raw, path.name)
    return key_magenta(raw)


def save(im: Image.Image, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, optimize=True)
    print(f"  OK {dest.relative_to(ROOT)}  {im.width}x{im.height}")


def process_penguin(only: str | None) -> list[str]:
    missing = []
    for name in PENGUIN_SINGLES:
        if only and only not in name:
            continue
        src = SRC / "penguin" / f"{name}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        save(cap_side(trim(load_keyed(src))), OUT / "penguin" / f"{name}.png")
    for name, (variants, anchor) in PENGUIN_SHEETS.items():
        if only and only not in name:
            continue
        src = SRC / "penguin" / f"{name}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        rows = unify(split_rows(load_keyed(src), len(variants), name), anchor)
        for variant, row in zip(variants, rows):
            save(cap_side(row), OUT / "penguin" / f"{name}_{variant}.png")
    return missing


def process_enemies(only: str | None) -> list[str]:
    missing = []
    for name, (folder, (w, h), anchor) in ENEMIES.items():
        if only and only not in name:
            continue
        src = SRC / "enemies" / f"{name}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        im = trim(load_keyed(src))
        s = min(w / im.width, h / im.height)
        nw, nh = max(1, round(im.width * s)), max(1, round(im.height * s))
        small = resize(im, (nw, nh))
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        canvas.paste(small, ((w - nw) // 2, h - nh if anchor == "bottom" else (h - nh) // 2))
        save(canvas, OUT / folder / f"{name}.png")
    return missing


def main() -> int:
    only = sys.argv[1] if len(sys.argv) > 1 else None
    try:
        missing = process_penguin(only) + process_enemies(only)
    except ValueError as e:
        print(f"錯誤：{e}")
        return 1
    if missing:
        print("\n還沒有的原圖（遊戲會先用程式繪製版補位）：")
        for m in missing:
            print(f"  - {m}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
