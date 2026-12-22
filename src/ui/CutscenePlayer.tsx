import { useEffect, useRef, useState } from 'react'
import { sfx } from '../game/systems/audio'
import { SOUNDS } from '../game/systems/sounds'
import type { SfxName } from '../game/systems/sounds'
import { useProgressStore } from '../store/progressStore'
import { getScript, seenFlag } from '../story'
import { advance, allFlags, START } from '../story/runner'
import { DialogBox } from './DialogBox'
import { PenguinCanvas } from './PenguinCanvas'

const BASE = import.meta.env.BASE_URL

/** 過場插圖路徑（提示詞見 docs/ART_PROMPTS.md §6）；圖還沒放時露出預設夜空。 */
const storyImagePath = (name: string) => `${BASE}art/story/${name}.png`

/**
 * 劇情播放器：插圖背景 + 企鵝演員 + 鏡頭推移 + 對話框。放在 .game-frame 裡，蓋滿整個畫面。
 * 播完或跳過時，把「看過」旗標與腳本裡的 setFlag 一次寫進目前存檔（沒選存檔就略過），再呼叫 onDone。
 */
export function CutscenePlayer({ scriptId, onDone }: { scriptId: string; onDone(): void }) {
  const script = getScript(scriptId)
  const [step, setStep] = useState(() => (script ? advance(script, START) : null))
  const finished = useRef(false)

  const finish = () => {
    if (finished.current) return
    finished.current = true
    if (script) {
      const { setFlag } = useProgressStore.getState()
      for (const f of [seenFlag(script.id), ...allFlags(script)]) setFlag(f)
    }
    onDone()
  }

  const next = () => {
    if (script && step) setStep(advance(script, step.cursor))
  }

  const block = step?.block
  useEffect(() => {
    if (!script || !block) return finish()
    if (block.kind === 'end') return finish()
    if (block.kind === 'wait') {
      const t = setTimeout(next, block.ms)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  // 劇本裡的 sfx 指令（bgm 等挑好音樂後再接）
  useEffect(() => {
    for (const { kind, name } of step?.sounds ?? [])
      if (kind === 'sfx' && name in SOUNDS) sfx(name as SfxName)
  }, [step])

  // Esc = 跳過整段
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      finish()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!script || !step) return null
  const { stage } = step.cursor
  const cam = stage.camera

  return (
    <div className="cutscene">
      <div
        className="cutscene-world"
        style={{
          transform: `scale(${cam.zoom})`,
          transformOrigin: `${cam.x * 100}% ${cam.y * 100}%`,
          transition: `transform ${cam.ms}ms ease-in-out, transform-origin ${cam.ms}ms ease-in-out`,
        }}
      >
        {stage.image && (
          <img
            key={stage.image}
            className="cutscene-image"
            src={storyImagePath(stage.image)}
            alt=""
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        )}
        {stage.actors.map((a) => (
          <PenguinCanvas
            key={a.character}
            className={`cutscene-actor ${a.side}`}
            action={a.anim}
            facing={a.side === 'right' ? 'left' : 'right'}
            palette={a.character}
          />
        ))}
      </div>
      {step.block.kind === 'say' && (
        <DialogBox key={step.cursor.index} line={step.block.line} onNext={next} />
      )}
      <button className="cutscene-skip" onClick={finish}>
        跳過 (Esc)
      </button>
    </div>
  )
}
