import { useEffect } from 'react'
import { touch } from '../game/systems/touch'

const PORTRAIT = '(orientation: portrait) and (pointer: coarse)'

/** 觸控裝置拿直的：蓋一層「請旋轉手機」（顯示與否由 CSS 決定），關卡中順便暫停。 */
export function RotatePrompt() {
  useEffect(() => {
    const query = matchMedia(PORTRAIT)
    const onChange = () => query.matches && touch.tap('pause')
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return (
    <div className="rotate-prompt">
      <b>⟳</b>
      請把手機轉成橫的
    </div>
  )
}
