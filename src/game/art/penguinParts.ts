import type { Palette, PaletteId } from './palettes'

/**
 * 企鵝部件：每個部件是 (palette, variant) => SVG 的純函式。
 * 座標單位為「rig 單位」（整隻企鵝約 68 單位高），貼圖會由 textureFactory 放大點陣化。
 */

export type PartKind =
  | 'body'
  | 'belly'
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

export interface PartArt {
  svg: string
  /** 部件盒子大小（rig 單位） */
  w: number
  h: number
  /** 盒子內的旋轉/定位基準點 */
  pivotX: number
  pivotY: number
}

type HatArtFn = (p: Palette) => PartArt

export const SW = 2.4 // 主描邊寬

export const svg = (w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`

/** 兩階陰影：先塗暗色，再把亮色往左上偏移後裁切在輪廓內，右下就留下暗部。 */
export function shaded(d: string, base: string, shade: string, dx = -2.5, dy = -2.5) {
  const id = `c${Math.abs(hash(d))}`
  return (
    `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>` +
    `<path d="${d}" fill="${shade}"/>` +
    `<g clip-path="url(#${id})"><path d="${d}" transform="translate(${dx} ${dy})" fill="${base}"/></g>`
  )
}

function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return h
}

function starPath(cx: number, cy: number, R: number, r: number) {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rad = i % 2 === 0 ? R : r
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

// ───────────── 身體 ─────────────
const BODY_D = 'M26 2.5C41 2.5 50 14 50 30C50 45 41 54 26 54C11 54 2 45 2 30C2 14 11 2.5 26 2.5Z'

function body(p: Palette): PartArt {
  return {
    svg: svg(
      52,
      56,
      shaded(BODY_D, p.body, p.bodyShade, -3, -2.5) +
        `<path d="${BODY_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>`,
    ),
    w: 52,
    h: 56,
    pivotX: 26,
    pivotY: 54,
  }
}

// ───────────── 肚子 / 白色臉罩（包住眼睛）─────────────
const BELLY_D =
  'M21 5C25 1.5 32 1 36 5C41 10 41 18 40 25C39 37 31 43 21 43C11 43 3 37 2 25C1 18 1 10 6 5C10 1 17 1.5 21 5Z'

function belly(p: Palette): PartArt {
  return {
    svg: svg(
      42,
      44,
      `<g transform="translate(21 44) scale(0.88 0.96) translate(-21 -44)">` +
        shaded(BELLY_D, p.belly, p.bellyShade, -1.5, -2.5) +
        `<path d="${BELLY_D}" fill="none" stroke="${p.outline}" stroke-opacity="0.75" stroke-width="1.3"/></g>`,
    ),
    w: 42,
    h: 44,
    pivotX: 21,
    pivotY: 44,
  }
}

// ───────────── 翅膀（左右共用，右邊用 flipX）─────────────
const WING_D = 'M8 2C13 2 15 9 13.5 17C12.5 22.5 10 26 7.5 26C5 26 3 22 2.5 16C2 8 3.5 2 8 2Z'

function wing(p: Palette): PartArt {
  return {
    svg: svg(
      16,
      28,
      shaded(WING_D, p.body, p.bodyShade, -2, -1.5) +
        `<path d="${WING_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>`,
    ),
    w: 16,
    h: 28,
    pivotX: 8,
    pivotY: 4,
  }
}

// ───────────── 腳（三趾）─────────────
const FOOT_D =
  'M3 2C1.5 4 0.8 6.5 2 7.5C3.5 8.5 5 7 6 5.5C6.5 8 8 8.5 9 8.5C10 8.5 11.5 8 12 5.5C13 7 14.5 8.5 16 7.5C17.2 6.5 16.5 4 15 2C12 0.5 6 0.5 3 2Z'

function foot(p: Palette): PartArt {
  return {
    svg: svg(
      18,
      10,
      `<g transform="translate(0.5 0.5)"><path d="${FOOT_D}" fill="${p.foot}" stroke="${p.outline}" stroke-width="1.8"/></g>`,
    ),
    w: 18,
    h: 10,
    pivotX: 9,
    pivotY: 2,
  }
}

