import type Phaser from 'phaser'

/** 程式繪製的敵人與收集品貼圖（canvas 2D，圓潤 + 深棕描邊，和企鵝同風格）。 */
export const ENEMY_TEX = {
  seal: 'enemy-seal',
  jumpFish: 'enemy-jumpfish',
  fireChick: 'enemy-firechick',
  snowSprite: 'enemy-snowsprite',
} as const
export const ITEM_TEX = { star: 'item-star', fish: 'item-fish' } as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §8）：由 LevelScene.preload 載入，尺寸必須等於下面 SPECS 的 w×h。
 * 缺圖時 createEnemyTextures 會用程式繪製版補上同一個 key。
 */
export const ENEMY_ART: [key: string, path: string][] = [
  [ENEMY_TEX.seal, 'art/enemies/seal.png'],
  [ENEMY_TEX.jumpFish, 'art/enemies/jumpfish.png'],
  [ENEMY_TEX.fireChick, 'art/enemies/firechick.png'],
  [ENEMY_TEX.snowSprite, 'art/enemies/snowsprite.png'],
  [ITEM_TEX.star, 'art/items/star.png'],
  [ITEM_TEX.fish, 'art/items/fish.png'],
]

const OUTLINE = '#3a2a20'

type Ctx = CanvasRenderingContext2D

function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = OUTLINE
  ctx.stroke()
}

function poly(ctx: Ctx, pts: [number, number][], fill: string) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.strokeStyle = OUTLINE
  ctx.stroke()
}

const dot = (ctx: Ctx, x: number, y: number, r: number, fill = OUTLINE) => {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

interface Spec {
  key: string
  w: number
  h: number
  draw: (ctx: Ctx) => void
}

const SPECS: Spec[] = [
  {
    // 海豹寶寶：灰藍色圓滾滾，臉朝右
    key: ENEMY_TEX.seal,
    w: 32,
    h: 24,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [4, 14],
          [0, 8],
          [8, 11],
        ],
        '#8c9bb0',
      ) // 尾鰭
      blob(ctx, 16, 14, 14, 9, '#aab7c9')
      blob(ctx, 19, 17, 9, 5, '#e8eef6') // 肚子
      blob(ctx, 24, 6, 5, 3, '#8c9bb0') // 前鰭
      dot(ctx, 24, 11, 1.6)
      dot(ctx, 29, 14, 1.8) // 鼻
      dot(ctx, 21, 14, 1.2, '#f5a0a8') // 腮紅
    },
  },
  {
    // 跳跳魚：頭朝上的橘色小魚
    key: ENEMY_TEX.jumpFish,
    w: 16,
    h: 26,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [8, 18],
          [2, 25],
          [14, 25],
        ],
        '#ff9f43',
      ) // 尾
      blob(ctx, 8, 11, 6, 10, '#ff7a3d')
      blob(ctx, 8, 14, 3.5, 6, '#ffd7a8') // 肚子
      dot(ctx, 5.5, 6, 1.6)
      dot(ctx, 10.5, 6, 1.6)
    },
  },
  {
    // 火苗雞：紅橘色圓雞，頭頂一撮火苗，臉朝右
    key: ENEMY_TEX.fireChick,
    w: 28,
    h: 28,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [8, 9],
          [10, 1],
          [14, 7],
          [17, 0],
          [20, 9],
        ],
        '#ffb02e',
      ) // 火苗
      blob(ctx, 14, 18, 11, 9, '#f2704a')
      blob(ctx, 14, 21, 7, 4, '#ffd36b') // 肚子
      poly(
        ctx,
        [
          [22, 15],
          [28, 17],
          [22, 19],
        ],
        '#ffe45c',
      ) // 嘴
      dot(ctx, 19, 14, 1.8)
    },
  },
  {
    // 雪球精靈：白色雪球 + 淺藍陰影
    key: ENEMY_TEX.snowSprite,
    w: 28,
    h: 28,
    draw: (ctx) => {
      blob(ctx, 14, 15, 12, 12, '#f4fbff')
      ctx.beginPath()
      ctx.arc(14, 15, 10, 0.2 * Math.PI, 0.9 * Math.PI)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#bfe3f7'
      ctx.stroke()
      dot(ctx, 10, 12, 1.8)
      dot(ctx, 18, 12, 1.8)
      blob(ctx, 14, 17, 2.5, 1.6, '#8fd3f4')
      dot(ctx, 7, 17, 1.4, '#f5a0a8')
      dot(ctx, 21, 17, 1.4, '#f5a0a8')
    },
  },
  {
    key: ITEM_TEX.star,
    w: 16,
    h: 16,
    draw: (ctx) => {
      const pts: [number, number][] = []
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 3.4 : 7
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        pts.push([8 + Math.cos(a) * r, 8.5 + Math.sin(a) * r])
      }
      poly(ctx, pts, '#ffd96b')
    },
  },
  {
    // 魚乾
    key: ITEM_TEX.fish,
    w: 22,
    h: 14,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [14, 7],
          [21, 2],
          [21, 12],
        ],
        '#d9a066',
      ) // 尾
      blob(ctx, 8, 7, 7, 4.5, '#e8b87a')
      ctx.beginPath()
      ctx.moveTo(6, 3.5)
      ctx.lineTo(6, 10.5)
      ctx.moveTo(10, 3.5)
      ctx.lineTo(10, 10.5)
      ctx.lineWidth = 1
      ctx.strokeStyle = '#a8703c'
      ctx.stroke()
      dot(ctx, 3.5, 6, 1)
    },
  },
]

export function createEnemyTextures(textures: Phaser.Textures.TextureManager) {
  for (const { key, w, h, draw } of SPECS) {
    if (textures.exists(key)) continue
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!)
    textures.addCanvas(key, canvas)
  }
}
