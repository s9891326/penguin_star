import { describe, expect, it } from 'vitest'
import { overlaps } from '../entities/playerLogic'
import { parseTiledMap } from './tiled'
import type { TiledMap, TiledObject } from './tiled'

const files = import.meta.glob('../../../public/levels/*.tmj', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const load = (name: string) => JSON.parse(files[`../../../public/levels/${name}.tmj`]) as TiledMap

describe('測試關卡 test.tmj', () => {
  const level = parseTiledMap(load('test'), 'test')
  const { solids, oneWays, water } = level.geometry

  it('尺寸與背景', () => {
    expect(level.width).toBe(120 * 16)
    expect(level.height).toBe(30 * 16)
    expect(level.background).toBe('snow')
  })

  it('碰撞矩形都在關卡範圍內（深淵可以直通底部）', () => {
    for (const r of [...solids, ...oneWays, ...water]) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.y).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(level.width)
      expect(r.y + r.h).toBeLessThanOrEqual(level.height)
    }
  })

  it('起點腳下有地面、身上沒有東西', () => {
    const { x, y } = level.spawns.start
    const body = { x: x - 9, y: y - 30, w: 18, h: 30 }
    expect(solids.some((s) => overlaps(body, s))).toBe(false)
    expect(solids.some((s) => overlaps({ x: x - 1, y, w: 2, h: 2 }, s))).toBe(true)
  })

  it('包含冰面、水、單向平台與斜坡階梯', () => {
    expect(solids.some((s) => s.surface === 'ice')).toBe(true)
    expect(water.length).toBeGreaterThan(0)
    expect(oneWays.length).toBeGreaterThan(0)
    expect(solids.some((s) => s.w === 4 && s.h <= 16)).toBe(true)
  })

  it('深淵底下沒有地面', () => {
    expect(solids.some((s) => overlaps({ x: 65 * 16, y: 24 * 16, w: 4, h: 100 }, s))).toBe(false)
  })

  it('實體：敵人、收集品、門、檢查點、終點', () => {
    expect(level.enemies.map((e) => e.kind)).toContain('jumpFish')
    expect(level.items.filter((i) => i.kind === 'star').length).toBeGreaterThan(0)
    expect(level.items.filter((i) => i.kind === 'fish').length).toBeGreaterThan(0)
    expect(level.items.filter((i) => i.kind === 'shard').map((i) => i.index)).toEqual([1, 3])
    expect(level.doors).toHaveLength(1)
    expect(level.checkpoints).toHaveLength(1)
    expect(level.goals).toHaveLength(1)
  })

  it('門通往的地圖與出生點存在，且收集品鍵不重複', () => {
    const room = parseTiledMap(load(level.doors[0].target), level.doors[0].target)
    expect(room.spawns[level.doors[0].spawn]).toBeDefined()
    expect(level.spawns[room.doors[0].spawn]).toBeDefined()
    const keys = [...level.items, ...room.items].map((i) => i.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('三個警徽碎片分散在兩張地圖', () => {
    const room = parseTiledMap(load('test_room'), 'test_room')
    const idx = [...level.items, ...room.items]
      .filter((i) => i.kind === 'shard')
      .map((i) => i.index)
    expect(idx.sort()).toEqual([1, 2, 3])
  })
})

describe('parseTiledMap 的錯誤訊息', () => {
  const base = (objects: Partial<TiledObject>[]): TiledMap => ({
    width: 2,
    height: 2,
    tilewidth: 16,
    tileheight: 16,
    tilesets: [{ firstgid: 1, name: 'snow' }],
    layers: [
      {
        name: 'entities',
        type: 'objectgroup',
        objects: objects.map((o, i) => ({
          id: i + 1,
          name: '',
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          ...o,
        })),
      },
    ],
  })
  const start = { class: 'player_start' }

  it('沒有 player_start', () => {
    expect(() => parseTiledMap(base([]), 'm')).toThrow('player_start')
  })

  it('不認得的物件類型', () => {
    expect(() => parseTiledMap(base([start, { class: 'banana' }]), 'm')).toThrow('banana')
  })

  it('敵人 kind 不存在', () => {
    const bad = { class: 'enemy', properties: [{ name: 'kind', value: 'dragon' }] }
    expect(() => parseTiledMap(base([start, bad]), 'm')).toThrow('dragon')
  })

  it('警徽碎片 index 只能是 1–3', () => {
    const bad = { class: 'badge_shard', properties: [{ name: 'index', value: 4 }] }
    expect(() => parseTiledMap(base([start, bad]), 'm')).toThrow('index')
  })

  it('圖塊不是 16px', () => {
    expect(() => parseTiledMap({ ...base([start]), tilewidth: 32 }, 'm')).toThrow('16')
  })

  it('舊版 Tiled 的 type 欄位也認得；出生點預設叫 start', () => {
    const level = parseTiledMap(base([{ type: 'player_start', x: 5, y: 7 }]), 'm')
    expect(level.spawns.start).toEqual({ x: 5, y: 7 })
  })
})

/** 某個世界的全部地圖（含每關的各個房間） */
const mapsOf = (world: string) =>
  Object.keys(files)
    .map((f) => f.split('/').pop()!.replace('.tmj', ''))
    .filter((n) => n.startsWith(`${world}_`))

describe('通道高度', () => {
  it('每張地圖站得到人的地方，頭上至少有 4 格（企鵝戴帽子快 3.5 格高）', () => {
    for (const file of Object.keys(files)) {
      const name = file.split('/').pop()!.replace('.tmj', '')
      const map = load(name) as TiledMap
      const { width: w, height: h } = map
      const layer = (n: string) => map.layers.find((l) => l.name === n)?.data ?? []
      const [ground, ice, oneWay] = ['ground', 'ice', 'oneway'].map(layer)
      const solid = (c: number, r: number) => ground[r * w + c] > 0 || ice[r * w + c] > 0
      const low: string[] = []
      for (let r = 4; r < h; r++)
        for (let c = 0; c < w; c++) {
          if (!(solid(c, r) || oneWay[r * w + c] > 0) || solid(c, r - 1)) continue
          if ([2, 3, 4].some((up) => solid(c, r - up))) low.push(`${c},${r}`)
        }
      expect(low, `${name} 的通道太矮`).toEqual([])
    }
  })
})

describe('W1 關卡（scripts/gen_w1_levels.mjs 產生）', () => {
  const names = mapsOf('w1')
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  /** 一關的所有房間：同一個字首（w1_2、w1_2_hall…） */
  const rooms = (id: string) => names.filter((n) => n === id || n.startsWith(`${id}_`))
  const onGround = (l: (typeof levels)[string], x: number, y: number) =>
    l.geometry.solids.some((s) => overlaps({ x: x - 1, y, w: 2, h: 3 }, s))

  it('每張地圖都有起點，起點腳下有地面（或平台）、身上沒有東西', () => {
    for (const [name, l] of Object.entries(levels))
      for (const [spawn, { x, y }] of Object.entries(l.spawns)) {
        const body = { x: x - 9, y: y - 30, w: 18, h: 30 }
        expect(
          l.geometry.solids.some((s) => overlaps(body, s)),
          `${name}:${spawn} 卡在牆裡`,
        ).toBe(false)
        const standing =
          onGround(l, x, y) ||
          l.geometry.oneWays.some((o) => overlaps({ x: x - 1, y, w: 2, h: 9 }, o))
        expect(standing, `${name}:${spawn} 腳下沒有地面`).toBe(true)
      }
  })

  it('W1-1/2/3 各有一個終點，在最後一個房間；BOSS 場地沒有終點、有 BOSS', () => {
    for (const id of ['w1_1', 'w1_2', 'w1_3'])
      expect(rooms(id).filter((n) => levels[n].goals.length > 0)).toEqual([`${id}_end`])
    expect(levels.w1_boss.goals).toHaveLength(0)
    expect(levels.w1_boss.boss?.kind).toBe('snowBear')
  })

  it('每關的 3 個警徽碎片（含隱藏房間）編號 1、2、3 各一個', () => {
    const shards = (id: string) =>
      rooms(id)
        .flatMap((n) => levels[n].items)
        .filter((i) => i.kind === 'shard')
        .map((i) => i.index)
        .sort()
    expect(shards('w1_1')).toEqual([1, 2, 3])
    expect(shards('w1_2')).toEqual([1, 2, 3])
    expect(shards('w1_3')).toEqual([1, 2, 3])
  })

  it('門通往的地圖與出生點都存在，而且互相對得上', () => {
    for (const [name, l] of Object.entries(levels))
      for (const d of l.doors) {
        const target = levels[d.target]
        expect(target, `${name} 的門通往不存在的 ${d.target}`).toBeDefined()
        expect(target.spawns[d.spawn], `${d.target} 沒有出生點 ${d.spawn}`).toBeDefined()
        // 單向：終點不能走回大廳的冰牆後面（碎片 3）
        if (name === 'w1_2_hall' && d.target === 'w1_2_end') continue
        expect(target.doors.some((back) => back.target === name)).toBe(true)
      }
  })

  it('收集品鍵不重複；敵人腳下有地面（跳跳魚在水裡）', () => {
    for (const [name, l] of Object.entries(levels)) {
      const keys = l.items.map((i) => i.key)
      expect(new Set(keys).size, `${name} 的收集品鍵重複`).toBe(keys.length)
      for (const e of l.enemies) {
        const wet =
          e.kind === 'jumpFish' &&
          l.geometry.water.some((w) => overlaps({ x: e.x - 1, y: e.feetY - 4, w: 2, h: 2 }, w))
        expect(wet || onGround(l, e.x, e.feetY), `${name} 的 ${e.kind}@${e.x} 懸空`).toBe(true)
      }
    }
  })

  it('收集品不在實心地形裡', () => {
    for (const [name, l] of Object.entries(levels))
      for (const i of l.items)
        expect(
          l.geometry.solids.some((s) => overlaps({ x: i.x - 6, y: i.y - 6, w: 12, h: 12 }, s)),
          `${name} 的 ${i.kind}@${i.x},${i.y} 嵌在地形裡`,
        ).toBe(false)
  })

  it('教學提示的 id 不重複、文字不空；冰牆在 W1-2 與 W1-3', () => {
    const ids = names.flatMap((n) => levels[n].hints.map((h) => h.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of Object.values(levels))
      for (const h of l.hints) expect(h.text.length).toBeGreaterThan(4)
    expect(names.filter((n) => levels[n].iceWalls.length > 0)).toEqual(['w1_2_hall', 'w1_3_end'])
  })

  it('冰牆後面的碎片 3 在牆內側，牆擋在入口', () => {
    for (const n of ['w1_2_hall', 'w1_3_end']) {
      const l = levels[n]
      const wall = l.iceWalls[0].rect
      const shard = l.items.find((i) => i.index === 3)!
      expect(shard.x).toBeGreaterThan(wall.x + wall.w)
      expect(shard.y).toBeGreaterThan(wall.y)
      expect(shard.y).toBeLessThan(wall.y + wall.h)
    }
  })

  it('世界地圖的 W1 節點都指到存在的地圖檔', async () => {
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 1)) {
      expect(node.file).not.toBeNull()
      expect(files[`../../../public/levels/${node.file}.tmj`]).toBeDefined()
    }
    expect(LEVEL_NODES.find((n) => n.id === 'w1-boss')?.file).toBe('w1_boss')
  })
})

describe('hint / ice_wall / boss 物件', () => {
  const map = (objects: Partial<TiledObject>[]): TiledMap => ({
    width: 2,
    height: 2,
    tilewidth: 16,
    tileheight: 16,
    tilesets: [{ firstgid: 1, name: 'snow' }],
    layers: [
      { name: 'ground', type: 'tilelayer', data: [0, 0, 0, 0] },
      {
        name: 'entities',
        type: 'objectgroup',
        objects: [
          { id: 1, name: 'start', class: 'player_start', x: 0, y: 0, width: 0, height: 0 },
          ...objects,
        ] as TiledObject[],
      },
    ],
  })
  const o = (cls: string, props: Record<string, string>, extra: Partial<TiledObject> = {}) =>
    ({
      id: 2,
      name: cls,
      class: cls,
      x: 16,
      y: 16,
      width: 16,
      height: 16,
      properties: Object.entries(props).map(([name, value]) => ({ name, value })),
      ...extra,
    }) as TiledObject

  it('小頭目標成 mid，門的 label 選填', () => {
    const room = parseTiledMap(load('w1_2_boss'), 'w1_2_boss')
    expect(room.boss).toMatchObject({ kind: 'spriteCaptain', mid: true })
    expect(parseTiledMap(load('w1_boss'), 'w1_boss').boss?.mid).toBe(false)
    expect(room.doors.map((d) => d.label)).toEqual(['', ''])
    const hall = parseTiledMap(load('w1_2_hall'), 'w1_2_hall')
    expect(hall.doors.map((d) => d.label)).toContain('頭目')
  })

  it('解析提示區、冰牆、BOSS', () => {
    const l = parseTiledMap(
      map([
        o('hint', { id: 'a', text: '你好' }),
        o('ice_wall', {}),
        o('boss', { kind: 'snowBear' }, { width: 0, height: 0 }),
      ]),
      'm',
    )
    expect(l.hints).toEqual([{ id: 'a', text: '你好', rect: { x: 16, y: 16, w: 16, h: 16 } }])
    expect(l.iceWalls).toEqual([{ key: 'm:2', rect: { x: 16, y: 16, w: 16, h: 16 } }])
    expect(l.boss).toMatchObject({ kind: 'snowBear', x: 16, feetY: 16, mid: false })
  })

  it('缺屬性或 BOSS 種類不存在時，錯誤訊息指名物件', () => {
    expect(() => parseTiledMap(map([o('hint', { id: 'a' })]), 'm')).toThrow(/缺少字串屬性 text/)
    expect(() => parseTiledMap(map([o('boss', { kind: 'dragon' })]), 'm')).toThrow(
      /kind「dragon」不存在/,
    )
  })
})

describe('P9 機關物件', () => {
  const map = (objects: Partial<TiledObject>[]): TiledMap => ({
    width: 4,
    height: 4,
    tilewidth: 16,
    tileheight: 16,
    tilesets: [{ firstgid: 1, name: 'snow' }],
    layers: [
      { name: 'ground', type: 'tilelayer', data: Array(16).fill(0) },
      {
        name: 'entities',
        type: 'objectgroup',
        objects: [
          { id: 1, name: 'start', class: 'player_start', x: 0, y: 0, width: 0, height: 0 },
          ...objects,
        ] as TiledObject[],
      },
    ],
  })
  const o = (id: number, cls: string, props: Record<string, string> = {}) =>
    ({
      id,
      name: cls,
      class: cls,
      x: 16,
      y: 32,
      width: 16,
      height: 32,
      properties: Object.entries(props).map(([name, value]) => ({ name, value })),
    }) as TiledObject

  it('解析開關、閘門、木樁、裂牆、風扇、落石區與新敵人', () => {
    const l = parseTiledMap(
      map([
        o(2, 'switch', { id: 'p', needs: 'zap' }),
        o(3, 'gate', { id: 'p' }),
        o(4, 'stake'),
        o(5, 'cracked_wall'),
        o(6, 'fan'),
        o(7, 'rock_fall'),
        o(8, 'enemy', { kind: 'bombCrab' }),
      ]),
      'm',
    )
    const rect = { x: 16, y: 32, w: 16, h: 32 }
    expect(l.switches).toEqual([{ key: 'm:2', id: 'p', needs: 'zap', rect }])
    expect(l.gates).toEqual([{ key: 'm:3', id: 'p', rect }])
    expect(l.barriers).toEqual([
      { key: 'm:4', kind: 'stake', rect },
      { key: 'm:5', kind: 'cracked_wall', rect },
    ])
    expect(l.fans).toEqual([{ rect }])
    expect(l.rockFalls).toEqual([{ rect }])
    expect(l.enemies[0].kind).toBe('bombCrab')
  })

  it('開關的 needs 只能是 zap 或 cork，閘門與開關必須有 id', () => {
    expect(() => parseTiledMap(map([o(2, 'switch', { id: 'p', needs: 'fire' })]), 'm')).toThrow(
      /needs「fire」/,
    )
    expect(() => parseTiledMap(map([o(2, 'gate')]), 'm')).toThrow(/缺少字串屬性 id/)
  })
})

describe('能力測試場 ability_test.tmj', () => {
  const level = parseTiledMap(load('ability_test'), 'ability_test')

  it('六種來源敵人各一隻，帶出 8 種能力裡新增的 6 種', () => {
    const kinds = level.enemies.map((e) => e.kind)
    for (const k of [
      'electricEel',
      'cactusGunner',
      'whirlBat',
      'beaverForeman',
      'bombCrab',
      'umbrellaJelly',
    ] as const)
      expect(kinds, k).toContain(k)
  })

  it('每個機關都有：電力 / 標靶開關各配一道閘門、木樁、裂牆、風扇、落石區', () => {
    expect(level.switches.map((s) => s.needs).sort()).toEqual(['cork', 'zap'])
    for (const s of level.switches)
      expect(
        level.gates.some((g) => g.id === s.id),
        s.id,
      ).toBe(true)
    expect(level.barriers.map((b) => b.kind).sort()).toEqual(['cracked_wall', 'stake'])
    expect(level.fans).toHaveLength(1)
    expect(level.rockFalls).toHaveLength(1)
    expect(level.goals).toHaveLength(1)
  })
})

describe('W2 仙人掌峽谷（P10）', () => {
  const ids = ['w2_1', 'w2_2', 'w2_3']
  const names = mapsOf('w2')
  const rooms = (id: string) => names.filter((n) => n === id || n.startsWith(`${id}_`))
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  const onGround = (l: (typeof levels)[string], x: number, y: number) =>
    l.geometry.solids.some((s) => overlaps({ x: x - 1, y, w: 2, h: 3 }, s))

  it('沙漠圖塊集與背景；每關的終點在最後一個房間、BOSS 場地沒有終點', () => {
    for (const l of Object.values(levels)) {
      expect(l.tileset).toBe('desert')
      expect(l.background).toBe('desert')
    }
    for (const id of ids)
      expect(rooms(id).filter((n) => levels[n].goals.length > 0)).toEqual([`${id}_end`])
    expect(levels.w2_boss.goals).toHaveLength(0)
    expect(levels.w2_boss.boss?.kind).toBe('rattlesnake')
  })

  it('每關的 3 個警徽碎片編號 1、2、3 各一個；收集品不在地形裡、鍵不重複', () => {
    for (const id of ids)
      expect(
        rooms(id)
          .flatMap((n) => levels[n].items)
          .filter((i) => i.kind === 'shard')
          .map((i) => i.index)
          .sort(),
        id,
      ).toEqual([1, 2, 3])
    for (const [n, l] of Object.entries(levels)) {
      expect(new Set(l.items.map((i) => i.key)).size).toBe(l.items.length)
      for (const i of l.items)
        expect(
          l.geometry.solids.some((s) => overlaps({ x: i.x - 6, y: i.y - 6, w: 12, h: 12 }, s)),
          `${n} 的 ${i.kind}@${i.x},${i.y} 嵌在地形裡`,
        ).toBe(false)
    }
  })

  it('地面敵人腳下有地面（禿鷹在空中不用）', () => {
    for (const [n, l] of Object.entries(levels))
      for (const e of l.enemies)
        if (e.kind !== 'vulture')
          expect(onGround(l, e.x, e.feetY), `${n} 的 ${e.kind}@${e.x} 懸空`).toBe(true)
  })

  it('礦車軌道兩端各接著地面，車面和地面同高', () => {
    for (const id of ids)
      expect(rooms(id).flatMap((n) => levels[n].carts).length, id).toBeGreaterThan(0)
    for (const [n, l] of Object.entries(levels)) {
      for (const c of l.carts) {
        const surface = c.y - 16 // 車面
        const solidAt = (x: number) =>
          l.geometry.solids.some(
            (s) => x >= s.x && x < s.x + s.w && surface >= s.y && surface < s.y + 1,
          )
        expect(solidAt(c.x - 8), `${n} 軌道 x=${c.x} 左端沒接上地面`).toBe(true)
        expect(solidAt(c.x + c.w + 8), `${n} 軌道 x=${c.x} 右端沒接上地面`).toBe(true)
      }
    }
  })

  it('有勾環；勾環不在地形裡；世界地圖的 W2 節點都指到存在的地圖檔', async () => {
    for (const id of ids)
      expect(rooms(id).flatMap((n) => levels[n].rings).length, id).toBeGreaterThanOrEqual(3)
    for (const n of names) {
      for (const r of levels[n].rings)
        expect(
          levels[n].geometry.solids.some((s) =>
            overlaps({ x: r.x - 6, y: r.y - 6, w: 12, h: 12 }, s),
          ),
        ).toBe(false)
    }
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 2)) {
      expect(node.file).not.toBeNull()
      expect(files[`../../../public/levels/${node.file}.tmj`]).toBeDefined()
    }
  })
})

