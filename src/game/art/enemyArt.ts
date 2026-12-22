import type Phaser from 'phaser'
import { ART_SCALE } from './artScale'

/** 程式繪製的敵人與收集品貼圖（canvas 2D，圓潤 + 深棕描邊，和企鵝同風格）。 */
export const ENEMY_TEX = {
  seal: 'enemy-seal',
  jumpFish: 'enemy-jumpfish',
  fireChick: 'enemy-firechick',
  snowSprite: 'enemy-snowsprite',
  // P9：能力來源敵人（提示詞見 docs/ART_PROMPTS.md §11）
  electricEel: 'enemy-electriceel',
  cactusGunner: 'enemy-cactusgunner',
  whirlBat: 'enemy-whirlbat',
  beaverForeman: 'enemy-beaverforeman',
  bombCrab: 'enemy-bombcrab',
  umbrellaJelly: 'enemy-umbrellajelly',
  // P10：W2 新敵人（提示詞見 docs/ART_PROMPTS.md §13）
  vulture: 'enemy-vulture',
  // P10：W3 新敵人（提示詞見 docs/ART_PROMPTS.md §15）
  spikyCaterpillar: 'enemy-spikycaterpillar',
  // P10：W4 新敵人（提示詞見 docs/ART_PROMPTS.md §17）
  spikyUrchin: 'enemy-spikyurchin',
  // P10：W5 新敵人（提示詞見 docs/ART_PROMPTS.md §19）
  clockGull: 'enemy-clockgull',
  gearSoldier: 'enemy-gearsoldier',
} as const
export const ITEM_TEX = { star: 'item-star', fish: 'item-fish' } as const

/**
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §8）：由 LevelScene.preload 載入，尺寸必須等於下面 SPECS 的 w×h 乘上 ART_SCALE。
 * 缺圖時 createEnemyTextures 會用程式繪製版補上同一個 key。
 */
