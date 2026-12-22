import type { PartKind } from './penguinParts'

/**
 * 企鵝部件的 Gemini 圖約定（提示詞與檔名見 docs/ART_PROMPTS.md §7）。
 * 圖放在 public/art/penguin/<檔名>.png；缺圖時 textureFactory 會改用 penguinParts 的 SVG 版。
 * 純資料與數學，不碰 Phaser / DOM，方便測試。
 */

export const PENGUIN_ART_DIR = 'art/penguin'

/**
 * 藍企鵝、黑企鵝共用的部件（眼、喙、腮紅、腳）檔名前綴是 shared；
 * 能力帽藍企鵝用 shared，黑企鵝用深色版 black_hat_*（scripts/black_hats.py）。
 */
export function geminiPartFile(
  palette: string,
  part: PartKind,
  variant = 'default',
): string | null {
  switch (part) {
    case 'body':
    case 'wing':
    case 'badge':
    case 'scarf':
      return `${palette}_${part}`
    case 'hat':
      return variant === 'cowboy' || palette === 'black'
        ? `${palette}_hat_${variant}`
        : `shared_hat_${variant}`
    case 'foot':
    case 'blush':
      return `shared_${part}`
    case 'eyes':
    case 'beak':
      return `shared_${part}_${variant}`
    default:
      return null // belly（併入 body 圖）、bulb、sparkle（特效維持程式版）
  }
}

export interface PartLayout {
  /** 圖在遊戲裡的寬度（rig 單位），高度依原圖比例 */
  w: number
  /** 高度倍率（只有領巾需要壓扁），預設 1 */
  sy?: number
  /** 軸心在圖上的位置（0~1）：這一點會落在 PenguinRig 的 REST 座標，也是旋轉中心 */
  px: number
  py: number
}

/**
 * 每張圖的大小與軸心。
 * 照對話立繪做的部件（scripts/process_art.py 的 PORTRAIT_PARTS、DRAWN_PARTS）畫布固定，
 * w = 畫布寬（立繪像素）× 0.06，軸心是畫布裡的立繪座標換算成比例。
 * 其餘的圖依實際內容量出來（帽子套住頭的位置等）。
 * 換圖時要重新量；不做自動對齊，否則圖的留白或構圖一變，五官與帽子就會歪掉。
 */
export const PART_LAYOUT: Record<string, PartLayout> = {
  blue_body: { w: 41.4, px: 0.5, py: 924 / 940 },
  black_body: { w: 41.4, px: 0.5, py: 924 / 940 },
  blue_wing: { w: 12, px: 0.5, py: 55 / 450 },
  black_wing: { w: 12, px: 0.5, py: 55 / 450 },
  shared_foot: { w: 15.6, px: 0.5, py: 24 / 110 },
  shared_eyes_open: { w: 23.4, px: 0.5, py: 0.5 },
  shared_eyes_closed: { w: 23.4, px: 0.5, py: 0.5 },
  shared_eyes_happy: { w: 23.4, px: 0.5, py: 0.5 },
  shared_eyes_hurt: { w: 23.4, px: 0.5, py: 0.5 },
  shared_eyes_determined: { w: 23.4, px: 0.5, py: 0.5 },
  shared_beak_closed: { w: 9.36, px: 0.5, py: 5 / 135 },
  shared_beak_open: { w: 9.36, px: 0.5, py: 5 / 135 },
  shared_blush: { w: 24, px: 0.5, py: 0.5 },
  blue_badge: { w: 8.2, px: 0.5, py: 0.51 },
  black_badge: { w: 8.2, px: 0.5, py: 0.52 },
  black_scarf: { w: 34, sy: 0.75, px: 0.6, py: 0.14 },
  // 帽子：軸心在帽沿底邊往上約 6 單位、頭的正中央（牛仔帽照立繪的位置，w 要抵掉 HAT_SCALE）
  blue_hat_cowboy: { w: 54, px: 400 / 765, py: 253 / 430 },
  black_hat_cowboy: { w: 52, px: 0.5, py: 0.68 },
  shared_hat_ice: { w: 49, px: 0.5, py: 0.81 },
  shared_hat_fire: { w: 46, px: 0.5, py: 0.86 },
  shared_hat_thunder: { w: 49, px: 0.5, py: 0.85 },
  shared_hat_sharpshooter: { w: 49, px: 0.5, py: 0.8 },
  shared_hat_whirlwind: { w: 49, px: 0.5, py: 0.85 },
  shared_hat_hardhat: { w: 49, px: 0.5, py: 0.81 },
  shared_hat_bomb: { w: 49, px: 0.5, py: 0.85 },
  shared_hat_umbrella: { w: 49, px: 0.5, py: 0.86 },
}

// 黑企鵝的能力帽是同一張圖換色，大小與軸心照抄
for (const [name, layout] of Object.entries(PART_LAYOUT))
  if (name.startsWith('shared_hat_')) PART_LAYOUT[name.replace('shared_', 'black_')] = layout