describe('W3 極光森林（P10）', () => {
  const ids = ['w3_1', 'w3_2', 'w3_3']
  const names = mapsOf('w3')
  const rooms = (id: string) => names.filter((n) => n === id || n.startsWith(`${id}_`))
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  const inSolid = (l: (typeof levels)[string], r: { x: number; y: number; w: number; h: number }) =>
    l.geometry.solids.some((s) => overlaps(r, s))
  const onGround = (l: (typeof levels)[string], x: number, y: number) =>
    inSolid(l, { x: x - 1, y, w: 2, h: 3 })

  it('森林圖塊集與背景；每關的終點在最後一個房間、BOSS 場地沒有終點', () => {
    for (const l of Object.values(levels)) {
      expect(l.tileset).toBe('forest')
      expect(l.background).toBe('forest')
    }
    for (const id of ids)
      expect(rooms(id).filter((n) => levels[n].goals.length > 0)).toEqual([`${id}_end`])
    expect(levels.w3_boss.goals).toHaveLength(0)
    expect(levels.w3_boss.boss?.kind).toBe('owlMagician')
  })

  it('每關的 3 個警徽碎片編號 1、2、3 各一個；收集品不在地形裡、鍵不重複', () => {
    for (const id of ids)
      expect(
        rooms(id)
          .flatMap((n) => levels[n].items)
          .filter((i) => i.kind === 'shard')
          .map((i) => i.index)
          .sort(),
        id,
      ).toEqual([1, 2, 3])
    for (const [n, l] of Object.entries(levels)) {
      expect(new Set(l.items.map((i) => i.key)).size).toBe(l.items.length)
      for (const i of l.items)
        expect(
          inSolid(l, { x: i.x - 6, y: i.y - 6, w: 12, h: 12 }),
          `${n} 的 ${i.kind}@${i.x},${i.y} 嵌在地形裡`,
        ).toBe(false)
    }
  })

  it('地面敵人腳下有地面（蝙蝠在空中不用）', () => {
    for (const [n, l] of Object.entries(levels))
      for (const e of l.enemies)
        if (e.kind !== 'whirlBat')
          expect(onGround(l, e.x, e.feetY), `${n} 的 ${e.kind}@${e.x} 懸空`).toBe(true)
  })

  it('新機制：W3-1 有風區（兩個方向）與藤蔓；黑暗關有燈籠；藤蔓、燈籠不嵌在地形裡', () => {
    expect(levels.w3_1.dark).toBe(0)
    const winds = (id: string) => rooms(id).flatMap((n) => levels[n].winds)
    expect(new Set(winds('w3_1').map((w) => w.dir))).toEqual(new Set([1, -1]))
    for (const id of ids)
      expect(rooms(id).flatMap((n) => levels[n].vines).length, id).toBeGreaterThan(0)
    for (const [n, l] of Object.entries(levels)) {
      for (const v of l.vines) expect(inSolid(l, v), `${n} 的藤蔓 x=${v.x} 嵌在地形裡`).toBe(false)
      for (const lt of l.lanterns)
        expect(inSolid(l, { x: lt.x - 4, y: lt.y - 4, w: 8, h: 8 }), `${n} 的燈籠嵌在地形裡`).toBe(
          false,
        )
    }
    expect(levels.w3_2.dark).toBeGreaterThan(0.5)
    for (const l of Object.values(levels).filter((x) => x.dark > 0))
      expect(l.lanterns.length).toBeGreaterThanOrEqual(5)
    expect(winds('w3_3').length).toBeGreaterThanOrEqual(3)
  })

  it('每道藤蔓的底端接著地面、頂端有單向平台可以翻上去', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const v of l.vines) {
        const cx = v.x + v.w / 2
        expect(onGround(l, cx, v.y + v.h), `${n} 的藤蔓 x=${v.x} 底端沒接地面`).toBe(true)
        expect(
          l.geometry.oneWays.some((o) => cx >= o.x && cx < o.x + o.w && Math.abs(o.y - v.y) < 1),
          `${n} 的藤蔓 x=${v.x} 頂端沒有單向平台`,
        ).toBe(true)
      }
    }
  })

  it('wind 的 dir 只能是 ±1；世界地圖的 W3 節點都指到存在的地圖檔', async () => {
    const bad = {
      ...load('w3_1'),
      layers: load('w3_1').layers.map((ly) =>
        ly.type === 'objectgroup'
          ? {
              ...ly,
              objects: [
                {
                  id: 999,
                  name: 'wind',
                  class: 'wind',
                  x: 0,
                  y: 0,
                  width: 16,
                  height: 16,
                  properties: [{ name: 'dir', value: 2 }],
                },
                ...(ly.objects ?? []),
              ],
            }
          : ly,
      ),
    }
    expect(() => parseTiledMap(bad, 'bad')).toThrow(/dir/)
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 3)) {
      expect(node.file).not.toBeNull()
      expect(files[`../../../public/levels/${node.file}.tmj`]).toBeDefined()
    }
  })
})

