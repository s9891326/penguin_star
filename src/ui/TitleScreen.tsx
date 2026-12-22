import { useState } from 'react'
import { useAppStore } from '../store/appStore'
import { openSlot } from '../store/flow'
import { characterOf, latestSlotIndex } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'
import { isTouchDevice } from '../game/systems/touch'
import { CharacterPicker } from './CharacterPicker'
import { FullscreenButton } from './Fullscreen'
import { PenguinCanvas } from './PenguinCanvas'
import { SettingsPanel } from './SettingsPanel'

/** 標題畫面：目前的警長 idle、開始 / 繼續 / 選角 / 設定。 */
export function TitleScreen() {
  const [view, setView] = useState<'main' | 'settings' | 'character'>('main')
  const latest = useProgressStore((s) => latestSlotIndex(s.slots))
  // 選角改的是「繼續」會讀的那個存檔
  const slot = useProgressStore((s) => (latest === null ? null : s.slots[latest]))

  return (
    <div className="screen-root title-bg">
      <div className="game-frame">
        <div className="screen title-screen">
          <h1 className="title-logo">
            企鵝之星
            <small>Penguin Star</small>
          </h1>
          <PenguinCanvas action="idle" palette={characterOf(slot)} className="title-penguin" />
          <div className={view === 'main' ? 'pause-card title-menu' : 'pause-card title-menu wide'}>
            {view === 'main' ? (
              <>
                {latest !== null && <button onClick={() => openSlot(latest)}>繼續</button>}
                <button onClick={() => useAppStore.getState().go('slots')}>開始遊戲</button>
                <button onClick={() => setView('character')}>選擇警長</button>
                <button onClick={() => setView('settings')}>設定</button>
                {isTouchDevice() && <FullscreenButton />}
              </>
            ) : view === 'character' ? (
              <CharacterPicker slot={slot} index={latest} onBack={() => setView('main')} />
            ) : (
              <SettingsPanel showKeys onBack={() => setView('main')} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
