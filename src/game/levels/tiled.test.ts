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
