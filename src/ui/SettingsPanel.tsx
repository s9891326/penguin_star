import { useEffect, useState } from 'react'
import { COMMAND_LABELS, codeToKeyName, keyLabel, REBINDABLE } from '../game/systems/keyBindings'
import type { Command } from '../game/systems/commandState'
import { isTouchDevice } from '../game/systems/touch'
import { TOUCH_RANGE, useSettingsStore } from '../store/settingsStore'

const TOUCH_SLIDERS = [
  ['touchOpacity', '觸控按鈕不透明度'],
  ['touchScale', '觸控按鈕大小'],
  ['touchInset', '觸控按鈕離邊緣距離'],
] as const

/** 設定內容（音量、畫面晃動、減少閃爍、按鍵）。放在 .pause-card 裡；showKeys 控制要不要顯示按鍵設定。 */
export function SettingsPanel({ showKeys, onBack }: { showKeys: boolean; onBack: () => void }) {
  const volume = useSettingsStore((s) => s.volume)
  const musicVolume = useSettingsStore((s) => s.musicVolume)
  const screenShake = useSettingsStore((s) => s.screenShake)
  const reduceFlash = useSettingsStore((s) => s.reduceFlash)
  const tutorialHints = useSettingsStore((s) => s.tutorialHints)
  const keys = useSettingsStore((s) => s.keys)
  const setVolume = useSettingsStore((s) => s.setVolume)
  const setMusicVolume = useSettingsStore((s) => s.setMusicVolume)
  const setScreenShake = useSettingsStore((s) => s.setScreenShake)
  const setReduceFlash = useSettingsStore((s) => s.setReduceFlash)
  const setTutorialHints = useSettingsStore((s) => s.setTutorialHints)
  const rebindKey = useSettingsStore((s) => s.rebindKey)
  const resetKeys = useSettingsStore((s) => s.resetKeys)
  const lowFx = useSettingsStore((s) => s.lowFx)
  const setLowFx = useSettingsStore((s) => s.setLowFx)
  const touchSettings = {
    touchOpacity: useSettingsStore((s) => s.touchOpacity),
    touchScale: useSettingsStore((s) => s.touchScale),
    touchInset: useSettingsStore((s) => s.touchInset),
  }
  const setTouch = useSettingsStore((s) => s.setTouch)

  const [listening, setListening] = useState<Command | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!listening) return
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.code === 'Escape') return setListening(null)
      const name = codeToKeyName(e.code)
      if (!name) return setMessage('這個鍵不能用，請換一個')
      const conflict = rebindKey(listening, name)
      if (conflict === 'reserved') return setMessage('這個鍵已被系統使用，請換一個')
      if (conflict) return setMessage(`這個鍵已被「${COMMAND_LABELS[conflict]}」使用`)
      setMessage('')
      setListening(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [listening, rebindKey])

  return (
    <>
      <h2>設定</h2>
      <label>
        <span>音樂音量 {Math.round(musicVolume * 100)}%</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={musicVolume}
          onChange={(e) => setMusicVolume(Number(e.target.value))}
        />
      </label>
      <label>
        <span>音效音量 {Math.round(volume * 100)}%</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={screenShake}
          onChange={(e) => setScreenShake(e.target.checked)}
        />
        <span>畫面晃動</span>
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={reduceFlash}
          onChange={(e) => setReduceFlash(e.target.checked)}
        />
        <span>減少閃爍</span>
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={tutorialHints}
          onChange={(e) => setTutorialHints(e.target.checked)}
        />
        <span>教學提示</span>
      </label>
      <label className="row">
        <input type="checkbox" checked={lowFx} onChange={(e) => setLowFx(e.target.checked)} />
        <span>低特效模式（較舊的裝置）</span>
      </label>
      {isTouchDevice() &&
        TOUCH_SLIDERS.map(([key, label]) => (
          <label key={key}>
            <span>{label}</span>
            <input
              type="range"
              min={TOUCH_RANGE[key][0]}
              max={TOUCH_RANGE[key][1]}
              step={key === 'touchInset' ? 4 : 0.1}
              value={touchSettings[key]}
              onChange={(e) => setTouch({ [key]: Number(e.target.value) })}
            />
          </label>
        ))}
      {showKeys && (
        <div className="key-list">
          <h3>按鍵（點一下再按新的鍵，Esc 取消）</h3>
          {REBINDABLE.map((c) => (
            <div key={c} className="key-row">
              <span>{COMMAND_LABELS[c]}</span>
              <button
                className={listening === c ? 'listening' : ''}
                onClick={() => {
                  setMessage('')
                  setListening(listening === c ? null : c)
                }}
              >
                {listening === c ? '請按鍵…' : keys[c].map(keyLabel).join(' / ')}
              </button>
            </div>
          ))}
          {message && <p className="key-message">{message}</p>}
          <button
            onClick={() => {
              resetKeys()
              setListening(null)
              setMessage('')
            }}
          >
            按鍵恢復預設
          </button>
        </div>
      )}
      <button onClick={onBack}>返回</button>
    </>
  )
}
