import { beforeEach, describe, expect, it } from 'vitest'
import { START_LIVES, useSessionStore } from './sessionStore'

const s = () => useSessionStore.getState()

const MAX_HP = 6

describe('sessionStore', () => {
  beforeEach(() => s().reset())

  it('初始：6 格血、3 條命、0 顆星', () => {
    expect(s().hp).toBe(MAX_HP)
    expect(s().lives).toBe(START_LIVES)
    expect(s().stars).toBe(0)
  })

  it('受傷與回血不會超出 0 ~ 6', () => {
    s().takeDamage(1)
    expect(s().hp).toBe(5)
    s().heal(2)
    expect(s().hp).toBe(MAX_HP)
    s().takeDamage(99)
    expect(s().hp).toBe(0)
  })

  it('星星滿 100 顆 +1 命，餘數保留', () => {
    s().addStars(99)
    expect(s().lives).toBe(START_LIVES)
    s().addStars(2)
    expect(s().stars).toBe(1)
    expect(s().lives).toBe(START_LIVES + 1)
  })

  it('死亡：殘機 -1、血量回滿；最後一條命用完 = gameOver', () => {
    s().takeDamage(6)
    s().loseLife()
    expect(s().lives).toBe(START_LIVES - 1)
    expect(s().hp).toBe(MAX_HP)
    expect(s().gameOver).toBe(false)
    s().loseLife()
    s().loseLife()
    expect(s().lives).toBe(0)
    expect(s().gameOver).toBe(true)
    s().reset()
    expect(s().gameOver).toBe(false)
    expect(s().lives).toBe(START_LIVES)
  })

  it('黑企鵝血量上限 5，之後的重置沿用同一個角色', () => {
    s().reset('black')
    expect(s().hp).toBe(5)
    s().heal(3)
    expect(s().hp).toBe(5)
    s().reset()
    expect(s().character).toBe('black')
    s().reset('blue')
    expect(s().maxHp).toBe(MAX_HP)
  })

  it('能力與鼓帽狀態給 HUD 顯示', () => {
    s().setAbility('fire', '火焰帽')
    s().setHatFull(true)
    expect(s().abilityName).toBe('火焰帽')
    expect(s().hatFull).toBe(true)
  })

  it('雙人：血量與帽子各自獨立，殘機共用；重置沿用雙人', () => {
    s().reset('black', true)
    expect(s().p2?.character).toBe('blue')
    s().takeDamage(2, 1)
    s().setAbility('fire', '火焰帽', 1)
    expect([s().hp, s().p2?.hp]).toEqual([5, 4])
    expect([s().abilityId, s().p2?.abilityId]).toEqual([null, 'fire'])
    s().loseLife(1)
    expect([s().lives, s().p2?.hp]).toEqual([START_LIVES - 1, 6])
    s().reset()
    expect(s().p2).not.toBeNull()
    s().reset('blue', false)
    expect(s().p2).toBeNull()
  })
})
