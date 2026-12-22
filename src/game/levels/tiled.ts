import { TILE, TILE_SIZE } from '../art/tiles'
import type { EnemyKind } from '../entities/enemies'
import type { Geometry, Rect, SolidRect } from '../entities/playerLogic'
import { TIME_SWITCH_SECS } from '../systems/clock'
import { currentVector } from '../systems/ocean'
import type { CurrentDir } from '../systems/ocean'

/** Tiled（.tmj）地圖解析：把圖層與物件轉成遊戲用的碰撞幾何與實體清單。純邏輯，不依賴 Phaser。規範見 docs/LEVEL_GUIDE.md。 */

export interface TiledProperty {
  name: string
  value: string | number | boolean
}

export interface TiledObject {
  id: number
  name: string
  /** Tiled 1.9 起 JSON 改叫 class，舊版叫 type */
  class?: string
  type?: string
  x: number
  y: number
  width: number
  height: number
  properties?: TiledProperty[]
}

export interface TiledLayer {
  name: string
  type: string
  data?: number[]
  objects?: TiledObject[]
}

export interface TiledMap {
  width: number
  height: number
  tilewidth: number
  tileheight: number
  layers: TiledLayer[]
  tilesets: { firstgid: number; name: string }[]
  properties?: TiledProperty[]
}

export type ItemKind = 'star' | 'fish' | 'shard'

export interface LevelItem {
  /** 關卡內唯一（地圖名:物件 id），收走後不會在同一輪重生 */
  key: string
  kind: ItemKind
  x: number
  y: number
  /** 警徽碎片編號 1–3 */
  index?: number
}

/** 關卡裡的 BOSS 種類（entities/bosses/ 各有一個類別）。 */
export type BossKind =
  | 'snowBear'
  | 'rattlesnake'
  | 'owlMagician'
  | 'anglerKing'
  | 'mechanicalCuckoo'
  | 'baronTusk'
  | 'mistSpirit'
  | 'shadowPenguin'
  | MidBossKind
/** 小頭目：關卡中途的房間，打倒後打開房裡的門（不掉極光碎片、不過關）。每個世界一種外型。 */
export type MidBossKind =
  | 'spriteCaptain'
  | 'cactusCaptain'
  | 'beaverCaptain'
  | 'urchinCaptain'
  | 'clockCaptain'
  | 'shadowCaptain'
const BOSS_KINDS: Record<BossKind, true> = {
  snowBear: true,
  rattlesnake: true,
  owlMagician: true,
  anglerKing: true,
  mechanicalCuckoo: true,
  baronTusk: true,
  mistSpirit: true,
  shadowPenguin: true,
  spriteCaptain: true,
  cactusCaptain: true,
  beaverCaptain: true,
  urchinCaptain: true,
  clockCaptain: true,
  shadowCaptain: true,
}
const MID_BOSSES = new Set<BossKind>([
  'spriteCaptain',
  'cactusCaptain',
  'beaverCaptain',
  'urchinCaptain',
  'clockCaptain',
  'shadowCaptain',
])

/** P9 機關（entities/mechanisms.ts） */
export type BarrierSpawnKind = 'stake' | 'cracked_wall'
export type SwitchNeeds = 'zap' | 'cork'

