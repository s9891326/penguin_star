import type { PaletteId } from './palettes'

/**
 * 企鵝部件的清單與貼圖 key。部件的圖都在 public/art/penguin/（見 geminiParts.ts），
 * 這裡只有燈泡與星芒兩個特效是程式畫的 SVG，由 textureFactory 放大點陣化。
 */

export type PartKind =
  | 'body'
  | 'wing'
  | 'foot'
  | 'eyes'
  | 'beak'
  | 'blush'
  | 'hat'
  | 'badge'
  | 'scarf'
  | 'bulb'
  | 'sparkle'

export const EYE_KINDS = ['open', 'closed', 'happy', 'hurt', 'determined'] as const
export type EyeKind = (typeof EYE_KINDS)[number]

export const BEAK_KINDS = ['closed', 'open'] as const
export type BeakKind = (typeof BEAK_KINDS)[number]

export const HAT_KEYS = [
  'cowboy',
  'fire',
  'ice',
  'thunder',
  'sharpshooter',
  'whirlwind',
  'hardhat',
  'bomb',
  'umbrella',
] as const
export type HatKey = string
export const DEFAULT_HAT: HatKey = 'cowboy'

export interface PartArt {
  svg: string
  /** 部件盒子大小（rig 單位） */
  w: number
  h: number
  /** 盒子內的旋轉/定位基準點 */
  pivotX: number
  pivotY: number
}

const svg = (w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`

// ───────────── 特效（與調色盤無關）─────────────
function bulb(): PartArt {
  const rays = [-70, -35, 0, 35, 70]
    .map((deg) => {
      const a = ((deg - 90) * Math.PI) / 180
      const x1 = 15 + Math.cos(a) * 12.5
      const y1 = 15 + Math.sin(a) * 12.5
      const x2 = 15 + Math.cos(a) * 16.5
      const y2 = 15 + Math.sin(a) * 16.5
      return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#F5C842" stroke-width="1.6" fill="none"/>`
    })
    .join('')
  return {
    svg: svg(
      32,
      40,
      `<g transform="translate(1 3)">${rays}` +
        `<rect x="11" y="23" width="8" height="7" rx="1.5" fill="#A9AEB8" stroke="#6B6F7A" stroke-width="1.2"/>` +
        `<circle cx="15" cy="14" r="9" fill="#FFE45C" stroke="#B8861B" stroke-width="1.4"/>` +
        `<path d="M11.5 22.5Q15 19 18.5 22.5" fill="none" stroke="#B8861B" stroke-width="1.1"/>` +
        `<circle cx="11.5" cy="10.5" r="2.4" fill="#fff" fill-opacity="0.85"/></g>`,
    ),
    w: 32,
    h: 40,
    pivotX: 16,
    pivotY: 17,
  }
}

function sparkle(): PartArt {
  return {
    svg: svg(
      14,
      14,
      `<path d="M7 0.5Q7.8 6.2 13.5 7Q7.8 7.8 7 13.5Q6.2 7.8 0.5 7Q6.2 6.2 7 0.5Z" fill="#FFD96B" stroke="#E9B44C" stroke-width="0.8"/>`,
    ),
    w: 14,
    h: 14,
    pivotX: 7,
    pivotY: 7,
  }
}

export const FX_ART = { bulb: bulb(), sparkle: sparkle() } as const

// ───────────── 對外介面 ─────────────
export const FX_PALETTE = 'fx'

export function texKey(
  palette: PaletteId | typeof FX_PALETTE,
  part: PartKind,
  variant = 'default',
) {
  return `pg:${palette}:${part}:${variant}`
}

/** 一隻企鵝需要的所有 (部件, 變體)；只有黑企鵝有領巾。 */
export function paletteVariants(palette: PaletteId): { part: PartKind; variant: string }[] {
  const list: { part: PartKind; variant: string }[] = [
    { part: 'body', variant: 'default' },
    { part: 'wing', variant: 'default' },
    { part: 'foot', variant: 'default' },
    { part: 'blush', variant: 'default' },
    { part: 'badge', variant: 'default' },
    ...EYE_KINDS.map((variant) => ({ part: 'eyes' as const, variant })),
    ...BEAK_KINDS.map((variant) => ({ part: 'beak' as const, variant })),
    ...HAT_KEYS.map((variant) => ({ part: 'hat' as const, variant })),
  ]
  if (palette === 'black') list.push({ part: 'scarf', variant: 'default' })
  return list
}
