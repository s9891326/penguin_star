import type Phaser from 'phaser'
import { ART_SCALE } from './artScale'

/**
 * W3 極光森林的關卡道具：藤蔓（16×16 可上下無縫重複）、燈籠（16×24）。
 * Gemini 版圖（提示詞見 docs/ART_PROMPTS.md §16）由 LevelScene.preload 載入，尺寸 = 遊戲內尺寸 × ART_SCALE；
 * 缺圖時 createForestTextures 用下面的簡單形狀補上同一個 key（TODO: 換成 Gemini 圖）。
 */
export const W3_ITEM_ART = {
  vine: { key: 'item-vine', path: 'art/items/vine.png' },
  lantern: { key: 'item-lantern', path: 'art/items/lantern.png' },
} as const

const OUTLINE = '#3a2a20'

type Ctx = CanvasRenderingContext2D

const SPECS: { key: string; w: number; h: number; draw: (ctx: Ctx) => void }[] = [
  {
    // 藤蔓（佔位）：一條綠色的藤，左右各有一片葉子，上下接得起來
    key: W3_ITEM_ART.vine.key,
    w: 16,
    h: 16,
    draw: (ctx) => {
      ctx.fillStyle = '#5fae52'
      ctx.fillRect(6, 0, 4, 16)
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(6, 0)
      ctx.lineTo(6, 16)
      ctx.moveTo(10, 0)
      ctx.lineTo(10, 16)
      ctx.stroke()
      for (const [x, y, dir] of [
        [10, 4, 1],
        [6, 11, -1],
      ] as const) {
        ctx.beginPath()
        ctx.ellipse(x + dir * 3, y, 4, 2.2, dir * -0.5, 0, Math.PI * 2)
        ctx.fillStyle = '#8fd67a'
        ctx.fill()
        ctx.stroke()
      }
    },
  },
  {
    // 燈籠（佔位）：黃色提燈 + 提把
    key: W3_ITEM_ART.lantern.key,
    w: 16,
    h: 24,
    draw: (ctx) => {
      ctx.strokeStyle = OUTLINE
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(8, 5, 4, Math.PI, 0)
      ctx.stroke()
      ctx.fillStyle = '#7a5230'
      ctx.fillRect(3, 8, 10, 3)
      ctx.fillRect(3, 20, 10, 3)
      ctx.strokeRect(3, 8, 10, 3)
      ctx.strokeRect(3, 20, 10, 3)
      ctx.fillStyle = '#ffe58a'
      ctx.fillRect(4, 11, 8, 9)
      ctx.strokeRect(4, 11, 8, 9)
    },
  },
]

export function createForestTextures(textures: Phaser.Textures.TextureManager) {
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
