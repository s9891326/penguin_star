import { useEffect, useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { PhaserGame } from '../game/PhaserGame'
import { LEVEL_SCENES } from '../game/scenes/levelScenes'
import { isTouchDevice } from '../game/systems/touch'
import { HUD } from './HUD'
import { Interlude } from './Interlude'
import { LevelResult } from './LevelResult'
import { LoadingScreen } from './LoadingScreen'
import { PauseMenu } from './PauseMenu'
import { TouchControls } from './TouchControls'

/** 玩關卡：Phaser 畫面 + HUD / 暫停選單 / 結算。關卡檔由 appStore.levelFile 決定。 */
export function LevelScreen() {
  /** 關卡素材載入進度 0~1；null = 載好了 */
  const [loading, setLoading] = useState<number | null>(0)
  const onTouch = isTouchDevice()

  useEffect(() => {
    EventBus.on(Events.LevelLoading, setLoading)
    return () => {
      EventBus.off(Events.LevelLoading, setLoading)
    }
  }, [])

  return (
    <div className={onTouch ? 'app touch' : 'app'}>
      <PhaserGame scenes={LEVEL_SCENES} />
      {onTouch && <TouchControls />}
      <div className="game-frame">
        <HUD />
        <PauseMenu />
        <LevelResult />
        <Interlude />
      </div>
      {loading !== null && <LoadingScreen progress={loading} />}
    </div>
  )
}
