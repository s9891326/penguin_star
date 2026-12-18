import { useEffect, useState } from 'react'
import { visibleChars } from '../story/runner'
import type { SayLine } from '../story/runner'
import { SPEAKER_NAMES } from '../story/schema'

const BASE = import.meta.env.BASE_URL

/** 頭像圖路徑（提示詞見 docs/ART_PROMPTS.md §5）；圖還沒放時改顯示名字第一個字。 */
export const portraitPath = (speaker: string, expression = 'normal') =>
  `${BASE}art/portraits/${speaker}_${expression}.png`

/**
 * 對話框：頭像、名字、打字機效果。
 * Enter / 空白 / Z / → 或點一下：打字中 = 直接顯示整句，打完 = 下一句。
 * 父層用 key 區分每一句，換句時狀態自然歸零。
 */
export function DialogBox({ line, onNext }: { line: SayLine; onNext(): void }) {
  const [elapsed, setElapsed] = useState(0)
  const total = [...line.text].length
  const shown = visibleChars(line.text, elapsed)
  const typing = shown < total
  const name = SPEAKER_NAMES[line.speaker]

  // 打字計時
  useEffect(() => {
    if (!typing) return
    const start = performance.now() - elapsed
    let raf = 0
    const tick = (now: number) => {
      setElapsed(now - start)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // elapsed 只在開始時讀一次，之後由計時更新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typing])

  const press = () => {
    if (typing) setElapsed(Number.MAX_SAFE_INTEGER / 1000)
    else onNext()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (
        e.key === 'Enter' ||
        e.key === ' ' ||
        e.key === 'ArrowRight' ||
        e.key.toLowerCase() === 'z'
      ) {
        e.preventDefault()
        press()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="dialog-hit" onClick={press}>
      <div className={name ? 'dialog-box' : 'dialog-box narrator'}>
        {name && (
          <div className="dialog-portrait">
            <span>{name[0]}</span>
            <img
              key={`${line.speaker}_${line.expression}`}
              src={portraitPath(line.speaker, line.expression)}
              alt=""
              onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
            />
          </div>
        )}
        <div className="dialog-main">
          {name && <b className="dialog-name">{name}</b>}
          <p className="dialog-text">{[...line.text].slice(0, shown).join('')}</p>
        </div>
        <i className={typing ? 'dialog-next hidden' : 'dialog-next'}>▼</i>
      </div>
    </div>
  )
}
