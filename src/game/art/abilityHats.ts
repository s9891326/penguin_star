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

// ── P9 的 6 頂能力帽：簡單幾何形狀的後備造型；實際遊戲用 Gemini 圖 shared_hat_<能力>.png（見 docs/ART_PROMPTS.md §10），缺圖才用這裡的 SVG ──
const crest = (p: Palette, d: string, fill: string, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${p.outline}" stroke-width="1.8" stroke-linejoin="round"/>${extra}`

registerHat('thunder', (p) =>
  abilityHat(
    p,
    { hat: '#F5C842', shade: '#D9A621', band: '#3A3D4D' },
    // 閃電
    crest(p, 'M31 -8L22 6H28L25 13L36 2H30Z', '#FFF06A'),
  ),
)

registerHat('sharpshooter', (p) =>
  abilityHat(
    p,
    { hat: '#C9A16A', shade: '#A98050', band: '#6B4226' },
    // 一根羽毛
    crest(p, 'M29 12C22 6 24 -4 33 -9C35 -2 36 6 29 12Z', '#E2574C'),
  ),
)

registerHat('whirlwind', (p) =>
  abilityHat(
    p,
    { hat: '#7FD6C2', shade: '#55B5A0', band: '#E8FFF8' },
    // 竹蜻蜓
    crest(p, 'M27 12V2H31V12Z', '#E8FFF8') +
      crest(p, 'M29 3C20 3 14 -1 14 -4C20 -6 27 -3 29 3Z', '#FFFFFF') +
      crest(p, 'M29 3C38 3 44 7 44 10C38 12 31 9 29 3Z', '#FFFFFF'),
  ),
)

registerHat('hardhat', (p) =>
  abilityHat(
    p,
    { hat: '#F2B632', shade: '#D18E1A', band: '#F7F7F7' },
    // 安全帽頂的稜線
    crest(p, 'M21 12C21 2 25 -3 29 -3C33 -3 37 2 37 12Z', '#F7C94F'),
  ),
)

registerHat('bomb', (p) =>
  abilityHat(
    p,
    { hat: '#4A4D5E', shade: '#33364A', band: '#E2574C' },
    // 小炸彈 + 火星
    `<circle cx="29" cy="4" r="8" fill="#2A2C38" stroke="${p.outline}" stroke-width="1.8"/>` +
      crest(p, 'M29 -4L33 -9', 'none') +
      `<circle cx="34" cy="-10" r="3" fill="#FFB02E" stroke="${p.outline}" stroke-width="1.4"/>`,
  ),
)

registerHat('umbrella', (p) =>
  abilityHat(
    p,
    { hat: '#4F8FD6', shade: '#3A6FB0', band: '#FFFFFF' },
    // 小雨傘
    crest(p, 'M17 8C17 -6 41 -6 41 8C37 5 33 5 29 8C25 5 21 5 17 8Z', '#E2574C') +
      `<path d="M29 -4V12" stroke="${p.outline}" stroke-width="1.8" fill="none"/>`,
  ),
)
