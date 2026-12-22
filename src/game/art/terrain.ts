import type Phaser from 'phaser'
import { RENDER_SCALE } from '../view'
import { TILE, TILE_SIZE as T } from './tiles'

/**
 * 高解析地形：把整張地圖的地面、冰面、木平台畫成連續的大圖（圓角、雪蓋、越深越暗），看不到一格一格的接縫。
 * 碰撞仍然只看 Tiled 圖層（levels/tiled.ts），這裡只負責外觀。
 */

interface Theme {
  top: string
  topShade: string
  body: string
  deep: string
  patch: string
  patchLight: string
  line: string
  iceTop: string
  ice: string
  iceDeep: string
}

const THEMES: Record<string, Theme> = {
  snow: {
    top: '#ffffff',
    topShade: '#cfe2f7',
    body: '#8fb4e0',
    deep: '28,48,104',
    patch: '#7ba2d4',
    patchLight: '#a9c8ec',
    line: '#2f4a7d',
    iceTop: '#e6fbff',
    ice: '#7fd8f7',
    iceDeep: '#3f9fdc',
  },
  desert: {
    top: '#ffe2a0',
    topShade: '#eebb6a',
    body: '#d08a4e',
    deep: '84,32,26',
    patch: '#bb7440',
    patchLight: '#e3a567',
    line: '#6b3524',
    iceTop: '#f0a67e',
    ice: '#c46a4c',
    iceDeep: '#8f4436',
  },
  coral: {
    top: '#ff9fb5',
    topShade: '#e0708f',
    body: '#5d6fa8',
    deep: '20,28,60',
    patch: '#4c5c92',
    patchLight: '#7d8ec6',
    line: '#2c2a52',
    iceTop: '#e4f6ff',
    ice: '#9fd4ee',
    iceDeep: '#5c9cc0',
  },
  clock: {
    top: '#ffd98a',
    topShade: '#e0a85a',
    body: '#8a7fb8',
    deep: '38,30,72',
    patch: '#766aa6',
    patchLight: '#a79bd2',
    line: '#35294f',
    iceTop: '#f6ecff',
    ice: '#c9b8ee',
    iceDeep: '#8f7ac4',
  },
  fortress: {
    top: '#c9cfe6',
    topShade: '#8d92b8',
    body: '#5c5a78',
    deep: '20,18,38',
    patch: '#4c4a66',
    patchLight: '#77759a',
    line: '#231f36',
    iceTop: '#dfe6ff',
    ice: '#9aaade',
    iceDeep: '#5c6aa8',
  },
  shadow: {
    top: '#b9a6f0',
    topShade: '#7f6cc4',
    body: '#433a6b',
    deep: '14,10,34',
    patch: '#372f5a',
    patchLight: '#5d5290',
    line: '#1a1430',
    iceTop: '#e2fbff',
    ice: '#9adcf0',
    iceDeep: '#5aa6c8',
  },
  forest: {
    top: '#b8f09a',
    topShade: '#6fbf6a',
    body: '#7a5c3e',
    deep: '30,26,24',
    patch: '#654a2f',
    patchLight: '#97754f',
    line: '#3a2a20',
    iceTop: '#c9e8f0',
    ice: '#7fb8c9',
    iceDeep: '#3f7f99',
  },
}

/** 地形本體的顏色（0xRRGGBB），關卡外圍補色用 */
export const terrainBodyColor = (tileset: string) =>
  parseInt((THEMES[tileset] ?? THEMES.snow).body.slice(1), 16)

type Ctx = CanvasRenderingContext2D
export type TileAt = (layer: 'ground' | 'ice' | 'oneway', col: number, row: number) => number

/** 一塊大圖的寬度（格）；太寬會超過顯示卡的貼圖上限 */
const CHUNK = 40
const CAP = 6 // 雪蓋厚度
const ROUND = 5 // 外角圓角
const SHADE_DEPTH = 6 // 往下幾格到最暗

/** 固定的假亂數：同一格每次畫出來都一樣，跨塊也接得起來。 */
function hash(x: number, y: number, n = 0) {
  const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453
  return s - Math.floor(s)
}

class Painter {
  private readonly ctx: Ctx
  private readonly at: TileAt
  private readonly th: Theme
  private readonly rows: number
  private readonly cols: number

  constructor(ctx: Ctx, at: TileAt, th: Theme, cols: number, rows: number) {
    this.ctx = ctx
    this.at = at
    this.th = th
    this.cols = cols
    this.rows = rows
  }

