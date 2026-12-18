import { useState } from 'react'
import { SCRIPTS, SCRIPT_TITLES } from '../story'
import { CutscenePlayer } from '../ui/CutscenePlayer'

/** ?dev=story：挑一段劇情直接播（不寫存檔旗標以外的東西；沒選存檔時完全不寫）。 */
export default function StoryPreview() {
  const [playing, setPlaying] = useState<string | null>(null)
  return (
    <div className="screen-root title-bg">
      <div className="game-frame">
        {playing ? (
          <CutscenePlayer scriptId={playing} onDone={() => setPlaying(null)} />
        ) : (
          <div className="pause-menu">
            <div className="pause-card">
              <h2>劇情預覽</h2>
              {SCRIPTS.map((s) => (
                <button key={s.id} onClick={() => setPlaying(s.id)}>
                  {SCRIPT_TITLES[s.id] ?? s.id}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
