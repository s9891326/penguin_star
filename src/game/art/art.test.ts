import { describe, expect, it } from 'vitest'
import './abilityHats' // 註冊火焰帽、冰晶帽
import { ACTION_NAMES, ACTIONS, PART_IDS, normalizeTime, sampleAction } from './animations'
import { PALETTES } from './palettes'
import { fitInto, geminiPartFile } from './geminiParts'
import { FX_VARIANTS, getPartArt, paletteVariants } from './penguinParts'

describe('動作資料', () => {
  it('涵蓋 GDD §7.2 的 18 個動作與 6 個能力攻擊動作', () => {
    expect(ACTION_NAMES).toHaveLength(24)
    for (const name of ACTION_NAMES) expect(ACTIONS[name]).toBeDefined()
  })

  it.each(ACTION_NAMES)('%s：影格由 0 到 1 且遞增，表情軌道從 0 開始', (name) => {
    const def = ACTIONS[name]
    expect(def.frames[0].t).toBe(0)
    expect(def.frames.at(-1)!.t).toBe(1)
    for (let i = 1; i < def.frames.length; i++) {
      expect(def.frames[i].t).toBeGreaterThan(def.frames[i - 1].t)
    }
    expect(def.eyes[0][0]).toBe(0)
    expect(def.beak[0][0]).toBe(0)
  })

  it.each(ACTION_NAMES.filter((n) => ACTIONS[n].loop))('%s：循環動作頭尾姿勢相同', (name) => {
    const def = ACTIONS[name]
    const ls = def.loopStart ?? 0
    const a = sampleAction(def, ls * def.duration).poses
    const b = sampleAction(def, def.duration - 1e-6).poses
    for (const part of PART_IDS) {
      for (const ch of ['x', 'y', 'r', 'sx', 'sy', 'a'] as const) {
        expect(b[part][ch]).toBeCloseTo(a[part][ch], 3)
      }
    }
  })
})

describe('取樣', () => {
  it('一次性動作播完後停在最後一格並回報 finished', () => {
    const def = ACTIONS.jump
    expect(normalizeTime(def, def.duration - 1).finished).toBe(false)
    const end = sampleAction(def, def.duration * 5)
    expect(end.finished).toBe(true)
    expect(end.poses.torso.sy).toBeCloseTo(1.08)
  })

  it('循環動作會回繞，且遵守 loopStart', () => {
    expect(normalizeTime(ACTIONS.walk, ACTIONS.walk.duration * 2.25).u).toBeCloseTo(0.25)
    const idea = ACTIONS.idea
    const u = normalizeTime(idea, idea.duration * 3).u
    expect(u).toBeGreaterThanOrEqual(idea.loopStart!)
    expect(u).toBeLessThan(1)
  })

  it('影格之間會補間，沒提到的部件是靜止姿勢', () => {
    const mid = sampleAction(ACTIONS.crouch, ACTIONS.crouch.duration / 2)
    expect(mid.poses.torso.sy).toBeGreaterThan(0.7)
    expect(mid.poses.torso.sy).toBeLessThan(1)
    expect(mid.poses.hat).toEqual({ x: 0, y: 0, r: 0, sx: 1, sy: 1, a: 1 })
    expect(mid.poses.bulb.a).toBe(0)
  })

  it('表情軌道依時間切換', () => {
    expect(sampleAction(ACTIONS.idle, 0).eyes).toBe('open')
    expect(sampleAction(ACTIONS.idle, ACTIONS.idle.duration * 0.9).eyes).toBe('closed')
    expect(sampleAction(ACTIONS.cheer, 100).eyes).toBe('happy')
  })
})

describe('部件 SVG', () => {
  it('依調色盤上色，小黑才有領巾', () => {
    expect(getPartArt(PALETTES.blue, 'body')!.svg).toContain('#3F7FD6')
    expect(getPartArt(PALETTES.black, 'body')!.svg).toContain('#2B2D3A')
    expect(getPartArt(PALETTES.blue, 'scarf')).toBeNull()
    expect(getPartArt(PALETTES.black, 'scarf')!.svg).toContain('#D9383A')
    expect(getPartArt(PALETTES.black, 'badge')!.svg).toContain('#C9CED6')
  })

  it('每個要產生的變體都有美術，且 SVG 以 viewBox 描述盒子大小', () => {
    for (const p of Object.values(PALETTES)) {
      for (const { part, variant } of paletteVariants(p)) {
        const art = getPartArt(p, part, variant)
        expect(art, `${p.id}/${part}/${variant}`).not.toBeNull()
        expect(art!.svg).toContain(`viewBox="0 0 ${art!.w} ${art!.h}"`)
      }
    }
  })
})

describe('Gemini 部件圖約定', () => {
  it('檔名：每個部件都對得到一個檔，只有 belly 與特效沒有', () => {
    const files = new Set<string>()
    for (const p of Object.values(PALETTES)) {
      for (const { part, variant } of paletteVariants(p)) {
        const file = geminiPartFile(p.id, part, variant)
        if (part === 'belly') expect(file).toBeNull()
        else expect(file, `${p.id}/${part}/${variant}`).not.toBeNull()
        if (file) files.add(file)
      }
    }
    for (const { part, variant } of FX_VARIANTS)
      expect(geminiPartFile('fx', part, variant)).toBeNull()
    expect([...files].sort()).toEqual(
      [
        'black_badge',
        'black_body',
        'black_hat_cowboy',
        'black_scarf',
        'black_wing',
        'blue_badge',
        'blue_body',
        'blue_hat_cowboy',
        'blue_wing',
        'shared_beak_closed',
        'shared_beak_open',
        'shared_blush',
        'shared_eyes_closed',
        'shared_eyes_determined',
        'shared_eyes_happy',
        'shared_eyes_hurt',
        'shared_eyes_open',
        'shared_foot',
        'shared_hat_bomb',
        'shared_hat_fire',
        'shared_hat_hardhat',
        'shared_hat_ice',
        'shared_hat_sharpshooter',
        'shared_hat_thunder',
        'shared_hat_umbrella',
        'shared_hat_whirlwind',
      ].sort(),
    ) // fmt: skip
  })

  it('fitInto：等比縮進目標框，依 anchor 垂直對齊、水平置中', () => {
    const target = { x: 10, y: 20, w: 40, h: 20 }
    const src = { w: 100, h: 100 } // 受高度限制 → 20×20
    expect(fitInto(src, target, 'center')).toEqual({ x: 20, y: 20, w: 20, h: 20 })
    const wide = { w: 200, h: 50 } // 受寬度限制 → 40×10
    expect(fitInto(wide, target, 'top')).toEqual({ x: 10, y: 20, w: 40, h: 10 })
    expect(fitInto(wide, target, 'bottom')).toEqual({ x: 10, y: 30, w: 40, h: 10 })
    expect(fitInto(wide, target)).toEqual({ x: 10, y: 25, w: 40, h: 10 })
  })
})