describe('W4 珊瑚冰宮（P10）', () => {
  const ids = ['w4_1', 'w4_2', 'w4_3']
  const names = mapsOf('w4')
  const rooms = (id: string) => names.filter((n) => n === id || n.startsWith(`${id}_`))
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  type Lvl = (typeof levels)[string]
  const inSolid = (l: Lvl, r: { x: number; y: number; w: number; h: number }) =>
    l.geometry.solids.some((s) => overlaps(r, s))
  const onGround = (l: Lvl, x: number, y: number) => inSolid(l, { x: x - 1, y, w: 2, h: 3 })
  const FLOATERS = new Set(['umbrellaJelly'])
  const withObject = (name: string, obj: Partial<TiledObject>) => {
    const map = load(name)
    return {
      ...map,
      layers: map.layers.map((ly) =>
        ly.type === 'objectgroup'
          ? {
              ...ly,
              objects: [
                {
                  id: 999,
                  name: 'x',
                  class: 'x',
                  x: 0,
                  y: 0,
                  width: 16,
                  height: 16,
                  ...obj,
                } as TiledObject,
                ...(ly.objects ?? []),
              ],
            }
          : ly,
      ),
    }
  }

  it('珊瑚圖塊集與礁岩背景；每關的終點在最後一個房間、BOSS 場地沒有終點', () => {
    for (const l of Object.values(levels)) {
      expect(l.tileset).toBe('coral')
      expect(l.background).toBe('reef')
    }
    for (const id of ids)
      expect(rooms(id).filter((n) => levels[n].goals.length > 0)).toEqual([`${id}_end`])
    expect(levels.w4_boss.goals).toHaveLength(0)
    expect(levels.w4_boss.boss?.kind).toBe('anglerKing')
  })

  it('每關的 3 個警徽碎片編號 1、2、3 各一個；收集品不在地形裡、鍵不重複', () => {
    for (const id of ids)
      expect(
        rooms(id)
          .flatMap((n) => levels[n].items)
          .filter((i) => i.kind === 'shard')
          .map((i) => i.index)
          .sort(),
        id,
      ).toEqual([1, 2, 3])
    for (const [n, l] of Object.entries(levels)) {
      expect(new Set(l.items.map((i) => i.key)).size).toBe(l.items.length)
      for (const i of l.items)
        expect(
          inSolid(l, { x: i.x - 6, y: i.y - 6, w: 12, h: 12 }),
          `${n} 的 ${i.kind}@${i.x},${i.y} 嵌在地形裡`,
        ).toBe(false)
    }
  })

  it('地面敵人腳下有地面、飄浮的水母不嵌在地形裡', () => {
    for (const [n, l] of Object.entries(levels))
      for (const e of l.enemies) {
        if (FLOATERS.has(e.kind))
          expect(
            inSolid(l, { x: e.x - 10, y: e.feetY - 24, w: 20, h: 24 }),
            `${n} 的 ${e.kind}@${e.x} 嵌在地形裡`,
          ).toBe(false)
        else expect(onGround(l, e.x, e.feetY), `${n} 的 ${e.kind}@${e.x} 懸空`).toBe(true)
      }
  })

  it('新機制：W4-1 有順流與逆流；W4-2 有潮汐盆地與豎井；W4-3 水流、潮汐一起來（含上升水流）', () => {
    const dirs = (id: string) =>
      rooms(id).flatMap((n) => levels[n].currents.map((c) => `${c.dx},${c.dy}`))
    const tides = (id: string) => rooms(id).flatMap((n) => levels[n].tides)
    expect(dirs('w4_1')).toContain('1,0')
    expect(dirs('w4_1')).toContain('-1,0')
    expect(tides('w4_1')).toHaveLength(0)
    expect(tides('w4_2').length).toBeGreaterThanOrEqual(3)
    expect(dirs('w4_3')).toContain('0,-1')
    expect(tides('w4_3').length).toBeGreaterThanOrEqual(2)
    for (const id of ids)
      expect(rooms(id).flatMap((n) => levels[n].geometry.water).length, id).toBeGreaterThan(0)
  })

  it('潮汐區的水體範圍裡沒有地形；水流範圍有一部分在水裡', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const t of l.tides)
        expect(inSolid(l, t.rect), `${n} 的潮汐區 x=${t.rect.x} 嵌在地形裡`).toBe(false)
    }
    for (const [n, l] of Object.entries(levels)) {
      for (const c of l.currents)
        expect(
          l.geometry.water.some((w) => overlaps(w, c.rect)),
          `${n} 的水流 x=${c.rect.x} 不在水裡`,
        ).toBe(true)
    }
  })

  it('潮汐電梯：低潮時豎井是乾的、高潮時水面和井口高台齊平', () => {
    const shaft = levels.w4_2_well.tides.find((t) => t.rect.h >= 16 * 16)!
    expect(shaft).toBeDefined()
    expect(shaft.drop).toBe(shaft.rect.h) // 低潮完全退乾
    const top = shaft.rect.y
    expect(
      levels.w4_2_well.geometry.solids.some(
        (s) => s.y === top && s.x >= shaft.rect.x + shaft.rect.w,
      ),
      '井口右邊要有和高潮水面齊平的高台',
    ).toBe(true)
  })

  it('tide 的 drop 超過水深、current 的 dir 不合法都會報錯', () => {
    expect(() =>
      parseTiledMap(
        withObject('w4_2', {
          class: 'tide',
          type: 'tide',
          x: 0,
          y: 0,
          width: 32,
          height: 32,
          properties: [{ name: 'drop', value: 5 }],
        } as Partial<TiledObject>),
        'bad',
      ),
    ).toThrow(/drop/)
    expect(() =>
      parseTiledMap(
        withObject('w4_1', {
          class: 'current',
          type: 'current',
          properties: [{ name: 'dir', value: 'sideways' }],
        } as Partial<TiledObject>),
        'bad',
      ),
    ).toThrow(/dir/)
  })

  it('世界地圖的 W4 節點都指到存在的地圖檔', async () => {
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 4)) {
      expect(node.file).not.toBeNull()
      expect(files[`../../../public/levels/${node.file}.tmj`]).toBeDefined()
    }
  })
})

