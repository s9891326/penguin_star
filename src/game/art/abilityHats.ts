import { BRIM_D, CROWN_D, registerHat, shaded, svg, SW } from './penguinParts'
import type { PartArt } from './penguinParts'
import type { Palette } from './palettes'

/**
 * 能力帽造型（P3：火焰帽、冰晶帽）。和牛仔帽同樣的帽沿 / 帽頂，換色並加上頂飾；
 * 盒子比牛仔帽高 12，內容整體下移 12，讓 pivot 仍對齊帽沿底部。能力帽兩個角色共用同一種配色。
 */
const TOP = 12

interface HatColors {
  hat: string
  shade: string
  band: string
}

function abilityHat(p: Palette, c: HatColors, crest: string): PartArt {
  return {
    svg: svg(
      58,
      34 + TOP,
      `<g transform="translate(0 ${TOP})">${crest}` +
        shaded(BRIM_D, c.hat, c.shade, -1.5, -1.5) +
        `<path d="${BRIM_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>` +
        shaded(CROWN_D, c.hat, c.shade, -2.5, -1.5) +
        `<path d="${CROWN_D}" fill="none" stroke="${p.outline}" stroke-width="${SW}"/>` +
        `<path d="M16.3 19Q29 22 41.7 19L41 24.3Q29 27 17 24.3Z" fill="${c.band}" stroke="${p.outline}" stroke-width="1.6"/></g>`,
    ),
    w: 58,
    h: 34 + TOP,
    pivotX: 29,
    pivotY: 24 + TOP,
  }
}

registerHat('fire', (p) =>
  abilityHat(
    p,
    { hat: '#E8552F', shade: '#C13F1E', band: '#FFD25A' },
    // 頂上一團火苗（畫在帽頂後面，只露出上半）
    `<path d="M29 -9C33 -4 38 -1 36.5 5C35.5 9 32.5 11 29 11C25.5 11 22.5 9 21.5 5C20 -1 25 -4 29 -9Z" fill="#FFB02E" stroke="${p.outline}" stroke-width="1.8"/>` +
      `<path d="M29 -2C31.5 1 33 3 32 6C31.3 8 30.2 9 29 9C27.8 9 26.7 8 26 6C25 3 26.5 1 29 -2Z" fill="#FFE45C"/>`,
  ),
)

registerHat('ice', (p) =>
  abilityHat(
    p,
    { hat: '#8CCDEE', shade: '#5FA9D6', band: '#E8F8FF' },
    // 三根冰晶
    `<path d="M20 12L23.5 -3L27 12Z" fill="#D8F4FF" stroke="${p.outline}" stroke-width="1.6"/>` +
      `<path d="M31 12L35 -7L39 12Z" fill="#D8F4FF" stroke="${p.outline}" stroke-width="1.6"/>` +
      `<path d="M26 12L29.5 0L33 12Z" fill="#FFFFFF" stroke="${p.outline}" stroke-width="1.6"/>`,
  ),
)
