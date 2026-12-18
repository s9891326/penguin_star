import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_KEYS } from './keyBindings'

describe('hints：按鍵代入', () => {
  it('把 {指令} 換成目前的按鍵', async () => {
    const { formatHint } = await import('./hints')
    expect(formatHint('按 {jump} 跳、{action} 套索、{down} 吸收', DEFAULT_KEYS)).toBe(
      '按 Z 跳、X 套索、↓ 吸收',
    )
    expect(formatHint('用 {jump}', { ...DEFAULT_KEYS, jump: ['SPACE'] })).toBe('用 空白')
    expect(formatHint('不認得 {nope}', DEFAULT_KEYS)).toBe('不認得 {nope}')
  })
})

describe('hints：只顯示第一次', () => {
  const data = new Map<string, string>()
  beforeEach(() => {
    data.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    })
    vi.resetModules()
  })

  it('沒有存檔（開發頁）：記在記憶體裡', async () => {
    const h = await import('./hints')
    expect(h.shouldShowHint('a')).toBe(true)
    h.markHintSeen('a')
    expect(h.shouldShowHint('a')).toBe(false)
    expect(h.shouldShowHint('b')).toBe(true)
  })

  it('有存檔：寫進該存檔的旗標，換存檔重新看', async () => {
    const { useProgressStore } = await import('../../store/progressStore')
    const h = await import('./hints')
    useProgressStore.getState().newGame(0)
    expect(h.hintSeen('a')).toBe(false)
    h.markHintSeen('a')
    expect(h.hintSeen('a')).toBe(true)
    expect(useProgressStore.getState().slots[0]?.flags['hint:a']).toBe(true)
    useProgressStore.getState().newGame(1)
    expect(h.hintSeen('a')).toBe(false)
  })

  it('設定關掉教學提示就不顯示', async () => {
    const { useSettingsStore } = await import('../../store/settingsStore')
    const h = await import('./hints')
    expect(h.shouldShowHint('a')).toBe(true)
    useSettingsStore.getState().setTutorialHints(false)
    expect(h.shouldShowHint('a')).toBe(false)
  })
})