  private ground(c: number, r: number) {
    return this.at('ground', this.clampCol(c), Math.min(r, this.rows - 1))
  }
  private isIce(c: number, r: number) {
    return this.at('ice', this.clampCol(c), Math.min(r, this.rows - 1)) >= 0
  }
  // 地圖邊界外當作地形延伸出去，邊緣才不會多一條線
  private clampCol(c: number) {
    return Math.max(0, Math.min(this.cols - 1, c))
  }
  private slope(c: number, r: number): -1 | 0 | 1 {
    const t = this.ground(c, r)
    return t === TILE.slopeUp ? 1 : t === TILE.slopeDown ? -1 : 0
  }
  private solid(c: number, r: number) {
    return this.ground(c, r) >= 0 || this.isIce(c, r)
  }
  /** 頂面露在外面的實心格（斜坡另外畫） */
  private exposedTop(c: number, r: number) {
    return this.solid(c, r) && !this.solid(c, r - 1) && this.slope(c, r) === 0
  }

  private cellPath(c: number, r: number) {
    const { ctx } = this
    const x = c * T
    const y = r * T
    const s = this.slope(c, r)
    if (s !== 0) {
      ctx.moveTo(x, y + T)
      ctx.lineTo(x + T, y + T)
      ctx.lineTo(s > 0 ? x + T : x, y)
      ctx.closePath()
      return
    }
    const [u, d, l, e] = [
      this.solid(c, r - 1),
      this.solid(c, r + 1),
      this.solid(c - 1, r),
      this.solid(c + 1, r),
    ]
    const round = (a: boolean, b: boolean) => (a || b ? 0 : ROUND)
    ctx.roundRect(x, y, T, T, [round(u, l), round(u, e), round(d, e), round(d, l)])
  }

  /** 離空氣最近幾格（越深越暗） */
  private depth(c: number, r: number) {
    for (let d = 1; d < SHADE_DEPTH; d++)
      for (let i = -d; i <= d; i++)
        if (
          !this.solid(c + i, r - d) ||
          !this.solid(c + i, r + d) ||
          !this.solid(c - d, r + i) ||
          !this.solid(c + d, r + i)
        )
          return d - 1
    return SHADE_DEPTH - 1
  }

  paint(c0: number, c1: number) {
    const { ctx, th, rows } = this
    const each = (fn: (c: number, r: number) => void) => {
      for (let r = 0; r < rows; r++) for (let c = c0 - 1; c <= c1; c++) fn(c, r)
    }

    // 1. 主體：土 + 大小不一的石塊紋（只畫在土的範圍內）
    ctx.save()
    ctx.beginPath()
    each((c, r) => this.ground(c, r) >= 0 && this.cellPath(c, r))
    ctx.fillStyle = th.body
    ctx.fill()
    ctx.clip()
    each((c, r) => {
      if (this.ground(c, r) < 0 || hash(c, r) < 0.45) return
      const x = c * T + hash(c, r, 1) * T
      const y = r * T + hash(c, r, 2) * T
      const w = 5 + hash(c, r, 3) * 9
      const h = w * (0.55 + hash(c, r, 4) * 0.2)
      ctx.fillStyle = th.patch
      ctx.beginPath()
      ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.45)
      ctx.fill()
      ctx.fillStyle = th.patchLight
      ctx.beginPath()
      ctx.roundRect(x - w * 0.36, y - h * 0.36, w * 0.5, h * 0.2, h * 0.1)
      ctx.fill()
    })
    ctx.restore()

    // 2. 冰：亮藍色 + 斜向反光
    ctx.save()
    ctx.beginPath()
    each((c, r) => this.isIce(c, r) && this.cellPath(c, r))
    ctx.fillStyle = th.ice
    ctx.fill()
    ctx.clip()
    each((c, r) => {
      if (!this.isIce(c, r)) return
      const x = c * T
      const y = r * T
      // 冰裡的大塊折射面與成對的斜向反光：稀疏、大小不一，才不會像重複花紋
      if (hash(c, r) > 0.88) {
        const w = 26 + hash(c, r, 1) * 30
        const h = 12 + hash(c, r, 2) * 16
        ctx.fillStyle = hash(c, r, 3) > 0.5 ? th.iceDeep : th.iceTop
        ctx.globalAlpha = 0.22
        ctx.beginPath()
        ctx.moveTo(x, y + h * 0.4)
        ctx.lineTo(x + w * 0.45, y)
        ctx.lineTo(x + w, y + h * 0.3)
        ctx.lineTo(x + w * 0.6, y + h)
        ctx.closePath()
        ctx.fill()
      }
      if (hash(c, r, 5) > 0.9) {
        const len = 8 + hash(c, r, 6) * 12
        ctx.strokeStyle = '#ffffff'
        ctx.globalAlpha = 0.55
        ctx.lineCap = 'round'
        for (const [off, k, lw] of [
          [0, 1, 2.4],
          [5, 0.55, 1.4],
        ]) {
          ctx.lineWidth = lw
          ctx.beginPath()
          ctx.moveTo(x + off, y + len)
          ctx.lineTo(x + off + len * k, y + len - len * k)
          ctx.stroke()
        }
      }
    })
    ctx.restore()