export const ENEMY_ART: [key: string, path: string][] = [
  [ENEMY_TEX.seal, 'art/enemies/seal.png'],
  [ENEMY_TEX.jumpFish, 'art/enemies/jumpfish.png'],
  [ENEMY_TEX.fireChick, 'art/enemies/firechick.png'],
  [ENEMY_TEX.snowSprite, 'art/enemies/snowsprite.png'],
  [ENEMY_TEX.electricEel, 'art/enemies/electriceel.png'],
  [ENEMY_TEX.cactusGunner, 'art/enemies/cactusgunner.png'],
  [ENEMY_TEX.whirlBat, 'art/enemies/whirlbat.png'],
  [ENEMY_TEX.beaverForeman, 'art/enemies/beaverforeman.png'],
  [ENEMY_TEX.bombCrab, 'art/enemies/bombcrab.png'],
  [ENEMY_TEX.umbrellaJelly, 'art/enemies/umbrellajelly.png'],
  [ENEMY_TEX.vulture, 'art/enemies/vulture.png'],
  [ENEMY_TEX.spikyCaterpillar, 'art/enemies/spikycaterpillar.png'],
  [ENEMY_TEX.spikyUrchin, 'art/enemies/spikyurchin.png'],
  [ENEMY_TEX.clockGull, 'art/enemies/clockgull.png'],
  [ENEMY_TEX.gearSoldier, 'art/enemies/gearsoldier.png'],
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
  // ── P9 能力來源敵人：簡單形狀補位。TODO: 換成 Gemini 圖（§11）──
  {
    // 電電鰻：藍色長條身體 + 黃色閃電，臉朝右
    key: ENEMY_TEX.electricEel,
    w: 32,
    h: 20,
    draw: (ctx) => {
      blob(ctx, 15, 12, 14, 7, '#4f8fd6')
      blob(ctx, 17, 15, 9, 3.5, '#bfe3f7')
      poly(
        ctx,
        [
          [13, 0],
          [8, 8],
          [13, 8],
          [11, 12],
          [18, 5],
          [14, 5],
        ],
        '#ffe45c',
      )
      dot(ctx, 25, 10, 1.6)
    },
  },
  {
    // 仙人掌槍手：綠色仙人掌 + 牛仔帽，臉朝右
    key: ENEMY_TEX.cactusGunner,
    w: 28,
    h: 32,
    draw: (ctx) => {
      blob(ctx, 5, 18, 3.5, 6, '#5fb36b')
      blob(ctx, 23, 15, 3.5, 6, '#5fb36b')
      blob(ctx, 14, 20, 8, 11, '#6fc57a')
      poly(
        ctx,
        [
          [3, 10],
          [25, 10],
          [20, 6],
          [8, 6],
        ],
        '#c9a16a',
      )
      dot(ctx, 17, 17, 1.6)
      dot(ctx, 11, 17, 1.6)
    },
  },
  {
    // 禿鷹（佔位）：棕色圓身體 + 光頭 + 勾嘴 + 翅膀，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §13）
    key: ENEMY_TEX.vulture,
    w: 30,
    h: 24,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [6, 12],
          [0, 3],
          [14, 8],
          [18, 12],
        ],
        '#7a5230',
      )
      blob(ctx, 14, 15, 9, 6, '#8b5e3c')
      blob(ctx, 22, 9, 5, 5, '#e8c9a0')
      poly(
        ctx,
        [
          [26, 8],
          [30, 11],
          [26, 12],
        ],
        '#f2b84b',
      )
      dot(ctx, 23, 8, 1.4)
    },
  },
  {
    // 刺刺毛蟲（佔位）：綠色一節一節的毛蟲，背上一排紅刺，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §15）
    key: ENEMY_TEX.spikyCaterpillar,
    w: 30,
    h: 18,
    draw: (ctx) => {
      blob(ctx, 6, 12, 5, 5, '#7cc56a')
      blob(ctx, 13, 11, 6, 6, '#8fd67a')
      blob(ctx, 20, 11, 6, 6, '#7cc56a')
      blob(ctx, 25, 10, 5, 5.5, '#8fd67a')
      for (const x of [8, 14, 20])
        poly(
          ctx,
          [
            [x - 2, 6],
            [x, 0],
            [x + 2, 6],
          ],
          '#e2574c',
        )
      dot(ctx, 27, 9, 1.4)
    },
  },
  {
    // 刺刺海膽（佔位）：紫色圓身體 + 一圈尖刺，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §17）
    key: ENEMY_TEX.spikyUrchin,
    w: 22,
    h: 20,
    draw: (ctx) => {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI
        const cx = 11 + Math.cos(a) * 6
        const cy = 12 + Math.sin(a) * 6
        poly(
          ctx,
          [
            [cx + Math.cos(a - 0.3) * 1.5, cy + Math.sin(a - 0.3) * 1.5],
            [11 + Math.cos(a) * 11, 12 + Math.sin(a) * 11],
            [cx + Math.cos(a + 0.3) * 1.5, cy + Math.sin(a + 0.3) * 1.5],
          ],
          '#e2574c',
        )
      }
      blob(ctx, 11, 14, 8, 6, '#8b6fc0')
      dot(ctx, 14, 12, 1.4)
    },
  },
  {
    // 發條海鷗（佔位）：銅色的圓身體 + 白色翅膀 + 背後的發條鑰匙，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §19）
    key: ENEMY_TEX.clockGull,
    w: 26,
    h: 18,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [8, 8],
          [1, 1],
          [4, 11],
          [10, 12],
        ],
        '#f4f7fb',
      )
      blob(ctx, 13, 11, 8, 6, '#d9a05b')
      blob(ctx, 20, 8, 4.5, 4.5, '#f4f7fb')
      poly(
        ctx,
        [
          [23, 8],
          [27, 9],
          [23, 11],
        ],
        '#f2b84b',
      )
      dot(ctx, 21, 7, 1.2)
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(10, 6)
      ctx.lineTo(10, 2)
      ctx.stroke()
      blob(ctx, 10, 2, 2.5, 2, '#f2d27a')
    },
  },
  {
    // 齒輪兵（佔位）：灰藍色鐵身體 + 頭頂的齒輪 + 一隻眼睛，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §19）
    key: ENEMY_TEX.gearSoldier,
    w: 22,
    h: 26,
    draw: (ctx) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        poly(
          ctx,
          [
            [11 + Math.cos(a - 0.2) * 7, 8 + Math.sin(a - 0.2) * 7],
            [11 + Math.cos(a) * 10, 8 + Math.sin(a) * 10],
            [11 + Math.cos(a + 0.2) * 7, 8 + Math.sin(a + 0.2) * 7],
          ],
          '#d9a05b',
        )
      }
      blob(ctx, 11, 8, 7, 7, '#d9a05b')
      blob(ctx, 11, 19, 8, 6, '#7d8ba8')
      blob(ctx, 6, 24, 3.5, 2, '#5d6a86')
      blob(ctx, 16, 24, 3.5, 2, '#5d6a86')
      blob(ctx, 14, 8, 2.8, 2.8, '#ffffff')
      dot(ctx, 15, 8, 1.2)
    },
  },
  {
    // 旋風蝙蝠：紫灰色圓身體 + 兩片翅膀
    key: ENEMY_TEX.whirlBat,
    w: 28,
    h: 24,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [8, 12],
          [0, 4],
          [2, 16],
          [8, 18],
        ],
        '#8b7fb8',
      )
      poly(
        ctx,
        [
          [20, 12],
          [28, 4],
          [26, 16],
          [20, 18],
        ],
        '#8b7fb8',
      )
      blob(ctx, 14, 14, 8, 8, '#a99bd6')
      dot(ctx, 11, 12, 1.6)
      dot(ctx, 17, 12, 1.6)
    },
  },
  {
    // 海狸工頭：棕色海狸 + 黃色安全帽，臉朝右
    key: ENEMY_TEX.beaverForeman,
    w: 32,
    h: 30,
    draw: (ctx) => {
      poly(
        ctx,
        [
          [6, 24],
          [0, 28],
          [8, 29],
        ],
        '#7a5230',
      )
      blob(ctx, 15, 19, 11, 10, '#a86b3c')
      blob(ctx, 16, 23, 7, 5, '#e8c9a0')
      blob(ctx, 17, 8, 9, 6, '#f2b632')
      dot(ctx, 22, 15, 1.6)
      poly(
        ctx,
        [
          [24, 18],
          [28, 18],
          [28, 23],
          [24, 23],
        ],
        '#ffffff',
      )
    },
  },
  {
    // 炸彈螃蟹：紅色螃蟹，背著一顆小炸彈
    key: ENEMY_TEX.bombCrab,
    w: 32,
    h: 22,
    draw: (ctx) => {
      blob(ctx, 5, 8, 4.5, 4.5, '#e2574c')
      blob(ctx, 27, 8, 4.5, 4.5, '#e2574c')
      blob(ctx, 16, 15, 11, 6.5, '#f2705f')
      blob(ctx, 16, 5, 5, 5, '#3a3d4d')
      dot(ctx, 12, 14, 1.6)
      dot(ctx, 20, 14, 1.6)
    },
  },
  {
    // 傘傘水母：藍色傘狀身體 + 觸手
    key: ENEMY_TEX.umbrellaJelly,
    w: 26,
    h: 30,
    draw: (ctx) => {
      ctx.beginPath()
      ctx.moveTo(2, 15)
      ctx.quadraticCurveTo(13, -6, 24, 15)
      ctx.closePath()
      ctx.fillStyle = '#7fc4ee'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = OUTLINE
      ctx.stroke()
      for (const x of [6, 13, 20]) {
        ctx.beginPath()
        ctx.moveTo(x, 15)
        ctx.lineTo(x + 1, 28)
        ctx.stroke()
      }
      dot(ctx, 9, 12, 1.5)
      dot(ctx, 17, 12, 1.5)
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
    canvas.width = w * ART_SCALE
    canvas.height = h * ART_SCALE
    const ctx = canvas.getContext('2d')!
    ctx.scale(ART_SCALE, ART_SCALE)
    draw(ctx)
    textures.addCanvas(key, canvas)
  }
}