// ───────────── 眼睛（左右一組，中心對齊）─────────────
function eyes(p: Palette, kind: EyeKind): PartArt {
  const cxs = [10, 30]
  const cy = 10
  const stroke = `fill="none" stroke="${p.eye}" stroke-width="2.2"`
  let inner = ''
  for (const [i, cx] of cxs.entries()) {
    const side = i === 0 ? 1 : -1 // 左眼 1、右眼 -1（眉毛方向用）
    switch (kind) {
      case 'open':
        inner +=
          `<ellipse cx="${cx}" cy="${cy}" rx="4.4" ry="5.6" fill="${p.eye}"/>` +
          `<circle cx="${cx - 1.4}" cy="${cy - 2.2}" r="1.9" fill="#fff"/>` +
          `<circle cx="${cx + 1.5}" cy="${cy + 2.2}" r="1" fill="#fff" fill-opacity="0.9"/>`
        break
      case 'closed':
        inner += `<path d="M${cx - 4.5} ${cy - 0.5}Q${cx} ${cy + 3.5} ${cx + 4.5} ${cy - 0.5}" ${stroke}/>`
        break
      case 'happy':
        inner += `<path d="M${cx - 4.8} ${cy + 2.5}Q${cx} ${cy - 5} ${cx + 4.8} ${cy + 2.5}" ${stroke}/>`
        break
      case 'hurt':
        inner += `<path d="M${cx - 3.6} ${cy - 3.6}L${cx + 3.6} ${cy + 3.6}M${cx + 3.6} ${cy - 3.6}L${cx - 3.6} ${cy + 3.6}" ${stroke}/>`
        break
      case 'determined':
        inner +=
          `<ellipse cx="${cx}" cy="${cy + 0.8}" rx="4.4" ry="4.6" fill="${p.eye}"/>` +
          `<circle cx="${cx - 1.3}" cy="${cy - 0.8}" r="1.7" fill="#fff"/>` +
          `<path d="M${cx - 6 * side} ${cy - 6.8}L${cx + 4.5 * side} ${cy - 4.2}" fill="none" stroke="${p.outline}" stroke-width="2.2"/>`
        break
    }
  }
  return { svg: svg(40, 20, inner), w: 40, h: 20, pivotX: 20, pivotY: 10 }
}

// ───────────── 喙 ─────────────
function beak(p: Palette, kind: BeakKind): PartArt {
  const s = `stroke="${p.outline}" stroke-width="1.6"`
  const inner =
    kind === 'closed'
      ? `<path d="M4 2C6 0.8 10 0.8 12 2C11 6 9.5 9 8 9C6.5 9 5 6 4 2Z" fill="${p.beak}" ${s}/>`
      : `<path d="M4.2 4.5L11.8 4.5C11.5 9.5 10 13 8 13C6 13 4.5 9.5 4.2 4.5Z" fill="${p.mouth}" ${s}/>` +
        `<ellipse cx="8" cy="10.6" rx="2.6" ry="1.7" fill="${p.tongue}"/>` +
        `<path d="M3.6 2C5.6 0.8 10.4 0.8 12.4 2C12.2 3.8 11.2 5 10.4 5L5.6 5C4.8 5 3.8 3.8 3.6 2Z" fill="${p.beak}" ${s}/>`
  return { svg: svg(16, 14, inner), w: 16, h: 14, pivotX: 8, pivotY: 1 }
}

// ───────────── 腮紅 ─────────────
function blush(p: Palette): PartArt {
  return {
    svg: svg(
      44,
      10,
      `<ellipse cx="6" cy="5" rx="5" ry="3.2" fill="${p.blush}" fill-opacity="0.85"/>` +
        `<ellipse cx="38" cy="5" rx="5" ry="3.2" fill="${p.blush}" fill-opacity="0.85"/>`,
    ),
    w: 44,
    h: 10,
    pivotX: 22,
    pivotY: 5,
  }
}

// ───────────── 警徽 ─────────────
function badge(p: Palette): PartArt {
  return {
    svg: svg(
      16,
      16,
      `<path d="${starPath(8, 8.4, 6.8, 3.1)}" fill="${p.badge}" stroke="${p.outline}" stroke-width="1.3"/>` +
        `<circle cx="8" cy="8.4" r="1.6" fill="${p.badgeShade}"/>`,
    ),
    w: 16,
    h: 16,
    pivotX: 8,
    pivotY: 8,
  }
}

