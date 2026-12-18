import { describe, expect, it } from 'vitest'
import { codeToKeyName, DEFAULT_KEYS, keyLabel, rebind, sanitizeKeys } from './keyBindings'

describe('keyBindings', () => {
  it('KeyboardEvent.code → Phaser 按鍵名稱', () => {
    expect(codeToKeyName('KeyZ')).toBe('Z')
    expect(codeToKeyName('ArrowLeft')).toBe('LEFT')
    expect(codeToKeyName('Space')).toBe('SPACE')
    expect(codeToKeyName('Digit3')).toBe('THREE')
    expect(codeToKeyName('ShiftRight')).toBe('SHIFT')
    expect(codeToKeyName('F5')).toBeNull()
  })

  it('顯示用鍵名', () => {
    expect(keyLabel('LEFT')).toBe('←')
    expect(keyLabel('THREE')).toBe('3')
    expect(keyLabel('Z')).toBe('Z')
  })

  it('改按鍵：替換該指令的鍵，不影響其他指令', () => {
    const { keys, conflict } = rebind(DEFAULT_KEYS, 'jump', 'W')
    expect(conflict).toBeNull()
    expect(keys.jump).toEqual(['W'])
    expect(keys.action).toEqual(['X'])
    expect(DEFAULT_KEYS.jump).toEqual(['Z', 'SPACE']) // 不修改原物件
  })

  it('這個鍵被其他指令用掉 → 不改，回報衝突', () => {
    const r = rebind(DEFAULT_KEYS, 'jump', 'X')
    expect(r.conflict).toBe('action')
    expect(r.keys).toBe(DEFAULT_KEYS)
  })

  it('保留鍵（Esc / P / R / H）不能指定', () => {
    for (const k of ['ESC', 'P', 'R', 'H'])
      expect(rebind(DEFAULT_KEYS, 'jump', k).conflict).toBe('reserved')
  })

  it('讀回壞資料時補預設值', () => {
    expect(sanitizeKeys(null)).toEqual(DEFAULT_KEYS)
    const keys = sanitizeKeys({ jump: ['W'], action: [], left: 'A', up: [1] })
    expect(keys.jump).toEqual(['W'])
    expect(keys.action).toEqual(['X'])
    expect(keys.left).toEqual(['LEFT'])
    expect(keys.up).toEqual(['UP'])
  })
})
