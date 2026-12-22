import { PhaserGame } from '../game/PhaserGame'
import { LEVEL_SCENES } from '../game/scenes/levelScenes'
import { HUD } from './HUD'
import { Interlude } from './Interlude'
import { LevelResult } from './LevelResult'
import { PauseMenu } from './PauseMenu'

/** 玩關卡：Phaser 畫面 + HUD / 暫停選單 / 結算。關卡檔由 appStore.levelFile 決定。 */
export function LevelScreen() {
  return (
    <div className="app">
      <PhaserGame scenes={LEVEL_SCENES} />
      <div className="game-frame">
        <HUD />
        <PauseMenu />
        <LevelResult />
        <Interlude />
      </div>
    </div>
  )
}