    // 3. 越深越暗：每格一個像素，放大時自然變成漸層
    const w = c1 - c0 + 2
    const shade = document.createElement('canvas')
    shade.width = w
    shade.height = rows
    const sctx = shade.getContext('2d')!
    each((c, r) => {
      sctx.fillStyle = `rgba(${th.deep},${(this.solid(c, r) ? this.depth(c, r) : 0) * 0.085})`
      sctx.fillRect(c - c0 + 1, r, 1, 1)
    })
    ctx.save()
    ctx.beginPath()
    each((c, r) => this.solid(c, r) && this.cellPath(c, r))
    ctx.clip()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(shade, (c0 - 1) * T, 0, w * T, rows * T)
    ctx.restore()

    this.outline(each)
    each((c, r) => this.cap(c, r))
    each((c, r) => this.plank(c, r))
  }

  /** 外框線：只描露在外面的邊。 */
  private outline(each: (fn: (c: number, r: number) => void) => void) {
    const { ctx, th } = this
    ctx.strokeStyle = th.line
    ctx.lineWidth = 1.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    each((c, r) => {
      if (!this.solid(c, r)) return
      const x = c * T
      const y = r * T
      const s = this.slope(c, r)
      if (s !== 0) {
        ctx.moveTo(x, s > 0 ? y + T : y)
        ctx.lineTo(x + T, s > 0 ? y : y + T)
        return
      }
      const [u, d, l, e] = [
        !this.solid(c, r - 1),
        !this.solid(c, r + 1),
        !this.solid(c - 1, r) || this.slope(c - 1, r) < 0,
        !this.solid(c + 1, r) || this.slope(c + 1, r) > 0,
      ]
      const edge = (on: boolean, x1: number, y1: number, x2: number, y2: number) => {
        if (!on) return
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
      }
      const q = ROUND
      const [left, right] = [!this.solid(c - 1, r), !this.solid(c + 1, r)]
      edge(u, x + (left ? q : 0), y, x + T - (right ? q : 0), y)
      edge(d, x + (left ? q : 0), y + T, x + T - (right ? q : 0), y + T)
      edge(l && left, x, y + (u ? q : 0), x, y + T - (d ? q : 0))
      edge(e && right, x + T, y + (u ? q : 0), x + T, y + T - (d ? q : 0))
      const corner = (on: boolean, cx: number, cy: number, from: number) => {
        if (!on) return
        ctx.moveTo(cx + Math.cos(from) * q, cy + Math.sin(from) * q)
        ctx.arc(cx, cy, q, from, from + Math.PI / 2)
      }
      corner(u && left, x + q, y + q, Math.PI)
      corner(u && right, x + T - q, y + q, -Math.PI / 2)
      corner(d && right, x + T - q, y + T - q, 0)
      corner(d && left, x + q, y + T - q, Math.PI / 2)
    })
    ctx.stroke()
  }

  /** 頂面的雪蓋 / 冰面高光。每格自己畫，下緣垂墜的高度在格子邊界一致，所以接得起來。 */
  private cap(c: number, r: number) {
    const { ctx, th } = this
    const s = this.slope(c, r)
    const x = c * T
    const y = r * T
    if (s !== 0) {
      const [ya, yb] = s > 0 ? [y + T, y] : [y, y + T]
      const band = (off: number, lw: number, color: string) => {
        ctx.strokeStyle = color
        ctx.lineWidth = lw
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(x, ya + off)
        ctx.lineTo(x + T, yb + off)
        ctx.stroke()
      }
      band(5, 5, th.topShade)
      band(3, 5, th.top)
      band(0, 1.5, th.line)
      return
    }
    if (!this.exposedTop(c, r)) return
    const left = !this.solid(c - 1, r)
    const right = !this.solid(c + 1, r)
    const ice = this.isIce(c, r)
    const x0 = x + (left ? 0.8 : 0)
    const x1 = x + T - (right ? 0.8 : 0)
    if (ice) {
      const g = ctx.createLinearGradient(0, y, 0, y + 8)
      g.addColorStop(0, th.iceTop)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x0, y + 0.7, x1 - x0, 8)
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.beginPath()
      ctx.roundRect(x + 2 + hash(c, r) * 4, y + 2, 5 + hash(c, r, 1) * 4, 1.6, 0.8)
      ctx.fill()
      return
    }
    const shape = (drop: number) => {
      ctx.beginPath()
      ctx.moveTo(x0 + (left ? ROUND - 1 : 0), y + 0.7)
      ctx.lineTo(x1 - (right ? ROUND - 1 : 0), y + 0.7)
      if (right) ctx.quadraticCurveTo(x1, y + 0.7, x1, y + ROUND)
      ctx.lineTo(x1, y + CAP + drop)
      // 兩個大小不一的垂墜
      const mid = x + T * (0.38 + hash(c, r, 6) * 0.24)
      const d1 = drop + 1.5 + hash(c, r, 7) * 4
      const d2 = drop + 1.5 + hash(c, r, 8) * 4
      ctx.bezierCurveTo(x1 - 1, y + CAP + d1 + 2, mid + 2, y + CAP + d1 + 2, mid, y + CAP + drop)
      ctx.bezierCurveTo(mid - 2, y + CAP + d2 + 2, x0 + 1, y + CAP + d2 + 2, x0, y + CAP + drop)
      ctx.lineTo(x0, y + (left ? ROUND : 0.7))
      if (left) ctx.quadraticCurveTo(x0, y + 0.7, x0 + ROUND - 1, y + 0.7)
      ctx.closePath()
    }
    ctx.fillStyle = `rgba(${th.deep},0.28)`
    shape(3)
    ctx.fill()
    ctx.fillStyle = th.topShade
    shape(1.5)
    ctx.fill()
    ctx.fillStyle = th.top
    shape(-0.8)
    ctx.fill()
  }

  /** 單向木平台：整條木板，兩端圓角。 */
  private plank(c: number, r: number) {
    if (this.at('oneway', c, r) < 0) return
    const { ctx } = this
    const x = c * T
    const y = r * T
    const l = this.at('oneway', c - 1, r) < 0
    const e = this.at('oneway', c + 1, r) < 0
    const radii = [l ? 3 : 0, e ? 3 : 0, e ? 3 : 0, l ? 3 : 0]
    const g = ctx.createLinearGradient(0, y, 0, y + 8)
    g.addColorStop(0, '#e0a566')
    g.addColorStop(0.45, '#c07f45')
    g.addColorStop(1, '#8a5230')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.roundRect(x, y, T, 8, radii)
    ctx.fill()
    ctx.strokeStyle = '#4a2c1c'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(x + (l ? 3 : 0), y)
    ctx.lineTo(x + T - (e ? 3 : 0), y)
    if (e) ctx.arcTo(x + T, y, x + T, y + 3, 3)
    ctx.moveTo(x + (l ? 3 : 0), y + 8)
    ctx.lineTo(x + T - (e ? 3 : 0), y + 8)
    if (e) {
      ctx.moveTo(x + T, y + 3)
      ctx.arcTo(x + T, y + 8, x + T - 3, y + 8, 3)
    }
    if (l) {
      ctx.moveTo(x + 3, y)
      ctx.arcTo(x, y, x, y + 4, 3)
      ctx.arcTo(x, y + 8, x + 3, y + 8, 3)
    }
    ctx.stroke()
    // 木紋與釘子
    ctx.strokeStyle = 'rgba(74,44,28,0.45)'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    const gx = x + hash(c, r) * 7
    ctx.moveTo(gx + 1, y + 4.4)
    ctx.lineTo(gx + 7, y + 4.4)
    ctx.stroke()
    if (l || e) {
      ctx.fillStyle = '#f2d39a'
      ctx.beginPath()
      ctx.arc(l ? x + 4 : x + T - 4, y + 3.6, 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/** 把地形畫成數張大圖放進場景；左右各多畫 pad 格（延伸最外側的岩壁）。回傳清理函式（換地圖時釋放貼圖）。 */
export function buildTerrain(
  scene: Phaser.Scene,
  at: TileAt,
  cols: number,
  rows: number,
  theme: string,
  depth: number,
  pad = 0,
): () => void {
  const keys: string[] = []
  const th = THEMES[theme] ?? THEMES.snow
  for (let c0 = -pad; c0 < cols + pad; c0 += CHUNK) {
    const c1 = Math.min(cols + pad, c0 + CHUNK)
    const canvas = document.createElement('canvas')
    canvas.width = (c1 - c0) * T * RENDER_SCALE
    canvas.height = rows * T * RENDER_SCALE
    const ctx = canvas.getContext('2d')!
    ctx.scale(RENDER_SCALE, RENDER_SCALE)
    ctx.translate(-c0 * T, 0)
    new Painter(ctx, at, th, cols, rows).paint(c0, c1)
    const key = `terrain-${c0}`
    if (scene.textures.exists(key)) scene.textures.remove(key)
    scene.textures.addCanvas(key, canvas)
    keys.push(key)
    scene.add
      .image(c0 * T, 0, key)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE)
      .setDepth(depth)
  }
  return () => keys.forEach((k) => scene.textures.remove(k))
}
