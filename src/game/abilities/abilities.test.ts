import { describe, expect, it } from 'vitest'
import { ACTIONS } from '../art/animations'
import { HAT_KEYS } from '../art/penguinParts'
import { Lasso } from '../systems/lasso'
import type { LassoParams } from '../systems/lasso'
import { DEFAULT_TUNING } from '../entities/playerTuning'
import * as hat from './hatState'
import { allAbilities, getAbility } from './registry'
import { newRuntime } from './types'
import type { AbilityHost, ProjectileSpec } from './types'
import type { HitTarget, Interaction } from '../entities/targets'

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
    expect(hat.discard({ kind: 'ability', abilityId: 'fire' })).toEqual({
      state: hat.HAT_NONE,
      lost: 'fire',
    })
    const full = hat.grab(hat.HAT_NONE, 'fire')
    expect(hat.discard(full)).toEqual({ state: full, lost: null })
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

  it('預設射程約 6 格（16px/格）', () => {
    expect(DEFAULT_TUNING.lassoRange).toBe(96)
  })
})

describe('能力註冊表', () => {
  it('8 種能力都已註冊，id 與 registry 對得上', () => {
    expect(
      allAbilities()
        .map((a) => a.id)
        .sort(),
    ).toEqual(
      ['bomb', 'fire', 'hardhat', 'ice', 'sharpshooter', 'thunder', 'umbrella', 'whirlwind'].sort(),
    )
    expect(getAbility('fire')?.name).toBe('火焰帽')
    expect(getAbility('ice')?.name).toBe('冰晶帽')
    expect(getAbility('nope')).toBeNull()
    expect(getAbility(null)).toBeNull()
  })

  it('每個能力的 hatKey 都有帽子造型', () => {
    for (const a of allAbilities()) expect(HAT_KEYS).toContain(a.hatKey)
  })

  it('每個能力都有圖鑑說明與操作方式，攻擊動作存在', () => {
    for (const a of allAbilities()) {
      expect(a.description.length, a.id).toBeGreaterThan(5)
      expect(a.controls.length, a.id).toBeGreaterThan(3)
      for (const anim of [a.anim, a.holdAnim]) if (anim) expect(ACTIONS[anim], a.id).toBeDefined()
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

/** 假的玩家：記下能力做了什麼（粒子用的 scene 全部是空操作）。 */
function fakeHost(opts: { onFloor?: boolean; targets?: HitTarget[] } = {}) {
  const log = {
    launched: [] as ProjectileSpec[],
    limits: [] as number[],
    shields: 0,
  }
  // 特效用的假物件：任何方法都回傳自己
  const sprite: unknown = new Proxy({}, { get: () => () => sprite })
  const host: AbilityHost = {
    scene: {
      add: { image: () => sprite, graphics: () => sprite },
      tweens: { add() {} },
      events: { once() {} },
    } as never,
    x: 100,
    y: 100,
    facing: 1,
    isOnFloor: opts.onFloor ?? true,
    targets: () => opts.targets ?? [],
    dash() {},
    limitVy: (v) => log.limits.push(v),
    raiseShield: () => log.shields++,
    launch: (spec) => log.launched.push(spec),
  }
  return { host, log }
}

/** 一個在 (x, y) 的靶：記下被打了幾下、被什麼能力作用。 */
function fakeTarget(x: number, y = 90) {
  const t = {
    alive: true,
    damaged: [] as number[],
    interacted: [] as Interaction[],
    bounds: () => ({ x, y, w: 16, h: 20 }),
    damage: (n: number) => void t.damaged.push(n),
    interact: (k: Interaction) => void t.interacted.push(k),
  }
  return t
}

/** 按住 action 若干秒再放開，回傳該能力的執行期狀態。 */
function useAbility(id: string, host: AbilityHost, seconds: number) {
  const ability = getAbility(id)!
  const rt = newRuntime()
  ability.onActivate?.(host, rt)
  rt.holding = true
  const dt = 1 / 60
  for (let t = 0; t < seconds; t += dt) {
    rt.holdTime += dt
    ability.onHold?.(host, rt, dt)
    ability.update?.(host, rt, dt)
  }
  rt.holding = false
  ability.onRelease?.(host, rt, false)
  return { ability, rt }
}

describe('雷電帽', () => {
  it('放電：範圍內的靶受傷並收到 zap，範圍外的不受影響', () => {
    const near = fakeTarget(110)
    const far = fakeTarget(300)
    const { host } = fakeHost({ targets: [near, far] })
    useAbility('thunder', host, 0)
    expect(near.damaged).toEqual([1])
    expect(near.interacted).toEqual(['zap'])
    expect(far.interacted).toEqual([])
  })

  it('身後（左邊）的靶也會被電到', () => {
    const behind = fakeTarget(70)
    const { host } = fakeHost({ targets: [behind] })
    useAbility('thunder', host, 0)
    expect(behind.interacted).toEqual(['zap'])
  })
})

describe('神槍手帽', () => {
  it('點一下射出小軟木塞；按住超過蓄力時間射出又大又快又痛的蓄力彈', () => {
    const tap = fakeHost()
    useAbility('sharpshooter', tap.host, 0)
    const charged = fakeHost()
    useAbility('sharpshooter', charged.host, 0.8)
    const [small] = tap.log.launched
    const [big] = charged.log.launched
    expect(small.interact).toBe('cork')
    expect(big.damage).toBe(small.damage * 2)
    expect(big.vx).toBeGreaterThan(small.vx)
    expect(big.radius).toBeGreaterThan(small.radius)
  })

  it('被打斷（受傷、入水）時不會射出', () => {
    const { host, log } = fakeHost()
    const ability = getAbility('sharpshooter')!
    ability.onRelease?.(host, newRuntime(), true)
    expect(log.launched).toHaveLength(0)
  })

  it('面向左邊時往左射', () => {
    const { host, log } = fakeHost()
    useAbility('sharpshooter', { ...host, facing: -1 }, 0)
    expect(log.launched[0].vx).toBeLessThan(0)
  })
})

describe('火焰帽', () => {
  it('空中只能衝刺一次，再按改成邊落邊噴火；落地恢復', () => {
    const fire = getAbility('fire')!
    const target = fakeTarget(130)
    const { host } = fakeHost({ onFloor: false, targets: [target] })
    let dashes = 0
    const air: AbilityHost = { ...host, dash: () => void dashes++ }
    const rt = newRuntime()
    const press = () => {
      fire.onActivate?.(air, rt)
      for (let i = 0; i < 30; i++) {
        fire.onHold?.(air, rt, 1 / 60)
        fire.update?.(air, rt, 1 / 60)
      }
      fire.onRelease?.(air, rt, false)
    }
    press()
    expect(dashes).toBe(1)
    const hits = target.damaged.length
    press()
    press()
    expect(dashes).toBe(1)
    expect(target.damaged.length).toBeGreaterThan(hits)

    fire.update?.({ ...air, isOnFloor: true }, rt, 1 / 60)
    press()
    expect(dashes).toBe(2)
  })
})

describe('旋風帽', () => {
  it('按住旋轉：打到身邊的靶、對風扇送出 gust', () => {
    const t = fakeTarget(120)
    const { host } = fakeHost({ targets: [t] })
    useAbility('whirlwind', host, 0.5)
    expect(t.interacted).toContain('gust')
    expect(t.damaged.length).toBeGreaterThan(0)
  })

  it('空中按住會緩慢上升，但有上限時間；落地恢復', () => {
    const air = fakeHost({ onFloor: false })
    const { rt } = useAbility('whirlwind', air.host, 3)
    const risingFrames = air.log.limits.length
    expect(air.log.limits.every((v) => v < 0)).toBe(true)
    expect(risingFrames).toBeLessThan(3 * 60) // 3 秒裡沒有一直升
    expect(risingFrames).toBeGreaterThan(60) // 但至少升了 1 秒
    const ground = fakeHost({ onFloor: true })
    getAbility('whirlwind')!.update!(ground.host, rt, 1 / 60)
    expect(rt.data.rise).toBeGreaterThan(1)
  })

  it('在地上按住不會往上飄', () => {
    const { host, log } = fakeHost({ onFloor: true })
    useAbility('whirlwind', host, 1)
    expect(log.limits).toHaveLength(0)
  })
})

describe('工地帽', () => {
  it('揮鎚在短暫延遲後才打到前方的靶（配合舉起 → 敲下的動畫），傷害最高', () => {
    const t = fakeTarget(116)
    const { host } = fakeHost({ targets: [t] })
    const ability = getAbility('hardhat')!
    const rt = newRuntime()
    ability.onActivate?.(host, rt)
    ability.update?.(host, rt, 0.05)
    expect(t.damaged).toEqual([])
    ability.update?.(host, rt, 0.3)
    expect(t.damaged).toEqual([3])
    expect(t.interacted).toEqual(['smash'])
    ability.update?.(host, rt, 0.3) // 只打一次
    expect(t.damaged).toHaveLength(1)
  })

  it('背後的靶打不到', () => {
    const t = fakeTarget(60)
    const { host } = fakeHost({ targets: [t] })
    useAbility('hardhat', host, 0.4)
    expect(t.damaged).toEqual([])
  })
})

describe('炸彈帽', () => {
  it('丟出一顆拋物線炸彈：往前、往上、有重力，結束時爆炸', () => {
    const { host, log } = fakeHost()
    useAbility('bomb', host, 0)
    const [b] = log.launched
    expect(b.vx).toBeGreaterThan(0)
    expect(b.vy).toBeLessThan(0)
    expect(b.gravity).toBeGreaterThan(0)
    expect(b.blast?.radius).toBeGreaterThan(16)
    expect(b.blast?.damage).toBeGreaterThan(0)
  })
})

describe('雨傘帽', () => {
  it('按住舉傘；空中緩降（下落速度上限為正），地上不限速', () => {
    const air = fakeHost({ onFloor: false })
    useAbility('umbrella', air.host, 0.2)
    expect(air.log.shields).toBeGreaterThan(0)
    expect(air.log.limits.every((v) => v > 0)).toBe(true)
    const ground = fakeHost({ onFloor: true })
    useAbility('umbrella', ground.host, 0.2)
    expect(ground.log.shields).toBeGreaterThan(0)
    expect(ground.log.limits).toHaveLength(0)
  })
})
