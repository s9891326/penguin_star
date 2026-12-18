import type Phaser from 'phaser'

/** 特效用的柔邊貼圖（白色，使用時再染色）。和敵人貼圖一樣以高解析繪製、縮小使用。 */
export const FX = {
  /** 邊緣柔和的實心圓：火花、煙、雪 */
  dot: 'fx-dot',
  /** 由中心往外淡出的光暈 */
  glow: 'fx-glow',
  /** 卡通煙團（底部帶一點陰影） */
  puff: 'fx-puff',
  star: 'fx-star',
  flake: 'fx-flake',
  /** 往外擴散的圈 */
  ring: 'fx-ring',
  /** 彎月形揮擊（朝右） */
  slash: 'fx-slash',
} as const
export type FxKey = (typeof FX)[keyof typeof FX]

/** 每張特效貼圖的邊長（像素） */
export const FX_SIZE = 128

type Ctx = CanvasRenderingContext2D
const C = FX_SIZE / 2

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
}

function radial(ctx: Ctx, stops: [number, number][]) {
  const g = ctx.createRadialGradient(C, C, 0, C, C, C)
  for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, FX_SIZE, FX_SIZE)
}

const DRAW: Record<FxKey, (ctx: Ctx) => void> = {
  [FX.dot]: (ctx) =>
    radial(ctx, [
      [0, 1],
      [0.82, 1],
      [0.96, 0],
    ]),
  [FX.glow]: (ctx) =>
    radial(ctx, [
      [0, 1],
      [0.35, 0.45],
      [1, 0],
    ]),
  [FX.puff]: (ctx) => {
    const blobs = [
      [64, 60, 34],
      [38, 74, 24],
      [90, 74, 24],
      [52, 42, 22],
      [80, 44, 20],
    ]
    ctx.fillStyle = '#c9d6e6'
    for (const [x, y, r] of blobs) {
      circle(ctx, x, y + 5, r)
      ctx.fill()
    }
    ctx.fillStyle = '#ffffff'
    for (const [x, y, r] of blobs) {
      circle(ctx, x, y - 2, r - 1)
      ctx.fill()
    }
  },
  [FX.star]: (ctx) => {
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 26 : 54
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      ctx.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 14
    ctx.strokeStyle = ctx.fillStyle = '#ffffff'
    ctx.stroke()
    ctx.fill()
  },
  [FX.flake]: (ctx) => {
    ctx.translate(C, C)
    ctx.strokeStyle = '#ffffff'
    ctx.lineCap = 'round'
    ctx.lineWidth = 9
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -52)
      ctx.moveTo(-15, -44)
      ctx.lineTo(0, -28)
      ctx.lineTo(15, -44)
      ctx.stroke()
    }
  },
  [FX.ring]: (ctx) =>
    radial(ctx, [
      [0, 0],
      [0.72, 0],
      [0.86, 1],
      [0.94, 1],
      [1, 0],
    ]),
  [FX.slash]: (ctx) => {
    circle(ctx, C - 8, C, 58)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.globalCompositeOperation = 'destination-out'
    circle(ctx, C - 34, C, 62)
    ctx.fill()
  },
}

export function createFxTextures(textures: Phaser.Textures.TextureManager) {
  for (const key of Object.values(FX)) {
    if (textures.exists(key)) continue
    const canvas = document.createElement('canvas')
    canvas.width = FX_SIZE
    canvas.height = FX_SIZE
    DRAW[key](canvas.getContext('2d')!)
    textures.addCanvas(key, canvas)
  }
}
