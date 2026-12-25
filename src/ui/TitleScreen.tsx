import { useState } from 'react'
import { useAppStore } from '../store/appStore'
import { openSlot } from '../store/flow'
import { latestSlotIndex } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'
import { isTouchDevice } from '../game/systems/touch'
import { CharacterPicker } from './CharacterPicker'
import { FullscreenButton } from './Fullscreen'
import { SettingsPanel } from './SettingsPanel'

/** 標題畫面：背景圖（含標準字與企鵝）＋開始 / 繼續 / 選角 / 設定。 */
export function TitleScreen() {
  const [view, setView] = useState<'main' | 'settings' | 'character'>('main')
  const latest = useProgressStore((s) => latestSlotIndex(s.slots))
  // 選角改的是「繼續」會讀的那個存檔
  const slot = useProgressStore((s) => (latest === null ? null : s.slots[latest]))

  return (
    <div className="screen-root title-root">
      <div className="game-frame">
        <div className={`screen title-screen view-${view}`}>
          <h1 className="title-heading">企鵝之星 Penguin Star</h1>
          {view === 'main' && (
            <a className="title-hall" href="../game-lobby/">
              回大廳
            </a>
          )}
          {view === 'main' ? (
            <nav className="title-nav">
              {latest !== null && <button onClick={() => openSlot(latest)}>繼續</button>}
              <button onClick={() => useAppStore.getState().go('slots')}>開始遊戲</button>
              <button onClick={() => setView('character')}>選擇警長</button>
              <button onClick={() => setView('settings')}>設定</button>
              {isTouchDevice() && <FullscreenButton />}
            </nav>
          ) : (
            <div className="pause-card title-menu wide">
              {view === 'character' ? (
                <CharacterPicker slot={slot} index={latest} onBack={() => setView('main')} />
              ) : (
                <SettingsPanel showKeys onBack={() => setView('main')} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
