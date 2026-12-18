import { useState } from 'react'
import { useAppStore } from '../store/appStore'
import { openSlot } from '../store/flow'
import { latestSlotIndex } from '../store/progressLogic'
import { useProgressStore } from '../store/progressStore'
import { PenguinCanvas } from './PenguinCanvas'
import { SettingsPanel } from './SettingsPanel'

/** 標題畫面：藍企鵝 idle、開始 / 繼續 / 設定。 */
export function TitleScreen() {
  const [view, setView] = useState<'main' | 'settings'>('main')
  const latest = useProgressStore((s) => latestSlotIndex(s.slots))

  return (
    <div className="screen-root title-bg">
      <div className="game-frame">
        <div className="screen title-screen">
          <h1 className="title-logo">
            企鵝之星
            <small>Penguin Star</small>
          </h1>
          <PenguinCanvas action="idle" className="title-penguin" />
          <div
            className={view === 'settings' ? 'pause-card title-menu wide' : 'pause-card title-menu'}
          >
            {view === 'main' ? (
              <>
                {latest !== null && <button onClick={() => openSlot(latest)}>繼續</button>}
                <button onClick={() => useAppStore.getState().go('slots')}>開始遊戲</button>
                {/* P12：這裡加「選擇警長」 */}
                <button onClick={() => setView('settings')}>設定</button>
              </>
            ) : (
              <SettingsPanel showKeys onBack={() => setView('main')} />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