export interface LevelData {
  /** 像素大小 */
  width: number
  height: number
  geometry: Geometry
  /** 玩家出生點（腳底中央），依 player_start 的名稱索引，預設叫 start */
  spawns: Record<string, { x: number; y: number }>
  enemies: { kind: EnemyKind; x: number; feetY: number; elite?: true; shadow?: true }[]
  items: LevelItem[]
  /** label = 門上方的標示（可空） */
  doors: { rect: Rect; target: string; spawn: string; label: string }[]
  checkpoints: { id: number; rect: Rect }[]
  goals: Rect[]
  /** 教學提示區：玩家站進矩形就顯示 text（第一次遇到某機制時） */
  hints: { id: string; text: string; rect: Rect }[]
  /** 要火焰燒掉的冰牆（key 與收集品鍵同格式，燒掉後同一輪不再出現） */
  iceWalls: { key: string; rect: Rect }[]
  /** 木樁（工地帽）／裂牆（炸彈）：壞掉後這一輪不再出現 */
  barriers: { key: string; kind: BarrierSpawnKind; rect: Rect }[]
  /** 閘門：同 id 的開關啟動就打開 */
  gates: { key: string; id: string; rect: Rect }[]
  /** 電力開關（雷電）／標靶開關（神槍手）；啟動過的鍵會記進這一輪的收集進度 */
  switches: { key: string; id: string; needs: SwitchNeeds; rect: Rect }[]
  /** 風扇：rect = 氣流柱，風扇在最底下一格 */
  fans: { rect: Rect }[]
  /** 落石區：rect 頂端定時掉石頭 */
  rockFalls: { rect: Rect }[]
  /** W2 套索盪勾環（中心座標） */
  rings: { x: number; y: number }[]
  /** W2 礦車軌道：x、w = 軌道左右範圍，y = 軌道面；礦車從左端出發 */
  carts: Rect[]
  /** W3 風區：rect 內的玩家被陣風往 dir 方向推（+1 = 往右） */
  winds: { rect: Rect; dir: 1 | -1 }[]
  /** W3 藤蔓：可以爬的矩形（通常 16px 寬） */
  vines: Rect[]
  /** W3 燈籠（中心座標）：玩家碰到就點亮，之後一直亮著 */
  lanterns: { key: string; x: number; y: number }[]
  /** W4 潮汐區：rect = 高潮時的水體範圍（頂 = 高潮水面、底 = 水底）；drop = 低潮時水面比高潮低幾 px；phase = 錯開秒數 */
  tides: { rect: Rect; drop: number; phase: number }[]
  /** W4 水流：rect 內「水中」的玩家被往 (dx, dy)（單位向量）推 */
  currents: { rect: Rect; dx: number; dy: number }[]
  /** W5 齒輪平台：rect = 起點的平台（8px 厚的單向板）；dx / dy = 走到另一端的距離（px，可為負）；phase = 錯開秒數 */
  gears: { rect: Rect; dx: number; dy: number; phase: number }[]
  /** W5 時間開關：玩家踩到就讓同 id 的時間閘門開 secs 秒 */
  timeSwitches: { key: string; id: string; secs: number; rect: Rect }[]
  /** W5 時間閘門：平常關著擋路，同 id 的時間開關開著時打開 */
  timeGates: { key: string; id: string; rect: Rect }[]
  /** W7 反轉區：在裡面重新按下的 ←→ 會對調（systems/mirror.ts） */
  mirrorZones: Rect[]
  /** W7 限時房間：幾秒內要離開（地圖屬性 time）；0 = 不限時 */
  timeLimit: number
  /** W3 黑暗程度 0–1（地圖屬性 dark 是百分比）：0 = 不黑；黑暗中只有玩家與亮著的燈籠周圍看得到 */
  dark: number
  /** 洞穴 / 室內（地圖屬性 indoor）：背景換成洞壁、不下雪 */
  indoor: boolean
  /**
   * BOSS（x = 中心、feetY = 腳底）；有 BOSS 的地圖沒有 goal。
   * 世界 BOSS 打倒後掉極光碎片；mid = 小頭目，打倒前房裡的門全部鎖住。
   */
  boss: { key: string; kind: BossKind; x: number; feetY: number; mid: boolean } | null
  /** 背景視差圖組名稱（public/art/bg/<名稱>_far|mid|near.png） */
  background: string
  /** 圖塊集名稱（public/art/tilesets/<名稱>.png），預設 snow */
  tileset: string
}

export const DEFAULT_SPAWN = 'start'
export const GROUND_LAYER = 'ground'
export const ICE_LAYER = 'ice'
export const ONEWAY_LAYER = 'oneway'
export const WATER_LAYER = 'water'

