import type Phaser from 'phaser'
import { ART_SCALE } from './artScale'

/** BOSS 與極光碎片的貼圖 key。 */
export const BOSS_TEX = {
  snowBear: 'boss-snowbear',
  snowball: 'boss-snowball',
  rattlesnake: 'boss-rattlesnake',
  tumbleweed: 'boss-tumbleweed',
  aurora: 'item-aurora-shard',
} as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §9）：由 LevelScene.preload 載入，尺寸必須等於下面 SPECS 的 w×h 乘上 ART_SCALE。
 * 缺圖時 createBossTextures 會用下面的簡單形狀補上同一個 key（TODO: 換成 Gemini 圖）。
 */
export const BOSS_ART: [key: string, path: string][] = [
  [BOSS_TEX.snowBear, 'art/enemies/snow_bear.png'],
  [BOSS_TEX.snowball, 'art/enemies/snowball.png'],
  [BOSS_TEX.rattlesnake, 'art/enemies/rattlesnake.png'],
  [BOSS_TEX.tumbleweed, 'art/enemies/tumbleweed.png'],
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
    // 響尾蛇鏢客（佔位）：盤起來的黃褐色蛇 + 牛仔帽 + 紅領巾 + 尾巴響環，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §13）
    key: BOSS_TEX.rattlesnake,
    w: 80,
    h: 64,
    draw: (ctx) => {
      blob(ctx, 30, 54, 28, 8, '#c9a34a') // 盤起來的身體
      blob(ctx, 30, 44, 22, 9, '#d9b45c')
      blob(ctx, 30, 34, 16, 8, '#c9a34a')
      blob(ctx, 8, 56, 5, 4, '#f2e2b0') // 響環
      blob(ctx, 48, 24, 14, 12, '#d9b45c') // 脖子 + 頭
      blob(ctx, 60, 22, 11, 9, '#d9b45c')
      ctx.fillStyle = '#e2574c'
      ctx.fillRect(44, 32, 14, 5) // 紅領巾
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 2
      ctx.strokeRect(44, 32, 14, 5)
      ctx.fillStyle = '#8a5a3a'
      ctx.fillRect(48, 8, 24, 6) // 帽子
      ctx.fillRect(54, 0, 12, 10)
      ctx.strokeRect(48, 8, 24, 6)
      ctx.strokeRect(54, 0, 12, 10)
      ctx.fillStyle = OUTLINE
      ctx.fillRect(62, 18, 4, 5) // 眼睛
      ctx.fillRect(70, 26, 6, 2) // 嘴
    },
  },
  {
    // 滾草球（佔位）：可以被套住的乾草球
    key: BOSS_TEX.tumbleweed,
    w: 16,
    h: 16,
    draw: (ctx) => {
      blob(ctx, 8, 8, 6.5, 6.5, '#c9a16a')
      ctx.strokeStyle = '#7a5230'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(3, 5)
      ctx.lineTo(13, 11)
      ctx.moveTo(4, 12)
      ctx.lineTo(12, 4)
      ctx.stroke()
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
    canvas.width = w * ART_SCALE
    canvas.height = h * ART_SCALE
    const ctx = canvas.getContext('2d')!
    ctx.scale(ART_SCALE, ART_SCALE)
    draw(ctx)
    textures.addCanvas(key, canvas)
  }
}
