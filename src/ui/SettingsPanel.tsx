import { useEffect, useState } from 'react'
import { COMMAND_LABELS, codeToKeyName, keyLabel, REBINDABLE } from '../game/systems/keyBindings'
import type { Command } from '../game/systems/commandState'
import { useSettingsStore } from '../store/settingsStore'

/** 設定內容（音量、畫面晃動、減少閃爍、按鍵）。放在 .pause-card 裡；showKeys 控制要不要顯示按鍵設定。 */
export function SettingsPanel({ showKeys, onBack }: { showKeys: boolean; onBack: () => void }) {
  const volume = useSettingsStore((s) => s.volume)
  const screenShake = useSettingsStore((s) => s.screenShake)
  const reduceFlash = useSettingsStore((s) => s.reduceFlash)
  const tutorialHints = useSettingsStore((s) => s.tutorialHints)
  const keys = useSettingsStore((s) => s.keys)
  const setVolume = useSettingsStore((s) => s.setVolume)
  const setScreenShake = useSettingsStore((s) => s.setScreenShake)
  const setReduceFlash = useSettingsStore((s) => s.setReduceFlash)
  const setTutorialHints = useSettingsStore((s) => s.setTutorialHints)
  const rebindKey = useSettingsStore((s) => s.rebindKey)
  const resetKeys = useSettingsStore((s) => s.resetKeys)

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
        <span>音量 {Math.round(volume * 100)}%</span>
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
