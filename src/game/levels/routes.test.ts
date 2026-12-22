import { describe, expect, it } from 'vitest'
import { TILE, TILE_SIZE } from '../art/tiles'
import { parseTiledMap, tileGrid } from './tiled'
import type { LevelData, TiledMap } from './tiled'

/**
 * 多房間關卡的「走得通」檢查：用保守的跳躍能力（比實際手感弱）在格子上淹水，
 * 找出從某個出生點真的走得到哪些門、碎片、終點，再沿著門一路走遍整關。
 */

const files = import.meta.glob('../../../public/levels/w[1-7]_*.tmj', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** 離地後最多往上 / 水平移動幾格。實際：跳 4 格 + 拍翅 5 次約 6 格，水平 30 格以上。 */
const AIR_UP = 7
const AIR_ACROSS = 12

type Pt = { x: number; y: number }
type Box = { x: number; y: number; w: number; h: number }

interface Room {
  level: LevelData
  /** 從出生點走得到這個矩形嗎？open = 有對應的能力，冰牆 / 裂牆 / 木樁 / 閘門都打得開 */
  reaches(from: string, target: Box, open: boolean): boolean
}

function loadRoom(name: string): Room {
  const map = JSON.parse(files[`../../../public/levels/${name}.tmj`]) as TiledMap
  const level = parseTiledMap(map, name)
  const [ground, ice, oneway, water] = ['ground', 'ice', 'oneway', 'water'].map((l) =>
    tileGrid(map, l),
  )
  const walls = [...level.iceWalls, ...level.barriers, ...level.gates].map((w) => w.rect)
  /** 踩不到地也能重新蓄力的地方：藤蔓、潮汐（等漲潮游上去）、礦車軌道（坐車）、勾環下方（盪） */
  const holds: Box[] = [
    ...level.vines,
    ...level.tides.map((t) => t.rect),
    ...level.carts.map((c) => ({ x: c.x, y: c.y - 2 * TILE_SIZE, w: c.w, h: TILE_SIZE })),
    ...level.rings.map((g) => ({ x: g.x - 24, y: g.y + 24, w: 48, h: 48 })),
    // 齒輪平台：平台走過的整個範圍都算站得住（等它過來再搭）
    ...level.gears.map((g) => ({
      x: Math.min(g.rect.x, g.rect.x + g.dx),
      y: Math.min(g.rect.y, g.rect.y + g.dy) - 2 * TILE_SIZE,
      w: g.rect.w + Math.abs(g.dx),
      h: TILE_SIZE + Math.abs(g.dy),
    })),
  ]
  const cache = new Map<string, Set<number>>()

  const flood = (spawn: string, open: boolean) => {
    const solid = (c: number, r: number) => {
      if (c < 0 || c >= map.width || r < 0) return true
      if (r >= map.height) return false
      const g = ground[r][c]
      if ((g >= 0 && g !== TILE.slopeUp && g !== TILE.slopeDown) || ice[r][c] >= 0) return true
      const [x, y] = [c * TILE_SIZE, r * TILE_SIZE]
      return !open && walls.some((w) => x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h)
    }
    // 企鵝 18×30：高 2 格，寬比 1 格多一點（旁邊至少要有一側是空的）
    const fits = (c: number, r: number) => {
      const free = (k: number) => !solid(k, r) && !solid(k, r - 1)
      return free(c) && (free(c - 1) || free(c + 1))
    }
    const held = (c: number, r: number) => {
      const [x, y] = [c * TILE_SIZE, r * TILE_SIZE]
      return holds.some(
        (h) => x < h.x + h.w && x + TILE_SIZE > h.x && y < h.y + h.h && y + TILE_SIZE > h.y,
      )
    }
    const rested = (c: number, r: number) =>
      solid(c, r + 1) || (oneway[r + 1]?.[c] ?? -1) >= 0 || (water[r]?.[c] ?? -1) >= 0 || held(c, r)

    const best = new Map<number, [number, number][]>()
    const queue: [number, number, number, number][] = []
    const visit = (c: number, r: number, up: number, across: number) => {
      if (r >= map.height || !fits(c, r)) return
      if (rested(c, r)) [up, across] = [AIR_UP, AIR_ACROSS]
      const key = r * map.width + c
      const seen = best.get(key) ?? []
      if (seen.some(([u, a]) => u >= up && a >= across)) return
      best.set(key, [...seen.filter(([u, a]) => u > up || a > across), [up, across]])
      queue.push([c, r, up, across])
    }
    const s = level.spawns[spawn]
    visit(Math.floor(s.x / TILE_SIZE), s.y / TILE_SIZE - 1, 0, 0)
    for (let next = queue.pop(); next; next = queue.pop()) {
      const [c, r, up, across] = next
      visit(c, r + 1, up, across)
      if (up > 0) visit(c, r - 1, up - 1, across)
      if (across > 0) for (const d of [-1, 1]) visit(c + d, r, up, across - 1)
    }
    return new Set(best.keys())
  }

  return {
    level,
    reaches(from, target, open) {
      const id = `${from}|${open}`
      if (!cache.has(id)) cache.set(id, flood(from, open))
      const cells = cache.get(id)!
      const [c1, c2] = [target.x, target.x + target.w - 1].map((v) => Math.floor(v / TILE_SIZE))
      const [r1, r2] = [target.y, target.y + target.h - 1].map((v) => Math.floor(v / TILE_SIZE))
      for (let c = c1; c <= c2; c++)
        for (let r = r1; r <= r2 + 1; r++) if (cells.has(r * map.width + c)) return true
      return false
    },
  }
}

const roomCache = new Map<string, Room>()
const room = (name: string) => {
  if (!roomCache.has(name)) roomCache.set(name, loadRoom(name))
  return roomCache.get(name)!
}
const box = ({ x, y }: Pt): Box => ({ x: x - 6, y: y - 6, w: 12, h: 12 })

/** 從一張地圖的出生點出發，沿著走得到的門一直走。 */
function explore(start: string, opts: { open: boolean; avoid?: string[]; spawn?: string }) {
  const visited = new Set<string>()
  const rooms = new Set<string>()
  const shards = new Set<number>()
  let goal = false
  const queue: [string, string][] = [[start, opts.spawn ?? 'start']]
  for (let next = queue.pop(); next; next = queue.pop()) {
    const [name, spawn] = next
    if (visited.has(next.join(':')) || opts.avoid?.includes(name)) continue
    visited.add(next.join(':'))
    rooms.add(name)
    const { level, reaches } = room(name)
    const can = (target: Box) => reaches(spawn, target, opts.open)
    for (const i of level.items) if (i.index && can(box(i))) shards.add(i.index)
    if (level.goals.some(can)) goal = true
    for (const d of level.doors) if (can(d.rect)) queue.push([d.target, d.spawn])
  }
  return { rooms, shards: [...shards].sort(), goal, visited }
}

/** 每一關：避開 a 或避開 b 的房間都要能過關（= 至少兩條路線） */
const LEVELS: [id: string, a: string, b: string][] = [
  ['w1_1', 'w1_1_cave', 'w1_1_sky'],
  ['w1_2', 'w1_2_boss', 'w1_2_fire'],
  ['w1_3', 'w1_3_boss', 'w1_3_tower'],
  ['w2_1', 'w2_1_mine', 'w2_1_ridge'],
  ['w2_2', 'w2_2_cliff', 'w2_2_tunnel'],
  ['w2_3', 'w2_3_boss', 'w2_3_spire'],
  ['w3_1', 'w3_1_hollow', 'w3_1_canopy'],
  ['w3_2', 'w3_2_boss', 'w3_2_shrine'],
  ['w3_3', 'w3_3_canopy', 'w3_3_cavern'],
  ['w4_1', 'w4_1_reef', 'w4_1_grotto'],
  ['w4_2', 'w4_2_tidal', 'w4_2_cellar'],
  ['w4_3', 'w4_3_boss', 'w4_3_spire'],
  ['w5_1', 'w5_1_gears', 'w5_1_climb'],
  ['w5_2', 'w5_2_vault', 'w5_2_wheel'],
  ['w5_3', 'w5_3_boss', 'w5_3_belfry'],
  ['w6_1', 'w6_1_yard', 'w6_1_wall'],
  ['w6_2', 'w6_2_sewer', 'w6_2_tower'],
  ['w6_3', 'w6_3_hold', 'w6_3_spire'],
  ['w7_1', 'w7_1_cave', 'w7_1_ridge'],
  ['w7_2', 'w7_2_run', 'w7_2_dark'],
  ['w7_3', 'w7_3_boss', 'w7_3_spire'],
]
const roomsOf = (id: string) =>
  Object.keys(files)
    .map((f) => f.split('/').pop()!.replace('.tmj', ''))
    .filter((n) => n === id || n.startsWith(`${id}_`))
    .sort()

/** 打開擋路機關需要的能力，從哪種敵人身上來 */
const SOURCE = {
  ice_wall: 'fireChick',
  cracked_wall: 'bombCrab',
  stake: 'beaverForeman',
  zap: 'electricEel',
  cork: 'cactusGunner',
} as const

describe.each(LEVELS)('多房間路線 %s', (id, a, b) => {
  it('每個房間、三個碎片、終點都走得到', () => {
    const r = explore(id, { open: true })
    expect([...r.rooms].sort()).toEqual(roomsOf(id))
    expect(r.shards).toEqual([1, 2, 3])
    expect(r.goal).toBe(true)
  })

  it('第一張地圖沒有終點，至少有兩扇門可以選', () => {
    const { level } = room(id)
    expect(level.goals).toHaveLength(0)
    expect(new Set(level.doors.map((d) => d.target)).size).toBeGreaterThanOrEqual(2)
  })

  it('走到哪裡都不會卡死，一定還能到終點', () => {
    for (const at of explore(id, { open: true }).visited) {
      const [name, spawn] = at.split(':')
      expect(explore(name, { spawn, open: true }).goal, `從 ${at} 到不了終點`).toBe(true)
    }
  })

  it('兩條路線各自都能通關', () => {
    expect(explore(id, { open: true, avoid: [a] }).goal, `避開 ${a}`).toBe(true)
    expect(explore(id, { open: true, avoid: [b] }).goal, `避開 ${b}`).toBe(true)
  })

  it('擋路機關需要的敵人都在走得到的房間；除了 W6，不用能力也能通關，W6 一定要解能力謎題', () => {
    const r = explore(id, { open: false })
    expect(r.goal).toBe(!id.startsWith('w6'))
    const kinds = new Set([...r.rooms].flatMap((n) => room(n).level.enemies.map((e) => e.kind)))
    for (const { level } of roomsOf(id).map(room)) {
      // 來源敵人在走得到的房間，或就在機關所在的房間（W6 的謎題房）
      const here = new Set([...kinds, ...level.enemies.map((e) => e.kind)])
      const needs = [
        ...(level.iceWalls.length ? [SOURCE.ice_wall] : []),
        ...level.barriers.map((x) => SOURCE[x.kind]),
        ...level.switches.map((x) => SOURCE[x.needs]),
      ]
      for (const k of needs) expect(here, k).toContain(k)
    }
  })
})

describe('岔路細節', () => {
  it('W1-2：沒燒冰牆又不打小頭目就過不了關；火焰帽房不必燒牆就進得去', () => {
    expect(explore('w1_2', { open: false }).rooms).toContain('w1_2_fire')
    expect(explore('w1_2', { open: false, avoid: ['w1_2_boss'] }).goal).toBe(false)
  })

  it('W1-2 與 W2–W7 的碎片 3 都要能力才拿得到（不能從別的門繞進去）', () => {
    for (const [id] of LEVELS.filter(([n]) => n === 'w1_2' || !n.startsWith('w1')))
      expect(explore(id, { open: false }).shards, id).not.toContain(3)
  })
})
