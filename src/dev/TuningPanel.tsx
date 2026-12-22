import { useReducer, useState } from 'react'
import { resetTuning, setTuning, TUNING_GROUPS, tuning } from '../game/entities/playerTuning'
import type { TuningKey } from '../game/entities/playerTuning'
import { PhaserGame } from '../game/PhaserGame'
import { LevelScene } from '../game/scenes/LevelScene'
import { HUD } from '../ui/HUD'
import { Interlude } from '../ui/Interlude'
import { LevelResult } from '../ui/LevelResult'
import { PauseMenu } from '../ui/PauseMenu'

const SCENES = [LevelScene]

/** 開發頁（?dev=tuning）：測試關卡（可用 &level=關卡名 換地圖）+ 即時調整玩家手感數值。 */
export default function TuningPanel() {
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const [open, setOpen] = useState(true)

  const set = (key: TuningKey, value: number) => {
    setTuning(key, value)
    refresh()
  }

  return (
    <div className="app">
      <PhaserGame scenes={SCENES} />
      <div className="game-frame">
        <HUD />
        <PauseMenu />
        <LevelResult />
        <Interlude />
      </div>
      <div className="dev-panel tuning">
        <h3>
          手感調整
          <button onClick={() => setOpen(!open)}>{open ? '收合' : '展開'}</button>
        </h3>
        {open && (
          <>
            <button
              onClick={() => {
                resetTuning()
                refresh()
              }}
            >
              全部重設
            </button>
            {TUNING_GROUPS.map((g) => (
              <fieldset key={g.title}>
                <legend>{g.title}</legend>
                {g.fields.map((f) => (
                  <label key={f.key}>
                    <span>
                      {f.label}
                      <b>{tuning[f.key]}</b>
                    </span>
                    <input
                      type="range"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={tuning[f.key]}
                      onChange={(e) => set(f.key, Number(e.target.value))}
                      onPointerUp={(e) => e.currentTarget.blur()}
                    />
                  </label>
                ))}
              </fieldset>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
