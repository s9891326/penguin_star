import { useEffect, useRef, useState } from 'react'
import { sfx } from '../game/systems/audio'
import { SOUNDS } from '../game/systems/sounds'
import type { SfxName } from '../game/systems/sounds'
import { useProgressStore } from '../store/progressStore'
import { getScript, imageFile, seenFlag } from '../story'
import { advance, allFlags, START } from '../story/runner'
import { DialogBox } from './DialogBox'
import { PenguinCanvas } from './PenguinCanvas'

const BASE = import.meta.env.BASE_URL

/** 過場插圖路徑（提示詞見 docs/ART_PROMPTS.md §6）；圖還沒放時露出預設夜空。 */
const storyImagePath = (name: string) => `${BASE}art/story/${imageFile(name)}`

/**
 * 劇情播放器：插圖背景 + 企鵝演員 + 鏡頭推移 + 對話框。放在 .game-frame 裡，蓋滿整個畫面。
 * 播完或跳過時，把「看過」旗標與腳本裡的 setFlag 一次寫進目前存檔（沒選存檔就略過），再呼叫 onDone。
 */
export function CutscenePlayer({ scriptId, onDone }: { scriptId: string; onDone(): void }) {
  const script = getScript(scriptId)
  const [step, setStep] = useState(() => (script ? advance(script, START) : null))
  const finished = useRef(false)
  /** 整段的插圖都載好才開播，換鏡頭時才不會閃出空白 */
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const names =
      script?.commands.flatMap((c) => (c.type === 'image' && c.src ? [c.src] : [])) ?? []
    let alive = true
    const start = () => alive && setReady(true)
    // 缺圖或網路太慢（最多等 15 秒）也照樣開播
    const timeout = setTimeout(start, 15_000)
    void Promise.allSettled(
      names.map((name) => {
        const img = new Image()
        img.src = storyImagePath(name)
        return img.decode()
      }),
    ).then(start)
    return () => {
      alive = false
      clearTimeout(timeout)
    }
  }, [script])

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
    if (!ready) return
    if (block.kind === 'end') return finish()
    if (block.kind === 'wait') {
      const t = setTimeout(next, block.ms)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, ready])

  // 劇本裡的 sfx 指令（bgm 等挑好音樂後再接）
  useEffect(() => {
    if (!ready) return
    for (const { kind, name } of step?.sounds ?? [])
      if (kind === 'sfx' && name in SOUNDS) sfx(name as SfxName)
  }, [step, ready])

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
        {ready && stage.image && (
          <img
            key={stage.image}
            className="cutscene-image"
            src={storyImagePath(stage.image)}
            alt=""
            decoding="sync"
            // 寬螢幕會裁掉圖的上下：裁切位置跟著鏡頭的上下焦點，免得要看的地方被裁掉或被對話框蓋住
            style={{
              objectPosition: `50% ${cam.y * 100}%`,
              transition: `object-position ${cam.ms}ms ease-in-out`,
            }}
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        )}
        {ready &&
          stage.actors.map((a) => (
            <PenguinCanvas
              key={a.character}
              className={`cutscene-actor ${a.side}`}
              action={a.anim}
              facing={a.side === 'right' ? 'left' : 'right'}
              palette={a.character}
            />
          ))}
      </div>
      {!ready && <p className="cutscene-loading">載入中…</p>}
      {ready && step.block.kind === 'say' && (
        <DialogBox key={step.cursor.index} line={step.block.line} onNext={next} />
      )}
      <button className="cutscene-skip" onClick={finish}>
        跳過 (Esc)
      </button>
    </div>
  )
}
