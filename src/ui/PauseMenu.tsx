import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { isTouchDevice } from '../game/systems/touch'
import { useAppStore } from '../store/appStore'
import { useSessionStore } from '../store/sessionStore'
import { AbilityCodex } from './AbilityCodex'
import { CoopKeys } from './CoopKeys'
import { FullscreenButton } from './Fullscreen'
import { SettingsPanel } from './SettingsPanel'

/**
 * 暫停選單。Phaser 偵測到暫停鍵（Esc / P / 手把 Start）後會暫停場景並送出 PauseChanged；
 * 暫停期間場景不更新，所以「再按一次 Esc / P 繼續」由這裡的鍵盤監聽處理。
 */
export function PauseMenu() {
  const [paused, setPaused] = useState(false)
  const [view, setView] = useState<'main' | 'settings' | 'codex'>('main')
  const coop = useSessionStore((s) => s.p2 !== null)
  const inCampaign = useAppStore((s) => s.levelId !== null)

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
            {coop && <CoopKeys />}
            <button onClick={() => EventBus.emit(Events.ResumeRequest)}>繼續</button>
            <button onClick={() => EventBus.emit(Events.RestartRequest)}>重新開始</button>
            <button
              disabled={!inCampaign}
              title={inCampaign ? undefined : '只有從世界地圖進入的關卡才能回地圖'}
              onClick={() => useAppStore.getState().leaveLevel()}
            >
              回地圖
            </button>
            <button onClick={() => setView('codex')}>能力圖鑑</button>
            <button onClick={() => setView('settings')}>設定</button>
            {isTouchDevice() && <FullscreenButton />}
          </>
        ) : view === 'codex' ? (
          <AbilityCodex onBack={() => setView('main')} />
        ) : (
          <SettingsPanel showKeys={false} onBack={() => setView('main')} />
        )}
      </div>
    </div>
  )
}
