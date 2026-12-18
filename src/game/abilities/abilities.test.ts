import { describe, expect, it } from 'vitest'
import { PALETTES } from '../art/palettes'
import { getPartArt, hatKeys } from '../art/penguinParts'
import { Lasso } from '../systems/lasso'
import type { LassoParams } from '../systems/lasso'
import { DEFAULT_TUNING } from '../entities/playerTuning'
import * as hat from './hatState'
import { allAbilities, getAbility } from './registry'

describe('帽子狀態機', () => {
  it('完整流程：無能力 → hatFull → 吸收 → 有能力 → 受傷 → 帽子飛出 → 撿回', () => {
    let s: hat.HatState = hat.HAT_NONE

    s = hat.grab(s, 'fire')
    expect(s).toEqual({ kind: 'full', abilityId: 'fire' })

    const swallowed = hat.swallow(s)
    expect(swallowed.gained).toBe('fire')
    s = swallowed.state
    expect(s).toEqual({ kind: 'ability', abilityId: 'fire' })

    const hurt = hat.hurt(s)
    expect(hurt.lost).toBe('fire')
    s = hurt.state
    expect(s).toEqual(hat.HAT_NONE)

    s = hat.recover(s, 'fire')
    expect(s).toEqual({ kind: 'ability', abilityId: 'fire' })
  })

  it('抓到沒有能力的東西：吸收只是吃掉，回到空帽子', () => {
    const s = hat.grab(hat.HAT_NONE, null)
    expect(s).toEqual({ kind: 'full', abilityId: null })
    const r = hat.swallow(s)
    expect(r.gained).toBeNull()
    expect(r.state).toEqual(hat.HAT_NONE)
  })

  it('帽子鼓鼓時 X 吐星星，回到空帽子；其他狀態吐不出來', () => {
    expect(hat.spit({ kind: 'full', abilityId: 'ice' })).toEqual({
      state: hat.HAT_NONE,
      spat: true,
    })
    expect(hat.spit(hat.HAT_NONE).spat).toBe(false)
    expect(hat.spit({ kind: 'ability', abilityId: 'fire' }).spat).toBe(false)
  })

  it('已經有東西時不能再收：鼓帽或有能力時 grab 不變', () => {
    const full = hat.grab(hat.HAT_NONE, 'ice')
    expect(hat.grab(full, 'fire')).toBe(full)
    const ability: hat.HatState = { kind: 'ability', abilityId: 'fire' }
    expect(hat.grab(ability, 'ice')).toBe(ability)
  })

  it('沒有能力時受傷不會掉帽子；鼓帽時受傷保留收進去的東西', () => {
    expect(hat.hurt(hat.HAT_NONE)).toEqual({ state: hat.HAT_NONE, lost: null })
    const full = hat.grab(hat.HAT_NONE, 'fire')
    expect(hat.hurt(full)).toEqual({ state: full, lost: null })
  })

  it('丟棄只對能力帽有效，而且不會留下可撿的帽子', () => {
    expect(hat.discard({ kind: 'ability', abilityId: 'fire' })).toEqual(hat.HAT_NONE)
    const full = hat.grab(hat.HAT_NONE, 'fire')
    expect(hat.discard(full)).toBe(full)
  })

  it('撿回彈飛的帽子：鼓帽時撿不了，有別的能力時換成撿到的', () => {
    const full = hat.grab(hat.HAT_NONE, null)
    expect(hat.recover(full, 'fire')).toBe(full)
    expect(hat.recover({ kind: 'ability', abilityId: 'ice' }, 'fire')).toEqual({
      kind: 'ability',
      abilityId: 'fire',
    })
  })
})

describe('套索', () => {
  const P: LassoParams = { range: 48, outSpeed: 480, pullSpeed: 300, backSpeed: 600 }
  const never = () => null
  const open: (len: number) => boolean = () => false

  /** 以 60fps 跑到結束，回傳 { caught, frames }。 */
  const run = (l: Lasso<string>, probe: (len: number) => string | null, blocked = open) => {
    for (let i = 1; i <= 600; i++) {
      const { caught } = l.update(1 / 60, P, probe, blocked)
      if (caught) return { caught, frames: i }
      if (!l.active) return { caught: null, frames: i }
    }
    throw new Error('套索沒有結束')
  }

  it('甩出超過射程仍沒碰到東西 → 空收回，回到 idle', () => {
    const l = new Lasso<string>()
    l.start()
    expect(l.phase).toBe('out')
    let maxLen = 0
    for (let i = 0; i < 600 && l.active; i++) {
      l.update(1 / 60, P, never, open)
      maxLen = Math.max(maxLen, l.len)
    }
    expect(maxLen).toBe(P.range)
    expect(l.active).toBe(false)
  })

  it('碰到目標 → 拉回，拉到玩家身上才算抓到', () => {
    const l = new Lasso<string>()
    l.start()
    const r = run(l, (len) => (len >= 30 ? 'seal' : null))
    expect(r.caught).toBe('seal')
    expect(l.active).toBe(false)
  })

  it('抓到比空收回慢（拉著東西）', () => {
    const miss = new Lasso<string>()
    miss.start()
    const missFrames = run(miss, never).frames
    const hit = new Lasso<string>()
    hit.start()
    const hitFrames = run(hit, (len) => (len >= P.range ? 'x' : null)).frames
    expect(hitFrames).toBeGreaterThan(missFrames)
  })

  it('繩圈撞牆 → 不會抓到牆後面的東西，直接收回', () => {
    const l = new Lasso<string>()
    l.start()
    const r = run(
      l,
      (len) => (len >= 30 ? 'behind-wall' : null),
      (len) => len >= 20,
    )
    expect(r.caught).toBeNull()
  })

  it('cancel 會交出還被拉著的目標，retract 讓繩子空收回', () => {
    const l = new Lasso<string>()
    l.start()
    l.update(1 / 60, P, () => 'seal', open)
    expect(l.phase).toBe('pull')
    expect(l.cancel()).toBe('seal')
    expect(l.active).toBe(false)

    l.start()
    l.update(1 / 60, P, () => 'seal', open)
    l.retract()
    expect(l.phase).toBe('back')
    expect(l.target).toBeNull()
  })

  it('預設射程約 3 格（16px/格）', () => {
    expect(DEFAULT_TUNING.lassoRange).toBe(48)
  })
})

describe('能力註冊表', () => {
  it('火焰帽、冰晶帽已註冊，id 與 registry 對得上', () => {
    expect(
      allAbilities()
        .map((a) => a.id)
        .sort(),
    ).toEqual(['fire', 'ice'])
    expect(getAbility('fire')?.name).toBe('火焰帽')
    expect(getAbility('ice')?.name).toBe('冰晶帽')
    expect(getAbility('nope')).toBeNull()
    expect(getAbility(null)).toBeNull()
  })

  it('每個能力的 hatKey 都有帽子造型，兩套調色盤都畫得出來', () => {
    for (const a of allAbilities()) {
      expect(hatKeys()).toContain(a.hatKey)
      for (const p of Object.values(PALETTES)) {
        const art = getPartArt(p, 'hat', a.hatKey)
        expect(art, `${p.id}/${a.hatKey}`).not.toBeNull()
        expect(art!.svg).toContain(`viewBox="0 0 ${art!.w} ${art!.h}"`)
      }
    }
  })

  it('每個能力都有名稱、非負冷卻與傷害', () => {
    for (const a of allAbilities()) {
      expect(a.name.length).toBeGreaterThan(0)
      expect(a.cooldown).toBeGreaterThanOrEqual(0)
      expect(a.damage).toBeGreaterThanOrEqual(0)
    }
  })
})
