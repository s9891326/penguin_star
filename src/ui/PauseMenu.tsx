import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { useSettingsStore } from '../store/settingsStore'

/**
 * 暫停選單。Phaser 偵測到暫停鍵（Esc / P / 手把 Start）後會暫停場景並送出 PauseChanged；
 * 暫停期間場景不更新，所以「再按一次 Esc / P 繼續」由這裡的鍵盤監聽處理。
 */
export function PauseMenu() {
  const [paused, setPaused] = useState(false)
  const [view, setView] = useState<'main' | 'settings'>('main')
  const volume = useSettingsStore((s) => s.volume)
  const screenShake = useSettingsStore((s) => s.screenShake)
  const setVolume = useSettingsStore((s) => s.setVolume)
  const setScreenShake = useSettingsStore((s) => s.setScreenShake)

  useEffect(() => {
    const onChanged = (p: boolean) => {
      setPaused(p)
      setView('main')
    }
    EventBus.on(Events.PauseChanged, onChanged)
    return () => {
      EventBus.off(Events.PauseChanged, onChanged)
    }
  }, [])

  useEffect(() => {
    if (!paused) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== 'Escape' && e.key.toLowerCase() !== 'p')) return
      EventBus.emit(Events.ResumeRequest)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paused])

  if (!paused) return null

  return (
    <div className="pause-menu">
      <div className="pause-card">
        {view === 'main' ? (
          <>
            <h2>暫停</h2>
            <button onClick={() => EventBus.emit(Events.ResumeRequest)}>繼續</button>
            <button onClick={() => EventBus.emit(Events.RestartRequest)}>重新開始</button>
            <button disabled title="世界地圖（P6）完成後開放">
              回地圖
            </button>
            <button onClick={() => setView('settings')}>設定</button>
          </>
        ) : (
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
            <button onClick={() => setView('main')}>返回</button>
          </>
        )}
      </div>
    </div>
  )
}
