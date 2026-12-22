import type Phaser from 'phaser'
import { ART_SCALE } from './artScale'

/** BOSS 與極光碎片的貼圖 key。 */
export const BOSS_TEX = {
  snowBear: 'boss-snowbear',
  snowball: 'boss-snowball',
  rattlesnake: 'boss-rattlesnake',
  tumbleweed: 'boss-tumbleweed',
  owlMagician: 'boss-owlmagician',
  magicOrb: 'boss-magicorb',
  anglerKing: 'boss-anglerking',
  pufferOrb: 'boss-pufferorb',
  mechanicalCuckoo: 'boss-mechanicalcuckoo',
  cogOrb: 'boss-cogorb',
  aurora: 'item-aurora-shard',
  darkBadge: 'item-dark-badge',
  baronTusk: 'boss-barontusk',
  anchor: 'boss-anchor',
  pirate: 'boss-pirate',
  mistSpirit: 'boss-mistspirit',
  fogOrb: 'boss-fogorb',
  tentacle: 'boss-tentacle',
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
  [BOSS_TEX.owlMagician, 'art/enemies/owl_magician.png'],
  [BOSS_TEX.magicOrb, 'art/enemies/magic_orb.png'],
  [BOSS_TEX.anglerKing, 'art/enemies/angler_king.png'],
  [BOSS_TEX.pufferOrb, 'art/enemies/puffer_orb.png'],
  [BOSS_TEX.mechanicalCuckoo, 'art/enemies/mechanical_cuckoo.png'],
  [BOSS_TEX.cogOrb, 'art/enemies/cog_orb.png'],
  [BOSS_TEX.aurora, 'art/items/aurora_shard.png'],
  [BOSS_TEX.darkBadge, 'art/items/dark_badge.png'],
  [BOSS_TEX.baronTusk, 'art/enemies/baron_tusk.png'],
  [BOSS_TEX.anchor, 'art/enemies/anchor.png'],
  [BOSS_TEX.pirate, 'art/enemies/pirate.png'],
  [BOSS_TEX.mistSpirit, 'art/enemies/mist_spirit.png'],
  [BOSS_TEX.fogOrb, 'art/enemies/fog_orb.png'],
  [BOSS_TEX.tentacle, 'art/enemies/tentacle.png'],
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
    // 貓頭鷹魔術師（佔位）：紫色圓胖貓頭鷹 + 高禮帽 + 黃色大眼睛，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §15）
    key: BOSS_TEX.owlMagician,
    w: 64,
    h: 72,
    draw: (ctx) => {
      blob(ctx, 30, 46, 22, 22, '#8b6fc0') // 身體
      blob(ctx, 34, 52, 13, 14, '#e8dcf5') // 肚子
      blob(ctx, 12, 46, 8, 14, '#6f55a8') // 翅膀
      blob(ctx, 34, 28, 19, 15, '#8b6fc0') // 頭
      ctx.fillStyle = '#2f2350'
      ctx.fillRect(22, 2, 22, 16) // 禮帽
      ctx.fillRect(16, 16, 34, 5)
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 3
      ctx.strokeRect(22, 2, 22, 16)
      ctx.strokeRect(16, 16, 34, 5)
      blob(ctx, 28, 28, 6, 6, '#fff3b0') // 眼睛
      blob(ctx, 42, 28, 6, 6, '#fff3b0')
      ctx.fillStyle = OUTLINE
      ctx.fillRect(30, 26, 3, 5)
      ctx.fillRect(44, 26, 3, 5)
      ctx.fillStyle = '#f2b84b'
      ctx.beginPath()
      ctx.moveTo(52, 30)
      ctx.lineTo(60, 34)
      ctx.lineTo(52, 38)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      blob(ctx, 24, 68, 6, 4, '#f2b84b') // 腳
      blob(ctx, 38, 68, 6, 4, '#f2b84b')
    },
  },
  {
    // 魔法球（佔位）：可以被套住的紫色發光球
    key: BOSS_TEX.magicOrb,
    w: 16,
    h: 16,
    draw: (ctx) => {
      blob(ctx, 8, 8, 6.5, 6.5, '#c9a9f5')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(5, 4, 3, 3)
      ctx.fillStyle = OUTLINE
      ctx.fillRect(5, 8, 2, 2)
      ctx.fillRect(10, 8, 2, 2)
    },
  },
  {
    // 鮟鱇燈籠王（佔位）：深藍大圓魚身 + 大嘴巴與尖牙 + 頭上垂下的發光燈籠，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §17）
    key: BOSS_TEX.anglerKing,
    w: 72,
    h: 64,
    draw: (ctx) => {
      blob(ctx, 34, 42, 30, 20, '#3f5a9a') // 身體
      blob(ctx, 14, 44, 10, 14, '#2f4580') // 尾巴
      blob(ctx, 40, 52, 18, 8, '#8fb4e8') // 肚子
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 3
      ctx.beginPath() // 釣竿
      ctx.moveTo(44, 24)
      ctx.quadraticCurveTo(52, 2, 64, 8)
      ctx.stroke()
      blob(ctx, 64, 10, 6, 6, '#ffe58a') // 燈籠
      blob(ctx, 50, 36, 6, 6, '#fff3b0') // 眼睛
      ctx.fillStyle = OUTLINE
      ctx.fillRect(52, 33, 3, 6)
      ctx.fillStyle = '#1b2448'
      ctx.fillRect(48, 46, 22, 8) // 嘴
      ctx.fillStyle = '#ffffff'
      for (const x of [50, 56, 62]) {
        ctx.beginPath()
        ctx.moveTo(x, 46)
        ctx.lineTo(x + 3, 46)
        ctx.lineTo(x + 1.5, 51)
        ctx.closePath()
        ctx.fill()
      }
    },
  },
  {
    // 河豚球（佔位）：可以被套住的圓圓小河豚
    key: BOSS_TEX.pufferOrb,
    w: 16,
    h: 16,
    draw: (ctx) => {
      blob(ctx, 8, 8, 6.5, 6.5, '#ffd27a')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(5, 4, 3, 3)
      ctx.fillStyle = OUTLINE
      ctx.fillRect(9, 7, 2, 2)
      ctx.fillRect(7, 11, 4, 1)
    },
  },
  {
    // 機械布穀鳥（佔位）：木頭色的鐘屋 + 鳥身 + 尖嘴 + 背後的齒輪翅膀，臉朝右
    // TODO: 換成 Gemini 圖（docs/ART_PROMPTS.md §20）
    key: BOSS_TEX.mechanicalCuckoo,
    w: 72,
    h: 64,
    draw: (ctx) => {
      blob(ctx, 20, 34, 16, 12, '#c9a35a') // 後面的齒輪翅膀
      blob(ctx, 20, 34, 7, 7, '#7d8ba8')
      blob(ctx, 36, 40, 22, 18, '#e2574c') // 身體
      blob(ctx, 40, 48, 14, 8, '#ffd9a0') // 肚子
      blob(ctx, 52, 24, 13, 12, '#e2574c') // 頭
      ctx.fillStyle = '#f2b84b' // 嘴
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(62, 20)
      ctx.lineTo(72, 26)
      ctx.lineTo(62, 31)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      blob(ctx, 55, 20, 4.5, 4.5, '#ffffff') // 眼睛
      ctx.fillStyle = OUTLINE
      ctx.fillRect(56, 18, 3, 5)
      blob(ctx, 46, 8, 5, 4, '#c9a35a') // 頭頂的小齒輪
      blob(ctx, 30, 58, 5, 3, '#f2b84b') // 腳
      blob(ctx, 44, 58, 5, 3, '#f2b84b')
    },
  },
  {
    // 齒輪球（佔位）：可以被套住的黃銅小齒輪
    key: BOSS_TEX.cogOrb,
    w: 16,
    h: 16,
    draw: (ctx) => {
      ctx.fillStyle = '#d9a05b'
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 2
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        ctx.save()
        ctx.translate(8 + Math.cos(a) * 6.5, 8 + Math.sin(a) * 6.5)
        ctx.rotate(a)
        ctx.fillRect(-1.5, -1.5, 3, 3)
        ctx.strokeRect(-1.5, -1.5, 3, 3)
        ctx.restore()
      }
      blob(ctx, 8, 8, 5.5, 5.5, '#d9a05b')
      blob(ctx, 8, 8, 2, 2, '#7d8ba8')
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
