import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_KEYS } from '../game/systems/keyBindings'

describe('settingsStore：持久化', () => {
  const data = new Map<string, string>()
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
  let load: () => Promise<typeof import('./settingsStore').useSettingsStore>

  beforeEach(() => {
    data.clear()
    vi.stubGlobal('localStorage', storage)
    vi.resetModules()
    load = async () => (await import('./settingsStore')).useSettingsStore
  })

  it('預設值', async () => {
    const s = (await load()).getState()
    expect(s.volume).toBe(0.8)
    expect(s.musicVolume).toBe(0.1)
    expect(s.screenShake).toBe(true)
    expect(s.reduceFlash).toBe(false)
    expect(s.tutorialHints).toBe(true)
    expect(s.keys).toEqual(DEFAULT_KEYS)
  })

  it('音量、開關、按鍵改了之後，重新載入還在', async () => {
    const store = await load()
    store.getState().setVolume(0.3)
    store.getState().setMusicVolume(0.45)
    store.getState().setScreenShake(false)
    store.getState().setReduceFlash(true)
    store.getState().setTutorialHints(false)
    expect(store.getState().rebindKey('jump', 'W')).toBeNull()

    vi.resetModules()
    const s = (await load()).getState()
    expect(s.volume).toBe(0.3)
    expect(s.musicVolume).toBe(0.45)
    expect(s.screenShake).toBe(false)
    expect(s.reduceFlash).toBe(true)
    expect(s.tutorialHints).toBe(false)
    expect(s.keys.jump).toEqual(['W'])
  })

  it('按鍵衝突時不改；恢復預設', async () => {
    const store = await load()
    expect(store.getState().rebindKey('jump', 'X')).toBe('action')
    expect(store.getState().rebindKey('jump', 'ESC')).toBe('reserved')
    expect(store.getState().keys.jump).toEqual(['Z', 'SPACE'])
    store.getState().rebindKey('jump', 'W')
    store.getState().resetKeys()
    expect(store.getState().keys).toEqual(DEFAULT_KEYS)
  })

  it('設定被改壞時退回預設值', async () => {
    data.set(
      'penguin-star-settings',
      JSON.stringify({ state: { volume: 'loud', screenShake: 1, keys: { jump: 5 } }, version: 1 }),
    )
    const s = (await load()).getState()
    expect(s.volume).toBe(0.8)
    expect(s.screenShake).toBe(true)
    expect(s.keys).toEqual(DEFAULT_KEYS)
  })
})