const STEP_W = 4 // 斜坡以 4px 寬的階梯碰撞（Arcade 沒有斜面）
const ONE_WAY_H = 8
const FLIP_MASK = 0x1fffffff

/** Record 強迫這張表和 EnemyKind 一致（新增敵人種類時這裡編譯不過就會提醒）。 */
const ENEMY_KINDS: Record<EnemyKind, true> = {
  seal: true,
  jumpFish: true,
  fireChick: true,
  snowSprite: true,
  electricEel: true,
  cactusGunner: true,
  whirlBat: true,
  beaverForeman: true,
  bombCrab: true,
  umbrellaJelly: true,
  vulture: true,
  spikyCaterpillar: true,
  spikyUrchin: true,
  clockGull: true,
  gearSoldier: true,
}

const CURRENT_DIRS: Record<CurrentDir, true> = { left: true, right: true, up: true, down: true }

const prop = (o: TiledObject, name: string) => o.properties?.find((p) => p.name === name)?.value
const where = (map: string, o: TiledObject) =>
  `${map} 的物件 #${o.id}（${o.name || o.class || o.type}）`

function requireString(map: string, o: TiledObject, name: string): string {
  const v = prop(o, name)
  if (typeof v !== 'string' || v === '') throw new Error(`${where(map, o)} 缺少字串屬性 ${name}`)
  return v
}

/** 圖層轉成「圖塊編號（從 0 開始）」二維陣列，空格 = -1。 */
export function tileGrid(map: TiledMap, name: string): number[][] {
  const layer = map.layers.find((l) => l.type === 'tilelayer' && l.name === name)
  const first = map.tilesets[0]?.firstgid ?? 1
  const rows = Array.from({ length: map.height }, () => Array<number>(map.width).fill(-1))
  if (!layer?.data) return rows
  if (layer.data.length !== map.width * map.height)
    throw new Error(`圖層 ${name} 的大小和地圖不一致`)
  layer.data.forEach((gid, i) => {
    const id = gid & FLIP_MASK
    if (id) rows[Math.floor(i / map.width)][i % map.width] = id - first
  })
  return rows
}

/** 每一列中連續符合條件的格子合併成一個矩形（減少碰撞體數量）。 */
function rowRuns(grid: number[][], match: (tile: number) => boolean): Rect[] {
  const out: Rect[] = []
  grid.forEach((row, r) => {
    let c = 0
    while (c < row.length) {
      if (!match(row[c])) {
        c++
        continue
      }
      const start = c
      while (c < row.length && match(row[c])) c++
      out.push({ x: start * TILE_SIZE, y: r * TILE_SIZE, w: (c - start) * TILE_SIZE, h: TILE_SIZE })
    }
  })
  return out
}

const isSlope = (t: number) => t === TILE.slopeUp || t === TILE.slopeDown
const filled = (t: number) => t >= 0