describe('W5 雲端鐘塔（P10）', () => {
  const ids = ['w5_1', 'w5_2', 'w5_3']
  const names = mapsOf('w5')
  const rooms = (id: string) => names.filter((n) => n === id || n.startsWith(`${id}_`))
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  type Lvl = (typeof levels)[string]
  const inSolid = (l: Lvl, r: { x: number; y: number; w: number; h: number }) =>
    l.geometry.solids.some((s) => overlaps(r, s))
  const standable = (l: Lvl, x: number, y: number) =>
    [...l.geometry.solids, ...l.geometry.oneWays].some((s) =>
      overlaps({ x: x - 1, y, w: 2, h: 3 }, s),
    )
  const FLOATERS = new Set(['clockGull'])
  const withObject = (name: string, obj: Partial<TiledObject>) => {
    const map = load(name)
    return {
      ...map,
      layers: map.layers.map((ly) =>
        ly.type === 'objectgroup'
          ? {
              ...ly,
              objects: [
                {
                  id: 999,
                  name: 'x',
                  class: 'x',
                  x: 0,
                  y: 0,
                  width: 16,
                  height: 16,
                  ...obj,
                } as TiledObject,
                ...(ly.objects ?? []),
              ],
            }
          : ly,
      ),
    }
  }

  it('鐘塔圖塊集與背景；每關的終點在最後一個房間、BOSS 場地沒有終點', () => {
    for (const l of Object.values(levels)) {
      expect(l.tileset).toBe('clock')
      expect(l.background).toBe('tower')
    }
    for (const id of ids)
      expect(rooms(id).filter((n) => levels[n].goals.length > 0)).toEqual([`${id}_end`])
    expect(levels.w5_boss.goals).toHaveLength(0)
    expect(levels.w5_boss.boss?.kind).toBe('mechanicalCuckoo')
  })

  it('每關的 3 個警徽碎片編號 1、2、3 各一個；收集品不在地形裡、鍵不重複', () => {
    for (const id of ids)
      expect(
        rooms(id)
          .flatMap((n) => levels[n].items)
          .filter((i) => i.kind === 'shard')
          .map((i) => i.index)
          .sort(),
        id,
      ).toEqual([1, 2, 3])
    for (const [n, l] of Object.entries(levels)) {
      expect(new Set(l.items.map((i) => i.key)).size).toBe(l.items.length)
      for (const i of l.items)
        expect(
          inSolid(l, { x: i.x - 6, y: i.y - 6, w: 12, h: 12 }),
          `${n} 的 ${i.kind}@${i.x},${i.y} 嵌在地形裡`,
        ).toBe(false)
    }
  })

  it('地面敵人腳下有地面、飛行的發條海鷗不嵌在地形裡', () => {
    for (const [n, l] of Object.entries(levels))
      for (const e of l.enemies) {
        if (FLOATERS.has(e.kind))
          expect(
            inSolid(l, { x: e.x - 10, y: e.feetY - 24, w: 20, h: 24 }),
            `${n} 的 ${e.kind}@${e.x} 嵌在地形裡`,
          ).toBe(false)
        else expect(standable(l, e.x, e.feetY), `${n} 的 ${e.kind}@${e.x} 懸空`).toBe(true)
      }
  })

  it('新機制：W5-1 有水平與升降齒輪；W5-2、W5-3 加上時間開關與時間閘門', () => {
    const all = (id: string) => rooms(id).map((n) => levels[n])
    const gears = (id: string) => all(id).flatMap((l) => l.gears)
    expect(gears('w5_1').some((g) => g.dx !== 0)).toBe(true)
    expect(gears('w5_1').some((g) => g.dy !== 0)).toBe(true)
    expect(all('w5_1').flatMap((l) => l.timeGates)).toHaveLength(0)
    for (const id of ['w5_2', 'w5_3']) {
      expect(gears(id).length, id).toBeGreaterThan(0)
      expect(all(id).flatMap((l) => l.timeGates).length, id).toBeGreaterThan(0)
    }
    for (const l of Object.values(levels)) {
      // 每一道時間閘門，同一張地圖裡都有同 id 的開關
      for (const g of l.timeGates)
        expect(
          l.timeSwitches.some((s) => s.id === g.id),
          `時間閘門 ${g.id} 沒有開關`,
        ).toBe(true)
    }
  })

  it('時間閘門把通道塞滿：上面和下面都是地形，不能從旁邊飛過去', () => {
    for (const [n, l] of Object.entries(levels))
      for (const g of l.timeGates)
        for (let x = g.rect.x; x < g.rect.x + g.rect.w; x += 16) {
          expect(
            inSolid(l, { x: x + 2, y: g.rect.y - 4, w: 12, h: 2 }),
            `${n} 的閘門 ${g.id} 上方有縫`,
          ).toBe(true)
          expect(
            inSolid(l, { x: x + 2, y: g.rect.y + g.rect.h + 2, w: 12, h: 2 }),
            `${n} 的閘門 ${g.id} 下方有縫`,
          ).toBe(true)
        }
  })

  it('齒輪平台走過的路徑上沒有地形；時間閘門本身也不嵌在地形裡', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const g of l.gears)
        for (let i = 0; i <= 10; i++) {
          const r = {
            x: g.rect.x + (g.dx * i) / 10 + 1,
            y: g.rect.y + (g.dy * i) / 10 + 1,
            w: g.rect.w - 2,
            h: 6,
          }
          expect(inSolid(l, r), `${n} 的齒輪平台 x=${g.rect.x} 走到 ${i}/10 嵌進地形`).toBe(false)
        }
      for (const g of l.timeGates)
        expect(inSolid(l, g.rect), `${n} 的閘門 ${g.id} 嵌在地形裡`).toBe(false)
    }
  })

  it('齒輪平台的兩端各有地方接：起點、終點的平台上方有站得住的空間', () => {
    for (const [n, l] of Object.entries(levels))
      for (const g of l.gears)
        for (const [dx, dy] of [
          [0, 0],
          [g.dx, g.dy],
        ]) {
          // 平台上方 2 格高（玩家站著的空間）不能被地形擋住
          const stand = { x: g.rect.x + dx + 1, y: g.rect.y + dy - 32, w: g.rect.w - 2, h: 30 }
          expect(inSolid(l, stand), `${n} 的齒輪平台 x=${g.rect.x} 端點上方被擋住`).toBe(false)
        }
  })

  it('gear_platform 的 dx / dy 都是 0、time_switch 的 secs 不是正數都會報錯', () => {
    expect(() =>
      parseTiledMap(
        withObject('w5_1', {
          class: 'gear_platform',
          type: 'gear_platform',
          properties: [
            { name: 'dx', value: 0 },
            { name: 'dy', value: 0 },
          ],
        } as Partial<TiledObject>),
        'bad',
      ),
    ).toThrow(/dx/)
    expect(() =>
      parseTiledMap(
        withObject('w5_1', {
          class: 'time_switch',
          type: 'time_switch',
          properties: [
            { name: 'id', value: 'a' },
            { name: 'secs', value: 0 },
          ],
        } as Partial<TiledObject>),
        'bad',
      ),
    ).toThrow(/secs/)
    expect(() =>
      parseTiledMap(
        withObject('w5_1', { class: 'time_gate', type: 'time_gate' } as Partial<TiledObject>),
        'bad',
      ),
    ).toThrow(/id/)
  })

  it('世界地圖的 W5 節點都指到存在的地圖檔', async () => {
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 5)) {
      expect(node.file).not.toBeNull()
      expect(files[`../../../public/levels/${node.file}.tmj`]).toBeDefined()
    }
  })
})

