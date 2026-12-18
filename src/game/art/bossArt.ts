import type Phaser from 'phaser'

/** BOSS 與極光碎片的貼圖 key。 */
export const BOSS_TEX = {
  snowBear: 'boss-snowbear',
  snowball: 'boss-snowball',
  aurora: 'item-aurora-shard',
} as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §9）：由 LevelScene.preload 載入，尺寸必須等於下面 SPECS 的 w×h。
 * 缺圖時 createBossTextures 會用下面的簡單形狀補上同一個 key（TODO: 換成 Gemini 圖）。
 */
export const BOSS_ART: [key: string, path: string][] = [
  [BOSS_TEX.snowBear, 'art/enemies/snow_bear.png'],
  [BOSS_TEX.snowball, 'art/enemies/snowball.png'],
  [BOSS_TEX.aurora, 'art/items/aurora_shard.png'],
]

const OUTLINE = '#3a2a20'

type Ctx = CanvasRenderingContext2D

function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = OUTLINE
  ctx.stroke()
}

const SPECS: { key: string; w: number; h: number; draw: (ctx: Ctx) => void }[] = [
  {
    // 滾雪球大熊（佔位）：白色大圓身體 + 頭 + 耳朵 + 壞壞的眼睛，臉朝右
    key: BOSS_TEX.snowBear,
    w: 96,
    h: 80,
    draw: (ctx) => {
      blob(ctx, 40, 46, 34, 30, '#f4fbff') // 身體
      blob(ctx, 62, 30, 20, 18, '#f4fbff') // 頭
      blob(ctx, 52, 14, 6, 6, '#dcebf7') // 耳朵
      blob(ctx, 72, 14, 6, 6, '#dcebf7')
      blob(ctx, 74, 36, 8, 6, '#dcebf7') // 口鼻
      ctx.fillStyle = OUTLINE
      ctx.fillRect(68, 24, 4, 5)
      ctx.fillRect(78, 24, 4, 5)
      ctx.fillRect(80, 33, 5, 4)
      blob(ctx, 26, 70, 11, 8, '#dcebf7') // 腳
      blob(ctx, 56, 70, 11, 8, '#dcebf7')
    },
  },
  {
    // 可以被套住的小雪球（佔位）
    key: BOSS_TEX.snowball,
    w: 16,
    h: 16,
    draw: (ctx) => {
      blob(ctx, 8, 8, 6.5, 6.5, '#f4fbff')
      ctx.fillStyle = OUTLINE
      ctx.fillRect(5, 6, 2, 2)
      ctx.fillRect(10, 6, 2, 2)
    },
  },
  {
    // 極光碎片（佔位）：發光的菱形
    key: BOSS_TEX.aurora,
    w: 24,
    h: 24,
    draw: (ctx) => {
      ctx.beginPath()
      ctx.moveTo(12, 1)
      ctx.lineTo(21, 12)
      ctx.lineTo(12, 23)
      ctx.lineTo(3, 12)
      ctx.closePath()
      ctx.fillStyle = '#9ff0d0'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = OUTLINE
      ctx.stroke()
      ctx.fillStyle = '#e8fff6'
      ctx.fillRect(9, 6, 3, 6)
    },
  },
]

export function createBossTextures(textures: Phaser.Textures.TextureManager) {
  for (const { key, w, h, draw } of SPECS) {
    if (textures.exists(key)) continue
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!)
    textures.addCanvas(key, canvas)
  }
}