// ───────────── 領巾（只有黑企鵝）─────────────
function scarf(p: Palette): PartArt | null {
  if (!p.scarf) return null
  const band = 'M2 3C10 7 24 7 32 3L32 7C24 11 10 11 2 7Z'
  const tri = 'M6 8.5C12 11 22 11 28 8.5L18.5 20.5C17.8 21.5 16.2 21.5 15.5 20.5Z'
  return {
    svg: svg(
      34,
      23,
      `<path d="${tri}" fill="${p.scarf}" stroke="${p.outline}" stroke-width="1.6"/>` +
        `<path d="M10 11.5C14 13.5 20 13.5 24 11.5L18.5 19.5C17.8 20.5 16.2 20.5 15.5 19.5Z" fill="${p.scarfShade}"/>` +
        `<path d="${band}" fill="${p.scarf}" stroke="${p.outline}" stroke-width="1.6"/>`,
    ),
    w: 34,
    h: 23,
    pivotX: 17,
    pivotY: 3,
  }
}

// ───────────── 帽子（能力帽預留：registerHat 註冊新的 key）─────────────
export const BRIM_D = 'M2 17C5 27 18 31 29 31C40 31 53 27 56 17C52 22 41 24 29 24C17 24 6 22 2 17Z'
export const CROWN_D =
  'M17 24C16 17 17 9 23 8.2C26 7.8 27.5 10 29 10C30.5 10 32 7.8 35 8.2C41 9 42 17 41 24Z'

function cowboyHat(p: Palette): PartArt {
  return {
    svg: svg(
      58,
      34,
      shaded(BRIM_D, p.hat, p.hatShade, -1.5, -1.5) +
        `<path d="${BRIM_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>` +
        shaded(CROWN_D, p.hat, p.hatShade, -2.5, -1.5) +
        `<path d="${CROWN_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>` +
        `<path d="M16.3 19Q29 22 41.7 19L41 24.3Q29 27 17 24.3Z" fill="${p.hatBand}" stroke="${p.outline}" stroke-width="1.6"/>`,
    ),
    w: 58,
    h: 34,
    pivotX: 29,
    pivotY: 24,
  }
}

const hatRegistry: Record<string, HatArtFn> = { cowboy: cowboyHat }

export type HatKey = string
export const DEFAULT_HAT: HatKey = 'cowboy'

/** 註冊新的帽子造型（P3 的火焰帽、冰晶帽等）。須在 loadPenguinTextures 之前呼叫。 */
export function registerHat(key: HatKey, art: HatArtFn) {
  hatRegistry[key] = art
}

export function hatKeys(): HatKey[] {
  return Object.keys(hatRegistry)
}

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

// ───────────── 對外介面 ─────────────
export const FX_PALETTE = 'fx'

export function texKey(
  palette: PaletteId | typeof FX_PALETTE,
  part: PartKind,
  variant = 'default',
) {
  return `pg:${palette}:${part}:${variant}`
}

/** 取得單一部件的美術；該調色盤沒有這個部件（例如藍企鵝沒有領巾）時回傳 null。 */
export function getPartArt(p: Palette, part: PartKind, variant = 'default'): PartArt | null {
  switch (part) {
    case 'body':
      return body(p)
    case 'belly':
      return belly(p)
    case 'wing':
      return wing(p)
    case 'foot':
      return foot(p)
    case 'eyes':
      return eyes(p, variant as EyeKind)
    case 'beak':
      return beak(p, variant as BeakKind)
    case 'blush':
      return blush(p)
    case 'badge':
      return badge(p)
    case 'scarf':
      return scarf(p)
    case 'hat': {
      const fn = hatRegistry[variant]
      return fn ? fn(p) : null
    }
    case 'bulb':
      return bulb()
    case 'sparkle':
      return sparkle()
  }
}

/** 一個調色盤需要產生的所有 (部件, 變體)。 */
export function paletteVariants(p: Palette): { part: PartKind; variant: string }[] {
  const list: { part: PartKind; variant: string }[] = [
    { part: 'body', variant: 'default' },
    { part: 'belly', variant: 'default' },
    { part: 'wing', variant: 'default' },
    { part: 'foot', variant: 'default' },
    { part: 'blush', variant: 'default' },
    { part: 'badge', variant: 'default' },
    ...EYE_KINDS.map((variant) => ({ part: 'eyes' as const, variant })),
    ...BEAK_KINDS.map((variant) => ({ part: 'beak' as const, variant })),
    ...hatKeys().map((variant) => ({ part: 'hat' as const, variant })),
  ]
  if (p.scarf) list.push({ part: 'scarf', variant: 'default' })
  return list
}

export const FX_VARIANTS: { part: PartKind; variant: string }[] = [
  { part: 'bulb', variant: 'default' },
  { part: 'sparkle', variant: 'default' },
]
