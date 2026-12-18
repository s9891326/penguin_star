import { useState } from 'react'
import { EventBus, Events } from '../bridge/EventBus'
import { allAbilities } from '../game/abilities/registry'
import { PhaserGame } from '../game/PhaserGame'
import { LevelScene } from '../game/scenes/LevelScene'
import { useSessionStore } from '../store/sessionStore'
import { HUD } from '../ui/HUD'
import { PauseMenu } from '../ui/PauseMenu'

const SCENES = [LevelScene]
const LEVEL = 'ability_test'

/** 開發頁（?dev=abilities）：能力測試場（public/levels/ability_test.tmj）+ 一鍵換上任何能力。 */
export default function AbilityPlayground() {
  // 讓 LevelScene 讀得到要玩哪一關（它從網址的 ?level= 取）
  useState(() => {
    const url = new URL(location.href)
    if (url.searchParams.get('level') !== LEVEL) {
      url.searchParams.set('level', LEVEL)
      history.replaceState(null, '', url)
    }
  })
  const current = useSessionStore((s) => s.abilityId)

  return (
    <div className="app">
      <PhaserGame scenes={SCENES} />
      <div className="game-frame">
        <HUD />
        <PauseMenu />
      </div>
      <div className="dev-panel">
        <h3>能力測試場</h3>
        <small>左到右六站：吸收來源敵人，或直接按下面換上能力，再去通過擋路的機關。</small>
        <div className="dev-grid">
          {allAbilities().map((a) => (
            <button
              key={a.id}
              className={current === a.id ? 'on' : ''}
              onClick={() => EventBus.emit(Events.GiveAbility, a.id)}
            >
              {a.name}
            </button>
          ))}
          <button onClick={() => EventBus.emit(Events.GiveAbility, null)}>拿掉能力</button>
        </div>
      </div>
    </div>
  )
}
