import { TILE, TILE_SIZE } from '../art/tiles'
import type { Geometry, Rect, SolidRect } from '../entities/playerLogic'

/**
 * P2 測試關卡：用程式陣列描述（P5 之後改用 Tiled）。
 * 字元：' ' 空、'#' 雪地、'I' 冰面、'=' 單向木平台、'~' 水、'/' 上坡、'\\' 下坡
 */
export const LEVEL_COLS = 120
export const LEVEL_ROWS = 30
const GROUND = 24 // 地面第一列
const STEP_W = 4 // 斜坡以 4px 寬的階梯碰撞（Arcade 沒有斜面）
const ONE_WAY_H = 8

export const LEVEL_WIDTH = LEVEL_COLS * TILE_SIZE
export const LEVEL_HEIGHT = LEVEL_ROWS * TILE_SIZE

export function buildGrid(): string[][] {
  const g = Array.from({ length: LEVEL_ROWS }, () => Array<string>(LEVEL_COLS).fill(' '))
  const fill = (c0: number, c1: number, r0: number, r1: number, ch: string) => {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] = ch
  }

  fill(0, LEVEL_COLS - 1, GROUND, LEVEL_ROWS - 1, '#') // 地面
  fill(48, 62, GROUND, GROUND + 1, 'I') // 冰面（接著就是深淵，可測滑行）
  fill(63, 70, GROUND, LEVEL_ROWS - 1, ' ') // 深淵（8 格寬）
  fill(73, 85, GROUND, GROUND + 3, '~') // 水池（4 格深）

  // 上坡 → 高台 → 下坡
  for (let i = 0; i < 4; i++) {
    fill(30 + i, 30 + i, GROUND - i, GROUND - 1, '#')
    g[GROUND - 1 - i][30 + i] = '/'
  }
  fill(34, 40, 20, GROUND - 1, '#')
  for (let i = 0; i < 4; i++) {
    fill(41 + i, 41 + i, 21 + i, GROUND - 1, '#')
    g[20 + i][41 + i] = '\\'
  }

  fill(90, 91, 19, GROUND - 1, '#') // 高牆（5 格）

  // 單向平台：入門階梯 + 往上的塔
  fill(12, 17, 21, 21, '=')
  fill(20, 25, 18, 18, '=')
  fill(96, 99, 21, 21, '=')
  fill(102, 105, 18, 18, '=')
  fill(96, 99, 15, 15, '=')
  fill(102, 105, 12, 12, '=')
  fill(96, 99, 9, 9, '=')
  return g
}

const solidish = (ch: string | undefined) => ch === '#' || ch === 'I' || ch === '/' || ch === '\\'

/** 地形圖層（不含水）。 */
function terrainTiles(g: string[][]): number[][] {
  return g.map((row, r) =>
    row.map((ch, c) => {
      const exposed = !solidish(g[r - 1]?.[c])
      switch (ch) {
        case '#':
          return exposed ? TILE.snowTop : TILE.snow
        case 'I':
          return exposed ? TILE.iceTop : TILE.ice
        case '=':
          return TILE.wood
        case '/':
          return TILE.slopeUp
        case '\\':
          return TILE.slopeDown
        default:
          return -1
      }
    }),
  )
}

/** 水圖層（畫在玩家前面，半透明）。 */
function waterTiles(g: string[][]): number[][] {
  return g.map((row, r) =>
    row.map((ch, c) => (ch !== '~' ? -1 : g[r - 1]?.[c] === '~' ? TILE.water : TILE.waterTop)),
  )
}

/** 一列之中連續相同字元合併成一個矩形（減少碰撞體數量）。 */
function runs(g: string[][], match: (ch: string) => boolean): { ch: string; rect: Rect }[] {
  const out: { ch: string; rect: Rect }[] = []
  g.forEach((row, r) => {
    let c = 0
    while (c < row.length) {
      if (!match(row[c])) {
        c++
        continue
      }
      const start = c
      while (c < row.length && row[c] === row[start]) c++
      out.push({
        ch: row[start],
        rect: { x: start * TILE_SIZE, y: r * TILE_SIZE, w: (c - start) * TILE_SIZE, h: TILE_SIZE },
      })
    }
  })
  return out
}

function buildGeometry(g: string[][]): Geometry {
  const solids: SolidRect[] = runs(g, (ch) => ch === '#' || ch === 'I').map(({ ch, rect }) => ({
    ...rect,
    surface: ch === 'I' ? 'ice' : 'snow',
  }))

  g.forEach((row, r) =>
    row.forEach((ch, c) => {
      if (ch !== '/' && ch !== '\\') return
      for (let i = 0; i < TILE_SIZE / STEP_W; i++) {
        const h = (ch === '/' ? i + 1 : TILE_SIZE / STEP_W - i) * STEP_W
        solids.push({
          x: c * TILE_SIZE + i * STEP_W,
          y: (r + 1) * TILE_SIZE - h,
          w: STEP_W,
          h,
          surface: 'snow',
        })
      }
    }),
  )

  const oneWays = runs(g, (ch) => ch === '=').map(({ rect }) => ({ ...rect, h: ONE_WAY_H }))
  const water = runs(g, (ch) => ch === '~').map(({ rect }) => rect)
  return { solids, oneWays, water }
}

export interface LevelData {
  width: number
  height: number
  terrain: number[][]
  water: number[][]
  geometry: Geometry
  /** 玩家起點（腳底中央） */
  start: { x: number; y: number }
}

export function buildTestLevel(): LevelData {
  const g = buildGrid()
  return {
    width: LEVEL_WIDTH,
    height: LEVEL_HEIGHT,
    terrain: terrainTiles(g),
    water: waterTiles(g),
    geometry: buildGeometry(g),
    start: { x: 3 * TILE_SIZE + TILE_SIZE / 2, y: GROUND * TILE_SIZE },
  }
}
