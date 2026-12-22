"""
把 Gemini 生成的角色／怪物原圖（洋紅底）轉成遊戲用的透明 PNG。

用法（在專案根目錄）：
    python scripts/process_art.py          # 處理 art_src/ 下找得到的全部圖，並列出還缺哪些
    python scripts/process_art.py seal     # 只處理名稱含 "seal" 的

輸入  art_src/penguin/*.png   企鵝部件（單張或表格，見 docs/ART_PROMPTS.md §7）
      art_src/enemies/*.png   怪物與道具（見 §8、§9、§11）
      art_src/bg/{desert,forest,reef,tower}_{far,mid,near}.png   沙漠／森林／珊瑚礁／鐘塔視差背景（far 不去背）
輸出  public/art/penguin/*.png            去背＋裁邊（尺寸由遊戲載入時對齊部件框）
      public/art/enemies/*.png、public/art/items/*.png   去背＋裁邊＋縮成遊戲內尺寸的 4 倍（ART_SCALE）
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art_src"
OUT = ROOT / "public" / "art"

MAX_SIDE = 512  # 企鵝部件最長邊上限（遊戲內最大的部件只需約 180px）

# ── 企鵝部件 ────────────────────────────────────────────────
PENGUIN_SINGLES = [
    "shared_blush", "shared_hat_ice",
    # P9 的 6 頂能力帽
    "shared_hat_thunder",
    "shared_hat_hardhat",  # 單張圖優先於合輯
    "blue_hat_cowboy",
]  # fmt: skip

# 一張圖放 6 頂帽子（洋紅底、互不相連）：依「由上到下、由左到右」對應的輸出名稱
HAT_SHEET = "hats_sheet2"
HAT_SHEET_NAMES = [
    "shared_hat_sharpshooter", "shared_hat_whirlwind",
    "shared_hat_hardhat", "shared_hat_bomb",
    "shared_hat_umbrella", "shared_hat_fire",
]  # fmt: skip

# 表格：由上到下依序是哪些變體；anchor 是每列在共同畫布裡的垂直對齊
PENGUIN_SHEETS = {
    "shared_beak": (["closed", "open"], "top"),
}

# 從合輯圖裁出的部件：輸出檔名 → (合輯, 裁切框)；框只圈住單一部件。
# 尺寸與軸心寫在 src/game/art/geminiParts.ts 的 PART_LAYOUT，換圖時兩邊要一起看。
SHEET_BODY = "blue_body"  # 單張原圖：微側面的頭＋身體
SHEET_PARTS_A = "565aa156-ec13-437b-b541-889de9a784f8"
SHEET_PARTS_B = "c04444dc-71f9-4e5c-9023-66a786fe9cc0"
SHEET_HATS = "578099e3-0fe3-440d-aff5-7ae697115620"
PENGUIN_CROPS = {
    "blue_body": (SHEET_BODY, (0, 0, 1024, 1536)),
    "black_body": (SHEET_BODY, (0, 0, 1024, 1536)),  # 同一張換色，兩隻的臉部位置才會完全相同
    "blue_wing": (SHEET_PARTS_A, (30, 425, 270, 690)),
    "black_wing": (SHEET_PARTS_A, (320, 425, 560, 690)),
    "shared_foot": (SHEET_PARTS_A, (40, 790, 275, 935)),
    "blue_badge": (SHEET_PARTS_B, (650, 430, 885, 650)),
    "black_badge": (SHEET_PARTS_B, (935, 430, 1165, 650)),
    "black_scarf": (SHEET_PARTS_B, (1217, 125, 1512, 300)),
    "black_hat_cowboy": (SHEET_HATS, (980, 155, 1520, 410)),
}

# 眼睛（SHEET_HATS 右下的白底面板）：表情 → (左眼框, 右眼框, 上下翻轉, 往下移 px)
EYES = {
    "open": ((665, 658, 748, 752), (786, 658, 870, 752), False, 0),
    "closed": ((1368, 672, 1472, 742), (1368, 672, 1472, 742), True, 12),
    "happy": ((1368, 672, 1472, 742), (1368, 672, 1472, 742), False, 0),
    "hurt": ((670, 815, 750, 912), (783, 815, 862, 912), False, 0),
    "determined": ((910, 670, 993, 758), (1018, 665, 1100, 758), False, 0),
}
EYES_CANVAS = (346, 173)  # 所有表情共用的畫布
EYES_HALF_GAP = 76  # 左右眼中心到畫布中線的距離

# ── 怪物與道具：(輸出資料夾, 檔名) → 遊戲內尺寸 (w, h)、對齊；實際輸出是 ART_SCALE 倍 ─────────
BG_LAYERS = ("far", "mid", "near")
BG_SETS = ("desert", "forest", "reef", "tower", "fortress", "shadow")
BG_HEIGHT = 720  # 和 public/art/bg/snow_*.png 一致
ART_SCALE = 4  # 和 src/game/art/artScale.ts 一致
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
    # P10 W2 道具（docs/ART_PROMPTS.md §14）
    "grapple_ring": ("items", (20, 28), "bottom"),
    "minecart": ("items", (36, 22), "bottom"),
    "rail": ("items", (16, 8), "center"),
    "fish": ("items", (22, 14), "center"),
    # P10 W3（docs/ART_PROMPTS.md §15、§16）：尺寸要和 enemyArt.ts / bossArt.ts / forestArt.ts 的 SPECS 一致
    "spikycaterpillar": ("enemies", (30, 18), "bottom"),
    "owl_magician": ("enemies", (64, 72), "bottom"),
    "magic_orb": ("enemies", (16, 16), "bottom"),
    "vine": ("items", (16, 16), "center"),
    "lantern": ("items", (16, 24), "center"),
    # P10 W4（docs/ART_PROMPTS.md §17）：尺寸要和 enemyArt.ts / bossArt.ts 的 SPECS 一致
    "spikyurchin": ("enemies", (22, 20), "bottom"),
    "angler_king": ("enemies", (72, 64), "bottom"),
    "puffer_orb": ("enemies", (16, 16), "bottom"),
    # P10 W5（docs/ART_PROMPTS.md §19）：尺寸要和 enemyArt.ts / bossArt.ts 的 SPECS 一致
    "clockgull": ("enemies", (26, 18), "bottom"),
    "gearsoldier": ("enemies", (22, 26), "bottom"),
    "mechanical_cuckoo": ("enemies", (72, 64), "bottom"),
    "cog_orb": ("enemies", (16, 16), "bottom"),
    # P11 最終章（docs/ART_PROMPTS.md §21）：尺寸要和 bossArt.ts 一致
    "baron_tusk": ("enemies", (72, 68), "bottom"),
    "anchor": ("enemies", (20, 20), "center"),
    "pirate": ("enemies", (18, 18), "bottom"),
    "mist_spirit": ("enemies", (72, 68), "bottom"),
    "fog_orb": ("enemies", (16, 16), "bottom"),
    "tentacle": ("enemies", (22, 72), "bottom"),
    "spirit_normal": ("portraits", (64, 64), "bottom"),
    "meteor": ("items", (64, 32), "center"),
    "crystal_closed": ("enemies", (72, 110), "center"),
    "crystal_open": ("enemies", (72, 110), "center"),
    "fog_rock": ("enemies", (32, 32), "center"),
    # W7 暗面星（docs/ART_PROMPTS.md「W7 暗面星」）；"canvas"＝不裁邊，保留原稿的構圖留白
    "dark_badge": ("items", (24, 24), "center"),
    "shadow_normal": ("portraits", (64, 64), "canvas"),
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


def load_keyed(path: Path, check: bool = True) -> Image.Image:
    raw = Image.open(path)
    if check:
        check_background(raw, path.name)
    return key_magenta(raw)


def save(im: Image.Image, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, optimize=True)
    print(f"  OK {dest.relative_to(ROOT)}  {im.width}x{im.height}")


def blue_to_black(im: Image.Image) -> Image.Image:
    """藍企鵝身體 → 黑企鵝身體：只換藍色羽毛，保留描邊、白肚子與肚子的淡藍陰影。"""
    px = np.asarray(im, dtype=np.float32)
    rgb = px[..., :3]
    t = np.clip((rgb[..., 2] - rgb[..., 0] - 40) / 110, 0, 1)[..., None]
    v = np.clip(rgb[..., 1:2] * 0.62, 44, 80)
    dark = np.concatenate([v, v, v + 8], axis=-1)
    return Image.fromarray(np.dstack([rgb * (1 - t) + dark * t, px[..., 3]]).astype(np.uint8), "RGBA")


def match_body_blue(im: Image.Image) -> Image.Image:
    """藍企鵝翅膀：藍色壓深到和身體同色，描邊不動。"""
    px = np.array(im, dtype=np.float32)
    t = np.clip((px[..., 2] - px[..., 0] - 40) / 110, 0, 1)[..., None]
    px[..., :3] = np.clip(px[..., :3] - t * np.array([37, 25, 17]), 0, 255)
    return Image.fromarray(px.astype(np.uint8), "RGBA")


def key_white_outside(im: Image.Image) -> Image.Image:
    """白底的眼睛 → 透明；只去掉外圍的白，眼睛裡的反光保留。"""
    lum = np.asarray(im.convert("L"), dtype=np.float32)
    light = Image.fromarray(np.where(lum > 110, 255, 0).astype(np.uint8)).convert("L")
    padded = Image.new("L", (im.width + 2, im.height + 2), 255)
    padded.paste(light, (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    outside = np.asarray(padded)[1:-1, 1:-1] == 128
    ink = np.array([52, 33, 23], dtype=np.float32)
    alpha = np.where(outside, np.clip((245 - lum) / (245 - 40), 0, 1), 1)
    rgb = np.where(outside[..., None], ink, np.asarray(im.convert("RGB"), dtype=np.float32))
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")


def process_crops(only: str | None) -> list[str]:
    missing = set()

    def sheet(name: str) -> Image.Image | None:
        src = SRC / "penguin" / f"{name}.png"
        if src.exists():
            return Image.open(src).convert("RGB")
        missing.add(str(src.relative_to(ROOT)))
        return None

    for name, (sheet_name, box) in PENGUIN_CROPS.items():
        if (only and only not in name) or not (raw := sheet(sheet_name)):
            continue
        im = trim(key_magenta(raw.crop(box)))
        if name == "black_body":
            im = blue_to_black(im)
        elif name.endswith("_wing"):
            # 原圖斜放（肩膀在右上、翅尖在左下），轉成直直垂下
            im = trim(im.convert("RGBa").rotate(40, Image.BICUBIC, expand=True).convert("RGBA"))
            if name == "blue_wing":
                im = match_body_blue(im)
        elif name == "shared_foot":
            im = im.transpose(Image.FLIP_LEFT_RIGHT)  # 基準是左腳，腳趾朝外
        save(cap_side(im), OUT / "penguin" / f"{name}.png")

    if (not only or only in "shared_eyes") and (raw := sheet(SHEET_HATS)):
        w, h = EYES_CANVAS
        for kind, (left, right, flip, dy) in EYES.items():
            canvas = Image.new("RGBA", EYES_CANVAS, (0, 0, 0, 0))
            for box, side in ((left, -1), (right, 1)):
                eye = trim(key_white_outside(raw.crop(box)))
                if flip:
                    eye = eye.transpose(Image.FLIP_TOP_BOTTOM)
                x = w // 2 + side * EYES_HALF_GAP - eye.width // 2
                canvas.paste(eye, (x, (h - eye.height) // 2 + dy))
            save(canvas, OUT / "penguin" / f"shared_eyes_{kind}.png")
    return sorted(missing)


def split_objects(im: Image.Image, n: int, name: str) -> list[Image.Image]:
    """把去背後互不相連的 n 個物件切開，依由上到下、由左到右排序。"""
    step = 4  # 縮小後做連通分析
    a = np.asarray(im.getchannel("A")) > 10
    h, w = a.shape[0] // step, a.shape[1] // step
    small = a[: h * step, : w * step].reshape(h, step, w, step).any(axis=(1, 3))
    label = np.zeros(small.shape, dtype=int)
    count = 0
    for y, x in zip(*np.where(small)):
        if label[y, x]:
            continue
        count += 1
        label[y, x] = count
        stack = [(y, x)]
        while stack:
            cy, cx = stack.pop()
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < h and 0 <= nx < w and small[ny, nx] and not label[ny, nx]:
                    label[ny, nx] = count
                    stack.append((ny, nx))
    found = []
    for i in range(1, count + 1):
        ys, xs = np.where(label == i)
        if len(ys) >= 25:  # 忽略雜點
            found.append((i, xs.min() * step, ys.min() * step, (xs.max() + 1) * step, (ys.max() + 1) * step))
    if len(found) != n:
        raise ValueError(f"{name}：預期 {n} 個物件，實際找到 {len(found)} 個，請確認物件之間有純洋紅空白。")
    row_h = im.height / (n / 2)  # 兩欄排列
    found.sort(key=lambda f: (int((f[2] + f[4]) / 2 // row_h), f[1]))
    out = []
    for i, *box in found:
        # 只保留自己的連通區，框內鄰近物件探進來的部分清成透明
        own = np.kron(label == i, np.ones((step, step), dtype=bool))
        mask = np.zeros((im.height, im.width), dtype=bool)
        mask[: own.shape[0], : own.shape[1]] = own
        solo = np.array(im)
        solo[~mask, 3] = 0
        out.append(trim(Image.fromarray(solo, "RGBA").crop(tuple(box))))
    return out


def process_penguin(only: str | None) -> list[str]:
    missing = process_crops(only)
    for name in PENGUIN_SINGLES:
        if only and only not in name:
            continue
        src = SRC / "penguin" / f"{name}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        save(cap_side(trim(load_keyed(src))), OUT / "penguin" / f"{name}.png")
    hat_src = SRC / "penguin" / f"{HAT_SHEET}.png"
    if hat_src.exists():
        hats = split_objects(load_keyed(hat_src), len(HAT_SHEET_NAMES), HAT_SHEET)
        for name, hat in zip(HAT_SHEET_NAMES, hats):
            if name in PENGUIN_SINGLES:
                continue  # 已有單張原圖，不被合輯覆蓋
            if name not in PENGUIN_SINGLES and (not only or only in name):
                save(cap_side(hat), OUT / "penguin" / f"{name}.png")
    else:
        missing.append(str(hat_src.relative_to(ROOT)))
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
        im = load_keyed(src)
        if anchor != "canvas":
            im = trim(im)
        w, h = w * ART_SCALE, h * ART_SCALE
        s = min(w / im.width, h / im.height)
        nw, nh = max(1, round(im.width * s)), max(1, round(im.height * s))
        small = resize(im, (nw, nh))
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        canvas.paste(small, ((w - nw) // 2, h - nh if anchor == "bottom" else (h - nh) // 2))
        save(canvas, OUT / folder / f"{name}.png")
    return missing


def process_bg(only: str | None) -> list[str]:
    """沙漠／森林／珊瑚礁視差背景：far 是不透明天空，只縮放；mid / near 洋紅底去背。高度縮成 720（遊戲內 360 的 2 倍），寬度保持原比例。"""
    missing = []
    for set_name, layer in ((s, l) for s in BG_SETS for l in BG_LAYERS):
        name = f"{set_name}_{layer}"
        if only and only not in name:
            continue
        src = SRC / "bg" / f"{name}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        im = Image.open(src).convert("RGBA") if layer == "far" else load_keyed(src, check=False)  # 底部是地面，四角不會都是洋紅
        w = max(1, round(im.width * BG_HEIGHT / im.height))
        save(resize(im, (w, BG_HEIGHT)), OUT / "bg" / f"{name}.png")
    return missing


def main() -> int:
    only = sys.argv[1] if len(sys.argv) > 1 else None
    try:
        missing = process_penguin(only) + process_enemies(only) + process_bg(only)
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
