import type { PartKind } from './penguinParts'

/**
 * 企鵝部件的 Gemini 圖約定（提示詞與檔名見 docs/ART_PROMPTS.md §7）。
 * 圖放在 public/art/penguin/<檔名>.png；缺圖時 textureFactory 會改用 penguinParts 的 SVG 版。
 * 純資料與數學，不碰 Phaser / DOM，方便測試。
 */

export const PENGUIN_ART_DIR = 'art/penguin'

/** 小藍、小黑共用的部件（眼、喙、腮紅、腳、能力帽）檔名前綴是 shared。 */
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
      return variant === 'cowboy' ? `${palette}_hat_cowboy` : `shared_hat_${variant}`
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

export type Anchor = 'center' | 'top' | 'bottom'

/** Gemini 圖在部件框內的對齊方式；沒列的用置中。 */
export const PART_ANCHOR: Partial<Record<PartKind, Anchor>> = {
  body: 'bottom',
  hat: 'bottom',
  wing: 'top',
  scarf: 'top',
  beak: 'top',
}

/** 變體之間大小要一致的部件：以哪個變體的 SVG 輪廓當「內容範圍」。 */
export const REF_VARIANT: Partial<Record<PartKind, string>> = { eyes: 'open', beak: 'open' }

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** 把 src 等比縮放放進 target（contain），再依 anchor 垂直對齊、水平置中。 */
export function fitInto(
  src: { w: number; h: number },
  target: Box,
  anchor: Anchor = 'center',
): Box {
  const s = Math.min(target.w / src.w, target.h / src.h)
  const w = src.w * s
  const h = src.h * s
  const y =
    anchor === 'top'
      ? target.y
      : anchor === 'bottom'
        ? target.y + target.h - h
        : target.y + (target.h - h) / 2
  return { x: target.x + (target.w - w) / 2, y, w, h }
}
