import type Phaser from 'phaser'

/** 程式繪製的簡易圖塊（16px）。P5 會把同一組輸出成 tileset PNG 給 Tiled 使用。 */
export const TILE_SIZE = 16
export const TILESET_KEY = 'tiles'

export const TILE = {
  snowTop: 0,
  snow: 1,
  iceTop: 2,
  ice: 3,
  wood: 4,
  water: 5,
  waterTop: 6,
  slopeUp: 7,
  slopeDown: 8,
} as const

const SNOW = '#dcebf7'
const SNOW_DARK = '#c3d9ee'
const SNOW_EDGE = '#9bb8d3'
const WHITE = '#ffffff'

type Ctx = CanvasRenderingContext2D
type Draw = (ctx: Ctx) => void

function triangle(ctx: Ctx, up: boolean) {
  ctx.beginPath()
  if (up) {
    ctx.moveTo(0, 16)
    ctx.lineTo(16, 16)
    ctx.lineTo(16, 0)
  } else {
    ctx.moveTo(0, 0)
    ctx.lineTo(0, 16)
    ctx.lineTo(16, 16)
  }
  ctx.closePath()
}

function slope(ctx: Ctx, up: boolean) {
  triangle(ctx, up)
  ctx.fillStyle = SNOW
  ctx.fill()
  ctx.save()
  triangle(ctx, up)
  ctx.clip()
  ctx.strokeStyle = WHITE
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(up ? 0 : 16, 16)
  ctx.lineTo(up ? 16 : 0, 0)
  ctx.stroke()
  ctx.restore()
}

const speckles = (ctx: Ctx, color: string, pts: [number, number][]) => {
  ctx.fillStyle = color
  for (const [x, y] of pts) ctx.fillRect(x, y, 2, 1)
}

const DRAWERS: Record<keyof typeof TILE, Draw> = {
  snowTop: (ctx) => {
    ctx.fillStyle = SNOW
    ctx.fillRect(0, 0, 16, 16)
    ctx.fillStyle = WHITE
    ctx.fillRect(0, 0, 16, 5)
    ctx.fillStyle = SNOW_EDGE
    ctx.fillRect(0, 5, 16, 1)
    speckles(ctx, SNOW_DARK, [
      [3, 10],
      [11, 12],
      [7, 14],
    ])
  },
  snow: (ctx) => {
    ctx.fillStyle = SNOW
    ctx.fillRect(0, 0, 16, 16)
    speckles(ctx, SNOW_DARK, [
      [2, 3],
      [10, 6],
      [5, 11],
      [12, 13],
    ])
  },
  iceTop: (ctx) => {
    ctx.fillStyle = '#9fd8f5'
    ctx.fillRect(0, 0, 16, 16)
    ctx.fillStyle = '#d8f4ff'
    ctx.fillRect(0, 0, 16, 4)
    ctx.fillStyle = WHITE
    ctx.fillRect(3, 1, 4, 1)
    ctx.fillRect(10, 2, 3, 1)
  },
  ice: (ctx) => {
    ctx.fillStyle = '#8ccdee'
    ctx.fillRect(0, 0, 16, 16)
    speckles(ctx, '#b9e6fa', [
      [2, 4],
      [9, 8],
      [4, 12],
    ])
  },
  wood: (ctx) => {
    ctx.fillStyle = '#a86b3c'
    ctx.fillRect(0, 0, 16, 8)
    ctx.fillStyle = '#6b4226'
    ctx.fillRect(0, 7, 16, 1)
    ctx.fillRect(7, 0, 1, 7)
    ctx.fillStyle = '#c98a55'
    ctx.fillRect(0, 0, 16, 1)
  },
  water: (ctx) => {
    ctx.fillStyle = 'rgba(63,140,214,0.5)'
    ctx.fillRect(0, 0, 16, 16)
  },
  waterTop: (ctx) => {
    ctx.fillStyle = 'rgba(63,140,214,0.5)'
    ctx.fillRect(0, 0, 16, 16)
    ctx.fillStyle = 'rgba(200,236,255,0.85)'
    ctx.fillRect(0, 0, 16, 2)
  },
  slopeUp: (ctx) => slope(ctx, true),
  slopeDown: (ctx) => slope(ctx, false),
}

/** 把所有圖塊橫排畫進一張 canvas 貼圖；已存在就略過。 */
export function createTilesetTexture(textures: Phaser.Textures.TextureManager) {
  if (textures.exists(TILESET_KEY)) return
  const names = Object.keys(TILE) as (keyof typeof TILE)[]
  const canvas = document.createElement('canvas')
  canvas.width = TILE_SIZE * names.length
  canvas.height = TILE_SIZE
  const ctx = canvas.getContext('2d')!
  for (const name of names) {
    ctx.save()
    ctx.translate(TILE[name] * TILE_SIZE, 0)
    DRAWERS[name](ctx)
    ctx.restore()
  }
  textures.addCanvas(TILESET_KEY, canvas)
}