describe('W2–W5 多房間關卡', () => {
  const names = ['w2', 'w3', 'w4', 'w5'].flatMap(mapsOf)
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))

  it('門通往的地圖與出生點都存在；出生點與門腳下都有地面', () => {
    for (const [n, l] of Object.entries(levels)) {
      const grounded = (x: number, y: number) =>
        [...l.geometry.solids, ...l.geometry.oneWays].some((s) =>
          overlaps({ x: x - 1, y, w: 2, h: 3 }, s),
        )
      for (const d of l.doors) {
        expect(levels[d.target]?.spawns[d.spawn], `${n} → ${d.target}#${d.spawn}`).toBeDefined()
        expect(grounded(d.rect.x + d.rect.w / 2, d.rect.y + d.rect.h), `${n} 的門懸空`).toBe(true)
      }
      for (const [k, p] of Object.entries(l.spawns))
        expect(grounded(p.x, p.y), `${n} 的出生點 ${k} 懸空`).toBe(true)
    }
  })

  it('教學提示的 id 全遊戲不重複', () => {
    const ids = [...mapsOf('w1'), ...names].flatMap((n) =>
      parseTiledMap(load(n), n).hints.map((h) => h.id),
    )
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('小頭目房一個畫面大，種類是這個世界的隊長', () => {
    const kinds = {
      w2: 'cactusCaptain',
      w3: 'beaverCaptain',
      w4: 'urchinCaptain',
      w5: 'clockCaptain',
    }
    for (const [w, kind] of Object.entries(kinds))
      for (const id of [`${w}_2`, `${w}_3`])
        expect(levels[`${id}_boss`].boss, id).toMatchObject({ kind, mid: true })
  })
})