function buildGeometry(map: TiledMap): Geometry {
  const ground = tileGrid(map, GROUND_LAYER)
  const solids: SolidRect[] = [
    ...rowRuns(ground, (t) => filled(t) && !isSlope(t)).map((r) => ({
      ...r,
      surface: 'snow' as const,
    })),
    ...rowRuns(tileGrid(map, ICE_LAYER), filled).map((r) => ({ ...r, surface: 'ice' as const })),
  ]

  ground.forEach((row, r) =>
    row.forEach((t, c) => {
      if (!isSlope(t)) return
      for (let i = 0; i < TILE_SIZE / STEP_W; i++) {
        const h = (t === TILE.slopeUp ? i + 1 : TILE_SIZE / STEP_W - i) * STEP_W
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

  return {
    solids,
    oneWays: rowRuns(tileGrid(map, ONEWAY_LAYER), filled).map((r) => ({ ...r, h: ONE_WAY_H })),
    water: rowRuns(tileGrid(map, WATER_LAYER), filled),
  }
}

/** 地圖屬性 background（視差圖組名稱），沒設定就是 snow。 */
export function mapBackground(map: TiledMap): string {
  return String(map.properties?.find((p) => p.name === 'background')?.value ?? 'snow')
}

/** 地圖屬性 dark（百分比 0–100）→ 0–1。 */
export function mapDark(map: TiledMap): number {
  const v = Number(map.properties?.find((p) => p.name === 'dark')?.value ?? 0)
  return Math.min(Math.max(v, 0), 100) / 100
}

/** 地圖屬性 tileset（圖塊集名稱），沒設定就是 snow。 */
export function mapTileset(map: TiledMap): string {
  return String(map.properties?.find((p) => p.name === 'tileset')?.value ?? 'snow')
}

/** 解析一張 Tiled 地圖；name 是關卡檔名（不含 .tmj），用來產生唯一的物件鍵與錯誤訊息。 */
export function parseTiledMap(map: TiledMap, name: string): LevelData {
  if (map.tilewidth !== TILE_SIZE || map.tileheight !== TILE_SIZE)
    throw new Error(`${name}：圖塊必須是 ${TILE_SIZE}×${TILE_SIZE}`)

  const level: LevelData = {
    width: map.width * TILE_SIZE,
    height: map.height * TILE_SIZE,
    geometry: buildGeometry(map),
    spawns: {},
    enemies: [],
    items: [],
    doors: [],
    checkpoints: [],
    goals: [],
    hints: [],
    iceWalls: [],
    barriers: [],
    gates: [],
    switches: [],
    fans: [],
    rockFalls: [],
    rings: [],
    carts: [],
    winds: [],
    vines: [],
    lanterns: [],
    tides: [],
    currents: [],
    gears: [],
    timeSwitches: [],
    timeGates: [],
    mirrorZones: [],
    timeLimit: Number(map.properties?.find((p) => p.name === 'time')?.value ?? 0),
    dark: mapDark(map),
    indoor: map.properties?.find((p) => p.name === 'indoor')?.value === true,
    boss: null,
    background: mapBackground(map),
    tileset: mapTileset(map),
  }

  const objects =
    map.layers.find((l) => l.type === 'objectgroup' && l.name === 'entities')?.objects ?? []
  for (const o of objects) {
    const kind = o.class || o.type
    const rect: Rect = { x: o.x, y: o.y, w: o.width, h: o.height }
    const key = `${name}:${o.id}`
    switch (kind) {
      case 'player_start':
        level.spawns[o.name || DEFAULT_SPAWN] = { x: o.x, y: o.y }
        break
      case 'enemy': {
        const enemy = requireString(name, o, 'kind')
        if (!(enemy in ENEMY_KINDS)) throw new Error(`${where(name, o)} 的 kind「${enemy}」不存在`)
        level.enemies.push({
          kind: enemy as EnemyKind,
          x: o.x,
          feetY: o.y,
          ...(prop(o, 'elite') === 1 ? { elite: true as const } : {}),
          ...(prop(o, 'shadow') === 1 ? { shadow: true as const } : {}),
        })
        break
      }
      case 'star':
      case 'fish':
        level.items.push({ key, kind, x: o.x, y: o.y })
        break
      case 'badge_shard': {
        const index = Number(prop(o, 'index'))
        if (![1, 2, 3].includes(index))
          throw new Error(`${where(name, o)} 的 index 必須是 1、2 或 3`)
        level.items.push({ key, kind: 'shard', x: o.x, y: o.y, index })
        break
      }
      case 'door':
        level.doors.push({
          rect,
          target: requireString(name, o, 'target'),
          spawn: String(prop(o, 'spawn') ?? DEFAULT_SPAWN),
          label: String(prop(o, 'label') ?? ''),
        })
        break
      case 'checkpoint':
        level.checkpoints.push({ id: o.id, rect })
        break
      case 'goal':
        level.goals.push(rect)
        break
      case 'hint':
        level.hints.push({
          id: requireString(name, o, 'id'),
          text: requireString(name, o, 'text'),
          rect,
        })
        break
      case 'ice_wall':
        level.iceWalls.push({ key, rect })
        break
      case 'stake':
      case 'cracked_wall':
        level.barriers.push({ key, kind, rect })
        break
      case 'gate':
        level.gates.push({ key, id: requireString(name, o, 'id'), rect })
        break
      case 'switch': {
        const needs = requireString(name, o, 'needs')
        if (needs !== 'zap' && needs !== 'cork')
          throw new Error(`${where(name, o)} 的 needs「${needs}」必須是 zap 或 cork`)
        level.switches.push({ key, id: requireString(name, o, 'id'), needs, rect })
        break
      }
      case 'fan':
        level.fans.push({ rect })
        break
      case 'rock_fall':
        level.rockFalls.push({ rect })
        break
      case 'grapple_ring':
        level.rings.push({ x: o.x, y: o.y })
        break
      case 'minecart':
        level.carts.push(rect)
        break
      case 'wind': {
        const dir = Number(prop(o, 'dir') ?? 1)
        if (dir !== 1 && dir !== -1)
          throw new Error(`${where(name, o)} 的 dir 必須是 1（往右）或 -1（往左）`)
        level.winds.push({ rect, dir })
        break
      }
      case 'vine':
        level.vines.push(rect)
        break
      case 'lantern':
        level.lanterns.push({ key, x: o.x, y: o.y })
        break
      case 'tide': {
        const drop = Number(prop(o, 'drop'))
        if (!Number.isFinite(drop) || drop <= 0 || drop * TILE_SIZE > rect.h)
          throw new Error(`${where(name, o)} 的 drop 必須是正整數（格數），且不超過水深`)
        level.tides.push({ rect, drop: drop * TILE_SIZE, phase: Number(prop(o, 'phase') ?? 0) })
        break
      }
      case 'current': {
        const dir = requireString(name, o, 'dir')
        if (!(dir in CURRENT_DIRS))
          throw new Error(`${where(name, o)} 的 dir「${dir}」必須是 left / right / up / down`)
        level.currents.push({ rect, ...currentVector(dir as CurrentDir) })
        break
      }
      case 'gear_platform': {
        const dx = Number(prop(o, 'dx') ?? 0)
        const dy = Number(prop(o, 'dy') ?? 0)
        if (!Number.isFinite(dx) || !Number.isFinite(dy) || (dx === 0 && dy === 0))
          throw new Error(`${where(name, o)} 的 dx / dy 至少要有一個不是 0（單位：格）`)
        level.gears.push({
          rect,
          dx: dx * TILE_SIZE,
          dy: dy * TILE_SIZE,
          phase: Number(prop(o, 'phase') ?? 0),
        })
        break
      }
      case 'time_switch': {
        const secs = Number(prop(o, 'secs') ?? TIME_SWITCH_SECS)
        if (!Number.isFinite(secs) || secs <= 0)
          throw new Error(`${where(name, o)} 的 secs 必須是正數（秒）`)
        level.timeSwitches.push({ key, id: requireString(name, o, 'id'), secs, rect })
        break
      }
      case 'time_gate':
        level.timeGates.push({ key, id: requireString(name, o, 'id'), rect })
        break
      case 'mirror_zone':
        level.mirrorZones.push(rect)
        break
      case 'boss': {
        const boss = requireString(name, o, 'kind')
        if (!(boss in BOSS_KINDS)) throw new Error(`${where(name, o)} 的 kind「${boss}」不存在`)
        level.boss = {
          key,
          kind: boss as BossKind,
          x: o.x,
          feetY: o.y,
          mid: MID_BOSSES.has(boss as BossKind),
        }
        break
      }
      default:
        throw new Error(`${where(name, o)} 的類型「${kind}」不認得`)
    }
  }

  if (Object.keys(level.spawns).length === 0) throw new Error(`${name} 沒有 player_start`)
  return level
}
