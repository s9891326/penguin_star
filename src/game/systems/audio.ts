import { sfxr } from 'jsfxr'
import { useSettingsStore } from '../../store/settingsStore'
import { SOUNDS } from './sounds'
import type { SfxName, SoundParams } from './sounds'

/** 同一個音效最多同時幾個 */
export const MAX_VOICES = 3
/** 分類音量（再乘上設定裡的主音量） */
const SFX_LEVEL = 0.8
const BGM_LEVEL = 0.5
/** BGM 交叉淡入淡出秒數 */
export const BGM_FADE = 1

interface Track {
  source: AudioBufferSourceNode
  gain: GainNode
}

/** BGM 淡入淡出、SFX 播放與限量、主音量。使用者第一次互動（unlock）之前什麼都不會播。 */
export class AudioManager {
  private ctx?: AudioContext
  private master!: GainNode
  private sfxBus!: GainNode
  private bgmBus!: GainNode
  private volume = 1
  private buffers = new Map<SfxName, AudioBuffer>()
  private voices = new Map<SfxName, { count: number; last: number }>()
  private bgmUrl: string | null = null
  private bgm: Track | null = null

  private readonly createContext: () => AudioContext
  private readonly render: (params: SoundParams, ctx: AudioContext) => AudioBuffer

  constructor(
    createContext: () => AudioContext,
    render: (params: SoundParams, ctx: AudioContext) => AudioBuffer,
  ) {
    this.createContext = createContext
    this.render = render
  }

  /** 在使用者手勢裡呼叫：建立（或喚醒）AudioContext。 */
  unlock() {
    if (!this.ctx) {
      const ctx = (this.ctx = this.createContext())
      const bus = (level: number, to: AudioNode) => {
        const g = ctx.createGain()
        g.gain.value = level
        g.connect(to)
        return g
      }
      this.master = bus(this.volume, ctx.destination)
      this.sfxBus = bus(SFX_LEVEL, this.master)
      this.bgmBus = bus(BGM_LEVEL, this.master)
      if (this.bgmUrl) void this.startBgm(this.bgmUrl)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setVolume(v: number) {
    this.volume = v
    if (this.ctx) this.master.gain.value = v
  }

  play(name: SfxName) {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running') return
    const voice = this.voices.get(name) ?? { count: 0, last: -Infinity }
    this.voices.set(name, voice)
    if (voice.count >= MAX_VOICES || ctx.currentTime - voice.last < SOUNDS[name].gap) return
    let buffer = this.buffers.get(name)
    if (!buffer) this.buffers.set(name, (buffer = this.render(SOUNDS[name].params, ctx)))
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.sfxBus)
    voice.count++
    voice.last = ctx.currentTime
    source.onended = () => voice.count--
    source.start()
  }

  /** 換背景音樂（null = 淡出停止）；同一首不重播。 */
  playBgm(url: string | null): Promise<void> {
    if (url === this.bgmUrl) return Promise.resolve()
    this.bgmUrl = url
    this.fadeOutBgm()
    return url && this.ctx ? this.startBgm(url) : Promise.resolve()
  }

  private fadeOutBgm() {
    const track = this.bgm
    if (!track || !this.ctx) return
    this.bgm = null
    this.ramp(track.gain, 0)
    track.source.stop(this.ctx.currentTime + BGM_FADE)
  }

  private async startBgm(url: string) {
    const ctx = this.ctx!
    const data = await (await fetch(url)).arrayBuffer()
    const buffer = await ctx.decodeAudioData(data)
    // 載入期間又換了別首
    if (this.bgmUrl !== url || this.bgm) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(gain)
    gain.connect(this.bgmBus)
    this.ramp(gain, 1)
    source.start()
    this.bgm = { source, gain }
  }

  private ramp(node: GainNode, to: number) {
    const now = this.ctx!.currentTime
    node.gain.cancelScheduledValues(now)
    node.gain.setValueAtTime(node.gain.value, now)
    node.gain.linearRampToValueAtTime(to, now + BGM_FADE)
  }
}

export const audio = new AudioManager(
  () => new AudioContext(),
  (params, ctx) => sfxr.toWebAudio(params, ctx).buffer!,
)

export const sfx = (name: SfxName) => audio.play(name)

/** 網頁啟動時呼叫一次：首次互動解鎖音訊、跟著設定的音量、所有按鈕的移動 / 確認音。 */
export function installAudio() {
  audio.setVolume(useSettingsStore.getState().volume)
  useSettingsStore.subscribe((s) => audio.setVolume(s.volume))
  const unlock = () => audio.unlock()
  window.addEventListener('pointerdown', unlock, true)
  window.addEventListener('keydown', unlock, true)

  const button = (e: Event) => (e.target as Element).closest?.('button:not(:disabled)')
  window.addEventListener('click', (e) => button(e) && sfx('menuConfirm'), true)
  const move = (e: PointerEvent | FocusEvent) => {
    const b = button(e)
    // 在同一顆按鈕的子元素之間移動不算
    if (b && !b.contains(e.relatedTarget as Node | null)) sfx('menuMove')
  }
  window.addEventListener('pointerover', move)
  window.addEventListener('focusin', move)
}
