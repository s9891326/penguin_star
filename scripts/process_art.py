"""
把 Gemini 生成的角色／怪物原圖（洋紅底）轉成遊戲用的透明 PNG。

用法（在專案根目錄）：
    python scripts/process_art.py          # 處理 art_src/ 下找得到的全部圖，並列出還缺哪些
    python scripts/process_art.py seal     # 只處理名稱含 "seal" 的

輸入  art_src/penguin/*.png   企鵝部件（drawn_* 由 art_src/svg/penguin 輸出；藍企鵝另從對話立繪裁；其餘見 docs/ART_PROMPTS.md §7）
      art_src/enemies/*.png   怪物與道具（見 §8、§9、§11）
      art_src/bg/{desert,forest,reef,tower}_{far,mid,near}.png   沙漠／森林／珊瑚礁／鐘塔視差背景（far 不去背）
輸出  public/art/penguin/*.png            去背＋裁邊（尺寸由遊戲載入時對齊部件框）
      public/art/enemies/*.png、public/art/items/*.png   去背＋裁邊＋縮成遊戲內尺寸的 4 倍（ART_SCALE）
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art_src"
OUT = ROOT / "public" / "art"

MAX_SIDE = 512  # 企鵝部件最長邊上限（遊戲內最大的部件只需約 180px）

# ── 企鵝部件 ────────────────────────────────────────────────
PENGUIN_SINGLES = [
    "shared_hat_ice",
    # P9 的 6 頂能力帽
    "shared_hat_thunder",
    "shared_hat_hardhat",  # 單張圖優先於合輯
]  # fmt: skip

# 藍企鵝照對話立繪（art_src/portraits_1024/，洋紅底 1024×1024）的畫法做，兩邊才像同一隻。
# 有的直接從立繪裁（PORTRAIT_PARTS），立繪上沒有的照著畫成 SVG（DRAWN_PARTS，render_svg.py 輸出成 drawn_<名稱>.png）。
# 座標一律是立繪像素，畫布大小換算成 geminiParts.ts 的 PART_LAYOUT（1px = 0.06 rig 單位）。
# 黑企鵝的身體與翅膀沒有自己的原稿，由藍色版換色。
DRAWN_PARTS = [
    "blue_body", "blue_wing", "shared_foot", "shared_blush",
    "shared_eyes_closed", "shared_eyes_hurt", "shared_eyes_determined",
]  # fmt: skip
DRAWN_RECOLOR = {"black_body": "blue_body", "black_wing": "blue_wing"}

# 帽沿下緣：帽子和頭在這條線切開，切口要補描邊
HAT_CUT = [
    (252, 512), (268, 470), (283, 440), (298, 420), (320, 408), (355, 399), (430, 396), (530, 401),
    (630, 412), (680, 417), (750, 413), (768, 418), (775, 440), (780, 445),
]  # fmt: skip

# 名稱 → (立繪, 畫布框, 遮罩圖形)。圖形：多邊形是點的清單，橢圓是 (cx, cy, rx, ry)
PORTRAIT_PARTS = {
    # 帽子上半靠去背，多邊形只要沿著帽沿下緣切開頭部
    "blue_hat_cowboy": ("blue_normal", (130, 105, 895, 535), [[
        (130, 105), (130, 480), (220, 525), *HAT_CUT, (830, 421), (895, 390), (895, 105),
    ]]),
    "blue_badge": ("blue_normal", (641, 783, 777, 923), [
        (705, 795, 13, 13), (656, 842, 13, 13), (763, 833, 13, 13), (682, 908, 13, 13), (751, 903, 13, 13),
        [(705, 795), (737, 813), (763, 833), (755, 868), (751, 903), (718, 900), (682, 908), (672, 874),
         (656, 842), (679, 818)],
    ]),
    "shared_eyes_open": ("blue_normal", (400, 470, 790, 620), [(474.5, 545, 45, 51), (716, 539, 35.5, 47.5)]),
    "shared_beak_closed": ("blue_normal", (534, 544, 690, 679), [[
        (546, 600), (553, 587), (570, 571), (590, 559), (615, 548), (640, 551), (659, 562), (676, 579),
        (685, 595), (682, 603), (669, 616), (651, 634), (631, 644), (615, 647), (595, 643), (574, 631),
        (557, 615),
    ]]),
    "shared_beak_open": ("blue_happy", (534, 544, 690, 679), [[
        (539, 597), (547, 581), (565, 571), (590, 556), (617, 548), (643, 554), (666, 569), (685, 596),
        (682, 603), (672, 611), (666, 636), (648, 661), (625, 675), (604, 672), (580, 661), (559, 641),
        (543, 616),
    ]]),
}  # fmt: skip
# 這些部件四周有完整的深色描邊：圖形只圈出大概範圍，邊緣沿描邊外側裁
INK_EDGED = {"blue_badge", "shared_beak_closed", "shared_beak_open"}
# 笑眼是白底上的深色線條，依明暗去背（左右各一個框）
HAPPY_EYES = ("blue_happy", (400, 470, 790, 620), [(424, 518, 526, 572), (682, 516, 758, 567)])
EYE_INK = (59, 42, 34)

# 一張圖放 6 頂帽子（洋紅底、互不相連）：依「由上到下、由左到右」對應的輸出名稱
HAT_SHEET = "hats_sheet2"
HAT_SHEET_NAMES = [
    "shared_hat_sharpshooter", "shared_hat_whirlwind",
    "shared_hat_hardhat", "shared_hat_bomb",
    "shared_hat_umbrella", "shared_hat_fire",
]  # fmt: skip

# 從合輯圖裁出的部件：輸出檔名 → (合輯, 裁切框)；框只圈住單一部件。
# 尺寸與軸心寫在 src/game/art/geminiParts.ts 的 PART_LAYOUT，換圖時兩邊要一起看。
SHEET_PARTS_B = "c04444dc-71f9-4e5c-9023-66a786fe9cc0"
SHEET_HATS = "578099e3-0fe3-440d-aff5-7ae697115620"
PENGUIN_CROPS = {
    "black_badge": (SHEET_PARTS_B, (935, 430, 1165, 650)),
    "black_scarf": (SHEET_PARTS_B, (1217, 125, 1512, 300)),
    "black_hat_cowboy": (SHEET_HATS, (980, 155, 1520, 410)),
}

# ── 怪物與道具：(輸出資料夾, 檔名) → 遊戲內尺寸 (w, h)、對齊；實際輸出是 ART_SCALE 倍 ─────────
BG_LAYERS = ("far", "mid", "near")
BG_THEMES = ("snow", "desert", "forest", "reef", "tower", "fortress", "shadow")
# 每個世界 4 組：x-1 用 <主題>，x-2、x-3、BOSS 用 <主題>2／3／4（snow 沒有原始大圖，直接放在 public/）
BG_SETS = BG_THEMES[1:] + tuple(f"{t}{n}" for t in BG_THEMES for n in (2, 3, 4))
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
    "badge_shard": ("items", (24, 24), "center"),  # 原圖同 penguin/blue_badge.png
    "door": ("items", (52, 56), "bottom"),  # 尺寸要和 LevelScene.ts 的 DOOR_W／DOOR_H 一致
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
    """藍企鵝 → 黑企鵝：只換藍色羽毛（底色／暗面／亮邊），保留描邊、白肚子與肚子的淡藍陰影。"""
    px = np.asarray(im, dtype=np.float32)
    rgb = px[..., :3]
    # 藍色濃度（邊緣的混色像素按比例換），以 G 值分辨是哪一個色階
    t = np.clip((rgb[..., 2] - rgb[..., 0] - 48) / 82, 0, 1)[..., None]
    g = rgb[..., 1]
    stops = [105, 127, 151]  # #3769B8、#437FD6、#5F97E4 的 G
    blue = np.array([[55, 105, 184], [67, 127, 214], [95, 151, 228]], dtype=np.float32)
    dark = np.array([[44, 45, 55], [58, 60, 72], [82, 85, 100]], dtype=np.float32)
    delta = np.dstack([np.interp(g, stops, (dark - blue)[:, c]) for c in range(3)])
    out = np.clip(rgb + t * delta, 0, 255)
    return Image.fromarray(np.dstack([out, px[..., 3]]).astype(np.uint8), "RGBA")


def process_drawn(only: str | None) -> list[str]:
    missing = []
    for name in DRAWN_PARTS + list(DRAWN_RECOLOR):
        if only and only not in name:
            continue
        src = SRC / "penguin" / f"drawn_{DRAWN_RECOLOR.get(name, name)}.png"
        if not src.exists():
            missing.append(str(src.relative_to(ROOT)))
            continue
        im = cap_side(load_keyed(src))
        if name in DRAWN_RECOLOR:
            im = blue_to_black(im)
        save(im, OUT / "penguin" / f"{name}.png")
    return missing


def shape_mask(box, shapes) -> Image.Image:
    """畫布框內、圖形聯集的遮罩（4 倍超取樣，邊緣才平滑）。"""
    x0, y0, x1, y1 = box
    k = 4
    mask = Image.new("L", ((x1 - x0) * k, (y1 - y0) * k), 0)
    d = ImageDraw.Draw(mask)
    for s in shapes:
        if isinstance(s, list):
            d.polygon([((x - x0) * k, (y - y0) * k) for x, y in s], fill=255)
        else:
            cx, cy, rx, ry = s
            d.ellipse([(cx - rx - x0) * k, (cy - ry - y0) * k, (cx + rx - x0) * k, (cy + ry - y0) * k], fill=255)
    return mask.resize((x1 - x0, y1 - y0), Image.LANCZOS)


def cut_along_ink(raw: Image.Image, area: Image.Image) -> Image.Image:
    """沿深色描邊的外側裁下部件：從畫布外圍淹進來，碰到描邊為止；area（往外放寬）擋掉連到描邊的其他線條。"""
    k = 4
    big = raw.resize((raw.width * k, raw.height * k), Image.LANCZOS)
    light = big.convert("L").point(lambda v: 255 if v > 85 else 0)
    near = area.resize(big.size).filter(ImageFilter.MaxFilter(3 * k + 1)).point(lambda v: 255 if v > 127 else 0)
    padded = Image.new("L", (big.width + 2, big.height + 2), 255)
    padded.paste(ImageChops.lighter(light, ImageChops.invert(near)), (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    outside = padded.crop((1, 1, big.width + 1, big.height + 1)).point(lambda v: 255 if v == 128 else 0)
    big.paste(EYE_INK, mask=outside)  # 縮小時邊緣混到的是描邊色，不是臉的白或藍
    big.putalpha(ImageChops.invert(outside))
    return big.resize(raw.size, Image.LANCZOS)


def process_portrait(only: str | None) -> list[str]:
    missing = set()

    def portrait(name: str) -> Image.Image | None:
        src = SRC / "portraits_1024" / f"{name}.png"
        if src.exists():
            return Image.open(src).convert("RGB")
        missing.add(str(src.relative_to(ROOT)))
        return None

    for name, (source, box, shapes) in PORTRAIT_PARTS.items():
        if (only and only not in name) or not (raw := portrait(source)):
            continue
        if name in INK_EDGED:
            im = cut_along_ink(raw.crop(box), shape_mask(box, shapes))
        else:
            im = key_magenta(raw.crop(box))
            im.putalpha(ImageChops.multiply(im.getchannel("A"), shape_mask(box, shapes)))
        if name == "blue_hat_cowboy":
            k = 4
            line = Image.new("L", (im.width * k, im.height * k), 0)
            pts = [((x - box[0]) * k, (y - box[1]) * k) for x, y in HAT_CUT]
            ImageDraw.Draw(line).line(pts, fill=255, width=12 * k, joint="curve")
            line = line.resize(im.size, Image.LANCZOS)
            im.alpha_composite(Image.merge("RGBA", [*(Image.new("L", im.size, c) for c in EYE_INK), line]))
        save(cap_side(im), OUT / "penguin" / f"{name}.png")

    source, box, eyes = HAPPY_EYES
    if (not only or only in "shared_eyes_happy") and (raw := portrait(source)):
        lum = np.asarray(raw.crop(box).convert("L"), dtype=np.float32)
        alpha = np.clip((225 - lum) / (225 - 70), 0, 1) * (np.asarray(shape_mask(
            box, [[(a, b), (c, b), (c, d), (a, d)] for a, b, c, d in eyes]), dtype=np.float32) / 255)
        rgba = np.dstack([np.full((*lum.shape, 3), EYE_INK), alpha * 255])
        save(Image.fromarray(rgba.astype(np.uint8), "RGBA"), OUT / "penguin" / "shared_eyes_happy.png")
    return sorted(missing)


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
        save(cap_side(im), OUT / "penguin" / f"{name}.png")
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
    missing = process_drawn(only) + process_portrait(only) + process_crops(only)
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
