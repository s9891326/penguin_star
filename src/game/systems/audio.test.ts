import { sfxr } from 'jsfxr'
import { describe, expect, it } from 'vitest'
import { allAbilities } from '../abilities/registry'
import { AudioManager, BGM_FADE, MAX_VOICES } from './audio'
import { SOUNDS } from './sounds'

function fakeContext() {
  const sources: { onended?: () => void; stoppedAt?: number }[] = []
  const gains: { value: number; target?: number }[] = []
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: async () => {},
    createGain() {
      const gain = {
        value: 1,
        target: undefined as number | undefined,
        cancelScheduledValues() {},
        setValueAtTime() {},
        linearRampToValueAtTime(v: number) {
          gain.target = v
        },
      }
      gains.push(gain)
      return { gain, connect() {} }
    },
    createBufferSource() {
      const source = {
        stoppedAt: undefined as number | undefined,
        connect() {},
        start() {},
        stop(at: number) {
          source.stoppedAt = at
        },
      }
      sources.push(source)
      return source
    },
    decodeAudioData: async () => ({}),
  }
  return { ctx, sources, gains }
}

function setup() {
  const fake = fakeContext()
  const manager = new AudioManager(
    () => fake.ctx as unknown as AudioContext,
    () => ({}) as AudioBuffer,
  )
  return { ...fake, manager }
}

describe('AudioManager', () => {
  it('互動解鎖之前不出聲', () => {
    const { manager, sources } = setup()
    manager.play('jump')
    expect(sources).toHaveLength(0)
    manager.unlock()
    manager.play('jump')
    expect(sources).toHaveLength(1)
  })

  it('同一個音效有最短間隔與同時數量上限，播完才讓出位置', () => {
    const { manager, sources, ctx } = setup()
    manager.unlock()
    manager.play('star')
    manager.play('star')
    expect(sources).toHaveLength(1)
    for (let i = 0; i < MAX_VOICES + 2; i++) {
      ctx.currentTime += 1
      manager.play('star')
    }
    expect(sources).toHaveLength(MAX_VOICES)
    sources[0].onended!()
    ctx.currentTime += 1
    manager.play('star')
    expect(sources).toHaveLength(MAX_VOICES + 1)
  })

  it('音效、音樂音量各自跟著設定（解鎖前後都算）', () => {
    const { manager, gains } = setup()
    manager.setVolume(0.5)
    manager.setMusicVolume(0.1)
    manager.unlock()
    const [sfxBus, bgmBus] = gains
    expect(sfxBus.value).toBeCloseTo(0.4)
    expect(bgmBus.value).toBeCloseTo(0.05)
    manager.setMusicVolume(0)
    expect(sfxBus.value).toBeCloseTo(0.4)
    expect(bgmBus.value).toBe(0)
  })

  it('換 BGM 時舊的淡出、新的淡入', async () => {
    const { manager, sources, gains, ctx } = setup()
    const realFetch = globalThis.fetch
    globalThis.fetch = (async () => new Response(new ArrayBuffer(8))) as typeof fetch
    try {
      manager.unlock()
      await manager.playBgm('a.ogg')
      const first = gains.at(-1)!
      expect(first.target).toBe(1)
      ctx.currentTime = 5
      await manager.playBgm('b.ogg')
      expect(first.target).toBe(0)
      expect(sources[0].stoppedAt).toBe(5 + BGM_FADE)
      expect(gains.at(-1)!.target).toBe(1)
      await manager.playBgm('b.ogg')
      expect(sources).toHaveLength(2)
    } finally {
      globalThis.fetch = realFetch
    }
  })
})

describe('音效參數', () => {
  it('每個能力都有自己的音效', () => {
    for (const a of allAbilities()) expect(SOUNDS).toHaveProperty(a.id)
  })

  it('每組參數都產生得出聲音', () => {
    for (const [name, { params }] of Object.entries(SOUNDS)) {
      const samples = sfxr.toBuffer(params)
      // 8-bit 樣本以 128 為靜音
      expect(
        samples.some((v) => Math.abs(v - 128) > 2),
        name,
      ).toBe(true)
    }
  })
})
