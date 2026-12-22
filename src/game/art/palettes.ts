export const PALETTE_IDS = ['blue', 'black'] as const
export type PaletteId = (typeof PALETTE_IDS)[number]