describe('W6 暴風要塞（P11）', () => {
  const names = mapsOf('w6').filter((n) => n !== 'w6_boss' && n !== 'w6_final')
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  const hits = (l: (typeof levels)[string], r: { x: number; y: number; w: number; h: number }) =>
    l.geometry.solids.some((s) => overlaps(r, s))
  const FLOATERS = new Set(['clockGull', 'whirlBat', 'umbrellaJelly', 'electricEel'])

  it('要塞圖塊集與背景；精英敵人', () => {
    for (const l of Object.values(levels)) {
      expect(l.tileset).toBe('fortress')
      expect(l.background).toBe('fortress')
    }
    expect(Object.values(levels).some((l) => l.enemies.some((e) => e.elite))).toBe(true)
  })

  it('收集品、敵人都不嵌在地形裡；地面敵人腳下有地面', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const i of l.items)
        expect(
          hits(l, { x: i.x - 6, y: i.y - 6, w: 12, h: 12 }),
          `${n} ${i.kind}@${i.x},${i.y}`,
        ).toBe(false)
      for (const e of l.enemies) {
        expect(hits(l, { x: e.x - 8, y: e.feetY - 18, w: 16, h: 16 }), `${n} ${e.kind}`).toBe(false)
        if (!FLOATERS.has(e.kind))
          expect(
            [...l.geometry.solids, ...l.geometry.oneWays].some((s) =>
              overlaps({ x: e.x - 1, y: e.feetY, w: 2, h: 3 }, s),
            ),
            `${n} 的 ${e.kind}@${e.x} 懸空`,
          ).toBe(true)
      }
    }
  })

  it('能力機關與時間閘門把通道塞滿：上下都是地形', () => {
    for (const [n, l] of Object.entries(levels))
      for (const { rect } of [...l.barriers, ...l.gates, ...l.iceWalls, ...l.timeGates])
        for (let x = rect.x; x < rect.x + rect.w; x += 16) {
          expect(hits(l, { x: x + 2, y: rect.y - 4, w: 12, h: 2 }), `${n} 上方有縫`).toBe(true)
          expect(hits(l, { x: x + 2, y: rect.y + rect.h + 2, w: 12, h: 2 }), `${n} 下方有縫`).toBe(
            true,
          )
        }
  })

  it('開關和閘門成對；齒輪平台走過的路徑沒有地形', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const g of l.gates)
        expect(
          l.switches.some((s) => s.id === g.id),
          `${n} ${g.id}`,
        ).toBe(true)
      for (const g of l.timeGates) expect(l.timeSwitches.some((s) => s.id === g.id)).toBe(true)
      for (const g of l.gears)
        for (let i = 0; i <= 10; i++)
          expect(
            hits(l, {
              x: g.rect.x + (g.dx * i) / 10 + 1,
              y: g.rect.y + (g.dy * i) / 10 - 31,
              w: g.rect.w - 2,
              h: 32,
            }),
            `${n} 齒輪路徑被地形擋住`,
          ).toBe(false)
    }
  })

  it('每道門的目標地圖與落點都存在', () => {
    for (const l of Object.values(levels))
      for (const d of l.doors)
        expect(levels[d.target]?.spawns[d.spawn], `${d.target}:${d.spawn}`).toBeDefined()
  })
})

