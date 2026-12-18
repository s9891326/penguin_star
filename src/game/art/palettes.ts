export type PaletteId = 'blue' | 'black'

export interface Palette {
  id: PaletteId
  body: string
  bodyShade: string
  belly: string
  bellyShade: string
  eye: string
  blush: string
  beak: string
  mouth: string
  tongue: string
  foot: string
  hat: string
  hatShade: string
  hatBand: string
  badge: string
  badgeShade: string
  outline: string
  /** 只有黑企鵝有領巾 */
  scarf: string | null
  scarfShade: string
}

const OUTLINE = '#3A2A20'

export const PALETTES: Record<PaletteId, Palette> = {
  blue: {
    id: 'blue',
    body: '#3F7FD6',
    bodyShade: '#2E62B0',
    belly: '#FFFFFF',
    bellyShade: '#E3ECF7',
    eye: '#1E1E2A',
    blush: '#F6A9B5',
    beak: '#F5A524',
    mouth: '#8C2F2F',
    tongue: '#E2574C',
    foot: '#F5A524',
    hat: '#A86B3C',
    hatShade: '#8A5530',
    hatBand: '#6B4226',
    badge: '#E9B44C',
    badgeShade: '#B8862B',
    outline: OUTLINE,
    scarf: null,
    scarfShade: '#A92427',
  },
  black: {
    id: 'black',
    body: '#2B2D3A',
    bodyShade: '#1C1D27',
    belly: '#FFFFFF',
    bellyShade: '#E3ECF7',
    eye: '#1E1E2A',
    blush: '#F6A9B5',
    beak: '#F5A524',
    mouth: '#8C2F2F',
    tongue: '#E2574C',
    foot: '#F5A524',
    hat: '#555868',
    hatShade: '#40424F',
    hatBand: '#23242E',
    badge: '#C9CED6',
    badgeShade: '#8E95A3',
    outline: OUTLINE,
    scarf: '#D9383A',
    scarfShade: '#A92427',
  },
}

export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[]