describe('W7 暗面星（P15）', () => {
  const names = mapsOf('w7')
  const levels = Object.fromEntries(names.map((n) => [n, parseTiledMap(load(n), n)]))
  type Box = { x: number; y: number; w: number; h: number }
  const hits = (l: (typeof levels)[string], r: Box) => l.geometry.solids.some((s) => overlaps(r, s))
  const grounded = (l: (typeof levels)[string], x: number, y: number) =>
    [...l.geometry.solids, ...l.geometry.oneWays].some((s) =>
      overlaps({ x: x - 1, y, w: 2, h: 3 }, s),
    )
  const FLOATERS = new Set(['clockGull', 'whirlBat', 'umbrellaJelly', 'electricEel'])

  it('暗面圖塊集與背景；門通往存在的地圖與出生點', () => {
    for (const [n, l] of Object.entries(levels)) {
      expect(l.tileset).toBe('shadow')
      expect(l.background).toBe('shadow')
      for (const d of l.doors) {
        expect(levels[d.target]?.spawns[d.spawn], `${n} → ${d.target}#${d.spawn}`).toBeDefined()
        expect(grounded(l, d.rect.x + d.rect.w / 2, d.rect.y + d.rect.h), `${n} 的門懸空`).toBe(
          true,
        )
      }
      for (const [k, p] of Object.entries(l.spawns))
        expect(grounded(l, p.x, p.y), `${n} 的出生點 ${k} 懸空`).toBe(true)
    }
  })

  it('收集品、敵人不嵌在地形裡；地面敵人腳下有地面', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const i of l.items)
        expect(
          hits(l, { x: i.x - 6, y: i.y - 6, w: 12, h: 12 }),
          `${n} ${i.kind}@${i.x / 16},${i.y / 16}`,
        ).toBe(false)
      for (const e of l.enemies) {
        expect(hits(l, { x: e.x - 8, y: e.feetY - 18, w: 16, h: 16 }), `${n} ${e.kind}`).toBe(false)
        if (!FLOATERS.has(e.kind))
          expect(grounded(l, e.x, e.feetY), `${n} 的 ${e.kind}@${e.x / 16} 懸空`).toBe(true)
      }
    }
  })

  it('擋路機關把通道塞滿；齒輪平台走過的路徑沒有地形', () => {
    for (const [n, l] of Object.entries(levels)) {
      for (const { rect } of [...l.barriers, ...l.gates, ...l.iceWalls, ...l.timeGates])
        for (let x = rect.x; x < rect.x + rect.w; x += 16)
          for (const y of [rect.y - 4, rect.y + rect.h + 2])
            expect(hits(l, { x: x + 2, y, w: 12, h: 2 }), `${n} 的機關有縫`).toBe(true)
      for (const g of l.gears)
        for (let i = 0; i <= 10; i++)
          expect(
            hits(l, {
              x: g.rect.x + (g.dx * i) / 10 + 1,
              y: g.rect.y + (g.dy * i) / 10 - 31,
              w: g.rect.w - 2,
              h: 38,
            }),
            `${n} 的齒輪平台 ${i}/10`,
          ).toBe(false)
    }
  })

  it('有反轉區與暗影敵人；限時房間沒有檢查點', () => {
    const all = Object.values(levels)
    expect(all.some((l) => l.mirrorZones.length > 0)).toBe(true)
    expect(all.some((l) => l.enemies.some((e) => e.shadow))).toBe(true)
    for (const [n, l] of Object.entries(levels))
      if (l.timeLimit > 0) expect(l.checkpoints, n).toHaveLength(0)
  })

  it('教學提示的 id 不重複', () => {
    const ids = Object.values(levels).flatMap((l) => l.hints.map((h) => h.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('世界地圖的 W7 節點都指到存在的地圖檔；BOSS 場地左右對稱', async () => {
    const { LEVEL_NODES } = await import('./worlds')
    for (const node of LEVEL_NODES.filter((n) => n.world === 7))
      expect(levels[node.file!], node.id).toBeDefined()
    const { boss, geometry, width } = levels.w7_boss
    expect(boss).toMatchObject({ kind: 'shadowPenguin', mid: false })
    const flip = (o: { x: number; w: number }) => width - o.x - o.w
    expect(geometry.oneWays.map(flip).sort()).toEqual(geometry.oneWays.map((o) => o.x).sort())
  })
})
